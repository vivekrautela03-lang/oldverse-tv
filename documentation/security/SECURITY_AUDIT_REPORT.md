# Oldverse TV — Comprehensive Application Security Audit Report

**Audit Date:** 2026-12-09
**Target Application:** Oldverse TV (OTV) & Oldverse Studio CMS
**Repository:** `https://github.com/vivekrautela03-lang/oldverse-tv`
**Production URL:** `https://oldverse-tv.vercel.app`
**Baseline Commit (`main`):** `dc9b4b1dea48221bb1172f04b229220c60299032`
**Remediation Branch:** `security/remediation-hardening`
**Supabase Project ID:** `obpkkxvzvxhdxsibdwyb` (region: `ap-northeast-1`)
**Vercel Project ID:** `prj_WbzIOG4IVJ05qgRHsRqVDjxP9ocF`

---

## 1. Executive Summary

A full-stack defensive security audit was conducted across all four Oldverse TV services (`frontend`, `oldverse-studio`, `backend`, `worker`), live Supabase Postgres/Storage/Auth configuration, Vercel deployment settings, HTTP headers, package lockfiles, and all 23 commits of Git history.

### Headline Outcomes
- **25 security findings** were identified and verified directly in source code, live Supabase metadata, live HTTP headers, and dependency manifests (6 Critical, 8 High, 8 Medium, 3 Low/Info).
- **19 application-layer vulnerabilities** (including all code-level Critical and High issues: wildcard CORS, bypassable CSRF, hardcoded production `SESSION_SECRET`, unauthenticated media worker with path traversal/SSRF, the Critical OTP Account Takeover chain, Admin `/public/` auth bypass, `OWNER` modification gap, missing Zod schemas, missing frontend CSP/security headers, and `backend` npm advisories) were remediated on `security/remediation-hardening` and verified by **21 passing automated security & worker tests** plus full production builds.
- **Admin Panel Access Fix:** Promoted verified platform owner account `vivekrautela03@gmail.com` to `OWNER` in Supabase `auth.users.raw_app_meta_data` and `public.users`, resolving the lockout on `/admin` and `/studio`, and synchronized `MODERATOR` role UI guards in `frontend/src/app/admin/page.tsx`.
- **Remaining Pre-Production Gates (require explicit user approval before modifying live infrastructure):**
  1. Deploy `security/remediation-hardening` to Vercel and configure `WORKER_AUTH_SECRET` (+ optional `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
  2. Separate Vercel secrets across `production`, `preview`, and `development` environments (`INF-01`).
  3. Review and apply `database/migrations/20261209_security_rls_hardening.sql` to Supabase (`DB-01`–`DB-04`) and enable Supabase Auth Leaked Password Protection (`DB-05`).
  4. Schedule a separate React 19 + Next.js 15/16 upgrade for `DEP-01` (currently `next@14.2.35`, breaking major upgrade).

---

## 2. System Architecture & Trust Boundaries

| Component | Runtime / Framework | Public Path | Trust Boundary & Notes |
|---|---|---|---|
| `frontend` | Next.js `14.2.35` | `/*` | Untrusted browser client; holds zero server secrets; authenticates solely via `HttpOnly` cookies + double-submit CSRF token. |
| `oldverse-studio` | Next.js `14.2.35` (`basePath: /studio`) | `/studio/*` | Privileged admin UI; browser cannot be trusted for authorization; all RBAC enforced server-side in `backend`. |
| `backend` | Fastify `5.12.7` (Container) | `/api/*` | Primary security enforcement boundary (Auth, RBAC, CORS, CSRF, Zod validation, Rate Limiting, Cloudinary signing, Supabase `service_role`). |
| `worker` | Node.js HTTP + FFmpeg (Container) | *Internal only* | Bound via `WORKER_URL`; now requires HMAC-SHA256 service-to-service authentication (`X-Worker-Signature` + `X-Worker-Timestamp`) and strict filesystem containment. |
| Supabase (`obpkkxvzvxhdxsibdwyb`) | Auth + Postgres + Storage | External API | RLS enabled on all 22 `public` tables; `service_role` restricted strictly to `backend`. |
| Cloudinary & Brevo | Media CDN & Email API | External API | Server-side API keys only (`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is non-secret). |

---

## 3. Summary of Findings by Phase

| Phase | Findings | Status Summary |
|---|---|---|
| Phase 2 (`SEC-01`–`SEC-06`) | `SEC-01`, `SEC-02`, `SEC-03`, `SEC-04`, `SEC-05A/B/C`, `SEC-06` | **VERIFIED** in automated tests (distributed Redis store ready via env config; local/failover verified). |
| Phase 3 (Supabase DB/RLS/Storage) | `DB-01`, `DB-02`, `DB-03`, `DB-04`, `DB-05`, `DB-06` | Hardening SQL migration written (`20261209_security_rls_hardening.sql`); awaiting approval to apply to live Supabase (`PARTIALLY_FIXED` / `CONFIRMED`). |
| Phase 4 (Frontend & Studio) | `FE-01` | Security headers & CSP added in `frontend/next.config.mjs` & `oldverse-studio/next.config.mjs` (`PARTIALLY_FIXED` until deployed to prod & verified live). |
| Phases 5 & 6 (API & Admin RBAC) | `ADM-01`, `ADM-02`, `ADM-03`, `API-01`, `API-02`, `API-03`, `API-04` | **VERIFIED** in automated tests. |
| Phase 7 (Media & Streaming) | `SEC-04`, `MED-01` | **VERIFIED** in backend & worker tests. Note: signed URLs / Cloudinary URLs do **not** provide hardware DRM or prevent screen recording. |
| Phase 8 (Dependencies & Secrets) | `DEP-01`, `DEP-02`, `DEP-03` | Git history clean (0 leaked secrets across 23 commits). `DEP-02` (`backend` 0 vulns) & `DEP-03` (lockfiles created) **VERIFIED**. `DEP-01` (Next 14 -> 16 major upgrade) **NEEDS_MANUAL_REVIEW**. |
| Phase 9 (Vercel & Infra) | `INF-01`, `INF-02` | `INF-01` (shared env secrets across prod/preview/dev) **CONFIRMED** — requires Vercel dashboard/CLI rotation with user approval. |

See `VULNERABILITY_REGISTER.md` for complete finding-by-finding fields and `SECURITY_TEST_RESULTS.md` for exact test evidence.
