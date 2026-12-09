/**
 * Typed API Client for TheOldverse OTT Authentication
 * Strictly uses credentials: 'include' for secure HttpOnly cookie session handling.
 */

export interface ViewerProfile {
  id: string;
  name: string;
  avatarId: string;
  isKids: boolean;
  maturityRating: 'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+';
  language: 'en' | 'hi';
}

export interface PlaybackPreferences {
  quality: 'auto' | '4k' | '1080p' | '720p' | 'data-saver';
  audio: 'original' | 'hi' | 'en';
  subtitles: 'off' | 'en' | 'hi';
  subtitleSize: 'small' | 'medium' | 'large';
  autoplayNext: boolean;
  autoplayPreviews: boolean;
  skipIntro: boolean;
}

export interface NotificationPreferences {
  newReleases: boolean;
  recommendations: boolean;
  watchlistUpdates: boolean;
  securityAlerts: boolean;
}

export interface UserPreferences {
  avatarId: string;
  bio: string;
  handle: string;
  displayLanguage: 'en' | 'hi';
  maturityRating: 'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+';
  kidsMode: boolean;
  favoriteGenres: string[];
  profiles: ViewerProfile[];
  activeProfileId: string;
  myListIds: string[];
  playback: PlaybackPreferences;
  notifications: NotificationPreferences;
}

export interface UpdateProfilePayload {
  fullName?: string;
  avatarId?: string;
  bio?: string;
  handle?: string;
  displayLanguage?: 'en' | 'hi';
  maturityRating?: 'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+';
  kidsMode?: boolean;
  favoriteGenres?: string[];
  profiles?: ViewerProfile[];
  activeProfileId?: string;
  myListIds?: string[];
  playback?: Partial<PlaybackPreferences>;
  notifications?: Partial<NotificationPreferences>;
}

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  role: 'USER' | 'ADMIN' | 'OWNER' | 'EDITOR' | 'MODERATOR';
  createdAt: string;
  preferences?: UserPreferences;
}

export interface ApiError {
  error: string;
  message: string;
  details?: Array<{ field: string; message: string }>;
}

function resolveApiUrl(endpoint: string): string {
  if (typeof window !== 'undefined') {
    return endpoint;
  }
  const rawBase = process.env.BACKEND_URL || process.env.INTERNAL_API_URL || 'http://localhost:4000';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return new URL(endpoint.replace(/^\//, ''), normalizedBase).toString();
}

function readCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)theoldverse_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function ensureCsrfToken(): Promise<string | null> {
  const existing = readCsrfTokenFromCookie();
  if (existing && existing.length >= 32) return existing;
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/v1/auth/csrf', {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    });
    if (res.ok) {
      const json = await res.json().catch(() => null);
      if (json?.csrfToken) return json.csrfToken;
    }
  } catch {
    // Fall through to cookie check
  }
  return readCsrfTokenFromCookie();
}

async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = resolveApiUrl(endpoint);
  const method = (options.method || 'GET').toUpperCase();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string>)
  };

  // Only attach Content-Type when there is a body or explicit header
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }

  // SEC-02: Attach double-submit CSRF token on state-changing requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !headers['X-CSRF-Token']) {
    const csrfToken = await ensureCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const res = await fetch(url, {
    ...options,
    credentials: 'include', // Always send and accept session cookies
    headers
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    let formattedMessage = `Request failed with status ${res.status}`;
    if (data) {
      if (Array.isArray(data.details) && data.details.length > 0) {
        formattedMessage = data.details.map((d: any) => d.message).join('. ');
      } else if (data.message) {
        formattedMessage = data.message;
      }
    }

    const error: ApiError = {
      error: data?.error || 'HTTP_ERROR',
      message: formattedMessage,
      details: data?.details
    };
    throw error;
  }

  return data as T;
}

