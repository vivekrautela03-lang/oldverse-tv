# Oldverse TV — Complete API Security Matrix

All endpoints are served by `backend` (Fastify `5.12.7`) behind Vercel Services `/api/*` rewrite.
- Global protections: Explicit Origin CORS (`SEC-01`), Double-Submit CSRF + Origin enforcement on cookie mutations (`SEC-02`), 1 MB JSON body cap, Helmet security headers, `Cache-Control: no-store, private` on all private route prefixes (`/auth`, `/playback`, `/admin`, `/studio`).

---

## 1. Health & Public Catalog Routes

| Method | Endpoint | Auth | Authorization | Input Validation | Rate Limit | Cache | Sensitive Exposure Risk |
|---|---|---|---|---|---|---|---|
| `GET` | `/health`, `/api/health`, `/api/v1/health` | None | Public | N/A | Edge default | Public | Minimal (`status`, `service`, `timestamp` only) |
| `GET` | `/api/v1/content/catalog` | None | Public | N/A | `180/min` per IP | Default | Published catalog only |
| `GET` | `/api/v1/content/title/:id` | None | Public | Param lookup (generic 404) | `180/min` per IP | Default | Published title only (no raw `:id` reflected) |
| `GET` | `/api/v1/content/movies` | None | Public | N/A | `180/min` per IP | Default | Published movies only |
| `GET` | `/api/v1/content/series` | None | Public | N/A | `180/min` per IP | Default | Published series only |
| `GET` | `/api/v1/content/music` | None | Public | N/A | `180/min` per IP | Default | Published music only |
| `GET` | `/api/v1/content/music/song/:id` | None | Public | Param lookup | `180/min` per IP | Default | Published track only |
| `GET` | `/api/v1/content/music/videos` | None | Public | N/A | `180/min` per IP | Default | Published music videos only |

---

## 2. Authentication & Viewer Account Routes (`/api/v1/auth/*`)

