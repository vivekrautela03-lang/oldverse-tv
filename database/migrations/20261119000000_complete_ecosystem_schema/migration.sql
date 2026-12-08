-- ==============================================================================
-- Migration: Complete OTT Ecosystem Database Architecture (24 Core Entities)
-- Platform: OLDVERSE TV & OLDVERSE STUDIO (TheOldverse Productions)
-- ==============================================================================

-- 1. Create Enums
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

-- 2. Core Users Table
CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "passwordHash" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP(3),
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "users_email_idx" ON "users"("email");
CREATE INDEX IF NOT EXISTS "users_status_idx" ON "users"("status");
CREATE INDEX IF NOT EXISTS "users_role_idx" ON "users"("role");

-- 3. Sessions & Tokens
CREATE TABLE IF NOT EXISTS "sessions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "sessions_userId_idx" ON "sessions"("userId");
CREATE INDEX IF NOT EXISTS "sessions_tokenHash_idx" ON "sessions"("tokenHash");
CREATE INDEX IF NOT EXISTS "sessions_expiresAt_idx" ON "sessions"("expiresAt");

CREATE TABLE IF NOT EXISTS "email_verification_tokens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "email_verification_tokens_userId_idx" ON "email_verification_tokens"("userId");
CREATE INDEX IF NOT EXISTS "email_verification_tokens_tokenHash_idx" ON "email_verification_tokens"("tokenHash");
CREATE INDEX IF NOT EXISTS "email_verification_tokens_expiresAt_idx" ON "email_verification_tokens"("expiresAt");

CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "password_reset_tokens_userId_idx" ON "password_reset_tokens"("userId");
CREATE INDEX IF NOT EXISTS "password_reset_tokens_tokenHash_idx" ON "password_reset_tokens"("tokenHash");
CREATE INDEX IF NOT EXISTS "password_reset_tokens_expiresAt_idx" ON "password_reset_tokens"("expiresAt");

-- 4. Content Items (Catalogue)
CREATE TABLE IF NOT EXISTS "content_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL UNIQUE,
    "type" "ContentType" NOT NULL DEFAULT 'MOVIE',
    "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "synopsis" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "kicker" TEXT,
    "tagline" TEXT,
    "releaseYear" INTEGER NOT NULL,
    "runtimeMinutes" INTEGER,
    "maturityRating" TEXT NOT NULL DEFAULT 'U/A 13+',
    "matchScore" INTEGER NOT NULL DEFAULT 95,
    "language" TEXT NOT NULL DEFAULT 'Hindi',
    "audioLanguages" TEXT[] DEFAULT ARRAY['Hindi']::TEXT[],
    "subtitleLanguages" TEXT[] DEFAULT ARRAY['English']::TEXT[],
    "isOriginal" BOOLEAN NOT NULL DEFAULT false,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "posterUrl" TEXT NOT NULL,
    "backdropUrl" TEXT NOT NULL,
    "trailerUrl" TEXT,
    "videoUrl" TEXT,
    "streamType" TEXT NOT NULL DEFAULT 'video/mp4',
    "castMembers" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "crewMembers" JSONB DEFAULT '[]'::JSONB,
    "director" TEXT,
    "producer" TEXT,
    "distributionRights" TEXT,
    "copyrightNotice" TEXT,
    "publishedAt" TIMESTAMP(3),
    "scheduledPublishAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "content_items_slug_idx" ON "content_items"("slug");
CREATE INDEX IF NOT EXISTS "content_items_type_idx" ON "content_items"("type");
CREATE INDEX IF NOT EXISTS "content_items_status_idx" ON "content_items"("status");
CREATE INDEX IF NOT EXISTS "content_items_isOriginal_idx" ON "content_items"("isOriginal");
CREATE INDEX IF NOT EXISTS "content_items_isFeatured_idx" ON "content_items"("isFeatured");

-- 5. Genres
CREATE TABLE IF NOT EXISTS "genres" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL UNIQUE,
    "slug" TEXT NOT NULL UNIQUE,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "content_genres" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contentId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "genreId" TEXT NOT NULL REFERENCES "genres"("id") ON DELETE CASCADE,
    CONSTRAINT "content_genres_contentId_genreId_key" UNIQUE ("contentId", "genreId")
);

CREATE INDEX IF NOT EXISTS "content_genres_contentId_idx" ON "content_genres"("contentId");
CREATE INDEX IF NOT EXISTS "content_genres_genreId_idx" ON "content_genres"("genreId");

