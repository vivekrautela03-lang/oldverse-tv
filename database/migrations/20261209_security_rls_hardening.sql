-- ==============================================================================
-- OLDVERSE TV — SUPABASE DATABASE, RLS & STORAGE SECURITY HARDENING MIGRATION
-- Target Project: obpkkxvzvxhdxsibdwyb
-- Verified against live pg_tables, pg_policies, pg_proc, and storage.buckets
-- ==============================================================================
-- NOTE: Review and execute in staging or via approved Supabase migration window.
-- This script is idempotent and preserves all existing application functionality
-- (the Fastify backend connects via service_role for server-authoritative writes).

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. DB-01 [HIGH]: Lock down SECURITY DEFINER function public.rls_auto_enable()
--    Prevents anon and authenticated roles from invoking it via /rest/v1/rpc/
-- ------------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated;

-- ------------------------------------------------------------------------------
-- 2. DB-02 [MEDIUM]: Principle of Least Privilege — Revoke excessive table grants
--    Remove TRUNCATE, TRIGGER, REFERENCES, and unneeded write privileges from
--    anon and authenticated across all 22 public tables.
-- ------------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;

-- Re-grant read-only SELECT solely on intentionally public catalog/policy tables
GRANT SELECT ON TABLE
  public.artists,
  public.content_items,
  public.curated_rows,
  public.episodes,
  public.hero_slides,
  public.legal_policies,
  public.music_albums,
  public.music_videos,
  public.notifications,
  public.playlist_tracks,
  public.playlists,
  public.reviews,
  public.songs
TO anon, authenticated;

-- Authenticated users may read their own profile and manage their own playback progress
-- (enforced by strict RLS ownership policies below; role/status columns remain protected)
GRANT SELECT ON TABLE public.users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.playback_progress TO authenticated;

-- Strictly zero grants for anon/authenticated on sensitive internal/security tables:
--   public.sessions
--   public.email_verification_tokens
--   public.password_reset_tokens
--   public.activity_logs
--   public.system_settings
--   public.media_assets
--   public.transcode_jobs

-- ------------------------------------------------------------------------------
-- 3. DB-03 [MEDIUM]: Explicit RLS Policies for Previously Policy-less Tables
-- ------------------------------------------------------------------------------

-- Ensure RLS stays enabled on all sensitive tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playback_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcode_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curated_rows ENABLE ROW LEVEL SECURITY;

-- Users: authenticated user can SELECT only their own row (cannot read other users or update role)
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (auth.uid()::text = id);

-- Playback Progress: authenticated user can manage ONLY their own playback rows
DROP POLICY IF EXISTS "Users manage own playback progress" ON public.playback_progress;
CREATE POLICY "Users manage own playback progress"
  ON public.playback_progress
  FOR ALL
  TO authenticated
  USING (auth.uid()::text = "userId")
  WITH CHECK (auth.uid()::text = "userId");

DROP POLICY IF EXISTS "Service role full access playback_progress" ON public.playback_progress;
CREATE POLICY "Service role full access playback_progress"
  ON public.playback_progress
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Explicit service_role-only policies on sensitive internal tables (satisfies Supabase Advisor 0008
-- while keeping anon and authenticated completely denied)
DROP POLICY IF EXISTS "Service role only sessions" ON public.sessions;
CREATE POLICY "Service role only sessions"
  ON public.sessions FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role only email_verification_tokens" ON public.email_verification_tokens;
CREATE POLICY "Service role only email_verification_tokens"
  ON public.email_verification_tokens FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role only password_reset_tokens" ON public.password_reset_tokens;
CREATE POLICY "Service role only password_reset_tokens"
  ON public.password_reset_tokens FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role only activity_logs" ON public.activity_logs;
CREATE POLICY "Service role only activity_logs"
  ON public.activity_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role only system_settings" ON public.system_settings;
CREATE POLICY "Service role only system_settings"
  ON public.system_settings FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role only media_assets" ON public.media_assets;
CREATE POLICY "Service role only media_assets"
  ON public.media_assets FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role only transcode_jobs" ON public.transcode_jobs;
CREATE POLICY "Service role only transcode_jobs"
  ON public.transcode_jobs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view active curated rows" ON public.curated_rows;
CREATE POLICY "Public can view active curated rows"
  ON public.curated_rows FOR SELECT TO anon, authenticated USING ("isActive" = true);

DROP POLICY IF EXISTS "Service role only curated_rows" ON public.curated_rows;
CREATE POLICY "Service role only curated_rows"
  ON public.curated_rows FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ------------------------------------------------------------------------------
-- 4. DB-04 [MEDIUM]: Restrict Supabase Storage Bucket MIME Types & Policies
-- ------------------------------------------------------------------------------
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    file_size_limit = 10485760 -- 10 MB
WHERE id = 'media-artwork';

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska', 'audio/mpeg', 'audio/wav', 'audio/mp4'],
    public = false
WHERE id = 'media-originals';

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['application/vnd.apple.mpegurl', 'application/x-mpegurl', 'video/mp2t', 'video/mp4', 'video/webm']
WHERE id = 'media-transcoded';

-- Ensure private bucket media-originals cannot be accessed by anon or regular authenticated users
DROP POLICY IF EXISTS "Public read media-artwork and media-transcoded" ON storage.objects;
CREATE POLICY "Public read media-artwork and media-transcoded"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('media-artwork', 'media-transcoded'));

COMMIT;
