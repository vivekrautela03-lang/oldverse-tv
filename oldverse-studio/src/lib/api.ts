export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  role: 'USER' | 'ADMIN' | 'EDITOR' | 'MODERATOR' | 'OWNER';
  createdAt: string;
}

function resolveStudioApiUrl(endpoint: string): string {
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
    // Fall through
  }
  return readCsrfTokenFromCookie();
}

async function fetchStudioApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = resolveStudioApiUrl(endpoint);
  const method = (options.method || 'GET').toUpperCase();

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string>)
  };

  if (options.body && typeof options.body === 'string') {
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
    credentials: 'include',
    headers
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message || `Request failed with status ${res.status}`);
  }

  return data as T;
}

export const studioApi = {
  // Auth (Real Supabase Auth + RBAC)
  async login(payload: { email: string; password: string }) {
    return fetchStudioApi<{ success: boolean; user: SafeUser; message: string }>('/api/v1/studio/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  async logout() {
    return fetchStudioApi<{ success: boolean }>('/api/v1/studio/logout', {
      method: 'POST',
      body: JSON.stringify({})
    });
  },
  async getMe() {
    return fetchStudioApi<{ user: SafeUser }>('/api/v1/auth/me', {
      method: 'GET'
    });
  },

  // Stats & Overview
  async getStats() {
    return fetchStudioApi<{ success: boolean; stats: any }>('/api/v1/studio/stats');
  },

  // Content
  async getContent() {
    return fetchStudioApi<{ success: boolean; count: number; titles: any[] }>('/api/v1/studio/content');
  },
  async saveContent(titleData: any) {
    return fetchStudioApi<{ success: boolean; title: any }>('/api/v1/studio/content', {
      method: 'POST',
      body: JSON.stringify(titleData)
    });
  },
  async deleteContent(id: string) {
    return fetchStudioApi<{ success: boolean }>('/api/v1/studio/content/' + id, {
      method: 'DELETE'
    });
  },

  // Episodes
  async addEpisode(seriesId: string, episodeData: any) {
    return fetchStudioApi<{ success: boolean; episode: any }>(`/api/v1/studio/content/${seriesId}/episodes`, {
      method: 'POST',
      body: JSON.stringify(episodeData)
    });
  },
  async updateEpisode(seriesId: string, episodeId: string, updates: any) {
    return fetchStudioApi<{ success: boolean; episode: any }>(`/api/v1/studio/content/${seriesId}/episodes/${episodeId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  },
  async deleteEpisode(seriesId: string, episodeId: string) {
    return fetchStudioApi<{ success: boolean }>(`/api/v1/studio/content/${seriesId}/episodes/${episodeId}`, {
      method: 'DELETE'
    });
  },
  async reorderEpisodes(seriesId: string, episodeIds: string[]) {
    return fetchStudioApi<{ success: boolean; episodes: any[] }>(`/api/v1/studio/content/${seriesId}/episodes/reorder`, {
      method: 'POST',
      body: JSON.stringify({ episodeIds })
    });
  },

  // Media & Queue
  async getMediaJobs() {
    return fetchStudioApi<{ success: boolean; jobs: any[] }>('/api/v1/studio/media/jobs');
  },
  async initUpload(payload: { contentId: string; fileName: string; fileSizeBytes?: number }) {
    return fetchStudioApi<{ success: boolean; jobId: string; uploadUrl: string; job: any }>('/api/v1/studio/media/upload-init', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Homepage
  async getHeroSlides() {
    return fetchStudioApi<{ success: boolean; heroSlides: any[] }>('/api/v1/studio/hero-slides');
  },
  async updateHeroSlides(slides: any[]) {
    return fetchStudioApi<{ success: boolean; heroSlides: any[] }>('/api/v1/studio/hero-slides', {
      method: 'PUT',
      body: JSON.stringify(slides)
    });
  },

  // Viewers
  async getUsers() {
    return fetchStudioApi<{ success: boolean; users: SafeUser[] }>('/api/v1/studio/users');
  },
  async updateUserRole(id: string, role: string) {
    return fetchStudioApi<{ success: boolean; user: SafeUser }>(`/api/v1/studio/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role })
    });
  },
  async updateUserStatus(id: string, status: string) {
    return fetchStudioApi<{ success: boolean; user: SafeUser }>(`/api/v1/studio/users/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  // Reviews
  async getReviews(filter?: string) {
    const q = filter ? `?filter=${filter}` : '';
    return fetchStudioApi<{ success: boolean; count: number; reviews: any[] }>(`/api/v1/studio/reviews${q}`);
  },
  async moderateReview(id: string, action: 'APPROVE' | 'REJECT' | 'FLAG', reason?: string) {
    return fetchStudioApi<{ success: boolean; review: any }>(`/api/v1/studio/reviews/${id}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ action, reason })
    });
  },

  // Analytics
  async getAnalytics(range: string = '30d') {
    return fetchStudioApi<{ success: boolean; data: any }>(`/api/v1/studio/analytics?range=${range}`);
  },

  // Notifications
  async getNotifications() {
    return fetchStudioApi<{ success: boolean; notifications: any[] }>('/api/v1/studio/notifications');
  },
  async createNotification(payload: { title: string; message: string; targetAudience?: string; type?: string }) {
    return fetchStudioApi<{ success: boolean; notification: any }>('/api/v1/studio/notifications', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Legal CMS
  async getLegalPolicies() {
    return fetchStudioApi<{ success: boolean; policies: any[] }>('/api/v1/studio/legal');
  },
  async getLegalPolicy(slug: string) {
    return fetchStudioApi<{ success: boolean; policy: any }>(`/api/v1/studio/legal/${slug}`);
  },
  async updateLegalPolicy(slug: string, updates: any) {
    return fetchStudioApi<{ success: boolean; policy: any }>(`/api/v1/studio/legal/${slug}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  },

  // Telemetry
  async getTelemetry() {
    return fetchStudioApi<{ success: boolean; telemetry: any }>('/api/v1/studio/telemetry');
  },

  // Settings
  async getSettings() {
    return fetchStudioApi<{ success: boolean; settings: Record<string, string> }>('/api/v1/studio/settings');
  },
  async updateSettings(settings: Record<string, string>) {
    return fetchStudioApi<{ success: boolean; settings: Record<string, string> }>('/api/v1/studio/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
  },

  // Supabase Cloud Infrastructure
  async getSupabaseStatus() {
    return fetchStudioApi<{ success: boolean; health: any }>('/api/v1/studio/supabase/status');
  },
  async provisionSupabaseStorage() {
    return fetchStudioApi<{ success: boolean; results: any[]; summary: any }>('/api/v1/studio/supabase/provision-storage', {
      method: 'POST'
    });
  },
  async getSupabaseSchemaSql() {
    return fetchStudioApi<{ success: boolean; schemaFile: string; charCount: number; sql: string }>('/api/v1/studio/supabase/schema-sql');
  },

  // Cloudinary Central Media Storage
  async getCloudinaryStatus() {
    return fetchStudioApi<{ success: boolean; health: any }>('/api/v1/studio/cloudinary/status');
  },
  async getCloudinarySignature(params: { folder?: string; resourceType?: string; publicId?: string; tags?: string[] }) {
    return fetchStudioApi<{
      success: boolean;
      timestamp: number;
      signature: string;
      apiKey: string;
      cloudName: string;
      folder: string;
      resourceType: string;
      uploadUrl: string;
      publicId?: string;
    }>('/api/v1/studio/cloudinary/signature', {
      method: 'POST',
      body: JSON.stringify(params)
    });
  },
  async getCloudinaryAssets(params: { resourceType?: string; prefix?: string; maxResults?: number }) {
    const q = new URLSearchParams(params as any).toString();
    return fetchStudioApi<{ success: boolean; resources: any[]; totalCount?: number }>(`/api/v1/studio/cloudinary/assets?${q}`);
  },
  async deleteCloudinaryAsset(publicId: string, resourceType: string = 'image') {
    return fetchStudioApi<{ success: boolean; result: any }>(`/api/v1/studio/cloudinary/assets/${encodeURIComponent(publicId)}?resourceType=${resourceType}`, {
      method: 'DELETE'
    });
  },

  // Music CMS
  async getArtists() {
    return fetchStudioApi<{ success: boolean; artists: any[] }>('/api/v1/studio/music/artists');
  },
  async saveArtist(data: any) {
    return fetchStudioApi<{ success: boolean; artist: any }>('/api/v1/studio/music/artists', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  async deleteArtist(id: string) {
    return fetchStudioApi<{ success: boolean }>(`/api/v1/studio/music/artists/${id}`, {
      method: 'DELETE'
    });
  },

  async getAlbums() {
    return fetchStudioApi<{ success: boolean; albums: any[] }>('/api/v1/studio/music/albums');
  },
  async saveAlbum(data: any) {
    return fetchStudioApi<{ success: boolean; album: any }>('/api/v1/studio/music/albums', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  async deleteAlbum(id: string) {
    return fetchStudioApi<{ success: boolean }>(`/api/v1/studio/music/albums/${id}`, {
      method: 'DELETE'
    });
  },

  async getSongs() {
    return fetchStudioApi<{ success: boolean; songs: any[] }>('/api/v1/studio/music/songs');
  },
  async saveSong(data: any) {
    return fetchStudioApi<{ success: boolean; song: any }>('/api/v1/studio/music/songs', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  async deleteSong(id: string) {
    return fetchStudioApi<{ success: boolean }>(`/api/v1/studio/music/songs/${id}`, {
      method: 'DELETE'
    });
  },

  async getMusicVideos() {
    return fetchStudioApi<{ success: boolean; videos: any[] }>('/api/v1/studio/music/videos');
  },
  async saveMusicVideo(data: any) {
    return fetchStudioApi<{ success: boolean; video: any }>('/api/v1/studio/music/videos', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  async deleteMusicVideo(id: string) {
    return fetchStudioApi<{ success: boolean }>(`/api/v1/studio/music/videos/${id}`, {
      method: 'DELETE'
    });
  },

  async getPlaylists() {
    return fetchStudioApi<{ success: boolean; playlists: any[] }>('/api/v1/studio/music/playlists');
  },
  async savePlaylist(data: any) {
    return fetchStudioApi<{ success: boolean; playlist: any }>('/api/v1/studio/music/playlists', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  async deletePlaylist(id: string) {
    return fetchStudioApi<{ success: boolean }>(`/api/v1/studio/music/playlists/${id}`, {
      method: 'DELETE'
    });
  }
};
