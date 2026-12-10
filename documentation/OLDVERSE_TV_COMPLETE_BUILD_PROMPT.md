# OLDVERSE TV (TheOldverse Productions OTT) — Complete Master Build Prompt & Technical Blueprint

> **How to use this document:** Copy and paste the full specification below into an AI coding assistant or hand it to an engineering team to recreate the **exact** production-hardened Oldverse TV OTT platform, Oldverse Studio CMS, Fastify API backend, FFmpeg media worker, Supabase database/RLS architecture, and Vercel Services deployment from scratch.

---

## MASTER PROMPT

Build **Oldverse TV (TheOldverse Productions OTT)** — a complete, production-hardened, multi-service Over-The-Top (OTT) streaming platform, administrative CMS (**Oldverse Studio**), Fastify REST API backend, and internal FFmpeg HLS media processing worker, arranged as a single monorepo deployable on **Vercel Services** under one unified domain.

Do **not** include payment gateways, billing screens, or subscription plans — Oldverse TV streams 100% free with authenticated viewer accounts.

---

## 1. Monorepo Architecture & Vercel Services Topology

Create a 4-service monorepo with a root `package.json` and root `vercel.json`:

```text
oldverse-tv/
├── vercel.json                      # Vercel Services orchestration + rewrites + internal bindings
├── package.json                     # Root workspace orchestration scripts
├── .gitignore                       # Ignores node_modules, dist, .next, .env*, uploads/*
├── .env.example                     # Root env template (never commit real secrets)
├── backend/                         # Fastify 5 + TypeScript + Prisma + Supabase + Cloudinary + Brevo
├── frontend/                        # Next.js 14 App Router (Viewer OTT App + /admin workspace)
├── oldverse-studio/                 # Next.js 14 App Router (Standalone Studio CMS at basePath /studio)
├── worker/                          # Internal Node.js HTTP + FFmpeg/FFprobe HLS Transcoding Worker
├── database/migrations/             # Supabase SQL schema + RLS/Storage hardening migrations
└── documentation/                   # Architecture, API, Media Pipeline, Deployment & Security docs
```

