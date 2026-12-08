# TheOldverse Productions TV — Complete OTT Ecosystem

A full-stack, self-hosted OTT streaming platform, music streaming hub, enterprise studio CMS, and FFmpeg media processing pipeline built for **TheOldverse Productions**.

---

## Architecture Overview

```
                     ┌──────────────────────────────────────┐
                     │          Cloudflare / Edge           │
                     └──────────────────┬───────────────────┘
                                        │
                  ┌─────────────────────┴─────────────────────┐
                  ▼                                           ▼
  ┌───────────────────────────────┐           ┌───────────────────────────────┐
  │       Oldverse TV (Web)       │           │   Oldverse Studio (Admin)     │
  │    Next.js 14 (App Router)    │           │    Next.js 14 (App Router)    │
  │      frontend/ • :3000        │           │  oldverse-studio/ • :3001     │
  └───────────────┬───────────────┘           └───────────────┬───────────────┘
                  └─────────────────────┬─────────────────────┘
                                        │ /api/v1/* (HttpOnly Cookies + CSRF)
                                        ▼
                  ┌───────────────────────────────────────────┐
                  │       Fastify 5 Backend API Gateway       │
                  │       backend/ • Node.js + TypeScript     │
                  │    Auth • Content • Music • Playback      │
                  │    Admin • Cloudinary Signatures • :4000  │
                  └──────────────┬──────────────┬─────────────┘
                                 │              │
                  ┌──────────────▼───┐    ┌─────▼───────────────────┐
                  │ PostgreSQL /     │    │ Dedicated Media Worker  │
                  │ Supabase +       │    │ worker/ • FFmpeg + HLS  │
                  │ Cloudinary CDN   │    │ Transcoder & Thumbnails │
                  └──────────────────┘    └─────────────────────────┘
```

---

## Repository Structure

```
oldverse-tv/
├── backend/              # Fastify 5 API Gateway (Auth, Catalog, Music, Playback, Studio Admin)
│   ├── prisma/           # Prisma schema & PostgreSQL migrations
│   ├── src/              # TypeScript API routes, services, middleware & config
│   ├── data/             # Seeded catalog & hero slide configuration
│   ├── Dockerfile        # Production multi-stage Docker image
│   └── .env.example      # Backend environment template
├── frontend/             # Oldverse TV Viewer Web App (Next.js 14, HLS.js, Video.js, Music Player)
│   ├── public/assets/    # Brand logos, hero backdrops & posters
│   ├── src/              # App Router pages, streaming components & typed API client
│   ├── Dockerfile        # Production Next.js Docker image
│   ├── vercel.json       # Vercel deployment configuration
│   └── .env.example      # Frontend environment template
├── oldverse-studio/      # Oldverse Studio Admin CMS (Next.js 14)
│   ├── src/              # Content management, media uploads, users, music & telemetry
│   ├── Dockerfile        # Production Studio Docker image
│   ├── vercel.json       # Vercel deployment configuration
│   └── .env.example      # Studio environment template
├── worker/               # Dedicated FFmpeg Transcoder & HLS Packaging Worker
│   ├── src/              # Queue processor, ffprobe, HLS transcoder & thumbnail extractor
│   ├── Dockerfile        # Alpine + FFmpeg worker image
│   └── .env.example      # Worker environment template
├── shared/               # Shared TypeScript interfaces & contracts
├── database/             # Complete Supabase & PostgreSQL SQL schemas + migrations
├── documentation/        # System Architecture, API Spec, Media Runbook & Security Manual
├── docker-compose.yml    # Full-stack Docker Compose deployment
├── render.yaml           # One-click Render Blueprint (API + Viewer Web + Studio CMS)
├── dev-runner.js         # Unified local development runner
└── package.json          # Monorepo scripts
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `>= 20.x`
- **npm** `>= 9.x`
- **PostgreSQL 15+** or **Supabase** (or set `USE_IN_MEMORY_DB=true` for instant local dev)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the `.env.example` templates and fill in your credentials:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp oldverse-studio/.env.example oldverse-studio/.env.local
cp worker/.env.example worker/.env
```

