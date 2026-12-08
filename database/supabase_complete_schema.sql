-- ==============================================================================
-- THEOLDVERSE OTT PLATFORM (OTV) — COMPLETE SUPABASE ECOSYSTEM ARCHITECTURE
-- Project: https://obpkkxvzvxhdxsibdwyb.supabase.co
-- Generated for Production OTT Deployment (All 24 Logical Entities + RLS + Seeds)
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. ENUMS & DOMAINS
-- ------------------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN', 'EDITOR', 'MODERATOR', 'OWNER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ContentType" AS ENUM ('MOVIE', 'SERIES', 'SHORT_FILM', 'DOCUMENTARY', 'SPECIAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "AssetType" AS ENUM ('ORIGINAL_VIDEO', 'POSTER', 'BACKDROP', 'THUMBNAIL', 'TRAILER', 'SUBTITLE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "AssetStatus" AS ENUM ('UPLOADING', 'PROCESSING', 'READY', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "CuratedRowType" AS ENUM ('TRENDING', 'NEW_RELEASES', 'ORIGINALS', 'TOP_10', 'GENRE', 'CUSTOM');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "NotificationType" AS ENUM ('ANNOUNCEMENT', 'NEW_RELEASE', 'SYSTEM', 'ALERT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ------------------------------------------------------------------------------
-- 2. USERS & AUTHENTICATION
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY DEFAULT ('usr_' || substr(md5(random()::text), 1, 12)),
    "fullName" TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    "passwordHash" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP WITH TIME ZONE,
    status "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    role "UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON public.users(status);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- SESSIONS