export const authApi = {
  async register(payload: { fullName: string; email: string; password: string }) {
    return fetchApi<{
      message: string;
      user: SafeUser;
      accountCreatedInDatabase?: boolean;
      emailSent: boolean;
      emailProvider?: string;
      emailDeliveryWarning?: string;
      requiresEmailVerification?: boolean;
      otpLength?: number;
      autoLogin?: boolean;
    }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async verifyOtp(payload: { email: string; otp: string }) {
    return fetchApi<{
      success: boolean;
      message: string;
      user: SafeUser;
      autoLogin?: boolean;
    }>('/api/v1/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async resendVerification(payload: { email: string }) {
    return fetchApi<{
      success: boolean;
      emailSent?: boolean;
      emailDeliveryWarning?: string;
      message: string;
    }>('/api/v1/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async login(payload: { email: string; password: string }) {
    return fetchApi<{
      message: string;
      user: SafeUser;
    }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async me(): Promise<{ user: SafeUser }> {
    return fetchApi<{ user: SafeUser }>('/api/v1/auth/me', {
      method: 'GET'
    });
  },

  async logout(): Promise<{ message: string }> {
    return fetchApi<{ message: string }>('/api/v1/auth/logout', {
      method: 'POST',
      body: JSON.stringify({})
    });
  },

  async verifyEmail(payload: {
    token?: string;
    tokenHash?: string;
    type?: string;
    accessToken?: string;
    refreshToken?: string;
    code?: string;
    email?: string;
  }) {
    return fetchApi<{
      message: string;
      user: SafeUser;
      autoLogin?: boolean;
    }>('/api/v1/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async forgotPassword(payload: { email: string }) {
    return fetchApi<{
      message: string;
    }>('/api/v1/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async resetPassword(payload: {
    token?: string;
    tokenHash?: string;
    accessToken?: string;
    refreshToken?: string;
    newPassword: string;
  }) {
    return fetchApi<{
      message: string;
    }>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateProfile(payload: UpdateProfilePayload) {
    return fetchApi<{
      message: string;
      user: SafeUser;
    }>('/api/v1/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async changePassword(payload: { currentPassword: string; newPassword: string }) {
    return fetchApi<{
      success: boolean;
      message: string;
    }>('/api/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async logoutAll(): Promise<{ message: string }> {
    return fetchApi<{ message: string }>('/api/v1/auth/logout-all', {
      method: 'POST',
      body: JSON.stringify({})
    });
  }
};

export interface EpisodeItem {
  id: string;
  episodeNumber: number;
  title: string;
  duration: string;
  description: string;
  thumbnail: string;
  videoUrl: string;
  streamType?: 'video/mp4' | 'application/x-mpegURL';
}

export interface ShowItem {
  id: string;
  title: string;
  kicker?: string;
  backdrop: string;
  matchScore: number;
  maturity: string;
  durationOrSeasons: string;
  genres: string[];
  description: string;
  tagline?: string;
  narrativeParagraphs?: string[];
  badges?: Array<{ text: string; isAccent?: boolean }>;
  progress?: number;
  isOriginal?: boolean;
  videoUrl: string;
  streamType?: 'video/mp4' | 'application/x-mpegURL';
  episodes?: EpisodeItem[];
}

export interface HeroSlideItem extends ShowItem {
  kicker: string;
  tagline: string;
  narrativeParagraphs: string[];
  badges: Array<{ text: string; isAccent?: boolean }>;
}

export interface CatalogData {
  heroSlides: HeroSlideItem[];
  continueWatching: ShowItem[];
  trending: ShowItem[];
  top10: ShowItem[];
  originals: ShowItem[];
  scifi: ShowItem[];
  thrillers: ShowItem[];
}

export interface PlaybackProgressRecord {
  titleId: string;
  episodeId?: string;
  episodeTitle?: string;
  currentTime: number;
  duration: number;
  progressPercent: number;
  lastWatchedAt: string;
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
  playCount?: number;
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
  albumType: 'SINGLE' | 'EP' | 'ALBUM';
  isPublished: boolean;
  trackCount?: number;
}

export interface ArtistItem {
  id: string;
  name: string;
  slug: string;
  bio?: string;
  profileImage: string;
  coverBanner?: string;
  genre: string;
  isFeatured?: boolean;
}

export interface MusicVideoItem {
  id: string;
  title: string;
  slug: string;
  artistId: string;
  artistName?: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: string;
  genre: string;
  videoType: 'OFFICIAL' | 'LYRIC' | 'ACOUSTIC' | 'LIVE' | 'BTS';
  isPublished: boolean;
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

export interface MusicCatalogData {
  featuredSongs: SongItem[];
  albums: MusicAlbumItem[];
  artists: ArtistItem[];
  musicVideos: MusicVideoItem[];
  curatedPlaylists: PlaylistItem[];
}

export const contentApi = {
  async getCatalog(): Promise<CatalogData> {
    const res = await fetchApi<{ success: boolean; data: CatalogData }>('/api/v1/content/catalog');
    return res.data;
  },

  async getTitle(id: string): Promise<ShowItem> {
    const res = await fetchApi<{ success: boolean; data: ShowItem }>(`/api/v1/content/title/${id}`);
    return res.data;
  },

  async getMusic(): Promise<MusicCatalogData> {
    const res = await fetchApi<{ success: boolean; data: MusicCatalogData }>('/api/v1/content/music');
    return res.data;
  }
};

export interface AdminStats {
  titlesCount: number;
  seriesCount: number;
  moviesCount: number;
  episodesCount: number;
  totalUsers: number;
  activeUsers: number;
  adminCount: number;
  edgeNodes: number;
  activeStreams: number;
  bandwidthUsageGbps: number;
  cacheHitRate: string;
  uptimeSeconds: number;
  memoryUsageMb: number;
  nodeVersion: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  details: string;
  type: 'content' | 'user' | 'system';
}

export interface PlatformSettings {
  platformName: string;
  maintenanceMode: boolean;
  enableHlsStreaming: boolean;
  requireEmailVerification: boolean;
  maxStreamResolution: '1080p FHD' | '4K UHD' | '8K HDR';
  cdnRegion: string;
  supportEmail: string;
}

export const playbackApi = {
  async getContinueWatching(): Promise<PlaybackProgressRecord[]> {
    const res = await fetchApi<{ success: boolean; items: PlaybackProgressRecord[] }>('/api/v1/playback/continue-watching');
    return res.items || [];
  },

  async getHistory(): Promise<PlaybackProgressRecord[]> {
    const res = await fetchApi<{ success: boolean; items: PlaybackProgressRecord[] }>('/api/v1/playback/history');
    return res.items || [];
  },

  async getProgress(titleId: string): Promise<PlaybackProgressRecord | null> {
    const res = await fetchApi<{ success: boolean; data: PlaybackProgressRecord | null }>(`/api/v1/playback/progress/${titleId}`);
    return res.data;
  },

  async saveProgress(payload: {
    titleId: string;
    episodeId?: string;
    episodeTitle?: string;
    currentTime: number;
    duration: number;
    progressPercent?: number;
  }): Promise<PlaybackProgressRecord> {
    const res = await fetchApi<{ success: boolean; data: PlaybackProgressRecord }>('/api/v1/playback/progress', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async removeProgress(titleId: string): Promise<{ success: boolean; message: string }> {
    return fetchApi<{ success: boolean; message: string }>(`/api/v1/playback/progress/${encodeURIComponent(titleId)}`, {
      method: 'DELETE'
    });
  },

  async clearHistory(): Promise<{ success: boolean; message: string }> {
    return fetchApi<{ success: boolean; message: string }>('/api/v1/playback/progress', {
      method: 'DELETE'
    });
  }
};

export const adminApi = {
  async getStats(): Promise<AdminStats> {
    const res = await fetchApi<{ success: boolean; data?: AdminStats; stats?: AdminStats }>('/api/v1/admin/stats');
    return (res.data || res.stats) as AdminStats;
  },

  async getUsers(): Promise<SafeUser[]> {
    const res = await fetchApi<{ success: boolean; data?: SafeUser[]; users?: SafeUser[] }>('/api/v1/admin/users');
    return res.data || res.users || [];
  },

  async createUser(payload: {
    fullName: string;
    email: string;
    password: string;
    role?: 'USER' | 'ADMIN';
    status?: 'ACTIVE' | 'SUSPENDED';
  }): Promise<SafeUser> {
    const res = await fetchApi<{ success: boolean; data?: SafeUser; user?: SafeUser }>('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return (res.data || res.user)!;
  },

  async updateUserRole(id: string, role: 'USER' | 'ADMIN' | 'EDITOR' | 'MODERATOR' | 'OWNER'): Promise<SafeUser> {
    const res = await fetchApi<{ success: boolean; data?: SafeUser; user?: SafeUser }>(`/api/v1/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role })
    });
    return (res.data || res.user)!;
  },

  async updateUserStatus(id: string, status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION'): Promise<SafeUser> {
    const res = await fetchApi<{ success: boolean; data?: SafeUser; user?: SafeUser }>(`/api/v1/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return (res.data || res.user)!;
  },

  async revokeUserSessions(id: string): Promise<string> {
    const res = await fetchApi<{ success: boolean; message: string }>(`/api/v1/admin/users/${id}/revoke-sessions`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    return res.message;
  },

  async deleteUser(id: string): Promise<boolean> {
    const res = await fetchApi<{ success: boolean; message: string }>(`/api/v1/admin/users/${id}`, {
      method: 'DELETE'
    });
    return res.success;
  },

  async login(payload: { email: string; password: string }): Promise<{ user: SafeUser }> {
    const res = await fetchApi<{ success: boolean; message: string; user?: SafeUser; data?: SafeUser }>('/api/v1/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return { user: (res.user || res.data)! };
  },

  async logout(): Promise<{ message: string }> {
    return fetchApi<{ success: boolean; message: string }>('/api/v1/admin/logout', {
      method: 'POST',
      body: JSON.stringify({})
    });
  },

  async getContent(): Promise<ShowItem[]> {
    const res = await fetchApi<{ success: boolean; data?: ShowItem[]; titles?: ShowItem[] }>('/api/v1/admin/content');
    return res.data || res.titles || [];
  },

  async upsertContent(title: Partial<ShowItem>): Promise<ShowItem> {
    const res = await fetchApi<{ success: boolean; data?: ShowItem; title?: ShowItem }>('/api/v1/admin/content', {
      method: 'POST',
      body: JSON.stringify(title)
    });
    return (res.data || res.title)!;
  },

  async deleteContent(id: string): Promise<boolean> {
    const res = await fetchApi<{ success: boolean; message: string }>(`/api/v1/admin/content/${id}`, {
      method: 'DELETE'
    });
    return res.success;
  },

  async addEpisode(seriesId: string, episode: Partial<EpisodeItem>): Promise<EpisodeItem> {
    const res = await fetchApi<{ success: boolean; data?: EpisodeItem; episode?: EpisodeItem }>(`/api/v1/admin/series/${seriesId}/episodes`, {
      method: 'POST',
      body: JSON.stringify(episode)
    });
    return (res.data || res.episode)!;
  },

  async updateEpisode(seriesId: string, episodeId: string, updates: Partial<EpisodeItem>): Promise<EpisodeItem> {
    const res = await fetchApi<{ success: boolean; data?: EpisodeItem; episode?: EpisodeItem }>(`/api/v1/admin/series/${seriesId}/episodes/${episodeId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return (res.data || res.episode)!;
  },

  async deleteEpisode(seriesId: string, episodeId: string): Promise<boolean> {
    const res = await fetchApi<{ success: boolean }>(`/api/v1/admin/series/${seriesId}/episodes/${episodeId}`, {
      method: 'DELETE'
    });
    return res.success;
  },

  async reorderEpisodes(seriesId: string, episodeIds: string[]): Promise<EpisodeItem[]> {
    const res = await fetchApi<{ success: boolean; data?: EpisodeItem[]; episodes?: EpisodeItem[] }>(`/api/v1/admin/series/${seriesId}/episodes/reorder`, {
      method: 'POST',
      body: JSON.stringify({ episodeIds })
    });
    return res.data || res.episodes || [];
  },

  async getHeroSlides(): Promise<{ heroSlideIds: string[]; slides: ShowItem[] }> {
    const res = await fetchApi<{
      success: boolean;
      data?: { heroSlideIds: string[]; slides: ShowItem[] };
      heroSlides?: ShowItem[];
      heroSlideIds?: string[];
    }>('/api/v1/admin/hero-slides');
    if (res.data && Array.isArray(res.data.slides)) {
      return res.data;
    }
    const slides = res.heroSlides || [];
    const heroSlideIds = res.heroSlideIds || slides.map((s) => s.id);
    return { heroSlideIds, slides };
  },

  async setHeroSlides(ids: string[]): Promise<string[]> {
    const res = await fetchApi<{ success: boolean; data?: string[]; heroSlideIds?: string[] }>('/api/v1/admin/hero-slides', {
      method: 'POST',
      body: JSON.stringify({ ids })
    });
    return res.data || res.heroSlideIds || ids;
  },

  async getActivity(): Promise<ActivityLog[]> {
    const res = await fetchApi<{ success: boolean; data?: ActivityLog[]; activity?: ActivityLog[] }>('/api/v1/admin/activity');
    return res.data || res.activity || [];
  },

  async getSettings(): Promise<PlatformSettings> {
    const res = await fetchApi<{ success: boolean; data?: PlatformSettings; settings?: PlatformSettings }>('/api/v1/admin/settings');
    return (res.data || res.settings)!;
  },

  async updateSettings(updates: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const res = await fetchApi<{ success: boolean; data?: PlatformSettings; settings?: PlatformSettings }>('/api/v1/admin/settings', {
      method: 'POST',
      body: JSON.stringify(updates)
    });
    return (res.data || res.settings)!;
  },

  async getTelemetry(): Promise<{ success: boolean; status: string; activeEdgeNodes: number; transcodingWorkers: string; timestamp: string }> {
    return fetchApi('/api/v1/admin/telemetry');
  },

  async getCloudinaryStatus(): Promise<{ success: boolean; health: any }> {
    return fetchApi('/api/v1/admin/cloudinary/status');
  },

  async getCloudinarySignature(params: {
    folder?: string;
    resourceType?: 'image' | 'video' | 'raw' | 'auto';
    publicId?: string;
    tags?: string[];
  }): Promise<{
    success: boolean;
    timestamp: number;
    signature: string;
    apiKey: string;
    cloudName: string;
    folder: string;
    resourceType: string;
    uploadUrl: string;
    publicId?: string;
  }> {
    return fetchApi('/api/v1/admin/cloudinary/signature', {
      method: 'POST',
      body: JSON.stringify(params)
    });
  },

  uploadToCloudinary(
    file: File,
    options: {
      folder?: string;
      resourceType?: 'image' | 'video' | 'auto';
      onProgress?: (percent: number) => void;
    } = {}
  ): Promise<{
    secureUrl: string;
    publicId: string;
    resourceType: string;
    format: string;
    bytes: number;
    duration?: number;
    width?: number;
    height?: number;
  }> {
    return new Promise(async (resolve, reject) => {
      try {
        const resourceType = options.resourceType || (file.type.startsWith('video/') ? 'video' : 'image');
        const defaultFolder = resourceType === 'video' ? 'oldverse-tv/movies/originals' : 'oldverse-tv/posters';
        const targetFolder = options.folder || defaultFolder;

        const sig = await adminApi.getCloudinarySignature({
          folder: targetFolder,
          resourceType
        });

        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', sig.apiKey);
        formData.append('timestamp', String(sig.timestamp));
        formData.append('signature', sig.signature);
        formData.append('folder', sig.folder);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', sig.uploadUrl);

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable && options.onProgress) {
            const percent = Math.round((evt.loaded / evt.total) * 100);
            options.onProgress(percent);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const res = JSON.parse(xhr.responseText);
              resolve({
                secureUrl: res.secure_url,
                publicId: res.public_id,
                resourceType: res.resource_type,
                format: res.format,
                bytes: res.bytes,
                duration: res.duration,
                width: res.width,
                height: res.height
              });
            } catch (err: any) {
              reject(new Error('Failed to parse Cloudinary response: ' + err.message));
            }
          } else {
            try {
              const errRes = JSON.parse(xhr.responseText);
              reject(new Error(errRes.error?.message || `Cloudinary upload error (${xhr.status})`));
            } catch {
              reject(new Error(`Cloudinary upload failed with status ${xhr.status}: ${xhr.statusText}`));
            }
          }
        };

        xhr.onerror = () => {
          reject(new Error('Network error uploading file directly to Cloudinary'));
        };

        xhr.send(formData);
      } catch (err: any) {
        reject(err);
      }
    });
  }
};

