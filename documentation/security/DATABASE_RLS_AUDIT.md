# Oldverse TV — Supabase Database, RLS & Storage Security Audit

**Supabase Project:** `obpkkxvzvxhdxsibdwyb` (`ap-northeast-1`)
**Inspection Method:** Live read-only SQL queries (`pg_tables`, `pg_policies`, `pg_proc`, `pg_views`, `information_schema.role_table_grants`, `storage.buckets`) + Supabase Security Advisors (`get_advisors`).

---

## 1. Complete Table & RLS Inventory (`public` Schema — 22 Tables)

All **22/22** tables in `public` have Row Level Security enabled (`rowsecurity = true`). Zero views exist in `public` (`pg_views = []`).

| Table | RLS Enabled | Existing Policies (Baseline) | Baseline `anon`/`authenticated` SQL Grants | Risk / Hardening Action |
|---|---|---|---|---|
| `activity_logs` | YES | None (deny-by-default) | ALL (`SELECT..TRUNCATE`) | Revoke grants; add explicit `service_role` policy (`DB-02`, `DB-03`) |
| `artists` | YES | `public` SELECT (`true`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` for `anon, authenticated` |
| `content_items` | YES | `public` SELECT (`status = 'PUBLISHED'`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` |
| `curated_rows` | YES | None | ALL | Revoke write/DDL grants; add active-only `SELECT` + `service_role` ALL |
| `email_verification_tokens` | YES | None (deny-by-default) | ALL | **Sensitive:** Revoke ALL grants from `anon`/`authenticated`; add `service_role` policy |
| `episodes` | YES | `public` SELECT (`status = 'PUBLISHED'`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` |
| `hero_slides` | YES | `public` SELECT (`"isActive" = true`) | ALL | Revoke write/DDL grants; keep `SELECT` |
| `legal_policies` | YES | `public` SELECT (`true`) | ALL | Revoke write/DDL grants; keep `SELECT` |
| `media_assets` | YES | None | ALL | Revoke ALL grants from `anon`/`authenticated`; add `service_role` policy |
| `music_albums` | YES | `public` SELECT (`is_published = true`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` |
| `music_videos` | YES | `public` SELECT (`is_published = true`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` |
| `notifications` | YES | `public` SELECT (`"isActive" = true`) | ALL | Revoke write/DDL grants; keep `SELECT` |
| `password_reset_tokens` | YES | None (deny-by-default) | ALL | **Sensitive:** Revoke ALL grants from `anon`/`authenticated`; add `service_role` policy |
| `playback_progress` | YES | None | ALL | Revoke `anon` grants; allow `authenticated` own rows ONLY (`auth.uid()::text = "userId"`) |
| `playlist_tracks` | YES | `public` SELECT (`true`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` |
| `playlists` | YES | `public` SELECT (`is_public = true`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` |
| `reviews` | YES | `public` SELECT (`status = 'APPROVED'`) | ALL | Revoke write/DDL grants; keep `SELECT` |
| `sessions` | YES | None (deny-by-default) | ALL | **Sensitive:** Revoke ALL grants from `anon`/`authenticated`; add `service_role` policy |
| `songs` | YES | `public` SELECT (`is_published = true`); `service_role` ALL | ALL | Revoke write/DDL grants; keep `SELECT` |
| `system_settings` | YES | None (deny-by-default) | ALL | **Sensitive:** Revoke ALL grants from `anon`/`authenticated`; add `service_role` policy |
| `transcode_jobs` | YES | None (deny-by-default) | ALL | Revoke ALL grants from `anon`/`authenticated`; add `service_role` policy |
| `users` | YES | `service_role` ALL | ALL | Revoke `anon` & write grants; allow `authenticated` `SELECT` own row only (`auth.uid()::text = id`); role updates strictly `service_role` |

---

## 2. Functions, Views & Search Paths

| Schema | Function | `SECURITY DEFINER` | `search_path` | Finding |
|---|---|---|---|---|
| `public` | `rls_auto_enable()` | **YES** | `pg_catalog` (safe) | **`DB-01` [HIGH]:** Executable by `anon` and `authenticated` via `/rest/v1/rpc/rls_auto_enable`. Fix in `20261209_security_rls_hardening.sql`: `REVOKE ALL/EXECUTE` from `PUBLIC`, `anon`, `authenticated`. |

- **Views in `public`:** None (`0` views — no `SECURITY DEFINER` view exposure).

---

## 3. Supabase Storage Buckets Audit (`storage.buckets` & `storage.objects`)

| Bucket ID | Public | File Size Limit | `allowed_mime_types` (Baseline) | Hardening in `20261209_security_rls_hardening.sql` |
|---|---|---|---|---|
| `media-artwork` | `true` | 50 MB | `null` (**Unrestricted**) | Restrict to `image/jpeg, image/png, image/webp, image/avif` and `10 MB` cap |
| `media-originals` | `false` (Private) | 50 MB | `null` (**Unrestricted**) | Keep `public = false`; restrict to `video/mp4, video/quicktime, video/webm, video/x-matroska, audio/*` |
| `media-transcoded` | `true` | 50 MB | `null` (**Unrestricted**) | Restrict to HLS manifests & segments (`application/vnd.apple.mpegurl`, `video/mp2t`, `video/mp4`, `video/webm`) |

---

## 4. Supabase Auth & Migration Findings

- **`DB-05` [MEDIUM]:** Supabase Auth **Leaked Password Protection** (HaveIBeenPwned) is disabled. Action: Enable in Supabase Dashboard -> Authentication -> Providers/Password Settings.
- **`DB-06` [LOW]:** `supabase_migrations.schema_migrations` is empty (`[]`), and `backend/prisma/schema.prisma` has drifted from live `public` tables (e.g., `playback_progress` vs `playback_progresses`, `activity_logs` vs `admin_activity_logs`, plus live music tables). Do not run `prisma migrate deploy` blindly against production without reconciling schemas first.
- **Service Role Hygiene:** Verified `SUPABASE_SERVICE_ROLE_KEY` is never referenced or bundled in `frontend/` or `oldverse-studio/`.

---

## 5. Remediation Migration File

Prepared and ready for approved execution:
- [`database/migrations/20261209_security_rls_hardening.sql`](file:///e:/oldverse%20productions%20tv/database/migrations/20261209_security_rls_hardening.sql)

After applying the migration, re-run `get_advisors(type="security")` and verify:
1. `0028_anon_security_definer_function_executable` -> **0 findings**
2. `0029_authenticated_security_definer_function_executable` -> **0 findings**
3. `0008_rls_enabled_no_policy` -> **0 findings**
4. Cross-user isolation test: authenticated JWT for User A querying `public.users` and `public.playback_progress` returns 0 rows belonging to User B.
