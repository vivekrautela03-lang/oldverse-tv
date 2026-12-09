# Oldverse TV — Production Readiness Report

**Assessment Date:** 2026-12-09
**Branch Evaluated:** `security/remediation-hardening` (branched cleanly from `main` @ `dc9b4b1dea48221bb1172f04b229220c60299032`)
**Overall Readiness Determination:** **CONDITIONAL GO (Pending Explicit Approval of Pre-Deploy Infrastructure & DB Steps)**

---

## 1. Acceptance Criteria Evaluation

| Acceptance Criterion | Status | Evidence / Remaining Action |
|---|---|---|
| No known unaddressed critical code vulnerabilities | **MET (on branch)** | `SEC-01`, `SEC-03`, `SEC-04`, `SEC-05A`, `ADM-01` fixed & verified by 21/21 automated tests. Requires merging & deploying branch. |
| High-risk vulnerabilities resolved or mitigated | **PARTIAL** | Code-level High issues (`SEC-02`, `SEC-05B/C`, `ADM-02/03`, `API-01`, `FE-01`) fixed on branch. Live infra items (`DB-01`, `INF-01`, `SEC-06` Redis, `DEP-01` Next.js major upgrade) require explicit owner approval. |
| Authentication & authorization tests pass | **MET** | `backend/tests/security.test.ts` (16/16 pass). |
| RLS tests & DB hardening verified | **PENDING APPROVAL** | All 22 tables have RLS enabled; hardening SQL (`20261209_security_rls_hardening.sql`) authored and ready to apply upon approval to close `DB-01`–`DB-04`. |
| Media upload & playback access controls pass | **MET** | `worker/tests/worker.test.ts` (5/5 pass) + backend Tests #4, #12, #13, #19, #20 pass. |
| Admin privilege boundaries verified | **MET** | Owner account `vivekrautela03@gmail.com` promoted to `OWNER`; `/public/` bypass closed; `OWNER` protected from `ADMIN` modifications; explicit per-route RBAC verified. |
| Security headers verified on production | **PENDING DEPLOY** | Configured in `frontend/next.config.mjs` & `oldverse-studio/next.config.mjs`; builds pass; verify live headers immediately after deployment. |
| Dependency & secret scans reviewed | **MET (with tracked risk)** | Git history clean (0 leaked secrets across 23 commits). `backend` & `worker` have 0 prod vulnerabilities. `DEP-01` (`next@14.2.35`) tracked for dedicated Next 15/16 + React 19 upgrade. |
| Existing user-facing functionality passes regression | **MET (builds + worker)** | All 4 services build cleanly; zero UX/visual redesign changes introduced; live browser E2E smoke test recommended immediately post-deploy. |
| Backup & recovery procedures documented/tested | **PARTIAL** | `BACKUP_AND_RECOVERY_PLAN.md` authored; owner must verify Supabase backup plan tier and run first staging restore drill. |
| All 10 audit documents produced | **MET** | All 10 documents created under `documentation/security/`. |

---

## 2. Unresolved Risks Requiring Owner Decision Before Production Go-Live

1. **`DB-01` – `DB-05` (HIGH/MEDIUM — Live Supabase Hardening):**
   - Execute `database/migrations/20261209_security_rls_hardening.sql` on Supabase (`obpkkxvzvxhdxsibdwyb`) and enable HaveIBeenPwned Leaked Password Protection in Supabase Auth Dashboard.
2. **`INF-01` & `SEC-04` (HIGH — Vercel Secret Configuration):**
   - Add `WORKER_AUTH_SECRET` (64-char random hex) to Vercel before deploying `security/remediation-hardening` (required so `backend` <-> `worker` HMAC auth succeeds in production).
   - Separate production secrets (`SESSION_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`, `CLOUDINARY_API_SECRET`) from `preview` and `development` targets.
3. **`SEC-06` (MEDIUM — Shared Distributed Rate Limit Store):**
   - Provision Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) or Vercel Firewall rate-limiting rules so rate limits share state across serverless/container replicas.
4. **`DEP-01` (HIGH/CRITICAL — Next.js `14.2.35` Major Upgrade):**
   - `frontend` and `oldverse-studio` currently use `next@14.2.35` with `images.unoptimized: true` and zero Server Actions (mitigating several Next.js advisories), but a dedicated migration to Next.js 16 + React 19 should be scheduled separately with full visual/playback regression testing.
5. **CSP Nonce Follow-Up (`FE-01`):**
   - Current CSP removes `unsafe-eval` and enforces `frame-ancestors 'none'` and `object-src 'none'`, while keeping `'unsafe-inline'` in `script-src` for Next.js 14 static hydration. Migrating to per-request nonce middleware is recommended in a follow-up sprint.

---

## 3. Recommended Approval Sequence

1. **Approve Step A:** Apply `database/migrations/20261209_security_rls_hardening.sql` to Supabase and re-verify Supabase Security Advisors (`0` critical/warn RPC findings).
2. **Approve Step B:** Set `WORKER_AUTH_SECRET` (and optionally separate prod/preview secrets + Upstash Redis) in Vercel.
3. **Approve Step C:** Merge `security/remediation-hardening` into `main`, push to GitHub, deploy to Vercel, and run non-destructive live verification of headers, CORS, CSRF, `/admin`, `/studio`, and viewer flows.

> **No production deployment, merge to `main`, or live Supabase DDL has been executed yet. Awaiting your explicit approval.**
