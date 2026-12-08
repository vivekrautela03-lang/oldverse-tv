import { SupabaseService } from './supabase.service.js';
import { ContentService } from './content.service.js';

export interface ArtistItem {
  id: string;
  name: string;
  slug: string;
  bio?: string;
  profileImage: string;
  coverBanner?: string;
  genre: string;
  country?: string;
  socialLinks?: Record<string, string>;
  isFeatured?: boolean;
}

export interface MusicAlbumItem {
  id: string;
  title: string;
  slug: string;
  artistId: string;
  artistName?: string;
  description?: string;
  artworkUrl: string;
  releaseDate?: string;
  genre: string;
  language?: string;
  albumType: 'SINGLE' | 'EP' | 'ALBUM';
  copyrightInfo?: string;
  isPublished: boolean;
  trackCount?: number;
}

export interface SongItem {
  id: string;
  title: string;
  slug: string;
  artistId: string;
  artistName?: string;
  albumId?: string;
  albumTitle?: string;
  description?: string;
  duration: string;
  durationSeconds?: number;
  audioUrl: string;
  coverArtwork: string;
  genre: string;
  language?: string;
  trackNumber?: number;
  lyrics?: string;
  isExplicit?: boolean;
  isPublished: boolean;
  cloudinaryAssetId?: string;
  cloudinaryPublicId?: string;
  bitrate?: number;
  playCount?: number;
}

export interface MusicVideoItem {
  id: string;
  title: string;
  slug: string;
  artistId: string;
  artistName?: string;
  relatedSongId?: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl: string;
  backdropUrl?: string;
  duration: string;
  genre: string;
  language?: string;
  videoType: 'OFFICIAL' | 'LYRIC' | 'ACOUSTIC' | 'LIVE' | 'BTS';
  isPublished: boolean;
  cloudinaryAssetId?: string;
  cloudinaryPublicId?: string;
  viewCount?: number;
}

export interface PlaylistItem {
  id: string;
  title: string;
  slug: string;
  description?: string;
  artworkUrl: string;
  category: string;
  isFeatured?: boolean;
  isPublic?: boolean;
  songs?: SongItem[];
}

// Initial Seed Data for Music Ecosystem
const DEFAULT_ARTISTS: ArtistItem[] = [
  {
    id: 'art-orchestra',
    name: 'TheOldverse Studio Orchestra',
    slug: 'theoldverse-orchestra',
    bio: 'The original score composers and musical ensemble behind Oldverse TV flagship series and cinematic releases.',
    profileImage: '/assets/ajnabee-hero-backdrop.jpg',
    coverBanner: '/assets/ajnabee-hero-backdrop.jpg',
    genre: 'Cinematic / Acoustic',
    country: 'India',
    isFeatured: true
  },
  {
    id: 'art-aarav-meera',
    name: 'Aarav & Meera Ensemble',
    slug: 'aarav-meera-ensemble',
    bio: 'Vocalists and acoustic instrumentalists behind the viral Ajnabee original romantic soundtrack.',
    profileImage: '/assets/ajnabee-hero-backdrop.jpg',
    coverBanner: '/assets/ajnabee-hero-backdrop.jpg',
    genre: 'Indie Romance',
    country: 'India',
    isFeatured: true
  }
];

const DEFAULT_ALBUMS: MusicAlbumItem[] = [
  {
    id: 'alb-ajnabee-ost',
    title: 'Ajnabee (Original Series Soundtrack)',
    slug: 'ajnabee-soundtrack',
    artistId: 'art-orchestra',
    artistName: 'TheOldverse Studio Orchestra',
    description: 'Complete official soundtrack from the award-winning original romantic drama series.',
    artworkUrl: '/assets/ajnabee-hero-backdrop.jpg',
    releaseDate: '2026-10-15',
    genre: 'Romance / Indie',
    albumType: 'ALBUM',
    isPublished: true,
    trackCount: 4
  },
  {
    id: 'alb-kirdar-ep',
    title: 'Kirdar Aur Katha (Soundscape EP)',
    slug: 'kirdar-soundscape-ep',
    artistId: 'art-orchestra',
    artistName: 'TheOldverse Studio Orchestra',
    description: 'Ambient and acoustic recordings celebrating legendary literary tales.',
    artworkUrl: '/assets/kirdar-hero-backdrop.jpg',
    releaseDate: '2026-10-20',
    genre: 'Folk / Instrumental',
    albumType: 'EP',
    isPublished: true,
    trackCount: 3
  }
];

