# Oldverse TV — Deployment Security Checklist

Complete every pre-deployment item before merging `security/remediation-hardening` into `main` and deploying to production (`https://oldverse-tv.vercel.app`).

---

## 1. Environment Variables & Secret Separation (`SEC-03`, `SEC-04`, `INF-01`)

- [ ] **Generate a fresh, high-entropy `SESSION_SECRET`** (64 hex chars / 256 bits) scoped **exclusively** to `production` in Vercel (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Do NOT reuse across `preview` or `development`.
- [ ] **Generate and configure `WORKER_AUTH_SECRET`** (64 hex chars) in Vercel so both `backend` and `worker` share it for HMAC-SHA256 service-to-service authentication (`SEC-04`).
- [ ] **Scope production secrets strictly to `target=production`** in Vercel:
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `BREVO_API_KEY`
  - `CLOUDINARY_API_SECRET`
  - `CLOUDINARY_URL`
  - `SESSION_SECRET`
  - `WORKER_AUTH_SECRET`
- [ ] **Configure `WEB_ORIGIN` and `STUDIO_ORIGIN`** to `https://oldverse-tv.vercel.app` (and any custom production HTTPS domains in `CORS_ORIGINS`). Never include `http://`, wildcards, or localhost in production `CORS_ORIGINS`.
- [ ] **Set `TRUST_PROXY=true` and `TRUST_PROXY_HOPS=1`** in production.
- [ ] **Verify `ENABLE_DEV_EMAIL_ADAPTER=false` and `REQUIRE_EMAIL_VERIFICATION=true`** (also enforced automatically in code when `NODE_ENV=production`).
- [ ] **Optional (Recommended for `SEC-06`):** Provision Upstash Redis and configure `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` so rate-limit counters are shared across all serverless/container replicas.
- [ ] **Verify zero server secrets in `NEXT_PUBLIC_*`** (only `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is permitted).

---

## 2. Supabase Database & Auth Hardening (`DB-01` – `DB-05`)

- [ ] Take an on-demand Supabase database backup / snapshot before running DDL.
- [ ] Execute [`database/migrations/20261209_security_rls_hardening.sql`](file:///e:/oldverse%20productions%20tv/database/migrations/20261209_security_rls_hardening.sql) on `obpkkxvzvxhdxsibdwyb`.
- [ ] Re-run Supabase Security Advisors (`get_advisors(type="security")`) and confirm `0028`, `0029`, and `0008` findings drop to **0**.
- [ ] Enable **Leaked Password Protection** (HaveIBeenPwned) in Supabase Dashboard -> Authentication -> Security (`DB-05`).
- [ ] Confirm `vivekrautela03@gmail.com` is `OWNER` and remove or disable unused legacy placeholder rows (`usr_admin_master` in `public.users` if not backed by a real `auth.users` identity).

---

## 3. Vercel Infrastructure & Firewall Hardening

- [ ] Confirm `vercel.json` has **no** public rewrite targeting `worker` (remains internal-only via `WORKER_URL` binding).
- [ ] Confirm **Vercel SSO Deployment Protection** remains enabled on preview deployments (`all_except_custom_domains`).
- [ ] Configure Vercel Firewall (WAF) rate-limiting rules for `/api/v1/auth/*` and `/api/v1/admin/login` as edge-level defense-in-depth.
- [ ] Confirm custom domain DNS (if added later) enforces HTTPS-only, HSTS preload, and SPF/DKIM/DMARC records for Brevo transactional sender domain.

---

## 4. Post-Deployment Live Verification (Non-Destructive)

After deploying to production, verify:
- [ ] `HEAD https://oldverse-tv.vercel.app/` and `HEAD https://oldverse-tv.vercel.app/studio` emit:
  - `Content-Security-Policy` (no `unsafe-eval`, `frame-ancestors 'none'`)
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy`
- [ ] `GET https://oldverse-tv.vercel.app/api/v1/auth/me` emits `Cache-Control: no-store, no-cache, must-revalidate, private`.
- [ ] `GET https://oldverse-tv.vercel.app/api/v1/content/catalog` with `Origin: https://evil.vercel.app` returns **no** `Access-Control-Allow-Origin` header.
- [ ] Smoke-test full viewer flow (Homepage, Movies, Series, Originals, My List, Music TV, Login, OTP Verification, Playback, Account Profile) and Admin Portal (`/admin` and `/studio`).
- [ ] Delete local untracked `.backup_verified/` directory once confirmed no longer needed.
