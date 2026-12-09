# Oldverse TV — Security & Regression Test Results

**Execution Date:** 2026-12-09
**Branch:** `security/remediation-hardening`
**Environment:** Isolated local test environment (zero live production mutation / zero destructive live pen-testing)
**Test Runner:** Vitest `v5.0.5` + TypeScript `tsc` + Next.js `14.2.35` production builds

---

## 1. Automated Security Verification Suite Results (`21 / 21 PASSED`)

Command executed:
```text
backend\node_modules\.bin\vitest.cmd run backend/tests/security.test.ts worker/tests/worker.test.ts
```

Summary output:
- `worker/tests/worker.test.ts` — **5 passed (5)** (734 ms)
- `backend/tests/security.test.ts` — **16 passed (16)** (1170 ms)
- **Total:** **2 Test Files Passed, 21 Tests Passed, 0 Failed**

### Mandatory 20-Case Security Coverage Mapping

| # | Mandatory Phase 11 Requirement | Test Location | Result |
|---|---|---|---|
| 1 | Unauthorized user cannot access admin APIs (incl. `/public/` bypass) | `backend/tests/security.test.ts` — Test 1 | **PASS** |
| 2 | User A cannot access User B's private data (playback history/progress) | `backend/tests/security.test.ts` — Test 2 | **PASS** |
| 3 | User A cannot modify User B's watchlist (`userId`/`id` injection stripped) | `backend/tests/security.test.ts` — Test 3 | **PASS** |
| 4 | Anonymous user cannot access private storage signatures / media jobs | `backend/tests/security.test.ts` — Test 4 | **PASS** |
| 5 | Expired verification token (OTP) is rejected | `backend/tests/security.test.ts` — Test 5 & 6 | **PASS** |
| 6 | Reused verification token (OTP) is rejected (atomic single-use) | `backend/tests/security.test.ts` — Test 5 & 6 | **PASS** |
| 7 | Expired / revoked session is rejected & cookies cleared | `backend/tests/security.test.ts` — Test 7 | **PASS** |
| 8 | Invalid CSRF token & missing Origin on cookie mutation rejected | `backend/tests/security.test.ts` — Test 8 | **PASS** |
| 9 | Untrusted origin (wildcards, tunnels, localhost in prod, malformed) rejected | `backend/tests/security.test.ts` — Test 9 | **PASS** |
| 10 | Unauthenticated / forged / expired media worker requests rejected (`401`) | `worker/tests/worker.test.ts` — Test 10 | **PASS** |
| 11 | Arbitrary worker filesystem paths, traversal & SSRF schemes rejected (`400`) | `worker/tests/worker.test.ts` — Test 11 | **PASS** |
| 12 | Invalid media types (`.html`, `.exe`, `text/html` MIME) rejected | `backend/tests/security.test.ts` — Test 12 & 13 + `worker/tests/worker.test.ts` — Test 11 | **PASS** |
| 13 | Oversized uploads (`> 5 GB`) rejected | `backend/tests/security.test.ts` — Test 12 & 13 | **PASS** |
| 14 | Login brute-force attempts rate-limited (`429` + `Retry-After`) | `backend/tests/security.test.ts` — Test 14 | **PASS** |
| 15 | OTP abuse rate-limited & verified account OTP issuance blocked (`SEC-05A`) | `backend/tests/security.test.ts` — Test 15 | **PASS** |
| 16 | Users cannot promote themselves; `ADMIN` cannot demote/delete `OWNER` | `backend/tests/security.test.ts` — Test 16 | **PASS** |
| 17 | Private API responses emit `Cache-Control: no-store, ... private` | `backend/tests/security.test.ts` — Test 17 | **PASS** |
| 18 | Missing / weak / legacy fallback production secrets prevent startup | `backend/tests/security.test.ts` — Test 18 | **PASS** |
| 19 | Malicious input (`javascript:` URL, Cloudinary escape, `<script>` handle) rejected | `backend/tests/security.test.ts` — Test 19 | **PASS** |
| 20 | Unauthorized playback requests rejected (`401`) | `backend/tests/security.test.ts` — Test 20 | **PASS** |

---

## 2. Production Build & Regression Verification (`4 / 4 SERVICES PASSED`)

| Service | Build Command | Result | Notes |
|---|---|---|---|
| `backend` | `npm --prefix backend run build` (`tsc`) | **PASS** (0 errors) | Strict TypeScript compilation passed |
| `worker` | `tsc -p worker/tsconfig.json` | **PASS** (0 errors) | 3/3 pipeline regression tests (HLS transcoding, thumbnail generation, queue lifecycle) + 2/2 security tests passed |
| `frontend` | `npm --prefix frontend run build` (`next build`) | **PASS** (10/10 routes built) | All routes (`/`, `/home`, `/account`, `/admin`, `/auth/callback`, `/legal`, `/reset-password`, `/verify-email`) compiled cleanly with CSP headers & CSRF client |
| `oldverse-studio` | `npm --prefix oldverse-studio run build` (`next build`) | **PASS** (4/4 routes built) | `/studio` compiled cleanly with CSP headers & CSRF client |

---

## 3. Dependency Audit Results (Post-Remediation)

| Service | Command | Production Vulnerabilities | Status |
|---|---|---|---|
| `backend` | `npm --prefix backend audit --omit=dev` | **0** (fixed `nodemailer` & `fast-uri`) | **PASS** |
| `worker` | `npm --prefix worker audit --omit=dev` | **0** (lockfile generated) | **PASS** |
| `frontend` | `npm --prefix frontend audit --omit=dev` | 2 (`next@14.2.35`, `postcss` — requires Next 16 + React 19 breaking upgrade) | **NEEDS_MANUAL_REVIEW** |
| `oldverse-studio` | `npm --prefix oldverse-studio audit --omit=dev` | 2 (`next@14.2.35`, `postcss` — lockfile generated) | **NEEDS_MANUAL_REVIEW** |

---

## 4. Pending Live Post-Deployment Verification
The following cannot be verified until you approve deploying `security/remediation-hardening` and applying the Supabase SQL migration:
- Live production HTTP security headers on `https://oldverse-tv.vercel.app/` and `/studio`.
- Live Supabase Security Advisors (`get_advisors`) after executing `20261209_security_rls_hardening.sql`.
- Live end-to-end viewer & studio browser regression walkthrough after deployment.
