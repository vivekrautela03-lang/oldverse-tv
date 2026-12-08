-- ==============================================================================
-- THEOLDVERSE OTT PLATFORM (OTV) — MUSIC & CLOUDINARY UNIFIED EXTENSION
-- Tables for: Artists, Music Albums, Songs, Music Videos, Playlists, Tracks
-- Cloudinary Media Asset Enhancement
-- ==============================================================================

-- 1. ARTISTS
CREATE TABLE IF NOT EXISTS public.artists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    bio TEXT,
    profile_image TEXT,
    cover_banner TEXT,
    genre VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    social_links JSONB DEFAULT '{}',
    is_featured BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. MUSIC ALBUMS
CREATE TABLE IF NOT EXISTS public.music_albums (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    artist_id UUID REFERENCES public.artists(id) ON DELETE SET NULL,
    description TEXT,
    artwork_url TEXT,
    release_date DATE,
    genre VARCHAR(100),
    language VARCHAR(50) DEFAULT 'Hindi',
    album_type VARCHAR(50) DEFAULT 'ALBUM',
    copyright_info TEXT,
    is_published BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SONGS
CREATE TABLE IF NOT EXISTS public.songs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    artist_id UUID REFERENCES public.artists(id) ON DELETE SET NULL,
    album_id UUID REFERENCES public.music_albums(id) ON DELETE SET NULL,
    description TEXT,
    duration VARCHAR(50) DEFAULT '3m 30s',
    duration_seconds INT DEFAULT 210,
    audio_url TEXT NOT NULL,
    cover_artwork TEXT,
    genre VARCHAR(100),
    language VARCHAR(50) DEFAULT 'Hindi',
    track_number INT DEFAULT 1,
    lyrics TEXT,
    synchronized_lyrics JSONB,
    is_explicit BOOLEAN DEFAULT false,
    is_published BOOLEAN DEFAULT true,
    cloudinary_asset_id VARCHAR(255),
    cloudinary_public_id VARCHAR(255),
    bitrate INT,
    play_count BIGINT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. MUSIC VIDEOS
CREATE TABLE IF NOT EXISTS public.music_videos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    artist_id UUID REFERENCES public.artists(id) ON DELETE SET NULL,
    related_song_id UUID REFERENCES public.songs(id) ON DELETE SET NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    thumbnail_url TEXT,
    backdrop_url TEXT,
    duration VARCHAR(50) DEFAULT '4m 15s',
    genre VARCHAR(100),
    language VARCHAR(50) DEFAULT 'Hindi',
    video_type VARCHAR(50) DEFAULT 'OFFICIAL',
    is_published BOOLEAN DEFAULT true,
    cloudinary_asset_id VARCHAR(255),
    cloudinary_public_id VARCHAR(255),
    view_count BIGINT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PLAYLISTS
CREATE TABLE IF NOT EXISTS public.playlists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    artwork_url TEXT,
    category VARCHAR(100) DEFAULT 'EDITORIAL',
    is_featured BOOLEAN DEFAULT false,
    is_public BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. PLAYLIST TRACKS
CREATE TABLE IF NOT EXISTS public.playlist_tracks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    playlist_id UUID NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
    song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
    track_order INT NOT NULL DEFAULT 1,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_playlist_song UNIQUE (playlist_id, song_id)
);

-- 7. ENHANCE MEDIA_ASSETS WITH CLOUDINARY ATTRIBUTES
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS cloudinary_asset_id VARCHAR(255);
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS cloudinary_public_id VARCHAR(255);
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS delivery_url TEXT;
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS resource_type VARCHAR(50);
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS format VARCHAR(50);
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS width INT;
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS height INT;
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS duration NUMERIC;
ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS folder VARCHAR(255);

-- 8. INDEXES FOR HIGH-PERFORMANCE OTT LOOKUPS
CREATE INDEX IF NOT EXISTS idx_songs_artist ON public.songs(artist_id);
CREATE INDEX IF NOT EXISTS idx_songs_album ON public.songs(album_id);
CREATE INDEX IF NOT EXISTS idx_songs_published ON public.songs(is_published);
CREATE INDEX IF NOT EXISTS idx_music_videos_artist ON public.music_videos(artist_id);
CREATE INDEX IF NOT EXISTS idx_playlist_tracks_playlist ON public.playlist_tracks(playlist_id);