const DEFAULT_SONGS: SongItem[] = [
  {
    id: 'sng-chai-baatein',
    title: 'Chai & Baatein (Ajnabee Theme)',
    slug: 'chai-aur-baatein',
    artistId: 'art-aarav-meera',
    artistName: 'Aarav & Meera Ensemble',
    albumId: 'alb-ajnabee-ost',
    albumTitle: 'Ajnabee (Original Series Soundtrack)',
    description: 'The defining acoustic melody capturing the innocence of rainy campus conversations.',
    duration: '3m 45s',
    durationSeconds: 225,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/chai_baatein.mp3',
    coverArtwork: '/assets/ajnabee-hero-backdrop.jpg',
    genre: 'Acoustic Indie',
    language: 'Hindi',
    trackNumber: 1,
    lyrics: `Ek cup cutting chai, barasti hui shaam...\nKuch ankahe labz, bas tumhara naam.\nAjnabee the kal tak, aaj dil ki baatein...\nKaash ye rastey kabhi khatam na hotey.`,
    isPublished: true,
    playCount: 12480
  },
  {
    id: 'sng-rastey-anjaane',
    title: 'Rastey Anjaane',
    slug: 'rastey-anjaane',
    artistId: 'art-aarav-meera',
    artistName: 'Aarav & Meera Ensemble',
    albumId: 'alb-ajnabee-ost',
    albumTitle: 'Ajnabee (Original Series Soundtrack)',
    description: 'Soulful acoustic guitar track from Episode 2 of Ajnabee.',
    duration: '4m 12s',
    durationSeconds: 252,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/rastey_anjaane.mp3',
    coverArtwork: '/assets/ajnabee-hero-backdrop.jpg',
    genre: 'Romance',
    language: 'Hindi',
    trackNumber: 2,
    isPublished: true,
    playCount: 8930
  },
  {
    id: 'sng-dastaan-safar',
    title: 'Dastaan Ka Safar',
    slug: 'dastaan-ka-safar',
    artistId: 'art-orchestra',
    artistName: 'TheOldverse Studio Orchestra',
    albumId: 'alb-kirdar-ep',
    albumTitle: 'Kirdar Aur Katha (Soundscape EP)',
    description: 'Cinematic strings and Indian classical bamboo flute instrumental score.',
    duration: '2m 58s',
    durationSeconds: 178,
    audioUrl: 'https://res.cloudinary.com/mumyvkg0/video/upload/v1/oldverse-tv/music/dastaan_safar.mp3',
    coverArtwork: '/assets/kirdar-hero-backdrop.jpg',
    genre: 'Cinematic Instrumental',
    language: 'Instrumental',
    trackNumber: 1,
    isPublished: true,
    playCount: 5410
  }
];

const DEFAULT_MUSIC_VIDEOS: MusicVideoItem[] = [
  {
    id: 'mv-chai-baatein',
    title: 'Chai & Baatein — Official Music Video',
    slug: 'chai-baatein-music-video',
    artistId: 'art-aarav-meera',
    artistName: 'Aarav & Meera Ensemble',
    relatedSongId: 'sng-chai-baatein',
    description: 'Official cinematic music video capturing the iconic rain and campus moments of Ajnabee.',
    videoUrl: 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4',
    thumbnailUrl: '/assets/ajnabee-hero-backdrop.jpg',
    backdropUrl: '/assets/ajnabee-hero-backdrop.jpg',
    duration: '3m 45s',
    genre: 'Indie Romance',
    language: 'Hindi',
    videoType: 'OFFICIAL',
    isPublished: true,
    viewCount: 38200
  }
];

const DEFAULT_PLAYLISTS: PlaylistItem[] = [
  {
    id: 'pl-coffeehouse',
    title: 'Oldverse Coffeehouse Acoustic',
    slug: 'oldverse-coffeehouse',
    description: 'Warm acoustic tracks, gentle strings, and soulful vocals from Oldverse Originals.',
    artworkUrl: '/assets/ajnabee-hero-backdrop.jpg',
    category: 'ACOUSTIC',
    isFeatured: true,
    isPublic: true,
    songs: [DEFAULT_SONGS[0], DEFAULT_SONGS[1]]
  }
];

