# Oldverse TV — Security Incident Response Plan (IRP)

**Scope:** Oldverse TV (`frontend`), Oldverse Studio (`oldverse-studio`), Fastify API (`backend`), Media Worker (`worker`), Supabase (`obpkkxvzvxhdxsibdwyb`), Cloudinary, Brevo, Vercel (`prj_WbzIOG4IVJ05qgRHsRqVDjxP9ocF`).

---

## 1. Severity Classification & Target Response SLAs

| Severity | Examples | Initial Triage | Containment Target |
|---|---|---|---|
| **SEV-1 (Critical)** | Active credential/key leak (`SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `BREVO_API_KEY`, `CLOUDINARY_API_SECRET`), unauthorized `OWNER`/`ADMIN` takeover, mass data exfiltration, RCE/SSRF on `worker` | Immediate (< 15 min) | < 1 hour |
| **SEV-2 (High)** | Exploitable auth/RBAC bypass, CSRF/CORS abuse, active brute-force/OTP abuse bypassing rate limits, unauthorized content modification | < 1 hour | < 4 hours |
| **SEV-3 (Medium)** | Missing security header, non-exploited dependency CVE, anomalous failed login spikes | < 24 hours | < 72 hours |
| **SEV-4 (Low)** | Informational misconfiguration, hygiene findings | Next sprint | Planned maintenance |

---

## 2. Six-Phase Response Procedure

### Phase 1 — Detection & Triage
1. Capture alert details from Vercel Runtime Logs (`get_runtime_logs`), Supabase Auth/Postgres logs (`query_logs`), Cloudinary usage logs, or Brevo activity dashboard.
2. Identify impacted services, user accounts, IP addresses, and time window.
3. Never delete logs or overwrite forensic artifacts before preserving snapshots.

### Phase 2 — Containment (Immediate Actions by Scenario)
- **Compromised Admin or User Account:**
  1. Revoke all active sessions immediately via Oldverse Studio (`/api/v1/admin/users/:id/revoke-sessions`) or Supabase Auth Admin (`sessionRevokedAt` + global sign-out).
  2. Suspend compromised account (`status = 'SUSPENDED'` / `ban_duration`).
  3. Audit `activity_logs` and `content_items` for unauthorized edits.
- **Leaked Secret (`SESSION_SECRET`, `WORKER_AUTH_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`, `CLOUDINARY_API_SECRET`):**
  1. Immediately rotate the secret at the originating provider (Supabase / Brevo / Cloudinary / local CSPRNG).
  2. Update Vercel environment variables (`production` scope) and trigger an immediate redeploy.
  3. Invalidate old keys at the provider and verify old key returns `401`/`403`.
  4. If leaked to Git history: rotate FIRST, remove from active code, then run `git filter-repo` / BFG history purge and force-push with team coordination.
- **Active Abuse / DDoS / Scraping / Credential Stuffing:**
  1. Enable **Vercel Attack Challenge Mode** on `prj_WbzIOG4IVJ05qgRHsRqVDjxP9ocF`.
  2. Add IP block / rate-limit rules in Vercel Firewall WAF.
- **Faulty / Vulnerable Deployment:**
  1. Execute immediate Vercel rollback to last verified deployment (`dpl_2RV7iDeYwsjR8gxKicGJgf3YYUbZ` or latest verified release).

### Phase 3 — Eradication
- Patch root cause on an isolated Git branch, add a regression security test reproducing the defect, and verify in staging/isolated test suite.

### Phase 4 — Recovery
- Deploy verified fix, verify security headers & auth/RBAC boundaries, monitor Vercel runtime logs and Supabase query logs for 24–48 hours.

### Phase 5 — Communication & Compliance
- Notify affected users if personal data or account credentials were exposed, in accordance with Oldverse TV Privacy & Telemetry Policies (`support@theoldverse.tv`).

### Phase 6 — Post-Incident Review (Postmortem)
- Within 5 business days of SEV-1/SEV-2 closure, document root cause, timeline, detection gaps, and preventive controls.

---

## 3. Secret Rotation Quick Reference

| Secret | Rotation Method | Downstream Impact |
|---|---|---|
| `SESSION_SECRET` | Generate 64-char hex via `crypto.randomBytes(32).toString('hex')` -> update Vercel -> redeploy | Re-signs Fastify cookies; users re-sync CSRF cookie seamlessly |
| `WORKER_AUTH_SECRET` | Generate 64-char hex -> update Vercel (shared by `backend` + `worker`) -> redeploy both | Brief queue retry during rolling switch |
| `SUPABASE_SERVICE_ROLE_KEY` | Regenerate in Supabase Project Settings -> API -> update Vercel -> redeploy | Old key invalidated immediately |
| `BREVO_API_KEY` | Create new SMTP/API key in Brevo -> update Vercel -> redeploy -> revoke old key | Zero email downtime if rotated before revoking old key |
| `CLOUDINARY_API_SECRET` | Add/rotate API key pair in Cloudinary Security Settings -> update Vercel -> redeploy -> disable old key | New upload signatures use new key |
