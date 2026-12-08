# THEOLDVERSE PRODUCTIONS — REST API SPECIFICATION
**Version:** 3.0.0 (API Route Base: `/api/v1`)
**Protocol:** HTTPS / TLS 1.3
**Authentication:** HttpOnly Cookie (`otv_session`) or Bearer Token

---

## 1. Authentication Services (`/api/v1/auth`)

### `POST /api/v1/auth/register`
Creates a new viewer account and triggers transactional verification email.
* **Payload:** `{ fullName: string, email: string, password: string }`
* **Response (201):** `{ message: string, user: SafeUser, emailSent: boolean }`

### `POST /api/v1/auth/login`
Authenticates user, verifies Argon2id hash, and issues `otv_session` cookie.
* **Payload:** `{ email: string, password: string }`
* **Response (200):** `{ message: string, user: SafeUser }`

### `GET /api/v1/auth/me`
Retrieves currently authenticated session profile.
* **Response (200):** `{ user: SafeUser }`
* **Response (401):** `{ error: 'UNAUTHORIZED' }`

### `POST /api/v1/auth/logout`
Revokes active session from database and clears `otv_session` cookie.

---

## 2. Viewer Streaming Catalogue (`/api/v1/content`)

### `GET /api/v1/content/catalog`
Supplies hero billboard slides, continue watching rows, trending titles, top 10 rankings, and genre carousels to the public streaming website.
* **Response (200):** `{ heroSlides: HeroSlideItem[], trending: ShowItem[], top10: ShowItem[], originals: ShowItem[], scifi: ShowItem[], thrillers: ShowItem[] }`

### `GET /api/v1/content/titles/:id`
Returns complete show/movie metadata, stream URLs, and episode lists.

---

## 3. Playback State Services (`/api/v1/playback`)

### `GET /api/v1/playback/continue-watching`
Returns resume points and progress percentages for the current user.

### `POST /api/v1/playback/progress`
Saves current playback timestamp and updates watch queue.
* **Payload:** `{ titleId: string, episodeId?: string, currentTime: number, duration: number, progressPercent?: number }`

---

## 4. Oldverse Studio Administration (`/api/v1/studio`)

### `POST /api/v1/studio/login`
Authenticates administrative staff with mandatory `ADMIN`, `OWNER`, or `EDITOR` role enforcement.

### `GET /api/v1/studio/stats`
Returns aggregated KPI cards (movies, series, episodes, viewers, 30s+ qualified views, watch hours, storage, queue).

### `GET /api/v1/studio/content`
Lists all catalog titles with full production metadata and publication status.

### `POST /api/v1/studio/content`
Creates or updates a production title.
* **Payload:** `ShowItem` object.

### `DELETE /api/v1/studio/content/:id`
Deletes a title and cascades related curated items.

### `POST /api/v1/studio/content/:seriesId/episodes`
Appends a new episode to an episodic web series.

### `PUT /api/v1/studio/content/:seriesId/episodes/:episodeId`
Updates episode details, title, runtime, or skip timestamps.

### `DELETE /api/v1/studio/content/:seriesId/episodes/:episodeId`
Removes an episode from a series.

### `POST /api/v1/studio/content/:seriesId/episodes/reorder`
Updates episode numerical sequence in bulk.
* **Payload:** `{ episodeIds: string[] }`

### `GET /api/v1/studio/media/jobs`
Polls active and completed background transcoding jobs.

### `POST /api/v1/studio/media/upload-init`
Initializes a new media upload and enqueues job with `worker/src/queue.ts`.
* **Payload:** `{ contentId: string, fileName: string, fileSizeBytes?: number }`
* **Response (200):** `{ success: true, jobId: string, uploadUrl: string, job: MediaJob }`

### `GET /api/v1/studio/hero-slides`
Fetches billboard carousel slides.

### `PUT /api/v1/studio/hero-slides`
Reorders or updates hero billboard items.

### `GET /api/v1/studio/users`
Lists all registered viewer accounts.

### `PUT /api/v1/studio/users/:id/role`
Updates viewer role (`USER`, `ADMIN`, `EDITOR`, `MODERATOR`).

### `PUT /api/v1/studio/users/:id/status`
Updates viewer account status (`ACTIVE`, `SUSPENDED`).

### `GET /api/v1/studio/reviews`
Retrieves reviews with optional status filter (`ALL`, `PENDING`, `APPROVED`, `FLAGGED`).

### `POST /api/v1/studio/reviews/:id/moderate`
Applies moderation decision (`APPROVE`, `REJECT`, `FLAG`) with moderation reason.

### `GET /api/v1/studio/analytics`
Returns calculated engagement data (qualified views, watch hours, completion rates, device breakdown) with date range query (`today`, `7d`, `30d`, `90d`, `all`).

### `GET /api/v1/studio/notifications`
Lists sent in-app announcements.

### `POST /api/v1/studio/notifications`
Dispatches an in-app announcement to viewers.
* **Payload:** `{ title: string, message: string, targetAudience: 'ALL' | 'ACTIVE' | 'VERIFIED' }`

### `GET /api/v1/studio/legal`
Returns all 10 compliance policies.

### `GET /api/v1/studio/legal/:slug`
Fetches policy markdown and version by slug.

### `PUT /api/v1/studio/legal/:slug`
Updates policy markdown, title, or version.

### `GET /api/v1/studio/telemetry`
Returns server uptime, memory usage, edge node latencies, and media storage allocation.
