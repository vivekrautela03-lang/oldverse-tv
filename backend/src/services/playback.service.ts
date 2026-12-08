/**
 * Playback Progress & Continue Watching Service
 * Maintains viewer-specific watch state, timestamp seeking, and progress percentages.
 */

export interface PlaybackProgressRecord {
  titleId: string;
  episodeId?: string;
  episodeTitle?: string;
  currentTime: number;
  duration: number;
  progressPercent: number;
  lastWatchedAt: string;
}

export class PlaybackService {
  // In-memory viewer playback store keyed by userId
  private static userPlaybackMap = new Map<string, Map<string, PlaybackProgressRecord>>();

  static saveProgress(
    userId: string,
    data: {
      titleId: string;
      episodeId?: string;
      episodeTitle?: string;
      currentTime: number;
      duration: number;
      progressPercent?: number;
    }
  ): PlaybackProgressRecord {
    if (!this.userPlaybackMap.has(userId)) {
      this.userPlaybackMap.set(userId, new Map());
    }

    const userMap = this.userPlaybackMap.get(userId)!;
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
    return record;
  }

  static getContinueWatching(userId: string): PlaybackProgressRecord[] {
    const userMap = this.userPlaybackMap.get(userId);
    if (!userMap) return [];

    return Array.from(userMap.values())
      .filter((item) => item.progressPercent < 95 && item.currentTime > 5)
      .sort((a, b) => new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime());
  }

  static getProgress(userId: string, titleId: string): PlaybackProgressRecord | null {
    const userMap = this.userPlaybackMap.get(userId);
    if (!userMap) return null;
    return userMap.get(titleId) || null;
  }
}