-- 6. Seasons & Episodes
CREATE TABLE IF NOT EXISTS "seasons" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "seriesId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "seasonNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "synopsis" TEXT,
    "posterUrl" TEXT,
    "releaseYear" INTEGER,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "seasons_seriesId_seasonNumber_key" UNIQUE ("seriesId", "seasonNumber")
);

CREATE INDEX IF NOT EXISTS "seasons_seriesId_idx" ON "seasons"("seriesId");

CREATE TABLE IF NOT EXISTS "episodes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "seasonId" TEXT NOT NULL REFERENCES "seasons"("id") ON DELETE CASCADE,
    "seriesId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "episodeNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "synopsis" TEXT NOT NULL,
    "durationSeconds" INTEGER NOT NULL DEFAULT 2400,
    "videoUrl" TEXT NOT NULL,
    "streamType" TEXT NOT NULL DEFAULT 'video/mp4',
    "thumbnailUrl" TEXT NOT NULL,
    "introStartSeconds" INTEGER,
    "introEndSeconds" INTEGER,
    "creditsStartSeconds" INTEGER,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "episodes_seasonId_episodeNumber_key" UNIQUE ("seasonId", "episodeNumber")
);

CREATE INDEX IF NOT EXISTS "episodes_seriesId_idx" ON "episodes"("seriesId");
CREATE INDEX IF NOT EXISTS "episodes_seasonId_idx" ON "episodes"("seasonId");

-- 7. Media Assets & Renditions
CREATE TABLE IF NOT EXISTS "media_assets" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contentId" TEXT REFERENCES "content_items"("id") ON DELETE SET NULL,
    "episodeId" TEXT REFERENCES "episodes"("id") ON DELETE SET NULL,
    "assetType" "AssetType" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" BIGINT NOT NULL DEFAULT 0,
    "checksumSha256" TEXT,
    "status" "AssetStatus" NOT NULL DEFAULT 'UPLOADING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "media_assets_contentId_idx" ON "media_assets"("contentId");
CREATE INDEX IF NOT EXISTS "media_assets_episodeId_idx" ON "media_assets"("episodeId");
CREATE INDEX IF NOT EXISTS "media_assets_assetType_idx" ON "media_assets"("assetType");
CREATE INDEX IF NOT EXISTS "media_assets_status_idx" ON "media_assets"("status");

CREATE TABLE IF NOT EXISTS "media_renditions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mediaAssetId" TEXT NOT NULL REFERENCES "media_assets"("id") ON DELETE CASCADE,
    "resolution" TEXT NOT NULL,
    "bitrateKbps" INTEGER NOT NULL,
    "codec" TEXT NOT NULL DEFAULT 'h264',
    "manifestUrl" TEXT NOT NULL,
    "segmentPattern" TEXT NOT NULL,
    "fileSizeBytes" BIGINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "media_renditions_mediaAssetId_idx" ON "media_renditions"("mediaAssetId");

CREATE TABLE IF NOT EXISTS "media_processing_jobs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mediaAssetId" TEXT NOT NULL REFERENCES "media_assets"("id") ON DELETE CASCADE,
    "originalFilePath" TEXT NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "progressPercent" INTEGER NOT NULL DEFAULT 0,
    "currentStage" TEXT NOT NULL DEFAULT 'Initialized',
    "errorLog" TEXT,
    "renditionsCreated" JSONB DEFAULT '[]'::JSONB,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "media_processing_jobs_mediaAssetId_idx" ON "media_processing_jobs"("mediaAssetId");
CREATE INDEX IF NOT EXISTS "media_processing_jobs_status_idx" ON "media_processing_jobs"("status");

-- 8. Homepage Layout & Curated Rows
CREATE TABLE IF NOT EXISTS "homepage_layouts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "version" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL DEFAULT 'Default Layout',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "publishedAt" TIMESTAMP(3),
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "hero_slides" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contentId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "kicker" TEXT,
    "titleOverride" TEXT,
    "tagline" TEXT,
    "narrativeParagraphs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "backdropOverride" TEXT,
    "ctaText" TEXT NOT NULL DEFAULT 'Play',
    "ctaUrl" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "hero_slides_contentId_idx" ON "hero_slides"("contentId");
CREATE INDEX IF NOT EXISTS "hero_slides_isActive_idx" ON "hero_slides"("isActive");