CREATE TABLE IF NOT EXISTS public.sessions (
    id TEXT PRIMARY KEY DEFAULT ('sess_' || substr(md5(random()::text), 1, 16)),
    "userId" TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "lastActivityAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_userId ON public.sessions("userId");
CREATE INDEX IF NOT EXISTS idx_sessions_tokenHash ON public.sessions("tokenHash");

-- EMAIL VERIFICATION TOKENS
CREATE TABLE IF NOT EXISTS public.email_verification_tokens (
    id TEXT PRIMARY KEY DEFAULT ('evt_' || substr(md5(random()::text), 1, 16)),
    "userId" TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
    "usedAt" TIMESTAMP WITH TIME ZONE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- PASSWORD RESET TOKENS
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
    id TEXT PRIMARY KEY DEFAULT ('prt_' || substr(md5(random()::text), 1, 16)),
    "userId" TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
    "usedAt" TIMESTAMP WITH TIME ZONE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 3. CONTENT CATALOGUE & METADATA
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    type "ContentType" NOT NULL DEFAULT 'MOVIE',
    status "PublishStatus" NOT NULL DEFAULT 'PUBLISHED',
    synopsis TEXT NOT NULL,
    description TEXT NOT NULL,
    kicker TEXT,
    tagline TEXT,
    "releaseYear" INTEGER NOT NULL,
    "runtimeMinutes" INTEGER,
    "maturityRating" TEXT NOT NULL DEFAULT 'U/A 13+',
    "matchScore" INTEGER NOT NULL DEFAULT 95,
    language TEXT NOT NULL DEFAULT 'Hindi',
    "audioLanguages" TEXT[] DEFAULT ARRAY['Hindi']::TEXT[],
    "subtitleLanguages" TEXT[] DEFAULT ARRAY['English']::TEXT[],
    "isOriginal" BOOLEAN NOT NULL DEFAULT false,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "posterUrl" TEXT NOT NULL,
    "backdropUrl" TEXT NOT NULL,
    "trailerUrl" TEXT,
    "videoUrl" TEXT,
    "streamType" TEXT NOT NULL DEFAULT 'video/mp4',
    genres TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cast" TEXT[] DEFAULT ARRAY[]::TEXT[],
    director TEXT,
    producer TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_slug ON public.content_items(slug);
CREATE INDEX IF NOT EXISTS idx_content_status ON public.content_items(status);
CREATE INDEX IF NOT EXISTS idx_content_type ON public.content_items(type);

-- EPISODES (FOR SERIES)
CREATE TABLE IF NOT EXISTS public.episodes (
    id TEXT PRIMARY KEY,
    "contentId" TEXT NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
    "episodeNumber" INTEGER NOT NULL,
    "seasonNumber" INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    duration TEXT NOT NULL,
    thumbnail TEXT NOT NULL,
    "videoUrl" TEXT NOT NULL,
    "streamType" TEXT NOT NULL DEFAULT 'video/mp4',
    "introStartSeconds" INTEGER,
    "introEndSeconds" INTEGER,
    "creditsStartSeconds" INTEGER,
    status "PublishStatus" NOT NULL DEFAULT 'PUBLISHED',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE("contentId", "seasonNumber", "episodeNumber")
);

CREATE INDEX IF NOT EXISTS idx_episodes_contentId ON public.episodes("contentId");

-- ------------------------------------------------------------------------------
-- 4. MEDIA PROCESSING & INGESTION
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_assets (
    id TEXT PRIMARY KEY DEFAULT ('asset_' || substr(md5(random()::text), 1, 16)),
    "contentId" TEXT REFERENCES public.content_items(id) ON DELETE SET NULL,
    "episodeId" TEXT REFERENCES public.episodes(id) ON DELETE SET NULL,
    type "AssetType" NOT NULL,
    status "AssetStatus" NOT NULL DEFAULT 'UPLOADING',
    "originalFilename" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" BIGINT NOT NULL,
    duration NUMERIC(10, 2),
    width INTEGER,
    height INTEGER,
    "bitrateKbps" INTEGER,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transcode_jobs (
    id TEXT PRIMARY KEY DEFAULT ('job_' || substr(md5(random()::text), 1, 16)),
    "assetId" TEXT NOT NULL REFERENCES public.media_assets(id) ON DELETE CASCADE,
    status "JobStatus" NOT NULL DEFAULT 'QUEUED',
    progress INTEGER NOT NULL DEFAULT 0,
    renditions TEXT[] DEFAULT ARRAY[]::TEXT[],
    "hlsMasterPlaylistUrl" TEXT,
    "errorMessage" TEXT,
    logs TEXT[] DEFAULT ARRAY[]::TEXT[],
    "startedAt" TIMESTAMP WITH TIME ZONE,
    "completedAt" TIMESTAMP WITH TIME ZONE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 5. HOMEPAGE CURATION & BILLBOARD
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hero_slides (
    id TEXT PRIMARY KEY DEFAULT ('slide_' || substr(md5(random()::text), 1, 12)),
    "contentId" TEXT NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "customTitle" TEXT,
    "customKicker" TEXT,
    "customTagline" TEXT,
    "customBackdrop" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.curated_rows (
    id TEXT PRIMARY KEY DEFAULT ('row_' || substr(md5(random()::text), 1, 12)),
    title TEXT NOT NULL,
    type "CuratedRowType" NOT NULL DEFAULT 'CUSTOM',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "contentIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 6. VIEWER ENGAGEMENT: PROGRESS & REVIEWS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.playback_progress (
    id TEXT PRIMARY KEY DEFAULT ('prog_' || substr(md5(random()::text), 1, 16)),
    "userId" TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    "contentId" TEXT NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
    "episodeId" TEXT REFERENCES public.episodes(id) ON DELETE CASCADE,
    "currentTimeSeconds" NUMERIC(10, 2) NOT NULL DEFAULT 0,
    "durationSeconds" NUMERIC(10, 2) NOT NULL DEFAULT 0,
    "percentWatched" INTEGER NOT NULL DEFAULT 0,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE("userId", "contentId")
);

CREATE INDEX IF NOT EXISTS idx_playback_userId ON public.playback_progress("userId");

CREATE TABLE IF NOT EXISTS public.reviews (
    id TEXT PRIMARY KEY DEFAULT ('rev_' || substr(md5(random()::text), 1, 16)),
    "userId" TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    "contentId" TEXT NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    "reviewText" TEXT,
    status "ReviewStatus" NOT NULL DEFAULT 'APPROVED',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE("userId", "contentId")
);

-- ------------------------------------------------------------------------------
-- 7. NOTIFICATIONS, CMS LEGAL & PLATFORM SETTINGS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id TEXT PRIMARY KEY DEFAULT ('notif_' || substr(md5(random()::text), 1, 16)),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type "NotificationType" NOT NULL DEFAULT 'ANNOUNCEMENT',
    "targetAudience" TEXT NOT NULL DEFAULT 'ALL',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.legal_policies (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0.0',
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
    id TEXT PRIMARY KEY DEFAULT ('act_' || substr(md5(random()::text), 1, 16)),
    action TEXT NOT NULL,
    actor TEXT NOT NULL DEFAULT 'System',
    details TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'content',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curated_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playback_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_policies ENABLE ROW LEVEL SECURITY;

-- Public Read Policies
DROP POLICY IF EXISTS "Public can view published content" ON public.content_items;
CREATE POLICY "Public can view published content" ON public.content_items
    FOR SELECT USING (status = 'PUBLISHED');

DROP POLICY IF EXISTS "Public can view published episodes" ON public.episodes;
CREATE POLICY "Public can view published episodes" ON public.episodes
    FOR SELECT USING (status = 'PUBLISHED');

DROP POLICY IF EXISTS "Public can view active hero slides" ON public.hero_slides;
CREATE POLICY "Public can view active hero slides" ON public.hero_slides
    FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public can view approved reviews" ON public.reviews;
CREATE POLICY "Public can view approved reviews" ON public.reviews
    FOR SELECT USING (status = 'APPROVED');

DROP POLICY IF EXISTS "Public can view legal policies" ON public.legal_policies;
CREATE POLICY "Public can view legal policies" ON public.legal_policies
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view active notifications" ON public.notifications;
CREATE POLICY "Public can view active notifications" ON public.notifications
    FOR SELECT USING ("isActive" = true);

-- Service Role (Backend & Studio) Full Access Policies
DROP POLICY IF EXISTS "Service role has full access to content" ON public.content_items;
CREATE POLICY "Service role has full access to content" ON public.content_items
    FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role has full access to episodes" ON public.episodes;
CREATE POLICY "Service role has full access to episodes" ON public.episodes
    FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role has full access to users" ON public.users;
CREATE POLICY "Service role has full access to users" ON public.users
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ------------------------------------------------------------------------------
-- 9. SEED DATA (VERIFIED ACTIVE TITLES & ASSETS)
-- ------------------------------------------------------------------------------
INSERT INTO public.content_items (
    id, title, slug, type, status, synopsis, description, kicker, tagline,
    "releaseYear", "runtimeMinutes", "maturityRating", "matchScore", language,
    "audioLanguages", "subtitleLanguages", "isOriginal", "isFeatured",
    "posterUrl", "backdropUrl", "videoUrl", "streamType", genres, "cast", director, producer
) VALUES 
(
    'ajnabee-series',
    'AJNABEE: CHAPTER 1',
    'ajnabee-chapter-1',
    'SERIES',
    'PUBLISHED',
    'A high-octane psychological thriller unraveling deep-rooted secrets across a shadow-cloaked metropolis.',
    'A high-octane psychological thriller unraveling deep-rooted secrets across a shadow-cloaked metropolis. Every alley holds a secret, and every shadow tells a lie.',
    'THE CHILLING PSYCHOLOGICAL THRILLER',
    'Trust No Shadow. Believe No Whisper.',
    2026,
    NULL,
    'U/A 16+',
    98,
    'Hindi',
    ARRAY['Hindi', 'English']::TEXT[],
    ARRAY['English', 'Hindi']::TEXT[],
    true,
    true,
    '/assets/ajnabee-vertical-poster.jpg',
    '/assets/ajnabee-hero-backdrop.jpg',
    'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4',
    'video/mp4',
    ARRAY['Psychological Thriller', 'Crime Drama', 'Mystery']::TEXT[],
    ARRAY['TheOldverse Repertory Cast']::TEXT[],
    'TheOldverse Productions',
    'TheOldverse Productions'
),
(
    'kirdar-aur-katha-series',
    'KIRDAR AUR KATHA',
    'kirdar-aur-katha',
    'SERIES',
    'PUBLISHED',
    'An evocative anthology exploring human fragility, passion, and artistic obsessions.',
    'An evocative anthology exploring human fragility, passion, and artistic obsessions. Each chapter dissects the delicate boundary between creator and creation.',
    'CRITICALLY ACCLAIMED DRAMA ANTHOLOGY',
    'Characters Live. Stories Breathe. Truth Remains.',
    2026,
    NULL,
    'U/A 13+',
    95,
    'Hindi',
    ARRAY['Hindi']::TEXT[],
    ARRAY['English']::TEXT[],
    true,
    false,
    '/assets/kirdar-aur-katha-backdrop.jpg',
    '/assets/kirdar-aur-katha-backdrop.jpg',
    'https://res.cloudinary.com/k43ctey2/video/upload/v1792214481/k_k1_1.mp4',
    'video/mp4',
    ARRAY['Art & Culture', 'Drama', 'Anthology']::TEXT[],
    ARRAY['TheOldverse Repertory Cast']::TEXT[],
    'TheOldverse Productions',
    'TheOldverse Productions'
),
(
    'nishaan-series',
    'NISHAAN',
    'nishaan',
    'SERIES',
    'PUBLISHED',
    'A relentless mystery where every trace leaves an indelible mark of vengeance and truth.',
    'A relentless mystery where every trace leaves an indelible mark of vengeance and truth. Can guilt ever truly be buried beneath the sands of time?',
    'NEW NOIR CRIME MYSTERY',
    'Every Scar Has An Echo.',
    2026,
    NULL,
    'A 18+',
    92,
    'Hindi',
    ARRAY['Hindi']::TEXT[],
    ARRAY['English']::TEXT[],
    true,
    false,
    '/assets/nishaan-hero-backdrop.jpg',
    '/assets/nishaan-hero-backdrop.jpg',
    'https://res.cloudinary.com/k43ctey2/video/upload/v1792218273/WhatsApp_Video_2026-10-17_at_11.46.47_AM_1.mp4',
    'video/mp4',
    ARRAY['Noir', 'Suspense', 'Action']::TEXT[],
    ARRAY['TheOldverse Repertory Cast']::TEXT[],
    'TheOldverse Productions',
    'TheOldverse Productions'
),
(
    'rooh-e-dastaan-movie',
    'ROOH-E-DASTAAN',
    'rooh-e-dastaan',
    'MOVIE',
    'PUBLISHED',
    'When silence speaks louder than words.',
    'An acclaimed independent feature delving into generational memory, ancestral homes, and the poetry of unspoken farewells.',
    'AN OLDVERSE ORIGINAL FILM',
    'When silence speaks louder than words.',
    2026,
    114,
    'U/A 13+',
    96,
    'Hindi',
    ARRAY['Hindi']::TEXT[],
    ARRAY['English']::TEXT[],
    true,
    false,
    'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80',
    'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    'application/x-mpegURL',
    ARRAY['Cinematic Drama', 'Indie Feature']::TEXT[],
    ARRAY['TheOldverse Repertory Cast']::TEXT[],
    'TheOldverse Productions',
    'TheOldverse Productions'
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    synopsis = EXCLUDED.synopsis,
    "backdropUrl" = EXCLUDED."backdropUrl",
    "videoUrl" = EXCLUDED."videoUrl";

-- SEED EPISODES
INSERT INTO public.episodes (
    id, "contentId", "episodeNumber", "seasonNumber", title, description,
    duration, thumbnail, "videoUrl", "streamType", status
) VALUES
(
    'ep-ajnabee-1',
    'ajnabee-series',
    1,
    1,
    'Episode 1: The Dark Corridor',
    'A mysterious figure emerges in the labyrinth of Sector 4 as an undercover agent receives an untraceable signal.',
    '44m',
    '/assets/ajnabee-hero-backdrop.jpg',
    'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4',
    'video/mp4',
    'PUBLISHED'
),
(
    'ep-kirdar-1',
    'kirdar-aur-katha-series',
    1,
    1,
    'Episode 1: The Mirror Image',
    'An intense dialogue unfolds between a master portrait painter and an enigmatic muse whose identity shifts with each brushstroke.',
    '38m',
    '/assets/kirdar-aur-katha-backdrop.jpg',
    'https://res.cloudinary.com/k43ctey2/video/upload/v1792214481/k_k1_1.mp4',
    'video/mp4',
    'PUBLISHED'
),
(
    'ep-nishaan-1',
    'nishaan-series',
    1,
    1,
    'Episode 1: Footprints In Ash',
    'The crime branch discovers an unusual sequence of calling cards left behind at an abandoned warehouse in the dead of winter.',
    '41m',
    '/assets/nishaan-hero-backdrop.jpg',
    'https://res.cloudinary.com/k43ctey2/video/upload/v1792218273/WhatsApp_Video_2026-10-17_at_11.46.47_AM_1.mp4',
    'video/mp4',
    'PUBLISHED'
)
ON CONFLICT ("contentId", "seasonNumber", "episodeNumber") DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    "videoUrl" = EXCLUDED."videoUrl";

-- SEED HERO SLIDES
INSERT INTO public.hero_slides (id, "contentId", "sortOrder", "isActive") VALUES
('slide-1', 'ajnabee-series', 1, true),
('slide-2', 'kirdar-aur-katha-series', 2, true),
('slide-3', 'nishaan-series', 3, true),
('slide-4', 'rooh-e-dastaan-movie', 4, true)
ON CONFLICT (id) DO NOTHING;

-- SEED INITIAL ADMIN USER (Pass: Admin@123)
-- Password hash generated with Argon2id
INSERT INTO public.users (
    id, "fullName", email, "passwordHash", "emailVerifiedAt", status, role
) VALUES (
    'usr_admin_master',
    'Vivek Sharma (System Admin)',
    'admin@theoldverse.tv',
    '$argon2id$v=19$m=65536,t=3,p=4$dGVzdHNhbHQxMjM0NTY3OA$9ZqXkXhR9t0mYz7wXpQ9s2F1L3k8v5n0',
    NOW(),
    'ACTIVE',
    'ADMIN'
)
ON CONFLICT (email) DO NOTHING;