### Root `vercel.json` (Vercel Services Configuration)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "services": {
    "backend": {
      "root": "backend",
      "runtime": "container",
      "bindings": [
        { "type": "service", "service": "worker", "format": "url", "env": "WORKER_URL" }
      ]
    },
    "frontend": {
      "root": "frontend",
      "framework": "nextjs",
      "bindings": [
        { "type": "service", "service": "backend", "format": "url", "env": "BACKEND_URL" }
      ]
    },
    "oldverse-studio": {
      "root": "oldverse-studio",
      "framework": "nextjs",
      "bindings": [
        { "type": "service", "service": "backend", "format": "url", "env": "BACKEND_URL" }
      ]
    },
    "worker": {
      "root": "worker",
      "runtime": "container"
    }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "backend" } },
    { "source": "/studio", "destination": { "service": "oldverse-studio" } },
    { "source": "/studio/(.*)", "destination": { "service": "oldverse-studio" } },
    { "source": "/(.*)", "destination": { "service": "frontend" } }
  ]
}
```

- `worker` has **no** public rewrite — it is strictly internal and reachable only by `backend` via the injected `WORKER_URL` binding + HMAC-SHA256 authentication.
- `frontend` and `oldverse-studio` call `/api/v1/*` on the same origin in the browser (using `credentials: 'include'`) and resolve `process.env.BACKEND_URL` on the server side.

---

## 2. Exact Technology Stack & Dependencies

### Backend (`backend/package.json`)
- **Runtime:** Node.js `>=20.0.0`, TypeScript (ESM `"type": "module"`), `tsx` for dev
- **Web Framework & Security:** `fastify@^5.12.7`, `@fastify/cookie@^11.1.3`, `@fastify/cors@^11.3.1`, `@fastify/helmet@^13.2.0`, `@fastify/rate-limit@^11.2.1`
- **Validation & Crypto:** `zod@^4.6.7`, `@node-rs/argon2@^2.2.2` (Argon2id), Node `node:crypto`
- **Database & Auth:** `@supabase/supabase-js@^2.119.2`, `@prisma/client@5.22.0`, `prisma@5.22.0`
- **Media & Email:** `cloudinary@^2.11.0`, `nodemailer@^10.1.4` (patched), native `fetch` for Brevo Transactional Email REST API (`https://api.brevo.com/v3/smtp/email`)
- **Testing:** `vitest@^5.0.5`

### Viewer Frontend (`frontend/package.json`)
- **Framework:** Next.js `14.2.x` (App Router, `reactStrictMode: true`, `poweredByHeader: false`), React `18.3.1`, TypeScript `5.7.2`
- **Video Streaming:** `hls.js@^1.7.4`, `video.js@^10.2.0`
- **Styling:** Custom CSS design system (`globals.css`, `mobile-prime-ott.css`, `PrimeVideoPlayer.css`, `AccountHub.css`, `CategoryScreenView.css`, `AllSeriesExplorer.css`, `MusicComingSoon.css`, `admin.css`)

### Oldverse Studio CMS (`oldverse-studio/package.json`)
- **Framework:** Next.js `14.2.x` (`basePath: '/studio'`, `poweredByHeader: false`), React `18.3.1`, TypeScript `5.7.2`

### Media Processing Worker (`worker/package.json`)
- **Runtime:** Node.js `>=20.0.0` built-in `node:http`, `node:crypto`, `child_process` (`spawn` / `execFile` with `shell: false`), TypeScript, `vitest`
- **System Binaries:** `ffmpeg` and `ffprobe` (Docker container runtime)

---

## 3. Visual Design System, Branding & Asset Inventory

### Dual-Mode Brand Aesthetic
1. **Authentication Portal (`/`):** High-contrast minimalist editorial aesthetic — cinematic monochrome auth backdrop (`/assets/auth-backdrop.jpg`) behind a clean crisp white/frosted authentication card (`#FFFFFF`, `#000000` solid buttons, `#DC2626` validation accents, live password-strength meter).
2. **OTT Streaming Experience (`/home`, Player, Modals, Studio):** Deep cinematic dark palette (`#08080A` / `#09090C` background, `#111115`–`#141418` cards, `#E50914` Oldverse Crimson accent, `#FFFFFF` primary text, `#A1A1AA` secondary metadata, glassmorphic dark borders `rgba(255,255,255,0.08)`).
3. **Typography (Google Fonts loaded in `frontend/src/app/layout.tsx`):**
   - UI Sans: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
   - Cinematic Display Serif: `'Playfair Display', 'Cinzel', Georgia, serif`

### Static Public Assets (`frontend/public/assets/`)
- Logos: `theoldverse-brand-logo-white-hd.png`, `theoldverse-brand-logo-white.png`, `tov-monogram-white.png`, `theoldverse-logo-black.png`
- Auth & Hero Backdrops: `auth-backdrop.jpg`, `ajnabee-hero-backdrop.jpg`, `ajnabee-vertical-poster.jpg`, `kirdar-aur-katha-backdrop.jpg`, `nishaan-hero-backdrop.jpg`
- Music TV Mascot: `music-tv-mascot.jpg` (3D character wearing TOV headphones holding a "TOV COMING SOON" clapperboard)

---

## 4. Viewer Application (`frontend/`) — Complete Feature & UX Specification

### 4.1 Routes & Pages
| Route | Purpose |
|---|---|
| `/` | Auth Landing Page (Login / Sign Up tabs, Password Strength Meter, 6-Digit OTP Verification Panel, Forgot Password Modal, automatic interception of Supabase email callback hashes/queries redirecting to `/verify-email` or `/reset-password`). |
| `/home` | Main OTT Streaming Hub (protected — redirects unauthenticated users to `/`). |
| `/account` | Dedicated Account & Profile Settings page. |
| `/verify-email` | Handles Supabase confirmation links, PKCE codes, `token_hash`, and 6-digit OTP completion. |
| `/auth/callback` | Redirects Supabase recovery/signup callbacks cleanly to `/reset-password` or `/verify-email`. |
| `/reset-password` | Completes Supabase password recovery & revokes all prior sessions. |
| `/legal/[[...slug]]` | Full Legal & Policy Centre with sidebar search, 10 versioned legal policies (`privacy`, `terms`, `cookies`, `dmca`, `child-safety`, `moderation`, `community`, `creator-agreement`, `telemetry`, etc.), Copy Link, Print, and interactive `CookiePreferencesModal`. |
| `/admin` | **Stealth Admin Command Portal** — renders a blank dark screen while checking auth and a plain **404 — Page Not Found** for every user except the signed-in sole admin email. |

### 4.2 Authentication & 6-Digit Email OTP Experience
- **Sign Up (`SignupForm.tsx` + `OtpVerificationPanel.tsx`):**
  - Full Name, Email, Create Password (with live 4-rule checklist: 8+ chars, uppercase & lowercase, 1+ digit, 1+ special char, strength bar), Confirm Password.
  - On registration, backend creates the real Supabase Auth user + mirrors profile to `public.users`, generates a cryptographically random 6-digit OTP (`crypto.randomInt(100000, 1000000)`), stores ONLY its SHA-256 hash in `public.email_verification_tokens` (15-min expiry), and delivers a branded HTML email via **Brevo API** (or SMTP fallback).
  - UI confirmation banner shows **only** that the verification email & 6-digit OTP were sent to the user's email address (never exposing internal database messages like "Account created & saved in database").
  - **6-digit segmented OTP input** with paste support, auto-advance, resend cooldown button, and automatic sign-in upon first-time signup verification.
- **Session Handling (`AuthContext.tsx`):**
  - Strictly backed by `HttpOnly`, `SameSite=Lax`, `Secure` (in prod) session and refresh cookies (`theoldverse_session`, `theoldverse_refresh`) — **never** stores auth tokens or auth booleans in `localStorage`.
  - Automatically attaches double-submit `X-CSRF-Token` header on every `POST`, `PUT`, `PATCH`, `DELETE` request in `frontend/src/lib/api.ts`.

### 4.3 Prime Video–Style OTT Home & Mobile Layout (`/home` + `mobile-prime-ott.css`)
- **Header & Navigation:**
  - **Mobile Top Bar:** Brand logo cleanly on the left (no "Menu" drawer button, no Notification bell icon), Search icon toggle, and User Profile Avatar chip on the right.
  - **Desktop Navbar:** Logo left, navigation tabs (`Home`, `Movies`, `Series`, `Originals`, `Music TV`, `My List (N)`), plus **Studio** link rendered **ONLY** when signed in as the sole admin email (`ADMIN`/`OWNER`). Right cluster: Search bar and Profile Avatar dropdown.
  - **Mobile Bottom Tab Bar:** Quick switches for `Home`, `Movies`, `Series`, `Originals`, `Music TV`, `My List` — every tab opens a dedicated Prime Video–style full screen view.
- **Hero Spotlight Carousel:**
  - Cycles through all flagship Oldverse Originals (*AJNABEE*, *KIRDAR AUR KHAT*, *NISHAAN*) with cinematic widescreen artwork, kicker, Playfair Display title, badges (`4K ULTRA HD`, genre tags), synopsis, primary **Play**, **More Info**, **+ My List** toggle, and slide indicator dots.
- **Content Rows (`RowSlider.tsx` & `ShowHoverPreview.tsx`):**
  - Horizontal carousels for Continue Watching (synced with backend playback progress), Trending Now, Top 10 (with large editorial rank numerals), Oldverse Originals, Drama/Romance, and Thrillers.
- **Dedicated Category Screens (`CategoryScreenView.tsx`):**
  - Clicking **Movies**, **Series**, **Originals**, or **My List** opens a full Prime Video–style screen with hero header, genre filter pills, responsive card grid, and "In Production at Oldverse Studios" coming-soon cards.
- **Deduplicated Series Catalog Explorer (`AllSeriesExplorer.tsx`):**
  - Full-screen searchable & sortable catalog (`Highest Match`, `Title A-Z`, `Newest`) matching the dark Prime UI, strictly deduplicated by series ID, with clean high-contrast badges and genre filter pills.
- **Music TV Coming Soon Screen (`SpotifyMusicView.tsx` + `MusicComingSoon.css`):**
  - Features the custom TOV headphone mascot artwork (`/assets/music-tv-mascot.jpg`), "OLDVERSE MUSIC TV — Launching Soon" editorial headline, ambient glow, and a single interactive **Notify Me** toggle button (persisted cleanly).
- **Series Detail View (`SeriesDetailView.tsx`):**
  - Rich title detail modal/screen with cast/crew, maturity badge, match score, Share button (`ShareModal.tsx`), My List button, and full Season/Episode selector list with duration and thumbnails.

### 4.4 Prime Video–Style Fullscreen Cinema Video Player (`OTVVideoPlayer.tsx` + `PrimeVideoPlayer.css`)
- Supports both **MP4** and **Adaptive Bitrate HLS (`.m3u8`)** via `hls.js` / native Safari HLS.
- **Auto-Fullscreen & Mobile Landscape Rotation:** Pressing Play automatically opens the player in complete fullscreen mode (`requestFullscreen` / `webkitEnterFullscreen`) and locks screen orientation to `landscape` on mobile devices when supported (`screen.orientation.lock('landscape')`), unlocking cleanly on exit.
- **One-Step-Back Mobile History Stack:** Pushes a lightweight `window.history.pushState` entry when opening modals, detail views, category screens, or the video player so pressing the mobile hardware/gesture Back button exits **one step back** (e.g., Player -> Series Detail -> Home) instead of exiting the web app.
- **Full OTT Player Controls:** Auto-hiding translucent HUD, center Play/Pause + `-10s` / `+10s` skip buttons, scrubbable timeline with buffered bar & timecode, Skip Intro / Next Episode button, Volume slider + mute, Playback Speed (`0.5x`–`2x`), Quality selector (`Auto`, `4K`, `1080p`, `720p`, `Data Saver`), Subtitles & Audio track menus, Keyboard shortcuts (`Space`/`K`, `F`, `M`, `←`/`→`, `↑`/`↓`, `Esc`), and periodic playback progress heartbeats to `POST /api/v1/playback/progress`.

### 4.5 Account & Profile Center (`AccountModal.tsx` + `AccountHub.css` + `/account`)
- **Zero payment/billing/membership plan UI.**
- **Human-Figure OTT Avatars:** Clean SVG human-silhouette/character avatars in multiple curated color themes (no random emojis).
- **Clear, Easy-to-Understand Tabs:**
  1. **Profiles & Identity:** Manage up to 5 household viewer profiles (Name, Human-figure Avatar, Kids Mode toggle, Maturity Rating `ALL` / `U/A 7+` / `U/A 13+` / `U/A 16+` / `A 18+`, Language `EN`/`HI`), edit Full Name, `@handle`, and Bio.
  2. **Playback & Language:** Default streaming quality, audio language, subtitle language & size, Autoplay Next Episode, Autoplay Previews, Skip Intro toggles.
  3. **Watch History & My List:** View and remove individual items or clear entire watch history; manage My List titles.
  4. **Security & Sessions:** Change Password (verifies current password, revokes all other devices, rotates session cookie) and **Sign Out All Devices** (`POST /api/v1/auth/logout-all`).

---

## 5. Seeded Canonical Oldverse Catalog (`backend/src/services/content.service.ts`)

Include authentic Oldverse Original titles (hosted on Cloudinary CDN):
1. **`ajnabee-series` — AJNABEE** (`U/A 13+`, 99% Match, Romance / Slice of Life / College Drama, Season 1 with 3 episodes: *The Bus Stop Rendezvous*, *Stolen Glances & Library Notes*, *The Monsoon Confession*)
2. **`kirdar-aur-khat` — KIRDAR AUR KHAT** (`U/A 16+`, 98% Match, Drama / Mystery Noir / Theatrical, Season 1)
3. **`nishaan-series` — NISHAAN** (`U/A 16+`, 97% Match, Thriller / Crime / Drama, Season 1)

---

## 6. Oldverse Studio CMS & Stealth Sole-Admin Portal (`/admin` & `/studio`)

- **Stealth Visibility Rule:**
  - Every admin navigation link in `frontend` is hidden unless `user.email === ADMIN_ALLOWED_EMAIL` and `role` is `ADMIN` or `OWNER`.
  - Both `/admin` (`frontend/src/app/admin/page.tsx`) and `/studio` (`oldverse-studio/src/app/page.tsx`) render **no public login screen** and **no admin branding** — unauthorized or unauthenticated visitors receive a plain **`404 — This page could not be found`** page (`robots: noindex, nofollow`).
  - Only when the sole authorized admin is signed in via the standard Oldverse TV login does clicking **Studio** or visiting `/admin` or `/studio` open the full administrative workspace.
- **Full CMS Capabilities:**
  - **Dashboard Overview:** Live catalog counts, active users, storage/queue telemetry, recent audit logs.
  - **Content & Episode Manager:** Create/Edit/Delete movies & series, add/edit/delete/reorder episodes, direct browser-to-Cloudinary signed uploads with XHR progress bars, inline video preview player.
  - **Hero Spotlight Curation:** Toggle & reorder up to 5 spotlight titles on the homepage carousel.
  - **Media Transcoding Queue:** Initialize uploads & monitor live FFmpeg ABR HLS job progress from `worker`.
  - **Viewer Account Management:** List Supabase users, create users, suspend/activate accounts, revoke all sessions immediately, delete accounts (with server-side protection preventing self-demotion/self-deletion and blocking non-allowlisted admin promotions).
  - **Cloudinary Media Library:** Browse images/videos in `oldverse-tv/`, upload directly, delete scoped assets.
  - **Unified Music CMS:** Manage Artists, Albums, Songs, Music Videos, and Playlists.
  - **Reviews Moderation, Announcements, Analytics (today/7d/30d/90d/all), Legal Policies CMS, System Settings, and Supabase Health Status.**

---

## 7. Backend API Specification (`backend/src/`)

Fastify 5 server with Zod validation, Helmet, CORS, Double-Submit CSRF, Cookie Parser, 1 MB JSON body cap, and `Cache-Control: no-store, no-cache, must-revalidate, private` on all private prefixes (`/auth`, `/playback`, `/admin`, `/studio`):

- **Health:** `GET /health`, `GET /api/health`, `GET /api/v1/health`
- **Auth (`/api/v1/auth/*`):**
  - `GET /csrf` (issues `theoldverse_csrf` cookie)
  - `POST /register`, `POST /login`, `POST /verify-otp`, `POST /verify-email`, `POST /resend-verification`
  - `POST /forgot-password`, `POST /reset-password`
  - `GET /me`, `PATCH /profile`, `POST /change-password`, `POST /logout`, `POST /logout-all`
- **Public Catalog (`/api/v1/content/*`):**
  - `GET /catalog`, `GET /title/:id`, `GET /movies`, `GET /series`, `GET /music`, `GET /music/song/:id`, `GET /music/videos`
- **Playback (`/api/v1/playback/*` — `requireAuth` + strict user isolation):**
  - `GET /continue-watching`, `GET /history`, `GET /progress/:titleId`, `POST /progress`, `DELETE /progress/:titleId`, `DELETE /progress`
- **Admin & Studio (`/api/v1/admin/*` and `/api/v1/studio/*` — sole-admin allowlist + explicit per-route `requireRole`):**
  - `POST /login`, `POST /logout`, `GET /stats`
  - `GET|POST /content`, `DELETE /content/:id`
  - `POST /content/:seriesId/episodes`, `PUT|DELETE /content/:seriesId/episodes/:episodeId`, `POST /content/:seriesId/episodes/reorder` (plus `/series/:seriesId/...` aliases)
  - `GET /media/jobs`, `GET /media/jobs/:jobId`, `POST /media/upload-init`
  - `GET|POST|PUT /hero-slides`
  - `GET|POST /users`, `PUT|PATCH /users/:id/role`, `PUT|PATCH /users/:id/status`, `POST /users/:id/revoke-sessions`, `DELETE /users/:id`
  - `GET /reviews`, `POST /reviews/:id/moderate`
  - `GET|POST /notifications`, `GET /analytics`, `GET /legal`, `GET|PUT /legal/:slug`
  - `GET /activity`, `GET /telemetry`, `GET|PUT|POST /settings`
  - `GET /supabase/status`, `POST /supabase/provision-storage`, `GET /supabase/schema-sql`
  - `GET /cloudinary/status`, `POST /cloudinary/signature`, `GET /cloudinary/assets`, `DELETE /cloudinary/assets/:publicId`
  - `GET|POST|DELETE /music/{artists,albums,songs,videos,playlists}`

---

## 8. Internal Media Processing Worker (`worker/src/`)

- **HTTP API (Internal-Only via `WORKER_URL`):** `GET /health` (minimal liveness only), `GET /jobs`, `GET /jobs/:jobId`, `POST /jobs`.
- **Pipeline:**
  1. `ffprobe.ts`: Inspects duration, resolution, codecs, FPS, audio presence with `-protocol_whitelist file` and 30s timeout (fails closed on corrupted/invalid files).
  2. `transcoder.ts`: Transcodes ABR HLS rendition ladder (`1080p @ 4500k`, `720p @ 2500k`, `480p @ 1200k`, `360p @ 650k` — never upscaling above source), writes `master.m3u8` + `index.m3u8` + `seg_%04d.ts` with `-protocol_whitelist file`, `shell: false`, and 10-min kill timeout.
  3. `thumbnails.ts`: Extracts poster (`1280x720`) + 4 preview keyframes (`10%`, `30%`, `50%`, `75%`) with 60s timeout.
  4. `validator.ts`: Verifies `master.m3u8` and rendition playlist integrity.
  5. `queue.ts`: Concurrent job queue (`MAX_CONCURRENT_JOBS`) emitting lifecycle events.
  6. `security.ts`: HMAC-SHA256 service-to-service auth (`X-Worker-Signature` + `X-Worker-Timestamp` with ±5 min replay window), strict `contentId` regex (`^[a-zA-Z0-9_-]{1,64}$`), directory containment inside `INPUT_DIR`/`OUTPUT_DIR`/`THUMBNAILS_DIR`, SSRF URL scheme blocking, allowed media extensions only, 64 KB JSON body cap, and 5 GB max media size.

---

## 9. Supabase Database Schema, Storage & RLS Architecture

### 22 PostgreSQL Tables (`public` schema — RLS enabled on 100% of tables)
- **Identity & Security (Service-role only, zero `anon` grants):** `users` (authenticated `SELECT` own row only), `sessions`, `email_verification_tokens`, `password_reset_tokens`, `activity_logs`, `system_settings`
- **Viewer State:** `playback_progress` (`authenticated` CRUD own rows only: `auth.uid()::text = "userId"`)
- **Public Catalog (Read-only `SELECT` for `anon, authenticated`; writes `service_role` only):** `content_items` (`status = 'PUBLISHED'`), `episodes` (`status = 'PUBLISHED'`), `hero_slides` (`"isActive" = true`), `curated_rows` (`"isActive" = true`), `legal_policies`, `notifications` (`"isActive" = true`), `reviews` (`status = 'APPROVED'`), `artists`, `music_albums` (`is_published = true`), `music_videos` (`is_published = true`), `songs` (`is_published = true`), `playlists` (`is_public = true`), `playlist_tracks`
- **Media Pipeline (`service_role` only):** `media_assets`, `transcode_jobs`

### 3 Supabase Storage Buckets
1. `media-artwork` (`public: true`, max 10 MB, MIME allowlist: `image/jpeg`, `image/png`, `image/webp`, `image/avif`)
2. `media-originals` (`public: false` — private, MIME allowlist: `video/mp4`, `video/quicktime`, `video/webm`, `video/x-matroska`, `audio/mpeg`, `audio/wav`, `audio/mp4`)
3. `media-transcoded` (`public: true`, MIME allowlist: `application/vnd.apple.mpegurl`, `application/x-mpegurl`, `video/mp2t`, `video/mp4`, `video/webm`)

### Hardening Rules
- Revoke `EXECUTE` on any `SECURITY DEFINER` helper functions (e.g., `public.rls_auto_enable()`) from `PUBLIC`, `anon`, and `authenticated`.
- Revoke all `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `TRIGGER`, `REFERENCES` table grants from `anon`/`authenticated` except explicit least-privilege grants (`playback_progress`).
- Enable Supabase Auth Leaked Password Protection (HaveIBeenPwned).
- Never reference `SUPABASE_SERVICE_ROLE_KEY` in `frontend/` or `oldverse-studio/`.

---

## 10. Production Security Requirements (Non-Negotiable)

1. **`SEC-01` Strict Explicit CORS Allowlist:** In production, allow ONLY verified HTTPS production origins (`WEB_ORIGIN`, `STUDIO_ORIGIN`, `CORS_ORIGINS`). Never allow wildcard `*.vercel.app`, tunnels, localhost, or private LAN IPs with credentials; fail closed on malformed origins.
2. **`SEC-02` Double-Submit CSRF + Origin Enforcement:** Validate `Origin`/`Referer` on all state-changing requests (reject missing Origin on cookie-authenticated mutations) AND verify `theoldverse_csrf` cookie equals `X-CSRF-Token` header via `crypto.timingSafeEqual`. Rotate CSRF token on login/refresh/logout.
3. **`SEC-03` Secret Management:** Zero hardcoded production fallbacks. Fail fast at startup if `SESSION_SECRET` is missing, `< 32` chars, low entropy (`< 10` unique chars), or a known default. Force `ENABLE_DEV_EMAIL_ADAPTER=false` and `REQUIRE_EMAIL_VERIFICATION=true` in production.
4. **`SEC-04` Media Worker Hardening:** HMAC-SHA256 + timestamp auth between `backend` and `worker`, strict path containment, SSRF blocking, `-protocol_whitelist file`, timeouts, and size caps.
5. **`SEC-05` Auth & Anti-ATO OTP Protection:** `resend-verification` must NEVER issue an OTP or magiclink for already-verified accounts (return generic anti-enumeration message); rate-limit `/verify-otp` per IP and per account; consume 6-digit OTPs via atomic conditional `UPDATE ... WHERE usedAt IS NULL AND expiresAt > now RETURNING`; revoke all prior sessions & rotate cookie on `changePassword()`.
6. **`SEC-06` Distributed Rate Limiting:** Pluggable Upstash Redis REST adapter with fail-safe local sliding-window fallback, hop-bounded `trustProxy` (`TrustProxyFunction`) preferring `x-vercel-forwarded-for`, `Retry-After` headers on all `429` responses, and dedicated buckets for login, admin login, register, OTP verify, OTP resend, password recovery/change, playback, uploads, and public catalog.
7. **Admin RBAC & Validation:** Exact-path auth exclusions (only `/login`, `/logout`), sole-admin email allowlist (`ADMIN_ALLOWED_EMAILS`), explicit per-route `requireRole(...)`, `OWNER` protection, strict Zod schemas on every admin mutation, Cloudinary uploads/deletions locked to `oldverse-tv/` (no `raw`), sanitized 500 errors.
8. **HTTP Security Headers (Next.js `frontend` & `oldverse-studio`, including `basePath: false` rules for `/studio`):**
   - `Content-Security-Policy` (no `unsafe-eval`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `upgrade-insecure-requests`, explicit Cloudinary/Supabase/Mux/Google Fonts allowlists)
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()`
   - `Cross-Origin-Opener-Policy: same-origin`
   - `Cache-Control: no-store, no-cache, must-revalidate, private` on `/admin`, `/studio`, and `/api/v1/{auth,playback,admin,studio}/*`.

---

## 11. Environment Variables Reference (Names Only — Never Commit Real Values)

| Variable | Services | Target / Visibility | Description |
|---|---|---|---|
| `NODE_ENV` | `backend`, `worker` | `production` | Runtime mode |
| `WEB_ORIGIN` | `backend` | `production` | Public viewer origin (`https://your-domain.vercel.app`) |
| `STUDIO_ORIGIN` | `backend` | `production` | Public studio origin (`https://your-domain.vercel.app`) |
| `API_ORIGIN` | `backend` | `production` | Public API origin |
| `CORS_ORIGINS` | `backend` | `production` | Optional comma-separated additional HTTPS origins |
| `SESSION_SECRET` | `backend` | `sensitive` (64-char hex) | Cryptographic cookie signing secret (unique per environment) |
| `WORKER_AUTH_SECRET` | `backend`, `worker` | `sensitive` (64-char hex) | Shared HMAC-SHA256 secret for backend <-> worker auth |
| `ADMIN_ALLOWED_EMAILS` | `backend` | `plain` | Sole authorized admin email allowlist |
| `TRUST_PROXY` / `TRUST_PROXY_HOPS` | `backend` | `plain` (`true` / `1`) | Bounded reverse proxy hop trust |
| `ENABLE_DEV_EMAIL_ADAPTER` | `backend` | `plain` (`false` in prod) | Disables terminal OTP fallback in prod |
| `REQUIRE_EMAIL_VERIFICATION` | `backend` | `plain` (`true` in prod) | Requires confirmed email before protected operations |
| `SUPABASE_URL` | `backend` | `plain` | Supabase project URL |
| `SUPABASE_ANON_KEY` | `backend` | `sensitive` | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | `backend` | `sensitive` | Server-side Supabase service role key (NEVER expose to browser) |
| `BREVO_API_KEY` | `backend` | `sensitive` | Brevo Transactional Email API key |
| `BREVO_SENDER_EMAIL` / `BREVO_SENDER_NAME` | `backend` | `plain` | Verified Brevo sender identity |
| `CLOUDINARY_CLOUD_NAME` | `backend` | `plain` | Cloudinary cloud name |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | `frontend`, `oldverse-studio` | `plain` | Non-secret Cloudinary cloud name for display/URLs |
| `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_URL` | `backend` | `sensitive` | Server-side Cloudinary credentials for upload signing & asset management |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | `backend` | `sensitive` (optional) | Distributed multi-replica rate-limit store |
| `WORKER_URL` / `BACKEND_URL` | Auto-injected | Vercel Service Bindings | Injected automatically by Vercel Services (`vercel.json`) — do not set manually |

---

## 12. Automated Security & Build Verification Requirements

Before deploying any release, require:
1. **All 4 builds passing cleanly:** `backend` (`tsc`), `worker` (`tsc`), `frontend` (`next build`), `oldverse-studio` (`next build`).
2. **Automated Security Test Suite (`backend/tests/security.test.ts` + `worker/tests/worker.test.ts`) covering at minimum 20 security assertions:**
   - Unauthorized/regular user & non-allowlisted email rejected on admin APIs (including `/public/` bypass attempts)
   - Strict tenant isolation on playback history & watchlist (BOLA/IDOR & mass-assignment tests)
   - Anonymous upload signature & media job rejection
   - Expired & reused OTP rejection (atomic single-use)
   - Expired/revoked session rejection + cookie clearing
   - Missing Origin & mismatched CSRF token rejection (`403`)
   - Untrusted origin rejection (`*.vercel.app`, tunnels, localhost in prod, malformed URLs)
   - Unauthenticated / forged / expired media worker request rejection (`401`)
   - Arbitrary filesystem path, `..` traversal, and SSRF scheme rejection on worker (`400`)
   - Invalid media extension/MIME and oversized upload (`> 5 GB`) rejection (`400`)
   - Brute-force login & OTP abuse rate limiting (`429` + `Retry-After`) + blocked OTP issuance for verified accounts
   - Self-promotion & `ADMIN`-modifying-`OWNER` blocked (`403`)
   - `Cache-Control: no-store, ... private` verified on private API routes
   - Missing/weak/legacy-fallback production `SESSION_SECRET` prevents startup
   - Malicious input (`javascript:` URL, Cloudinary namespace escape, `<script>` handle) rejected
   - Unauthenticated playback requests rejected (`401`)
   - Worker pipeline regression (HLS ABR manifest generation, thumbnails, manifest validation, queue completion)
3. **Post-Deployment Live Checks:** Verify `HEAD /`, `HEAD /admin`, `HEAD /studio` security headers & `no-store`, `GET /api/health`, CORS trusted vs. untrusted origin behavior, `GET /api/v1/auth/csrf`, and `403` rejection on non-admin emails.