| Method | Endpoint | Auth | Authorization | Input Schema | Rate Limit | Cache | Notes |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/auth/csrf` | None | Public | N/A | Edge | `no-store` | Issues `theoldverse_csrf` cookie |
| `POST` | `/api/v1/auth/register` | None | Public | `RegisterSchema` | `6/hr` IP | `no-store` | Sends hashed 6-digit OTP; enforces strong password |
| `POST` | `/api/v1/auth/login` | None | Public | `LoginSchema` | `10/15m` IP, `5/15m` acct | `no-store` | Sets HttpOnly session + refresh + rotated CSRF cookies |
| `POST` | `/api/v1/auth/verify-otp` | None | Public | `VerifyOtpSchema` | `10/15m` IP, `5/15m` acct | `no-store` | Atomic single-use OTP; blocks auto-login on verified users |
| `POST` | `/api/v1/auth/verify-email` | None | Public | `VerifyEmailSchema` | `10/15m` IP, `5/15m` acct | `no-store` | Verifies link/code/OTP |
| `POST` | `/api/v1/auth/resend-verification` | None | Public | `ResendVerificationSchema` | `5/15m` IP, `3/15m` acct | `no-store` | Only issues OTP for unverified accounts; generic response |
| `POST` | `/api/v1/auth/forgot-password` | None | Public | `ForgotPasswordSchema` | `5/15m` IP | `no-store` | Generic anti-enumeration response |
| `POST` | `/api/v1/auth/reset-password` | None | Public | `ResetPasswordSchema` | `5/15m` IP | `no-store` | Globally revokes all sessions & clears cookies |
| `GET` | `/api/v1/auth/me` | Required | Self (`req.authUser`) | N/A | Auth | `no-store` | Returns `SafeUser` (never hashes/secrets) |
| `POST` | `/api/v1/auth/logout` | Optional | Self | Empty/JSON | CSRF | `no-store` | Signs out Supabase session & clears all cookies |
| `POST` | `/api/v1/auth/logout-all` | Required | Self | Empty/JSON | CSRF | `no-store` | Global sign-out + `sessionRevokedAt` stamp |
| `PATCH` | `/api/v1/auth/profile` | Required | Self (`req.authUser.id`) | `UpdateProfileSchema` | CSRF | `no-store` | Strips unknown keys (blocks `role`/`userId` mass assignment) |
| `POST` | `/api/v1/auth/change-password` | Required | Self | `ChangePasswordSchema` | `5/15m` acct + CSRF | `no-store` | Verifies current password, revokes all prior sessions, rotates cookie |

---

## 3. Playback & Watch History Routes (`/api/v1/playback/*`)

All routes strictly enforce `requireAuth`, per-IP rate limiting (`120/min`), `Cache-Control: no-store`, and tenant scoping via `req.authUser.id` (prevents BOLA/IDOR).

| Method | Endpoint | Auth | Authorization | Input Schema |
|---|---|---|---|---|
| `GET` | `/api/v1/playback/continue-watching` | Required | Self only | N/A |
| `GET` | `/api/v1/playback/history` | Required | Self only | N/A |
| `GET` | `/api/v1/playback/progress/:titleId` | Required | Self only | `:titleId` param |
| `POST` | `/api/v1/playback/progress` | Required | Self only + CSRF | `SaveProgressSchema` (regex `titleId`, bounded duration) |
| `DELETE` | `/api/v1/playback/progress/:titleId` | Required | Self only + CSRF | `:titleId` param |
| `DELETE` | `/api/v1/playback/progress` | Required | Self only + CSRF | N/A |

---

## 4. Admin & Oldverse Studio Routes (`/api/v1/admin/*` and `/api/v1/studio/*`)

Exact-path preHandler requires `requireAuth` + `STUDIO_STAFF_ROLES` on every endpoint except exact `/login` and `/logout`. Every route also carries an explicit `requireRole(...)` guard and CSRF protection on mutations.

| Method | Endpoint | Allowed Roles | Input Schema | Notes |
|---|---|---|---|---|
| `POST` | `/login` | Staff (`OWNER`, `ADMIN`, `EDITOR`, `MODERATOR`) | `AdminLoginSchema` | Stricter `5/15m` IP, `4/15m` acct limit; rejects regular `USER` |
| `POST` | `/logout` | Any | Empty/JSON | Clears cookies & signs out |
| `GET` | `/stats` | `STUDIO_STAFF_ROLES` | N/A | Queries user directory only for `ADMIN_ONLY_ROLES` |
| `GET` | `/content`, `/hero-slides`, `/reviews`, `/notifications`, `/analytics`, `/legal`, `/legal/:slug`, `/music/*` | `STUDIO_STAFF_ROLES` | Query params | Read-only CMS/analytics views |
| `POST`/`DELETE` | `/content`, `/content/:id` | `CONTENT_MANAGER_ROLES` (`OWNER`, `ADMIN`, `EDITOR`) | `UpsertContentSchema` | Audit-logged; safe URL validation |
| `POST`/`PUT`/`DELETE` | `/content/:id/episodes*`, `/series/:id/episodes*` | `CONTENT_MANAGER_ROLES` | `UpsertEpisodeSchema`, `ReorderEpisodesSchema` | Audit-logged |
| `POST`/`PUT` | `/hero-slides` | `CONTENT_MANAGER_ROLES` | Max 10 IDs/slides | Audit-logged |
| `GET`/`POST` | `/media/jobs*`, `/media/upload-init` | `CONTENT_MANAGER_ROLES` | `MediaUploadInitSchema` | Rate limited (`20/15m`); extension/MIME/5 GB check; HMAC to worker |
| `GET`/`POST` | `/cloudinary/status`, `/cloudinary/signature`, `/cloudinary/assets` | `CONTENT_MANAGER_ROLES` | `CloudinarySignatureSchema` | Namespace locked to `oldverse-tv/`; `raw` blocked; rate limited |
| `DELETE` | `/cloudinary/assets/:publicId` | `ADMIN_ONLY_ROLES` (`OWNER`, `ADMIN`) | Must start with `oldverse-tv/` | Traversal blocked; audit-logged |
| `POST`/`DELETE` | `/music/{artists,albums,songs,videos,playlists}*` | `CONTENT_MANAGER_ROLES` | `MusicEntitySchema` | Safe URL & length checks |
| `POST` | `/reviews/:id/moderate` | `STUDIO_STAFF_ROLES` | `ModerateReviewSchema` | Allows `MODERATOR` moderation |
| `POST`/`PUT` | `/notifications`, `/legal/:slug`, `/settings` | `ADMIN_ONLY_ROLES` | `CreateNotificationSchema`, `UpdateLegalPolicySchema`, `UpdateSettingsSchema` | Audit-logged |
| `GET` | `/activity`, `/telemetry`, `/settings`, `/supabase/status` | `ADMIN_ONLY_ROLES` | N/A | Privileged operational telemetry |
| `GET`/`POST`/`PUT`/`PATCH`/`DELETE` | `/users*` | `ADMIN_ONLY_ROLES` | `AdminCreateUserSchema`, `AdminUpdateUserRoleSchema`, `AdminUpdateUserStatusSchema` | Blocks self-demotion/self-delete AND blocks non-`OWNER` modifying/deleting an `OWNER` |
| `GET`/`POST` | `/supabase/schema-sql`, `/supabase/provision-storage` | `OWNER_ONLY_ROLES` (`OWNER`) | N/A | Highest privilege tier only |

---

## 5. Internal Media Worker Routes (`worker`, internal-only via `WORKER_URL`)

| Method | Endpoint | Auth | Input Validation | Notes |
|---|---|---|---|---|
| `GET` | `/health` | None | N/A | Minimal liveness payload (no job count leak) |
| `GET` | `/jobs` | HMAC-SHA256 (`X-Worker-Signature` + `X-Worker-Timestamp`) | ±5 min replay window | Service-to-service only |
| `GET` | `/jobs/:jobId` | HMAC-SHA256 | Regex `jobId` | Service-to-service only |
| `POST` | `/jobs` | HMAC-SHA256 | `assertSafeContentId` + `resolveSafeInputPath` + 64 KB JSON cap | Strict `INPUT_DIR` containment; blocks `..`, SSRF schemes, non-media files |