### 3. Generate Prisma Client & Apply Database Schema
```bash
npm run prisma:generate
npm run prisma:migrate
```
For Supabase deployments, run the SQL scripts in [database/supabase_complete_schema.sql](database/supabase_complete_schema.sql) and [database/supabase_music_cloudinary_extension.sql](database/supabase_music_cloudinary_extension.sql) in the Supabase SQL Editor.

### 4. Start All Services
```bash
npm run dev
```
- **Oldverse TV (Viewer Web):** `http://localhost:3000`
- **Oldverse Studio (Admin CMS):** `http://localhost:3001`
- **Backend API Gateway:** `http://localhost:4000` (Health: `http://localhost:4000/health`)

---

## Production Deployment

### Option A: Single-Project Deploy on Vercel Services (`vercel.json`)
This repository is configured at the root with [vercel.json](vercel.json) to deploy all four services in one Vercel project under a single domain:
- `/api/*` → `backend` (Fastify)
- `/studio` & `/studio/*` → `oldverse-studio` (Next.js, `basePath: "/studio"`)
- `/*` → `frontend` (Next.js)
- `worker` (Container runtime) → **internal only**, reachable from `backend` via the `WORKER_URL` service binding

Test all services together locally with bindings injected:
```bash
vercel dev
```
Then deploy from the repo root (`vercel --prod`) or connect the repo in the Vercel Dashboard and set your runtime secrets (`DATABASE_URL`, `SESSION_SECRET`, `SUPABASE_*`, `CLOUDINARY_*`) — do **not** manually set `BACKEND_URL` or `WORKER_URL`, as Vercel injects those automatically via service bindings.

### Option B: One-Click Deploy on Render (`render.yaml`)
1. Open the [Render Dashboard](https://dashboard.render.com/) -> **New** -> **Blueprint**.
2. Connect this repository (`vivekrautela03-lang/oldverse-tv`).
3. Render automatically provisions all three services defined in `render.yaml`:
   - `oldverse-tv-api` (Fastify Backend)
   - `oldverse-tv-web` (Viewer Web App)
   - `oldverse-studio-cms` (Admin CMS)
4. Supply the secret environment variables (`DATABASE_URL`, `SUPABASE_*`, `CLOUDINARY_*`, `WEB_ORIGIN`, `STUDIO_ORIGIN`, `API_ORIGIN`).

### Option B: Vercel (Frontends) + Render / Railway (Backend)
1. **Backend (`backend/`)**: Deploy on Render, Railway, or Fly.io using:
   - **Build Command:** `npm --prefix backend install && npm --prefix backend run prisma:generate && npm --prefix backend run build`
   - **Start Command:** `npm --prefix backend run start`
   - **Health Check:** `/health`
2. **Viewer Web (`frontend/`)**: Import repo in Vercel with **Root Directory** set to `frontend`, and set:
   - `NEXT_PUBLIC_API_URL=https://<your-backend-domain>`
   - `INTERNAL_API_URL=https://<your-backend-domain>`
3. **Studio CMS (`oldverse-studio/`)**: Import repo as a second Vercel project with **Root Directory** set to `oldverse-studio`, and set:
   - `NEXT_PUBLIC_API_URL=https://<your-backend-domain>`
   - `INTERNAL_API_URL=https://<your-backend-domain>`
   - `NEXT_PUBLIC_VIEWER_URL=https://<your-viewer-domain>`
4. Update `WEB_ORIGIN` and `STUDIO_ORIGIN` on the backend to match your deployed Vercel domains.

### Option C: Full-Stack Docker Compose
```bash
cp .env.example .env
# Edit .env with your production credentials & secrets
docker compose up --build -d
```

---

## Testing & Verification

```bash
# Build all services
npm run build:all

# Run backend authentication & security tests
npm run test

# Run media worker tests
npm run test:worker
```

---

## Security Highlights
- **Zero Hardcoded Secrets:** All Supabase, Cloudinary, SMTP, and session keys are loaded strictly from environment variables.
- **Argon2id Password Hashing** & **SHA-256 Hashed Session Tokens** stored server-side.
- **HttpOnly, SameSite=Lax Cookies** + **CSRF Origin Verification** + **Helmet Security Headers** + **Rate Limiting**.
- Detailed operational docs live in [documentation/](documentation/).
