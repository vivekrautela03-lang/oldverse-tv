# Oldverse TV — Backup & Disaster Recovery Plan

**Platform:** Oldverse TV & Oldverse Studio
**Last Updated:** 2026-12-09

---

## 1. Recovery Objectives (RPO & RTO)

| Asset Tier | Target RPO (Max Data Loss) | Target RTO (Max Recovery Time) | Primary Backing Store |
|---|---|---|---|
| **Tier 1 — Identity & Database** (`auth.users`, `public.*`) | 24 hours (Daily automated backup; 5 min if Supabase PITR enabled) | 1 hour | Supabase Postgres (`obpkkxvzvxhdxsibdwyb`) |
| **Tier 2 — Application Code & Infra Config** | 0 (Git source of truth) | 15 minutes | GitHub (`vivekrautela03-lang/oldverse-tv`) + Vercel Deployments |
| **Tier 3 — Published Media Assets** (posters, videos, HLS) | 24 hours (source masters retained offline/bucket) | 2 hours | Cloudinary CDN + Supabase Storage (`media-originals`) |
| **Tier 4 — Environment Configuration** | 0 (encrypted secret vault) | 30 minutes | Vercel Project Env Vars + offline encrypted secret manager |

---

## 2. Backup Inventory & Retention Policy

### 2.1 Database Backups (Supabase)
- **Automated Daily Backups:** Managed by Supabase (verify current plan tier retention: Free tier has no automated daily PITR — **recommendation:** upgrade to Supabase Pro for automated daily backups + Point-in-Time Recovery, OR schedule an encrypted `pg_dump` export via GitHub Actions to private object storage with 30-day retention).
- **Pre-Migration Snapshots:** Mandatory logical dump (`pg_dump --format=custom --no-owner`) before running any schema or RLS migration.

### 2.2 Media Backups
- **Master Video/Artwork Files:** Maintain immutable master copies outside live Cloudinary delivery folders (e.g., private `media-originals` bucket or encrypted archival cloud storage) so accidental Cloudinary asset deletion is recoverable without re-shooting/re-editing.
- **Catalog Metadata:** Version-controlled seed metadata + Postgres backup of `content_items`, `episodes`, `hero_slides`, `songs`, `albums`, `artists`, `playlists`, `legal_policies`.

### 2.3 Environment & Secret Configuration Recovery
- Store a complete inventory of required variable names in `.env.example`, `backend/.env.example`, `worker/.env.example` (NEVER values).
- Store encrypted production secret values in an offline password/secrets manager (e.g., 1Password / Bitwarden / GCP Secret Manager) with separate folders for `production`, `preview`, and `development`.

---

## 3. Recovery Procedures

### 3.1 Application Deployment Rollback (RTO < 5 minutes)
1. **Via Vercel Dashboard / MCP:** Promote last known-good production deployment (baseline verified deployment: `dpl_2RV7iDeYwsjR8gxKicGJgf3YYUbZ` on `main` @ `dc9b4b1dea48221bb1172f04b229220c60299032`).
2. **Via Git:**
   ```bash
   git checkout main
   git revert <bad-commit-sha>
   git push origin main
   ```

### 3.2 Database Restore Testing Protocol (Isolated Environment Only)
> **Rule:** NEVER restore backups directly over production during testing.

1. Create a temporary Supabase Branch or isolated local PostgreSQL instance.
2. Restore the latest logical dump (`pg_restore --clean --if-exists --dbname=<staging_db> backup.dump`).
3. Verify row counts on `public.users`, `public.content_items`, `public.episodes`, `public.playback_progress`.
4. Verify RLS is enabled on all 22 tables (`SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity;` must equal `0`).
5. Record restore duration and checksums; destroy temporary test database after validation.

### 3.3 Admin (`OWNER`) Account Recovery
If all `OWNER` accounts are locked out or compromised:
1. Access Supabase Dashboard directly with MFA-protected organization owner credentials.
2. Suspend compromised accounts and revoke refresh tokens in Supabase Auth -> Users.
3. Promote a verified recovery account via SQL Editor:
   ```sql
   UPDATE auth.users
   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"OWNER","status":"ACTIVE"}'::jsonb
   WHERE lower(email) = '<verified-owner-email>';

   UPDATE public.users
   SET role = 'OWNER', status = 'ACTIVE', "updatedAt" = NOW()
   WHERE lower(email) = '<verified-owner-email>';
   ```
4. Sign in at `https://oldverse-tv.vercel.app/admin` or `/studio` and verify audit log entry.

---

## 4. Verification Cadence
- **Monthly:** Verify backup recency and secret vault parity.
- **Quarterly:** Execute isolated staging restore drill and record measured RTO/RPO.
- **Status Note:** Live Supabase Pro PITR/automated backup retention has **not yet been verified** via billing dashboard (`NEEDS_MANUAL_REVIEW` by project owner).
