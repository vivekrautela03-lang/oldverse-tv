# THEOLDVERSE PRODUCTIONS — SYSTEM ARCHITECTURE BLUEPRINT
**Platform:** OLDVERSE TV (OTV) & OLDVERSE STUDIO
**Version:** 3.0.0 Enterprise OTT Architecture

---

## 1. Architectural Overview & System Topology

The Oldverse OTT platform is engineered as a decoupled, multi-application streaming ecosystem designed for high reliability, zero viewer regression, and administrative autonomy.

```
+-----------------------------------------------------------------------------------+
|                                  INTERNET CLIENTS                                  |
+-----------------------------------------------------------------------------------+
           |                                                      |
           v [Port 3000]                                          v [Port 3001]
+-----------------------------+                        +----------------------------+
|     OLDVERSE TV (VIEWER)    |                        |       OLDVERSE STUDIO      |
| Next.js 14 Streaming Web    |                        | Next.js 14 Admin CMS       |
| • Protected, 100% Untouched |                        | • Netflix Studio Dark UI   |
| • Video.js HLS Player       |                        | • 12 Management Modules    |
| • Hero Billboard Slider     |                        | • Role-Based Access (RBAC) |
| • Row Scrollers & Spotlight |                        | • Live Transcoder Queue    |
+-----------------------------+                        +----------------------------+
           |                                                      |
           +--------------------------+---------------------------+
                                      |
                                      v [Port 4000]
                      +-------------------------------+
                      |      SHARED BACKEND API       |
                      | Fastify 5 + TypeScript        |
                      | • /api/v1/auth                |
                      | • /api/v1/content             |
                      | • /api/v1/playback            |
                      | • /api/v1/studio              |
                      +-------------------------------+
                                      |
           +--------------------------+---------------------------+
           |                                                      |
           v                                                      v
+-----------------------------+                        +----------------------------+
|     POSTGRESQL DATABASE     |                        |   MEDIA PROCESSING WORKER  |
| 24 Core Logical Entities    |                        | Standalone Async Daemon    |
| • Prisma ORM 5.22           |                        | • FFprobe Validation       |
| • Atomic Transactions       |                        | • FFmpeg HLS Multi-bitrate |
| • Argon2id Credentials      |                        | • 1080p, 720p, 480p, 360p  |
| • Row-Level Security (RLS)  |                        | • Keyframe & Poster Extract|
+-----------------------------+                        +----------------------------+
```

---

## 2. Decoupled Application Boundaries

### Application 1: Oldverse TV (`frontend/`)
* **Role:** Public-facing cinema and episodic streaming website.
* **Hosting:** Port 3000 (`http://localhost:3000`).
* **Design Philosophy:** Immersive, distraction-free cinematic dark UI (`#0A0A0B`, `#E50914`).
* **Core Technology:** Next.js 14 App Router, Video.js 10.2 custom video player with HLS quality selector, responsive horizontal slider drawers, Netflix-style splash, and luminous ambient canvas background.
* **Integrity Mandate:** Strictly protected from modifications to preserve existing production behavior.

### Application 2: Oldverse Studio (`oldverse-studio/`)
* **Role:** Dedicated administrative and operational control plane.
* **Hosting:** Port 3001 (`http://localhost:3001`).
* **Design Language:** Netflix Studio / Apple dark administrative theme with charcoal panels (`#121215`), subtle borders (`#222227`), collapsible sidebar navigation, live charts, and real-time status pills.
* **12 Operational Modules:**
  1. Overview Dashboard (KPIs, Active Queue, Activity Audit Trail)
  2. Content Management (Movies, Web Series, Short Films, Documentaries, Specials)
  3. Series & Episode Hierarchy (Seasons, Episode ordering, Skip timestamps)
  4. Media Upload & Transcoding (Chunked uploads, live FFmpeg progress, ABR rendition manifests)
  5. Artwork Manager (High-res posters, 16:9 backdrops, preview modals)
  6. Homepage Curation (Hero billboard management, curated collections)
  7. Genre & Collection Manager (Taxonomy, slugs, active states)
  8. Viewer Management (Search, account suspension, role elevation)
  9. Ratings & Reviews Moderation (Approval queue, spam detection, moderation notes)
  10. Real Analytics (30s+ qualified views, watch hours, completion rates, device breakdown)
  11. Notifications (In-app announcement broadcasting, audience filters)
  12. Legal Policies CMS (10 full compliance policies, markdown editor, versioning)

### Application 3: Shared Backend Services (`backend/`)
* **Role:** Unified API gateway and business logic microservices.
* **Hosting:** Port 4000 (`http://localhost:4000`).
* **Framework:** Fastify 5 with TypeScript.
* **Security Layer:** `@fastify/helmet` CSP, `@fastify/cors` with LAN and tunnel allowlists, `@fastify/cookie` HttpOnly cryptographic session handling, and Argon2id password hashing.

### Application 4: Media Processing System (`worker/`)
* **Role:** Asynchronous background worker for heavy media transcoding.
* **Processing Capabilities:**
  - FFprobe container and stream validation (duration, bitrate, FPS, codecs).
  - FFmpeg multi-bitrate HLS packaging with 4-second TS chunking.
  - Generates multi-variant `master.m3u8` playlists linking 1080p, 720p, 480p, and 360p streams.
  - Extracts poster keyframes at 10%, 30%, 50%, and 75% timestamps for hover previews.
  - Manifest and segment integrity verification before marking jobs `COMPLETED`.
  - Built-in simulation fallback engine ensuring 100% test and dev compatibility.