CREATE TABLE IF NOT EXISTS "curated_rows" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "rowType" "CuratedRowType" NOT NULL DEFAULT 'CUSTOM',
    "genreSlug" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "curated_rows_rowType_idx" ON "curated_rows"("rowType");
CREATE INDEX IF NOT EXISTS "curated_rows_isActive_idx" ON "curated_rows"("isActive");

CREATE TABLE IF NOT EXISTS "curated_row_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "curatedRowId" TEXT NOT NULL REFERENCES "curated_rows"("id") ON DELETE CASCADE,
    "contentId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "curated_row_items_curatedRowId_contentId_key" UNIQUE ("curatedRowId", "contentId")
);

CREATE INDEX IF NOT EXISTS "curated_row_items_curatedRowId_idx" ON "curated_row_items"("curatedRowId");
CREATE INDEX IF NOT EXISTS "curated_row_items_contentId_idx" ON "curated_row_items"("contentId");

-- 9. Playback & Watch Events
CREATE TABLE IF NOT EXISTS "playback_progresses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "contentId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "episodeId" TEXT REFERENCES "episodes"("id") ON DELETE SET NULL,
    "currentTimeSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "durationSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "progressPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "lastWatchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "playback_progresses_userId_contentId_episodeId_key" UNIQUE ("userId", "contentId", "episodeId")
);

CREATE INDEX IF NOT EXISTS "playback_progresses_userId_idx" ON "playback_progresses"("userId");
CREATE INDEX IF NOT EXISTS "playback_progresses_contentId_idx" ON "playback_progresses"("contentId");
CREATE INDEX IF NOT EXISTS "playback_progresses_lastWatchedAt_idx" ON "playback_progresses"("lastWatchedAt");

CREATE TABLE IF NOT EXISTS "watch_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
    "contentId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "episodeId" TEXT REFERENCES "episodes"("id") ON DELETE SET NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceType" TEXT NOT NULL DEFAULT 'Desktop',
    "watchDurationSeconds" INTEGER NOT NULL DEFAULT 0,
    "isQualifiedView" BOOLEAN NOT NULL DEFAULT false,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "watch_events_userId_idx" ON "watch_events"("userId");
CREATE INDEX IF NOT EXISTS "watch_events_contentId_idx" ON "watch_events"("contentId");
CREATE INDEX IF NOT EXISTS "watch_events_isQualifiedView_idx" ON "watch_events"("isQualifiedView");
CREATE INDEX IF NOT EXISTS "watch_events_createdAt_idx" ON "watch_events"("createdAt");

-- 10. Reviews & Ratings
CREATE TABLE IF NOT EXISTS "reviews" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "contentId" TEXT NOT NULL REFERENCES "content_items"("id") ON DELETE CASCADE,
    "ratingValue" INTEGER NOT NULL DEFAULT 5,
    "reviewTitle" TEXT,
    "reviewBody" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "moderationReason" TEXT,
    "moderatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "reviews_userId_idx" ON "reviews"("userId");
CREATE INDEX IF NOT EXISTS "reviews_contentId_idx" ON "reviews"("contentId");
CREATE INDEX IF NOT EXISTS "reviews_status_idx" ON "reviews"("status");

-- 11. Notifications
CREATE TABLE IF NOT EXISTS "notifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "targetAudience" TEXT NOT NULL DEFAULT 'ALL',
    "type" "NotificationType" NOT NULL DEFAULT 'ANNOUNCEMENT',
    "isSent" BOOLEAN NOT NULL DEFAULT false,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "notifications_isSent_idx" ON "notifications"("isSent");
CREATE INDEX IF NOT EXISTS "notifications_createdAt_idx" ON "notifications"("createdAt");

-- 12. Settings & Logs
CREATE TABLE IF NOT EXISTS "system_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL UNIQUE,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "admin_activity_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "action" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "detailsJson" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "admin_activity_logs_userId_idx" ON "admin_activity_logs"("userId");
CREATE INDEX IF NOT EXISTS "admin_activity_logs_action_idx" ON "admin_activity_logs"("action");
CREATE INDEX IF NOT EXISTS "admin_activity_logs_resourceType_idx" ON "admin_activity_logs"("resourceType");
CREATE INDEX IF NOT EXISTS "admin_activity_logs_createdAt_idx" ON "admin_activity_logs"("createdAt");

-- 13. Legal Policies CMS
CREATE TABLE IF NOT EXISTS "legal_policies" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "title" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "contentMarkdown" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "effectiveDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