-- 9. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.music_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.music_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlist_tracks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY "Allow public read artists" ON public.artists FOR SELECT USING (true);
    CREATE POLICY "Allow service_role all artists" ON public.artists FOR ALL TO service_role USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Allow public read published music_albums" ON public.music_albums FOR SELECT USING (is_published = true);
    CREATE POLICY "Allow service_role all music_albums" ON public.music_albums FOR ALL TO service_role USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Allow public read published songs" ON public.songs FOR SELECT USING (is_published = true);
    CREATE POLICY "Allow service_role all songs" ON public.songs FOR ALL TO service_role USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Allow public read published music_videos" ON public.music_videos FOR SELECT USING (is_published = true);
    CREATE POLICY "Allow service_role all music_videos" ON public.music_videos FOR ALL TO service_role USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Allow public read published playlists" ON public.playlists FOR SELECT USING (is_public = true);
    CREATE POLICY "Allow service_role all playlists" ON public.playlists FOR ALL TO service_role USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Allow public read playlist_tracks" ON public.playlist_tracks FOR SELECT USING (true);
    CREATE POLICY "Allow service_role all playlist_tracks" ON public.playlist_tracks FOR ALL TO service_role USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 10. SEED INITIAL OLDVERSE MUSIC ARTISTS & PRODUCTIONS
INSERT INTO public.artists (id, name, slug, bio, profile_image, genre, is_featured)
VALUES 
    ('a1111111-1111-1111-1111-111111111111', 'TheOldverse Studio Orchestra', 'theoldverse-orchestra', 'The original score composers and musical ensemble behind Oldverse TV flagship series and cinematic releases.', '/assets/ajnabee-hero-backdrop.jpg', 'Cinematic / Acoustic', true),
    ('a2222222-2222-2222-2222-222222222222', 'Aarav & Meera Ensemble', 'aarav-meera-ensemble', 'Vocalists and acoustic instrumentalists behind the viral Ajnabee original soundtrack.', '/assets/ajnabee-hero-backdrop.jpg', 'Indie Romance', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.music_albums (id, title, slug, artist_id, description, artwork_url, genre, album_type, is_published)
VALUES 
    ('b1111111-1111-1111-1111-111111111111', 'Ajnabee (Original Series Soundtrack)', 'ajnabee-soundtrack', 'a1111111-1111-1111-1111-111111111111', 'Complete official soundtrack from the award-winning original romantic drama series.', '/assets/ajnabee-hero-backdrop.jpg', 'Romance / Indie', 'ALBUM', true),
    ('b2222222-2222-2222-2222-222222222222', 'Kirdar Aur Katha (Soundscape EP)', 'kirdar-soundscape-ep', 'a1111111-1111-1111-1111-111111111111', 'Ambient and acoustic recordings celebrating legendary literary tales.', '/assets/kirdar-hero-backdrop.jpg', 'Folk / Instrumental', 'EP', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.songs (id, title, slug, artist_id, album_id, duration, duration_seconds, audio_url, cover_artwork, genre, is_published)
VALUES 
    ('c1111111-1111-1111-1111-111111111111', 'Chai & Baatein (Ajnabee Theme)', 'chai-aur-baatein', 'a2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111', '3m 45s', 225, 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/chai_baatein.mp3', '/assets/ajnabee-hero-backdrop.jpg', 'Acoustic Indie', true),
    ('c2222222-2222-2222-2222-222222222222', 'Rastey Anjaane', 'rastey-anjaane', 'a2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111', '4m 12s', 252, 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/rastey_anjaane.mp3', '/assets/ajnabee-hero-backdrop.jpg', 'Romance', true),
    ('c3333333-3333-3333-3333-333333333333', 'Dastaan Ka Safar', 'dastaan-ka-safar', 'a1111111-1111-1111-1111-111111111111', 'b2222222-2222-2222-2222-222222222222', '2m 58s', 178, 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/dastaan_safar.mp3', '/assets/kirdar-hero-backdrop.jpg', 'Cinematic Instrumental', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.music_videos (id, title, slug, artist_id, related_song_id, description, video_url, thumbnail_url, duration, genre, is_published)
VALUES 
    ('d1111111-1111-1111-1111-111111111111', 'Chai & Baatein — Official Music Video', 'chai-baatein-music-video', 'a2222222-2222-2222-2222-222222222222', 'c1111111-1111-1111-1111-111111111111', 'Official cinematic music video capturing the iconic rain and campus moments of Ajnabee.', 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4', '/assets/ajnabee-hero-backdrop.jpg', '3m 45s', 'Indie Romance', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.playlists (id, title, slug, description, artwork_url, category, is_featured, is_public)
VALUES 
    ('e1111111-1111-1111-1111-111111111111', 'Oldverse Coffeehouse Acoustic', 'oldverse-coffeehouse', 'Warm acoustic tracks, gentle strings, and soulful vocals from Oldverse Originals.', '/assets/ajnabee-hero-backdrop.jpg', 'ACOUSTIC', true, true)
ON CONFLICT (slug) DO NOTHING;
