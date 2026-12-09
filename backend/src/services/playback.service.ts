/**
 * Playback Progress & Viewing Activity Service
 * Maintains viewer-specific watch state, timestamp seeking, progress percentages,
 * and persists history cleanly to Supabase Auth user_metadata so it survives cold starts.
 */

import { SupabaseService } from './supabase.service.js';

export interface PlaybackProgressRecord {
  titleId: string;
  episodeId?: string;
  episodeTitle?: string;
  currentTime: number;
  duration: number;
  progressPercent: number;
  lastWatchedAt: string;
}

const MAX_HISTORY_ITEMS = 30;

export class PlaybackService {
  // Fast in-memory cache keyed by userId -> Map<titleId, PlaybackProgressRecord>
  private static userPlaybackMap = new Map<string, Map<string, PlaybackProgressRecord>>();
  private static hydratedUsers = new Set<string>();

  private static async hydrateUser(userId: string): Promise<Map<string, PlaybackProgressRecord>> {
    let userMap = this.userPlaybackMap.get(userId);
    if (!userMap) {
      userMap = new Map();
      this.userPlaybackMap.set(userId, userMap);
    }

    if (this.hydratedUsers.has(userId)) {
      return userMap;
    }

    this.hydratedUsers.add(userId);

    try {
      const adminClient = SupabaseService.getAdminClient();
      if (!adminClient) return userMap;

      const { data, error } = await adminClient.auth.admin.getUserById(userId);
      if (error || !data?.user) return userMap;

      const rawHistory = (data.user.user_metadata as Record<string, any> | undefined)?.watch_history;
      if (Array.isArray(rawHistory)) {
        for (const item of rawHistory) {
          if (item && typeof item.titleId === 'string') {
            if (!userMap.has(item.titleId)) {
              userMap.set(item.titleId, {
                titleId: item.titleId,
                episodeId: typeof item.episodeId === 'string' ? item.episodeId : undefined,
                episodeTitle: typeof item.episodeTitle === 'string' ? item.episodeTitle : undefined,
                currentTime: Number(item.currentTime) || 0,
                duration: Math.max(1, Number(item.duration) || 1),
                progressPercent: Math.min(100, Math.max(0, Number(item.progressPercent) || 0)),
                lastWatchedAt: typeof item.lastWatchedAt === 'string' ? item.lastWatchedAt : new Date().toISOString()
              });
            }
          }
        }
      }
    } catch (err: any) {
      console.warn('[PlaybackService] hydrateUser warning:', err?.message || err);
    }

    return userMap;
  }

  private static async persistUser(userId: string, userMap: Map<string, PlaybackProgressRecord>): Promise<void> {
    try {
      const adminClient = SupabaseService.getAdminClient();
      if (!adminClient) return;

      const { data: existing } = await adminClient.auth.admin.getUserById(userId);
      if (!existing?.user) return;

      const sortedHistory = Array.from(userMap.values())
        .sort((a, b) => new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime())
        .slice(0, MAX_HISTORY_ITEMS);

      await adminClient.auth.admin.updateUserById(userId, {
        user_metadata: {
          ...(existing.user.user_metadata || {}),
          watch_history: sortedHistory
        }
      });
    } catch (err: any) {
      console.warn('[PlaybackService] persistUser warning:', err?.message || err);
    }
  }

  static async saveProgress(
    userId: string,
    data: {
      titleId: string;
      episodeId?: string;
      episodeTitle?: string;
      currentTime: number;
      duration: number;
      progressPercent?: number;
    }
  ): Promise<PlaybackProgressRecord> {
    const userMap = await this.hydrateUser(userId);

    const dur = Math.max(1, data.duration);
    const cur = Math.max(0, Math.min(dur, data.currentTime));
    const percent = data.progressPercent ?? Math.min(100, Math.round((cur / dur) * 100));

    const record: PlaybackProgressRecord = {
      titleId: data.titleId,
      episodeId: data.episodeId,
      episodeTitle: data.episodeTitle,
      currentTime: cur,
      duration: dur,
      progressPercent: percent,
      lastWatchedAt: new Date().toISOString()
    };

    userMap.set(data.titleId, record);

    // Persist asynchronously without blocking playback heartbeat latency
    void this.persistUser(userId, userMap);

    return record;
  }

  static async getContinueWatching(userId: string): Promise<PlaybackProgressRecord[]> {
    const userMap = await this.hydrateUser(userId);

    return Array.from(userMap.values())
      .filter((item) => item.progressPercent < 95 && item.currentTime > 5)
      .sort((a, b) => new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime());
  }

  static async getWatchHistory(userId: string): Promise<PlaybackProgressRecord[]> {
    const userMap = await this.hydrateUser(userId);

    return Array.from(userMap.values()).sort(
      (a, b) => new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime()
    );
  }

  static async getProgress(userId: string, titleId: string): Promise<PlaybackProgressRecord | null> {
    const userMap = await this.hydrateUser(userId);
    return userMap.get(titleId) || null;
  }

  static async removeProgress(userId: string, titleId: string): Promise<boolean> {
    const userMap = await this.hydrateUser(userId);
    const deleted = userMap.delete(titleId);
    await this.persistUser(userId, userMap);
    return deleted;
  }

  static async clearHistory(userId: string): Promise<void> {
    const userMap = await this.hydrateUser(userId);
    userMap.clear();
    await this.persistUser(userId, userMap);
  }
}