export class MusicService {
  private static artists = [...DEFAULT_ARTISTS];
  private static albums = [...DEFAULT_ALBUMS];
  private static songs = [...DEFAULT_SONGS];
  private static musicVideos = [...DEFAULT_MUSIC_VIDEOS];
  private static playlists = [...DEFAULT_PLAYLISTS];

  // --------------------------------------------------------------------------
  // ARTISTS
  // --------------------------------------------------------------------------
  static getArtists(): ArtistItem[] {
    return [...this.artists];
  }

  static getArtistById(id: string): ArtistItem | undefined {
    return this.artists.find((a) => a.id === id || a.slug === id);
  }

  static upsertArtist(artist: ArtistItem): ArtistItem {
    const idx = this.artists.findIndex((a) => a.id === artist.id || a.slug === artist.slug);
    if (idx !== -1) {
      this.artists[idx] = { ...this.artists[idx], ...artist };
      ContentService.logActivity('Artist Updated', 'Administrator', `Updated artist profile "${artist.name}"`, 'content');
      return this.artists[idx];
    } else {
      const newArtist = {
        ...artist,
        id: artist.id || `art_${Date.now()}`
      };
      this.artists.push(newArtist);
      ContentService.logActivity('Artist Created', 'Administrator', `Added new artist "${newArtist.name}"`, 'content');
      return newArtist;
    }
  }

  static deleteArtist(id: string): boolean {
    const idx = this.artists.findIndex((a) => a.id === id);
    if (idx !== -1) {
      const name = this.artists[idx].name;
      this.artists.splice(idx, 1);
      ContentService.logActivity('Artist Deleted', 'Administrator', `Deleted artist "${name}"`, 'content');
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // ALBUMS
  // --------------------------------------------------------------------------
  static getAlbums(): MusicAlbumItem[] {
    return [...this.albums];
  }

  static getAlbumById(id: string): MusicAlbumItem | undefined {
    return this.albums.find((a) => a.id === id || a.slug === id);
  }

  static upsertAlbum(album: MusicAlbumItem): MusicAlbumItem {
    const artist = this.artists.find((a) => a.id === album.artistId);
    if (artist) {
      album.artistName = artist.name;
    }

    const idx = this.albums.findIndex((a) => a.id === album.id || a.slug === album.slug);
    if (idx !== -1) {
      this.albums[idx] = { ...this.albums[idx], ...album };
      ContentService.logActivity('Album Updated', 'Administrator', `Updated album "${album.title}"`, 'content');
      return this.albums[idx];
    } else {
      const newAlbum = {
        ...album,
        id: album.id || `alb_${Date.now()}`
      };
      this.albums.push(newAlbum);
      ContentService.logActivity('Album Created', 'Administrator', `Created new album "${newAlbum.title}"`, 'content');
      return newAlbum;
    }
  }

  static deleteAlbum(id: string): boolean {
    const idx = this.albums.findIndex((a) => a.id === id);
    if (idx !== -1) {
      const title = this.albums[idx].title;
      this.albums.splice(idx, 1);
      ContentService.logActivity('Album Deleted', 'Administrator', `Deleted album "${title}"`, 'content');
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // SONGS
  // --------------------------------------------------------------------------
  static getSongs(): SongItem[] {
    return [...this.songs];
  }

  static getSongById(id: string): SongItem | undefined {
    return this.songs.find((s) => s.id === id || s.slug === id);
  }

  static upsertSong(song: SongItem): SongItem {
    const artist = this.artists.find((a) => a.id === song.artistId);
    if (artist) song.artistName = artist.name;

    const album = this.albums.find((al) => al.id === song.albumId);
    if (album) song.albumTitle = album.title;

    const idx = this.songs.findIndex((s) => s.id === song.id || s.slug === song.slug);
    if (idx !== -1) {
      this.songs[idx] = { ...this.songs[idx], ...song };
      ContentService.logActivity('Song Updated', 'Administrator', `Updated track "${song.title}"`, 'content');
      return this.songs[idx];
    } else {
      const newSong = {
        ...song,
        id: song.id || `sng_${Date.now()}`,
        playCount: song.playCount || 0
      };
      this.songs.push(newSong);
      ContentService.logActivity('Song Created', 'Administrator', `Added new track "${newSong.title}"`, 'content');
      return newSong;
    }
  }

  static deleteSong(id: string): boolean {
    const idx = this.songs.findIndex((s) => s.id === id);
    if (idx !== -1) {
      const title = this.songs[idx].title;
      this.songs.splice(idx, 1);
      ContentService.logActivity('Song Deleted', 'Administrator', `Deleted track "${title}"`, 'content');
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // MUSIC VIDEOS
  // --------------------------------------------------------------------------
  static getMusicVideos(): MusicVideoItem[] {
    return [...this.musicVideos];
  }

  static getMusicVideoById(id: string): MusicVideoItem | undefined {
    return this.musicVideos.find((v) => v.id === id || v.slug === id);
  }

  static upsertMusicVideo(video: MusicVideoItem): MusicVideoItem {
    const artist = this.artists.find((a) => a.id === video.artistId);
    if (artist) video.artistName = artist.name;

    const idx = this.musicVideos.findIndex((v) => v.id === video.id || v.slug === video.slug);
    if (idx !== -1) {
      this.musicVideos[idx] = { ...this.musicVideos[idx], ...video };
      ContentService.logActivity('Music Video Updated', 'Administrator', `Updated music video "${video.title}"`, 'content');
      return this.musicVideos[idx];
    } else {
      const newVideo = {
        ...video,
        id: video.id || `mv_${Date.now()}`,
        viewCount: video.viewCount || 0
      };
      this.musicVideos.push(newVideo);
      ContentService.logActivity('Music Video Created', 'Administrator', `Added music video "${newVideo.title}"`, 'content');
      return newVideo;
    }
  }

  static deleteMusicVideo(id: string): boolean {
    const idx = this.musicVideos.findIndex((v) => v.id === id);
    if (idx !== -1) {
      const title = this.musicVideos[idx].title;
      this.musicVideos.splice(idx, 1);
      ContentService.logActivity('Music Video Deleted', 'Administrator', `Deleted music video "${title}"`, 'content');
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // PLAYLISTS
  // --------------------------------------------------------------------------
  static getPlaylists(): PlaylistItem[] {
    return [...this.playlists];
  }

  static getPlaylistById(id: string): PlaylistItem | undefined {
    return this.playlists.find((p) => p.id === id || p.slug === id);
  }

  static upsertPlaylist(playlist: PlaylistItem): PlaylistItem {
    const idx = this.playlists.findIndex((p) => p.id === playlist.id || p.slug === playlist.slug);
    if (idx !== -1) {
      this.playlists[idx] = { ...this.playlists[idx], ...playlist };
      ContentService.logActivity('Playlist Updated', 'Administrator', `Updated playlist "${playlist.title}"`, 'content');
      return this.playlists[idx];
    } else {
      const newPlaylist = {
        ...playlist,
        id: playlist.id || `pl_${Date.now()}`,
        songs: playlist.songs || []
      };
      this.playlists.push(newPlaylist);
      ContentService.logActivity('Playlist Created', 'Administrator', `Created playlist "${newPlaylist.title}"`, 'content');
      return newPlaylist;
    }
  }

  static deletePlaylist(id: string): boolean {
    const idx = this.playlists.findIndex((p) => p.id === id);
    if (idx !== -1) {
      const title = this.playlists[idx].title;
      this.playlists.splice(idx, 1);
      ContentService.logActivity('Playlist Deleted', 'Administrator', `Deleted playlist "${title}"`, 'content');
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // UNIFIED CATALOG FOR PUBLIC OTT
  // --------------------------------------------------------------------------
  static getMusicCatalog() {
    return {
      featuredSongs: this.songs.filter((s) => s.isPublished),
      albums: this.albums.filter((a) => a.isPublished),
      artists: this.artists,
      musicVideos: this.musicVideos.filter((v) => v.isPublished),
      curatedPlaylists: this.playlists.filter((p) => p.isPublic)
    };
  }
}
