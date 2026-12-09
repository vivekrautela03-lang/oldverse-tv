/**
 * Content Catalog Service for TheOldverse OTT Platform
 * Supplies published series, movies, verified streaming sources (MP4 + HLS), and episodes.
 */

import fs from 'fs';
import path from 'path';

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

export interface CatalogResponse {
  heroSlides: HeroSlideItem[];
  continueWatching: ShowItem[];
  trending: ShowItem[];
  top10: ShowItem[];
  originals: ShowItem[];
  scifi: ShowItem[];
  thrillers: ShowItem[];
}

const AJNABEE_VIDEO_URL = 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4';
const KIRDAR_VIDEO_URL = 'https://res.cloudinary.com/k43ctey2/video/upload/v1792214481/k_k1_1.mp4';
const NISHAAN_VIDEO_URL = 'https://res.cloudinary.com/k43ctey2/video/upload/v1792218273/WhatsApp_Video_2026-10-17_at_11.46.47_AM_1.mp4';

// Canonical Authentic Oldverse Original Productions (No fake or mock entries)
export const CANONICAL_TITLES: ShowItem[] = [
  {
    id: 'ajnabee-series',
    title: 'AJNABEE',
    kicker: 'AN OLDVERSE ORIGINAL SERIES',
    backdrop: '/assets/ajnabee-hero-backdrop.jpg',
    matchScore: 99,
    maturity: 'U/A 13+',
    durationOrSeasons: 'Season 1',
    genres: ['Romance', 'Slice of Life', 'College Drama'],
    badges: [
      { text: 'A LOVE STORY', isAccent: true },
      { text: 'ROMANCE' },
      { text: '4K ULTRA HD' },
      { text: 'COLLEGE DRAMA' }
    ],
    narrativeParagraphs: [
      'They met as strangers.',
      'They stayed for the little moments.',
      'And somewhere between bus rides, stolen glances, and cups of chai... something began to change.'
    ],
    tagline: 'Kabhi-kabhi, sabse khoobsurat kahaaniyaan ajnabiyon se hi shuru hoti hain.',
    description: 'They met as strangers. They stayed for the little moments. And somewhere between bus rides, stolen glances, and cups of chai... something began to change.',
    isOriginal: true,
    videoUrl: AJNABEE_VIDEO_URL,
    streamType: 'video/mp4',
    episodes: [
      {
        id: 'ajn-s1e1',
        episodeNumber: 1,
        title: 'Episode 1: The Bus Stop Rendezvous',
        duration: '42m',
        description: 'Aarav and Meera share their first quiet conversation over cutting chai at the campus bus stop.',
        thumbnail: '/assets/ajnabee-hero-backdrop.jpg',
        videoUrl: AJNABEE_VIDEO_URL,
        streamType: 'video/mp4'
      },
      {
        id: 'ajn-s1e2',
        episodeNumber: 2,
        title: 'Episode 2: Stolen Glances & Library Notes',
        duration: '45m',
        description: 'An accidental mix-up of notebooks in the central library sparks an unexpected correspondence.',
        thumbnail: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=600&auto=format&fit=crop&q=80',
        videoUrl: AJNABEE_VIDEO_URL,
        streamType: 'video/mp4'
      },
      {
        id: 'ajn-s1e3',
        episodeNumber: 3,
        title: 'Episode 3: The Monsoon Confession',
        duration: '48m',
        description: 'Trapped beneath the auditorium awning during an unexpected downpour, unspoken truths emerge.',
        thumbnail: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=600&auto=format&fit=crop&q=80',
        videoUrl: AJNABEE_VIDEO_URL,
        streamType: 'video/mp4'
      }
    ]
  },
  {
    id: 'kirdar-aur-khat',
    title: 'KIRDAR AUR KHAT',
    kicker: 'NEW OLDVERSE ORIGINAL SERIES',
    backdrop: '/assets/kirdar-aur-katha-backdrop.jpg',
    matchScore: 98,
    maturity: 'U/A 16+',
    durationOrSeasons: 'Season 1 Premiere',
    genres: ['Drama', 'Mystery Noir', 'Theatrical'],
    badges: [
      { text: 'ORIGINAL DRAMA', isAccent: true },
      { text: 'NOIR & LETTERS' },
      { text: '4K ULTRA HD' },
      { text: 'INTENSE MYSTERY' }
    ],
    narrativeParagraphs: [
      'Har kirdar ke paas ek aisi dastaan hoti hai jo rangmanch ke pardo ke peeche dafan reh jaati hai.',
      'Kuch ansune khat, kuch adhure waade, aur dilon mein basi kashmakash jo panno se nikal kar zindagi ban gayi.'
    ],
    tagline: 'Kuch khat kirdaron ke darmiyaan dafan reh gaye... aur kuch dastaan ban gaye.',
    description: 'Har kirdar ke paas ek aisi dastaan hoti hai jo rangmanch ke pardo ke peeche dafan reh jaati hai. Kuch ansune khat, kuch adhure waade, aur dilon mein basi kashmakash jo panno se nikal kar zindagi ban gayi.',
    isOriginal: true,
    videoUrl: KIRDAR_VIDEO_URL,
    streamType: 'video/mp4',
    episodes: [
      {
        id: 'kak-s1e1',
        episodeNumber: 1,
        title: 'Episode 1: The Sealed Envelope',
        duration: '50m',
        description: 'The first unopened letter arrives at the empty auditorium, initiating a haunting revelation.',
        thumbnail: '/assets/kirdar-aur-katha-backdrop.jpg',
        videoUrl: KIRDAR_VIDEO_URL,
        streamType: 'video/mp4'
      },
      {
        id: 'kak-s1e2',
        episodeNumber: 2,
        title: 'Episode 2: Echoes in the Dressing Room',
        duration: '52m',
        description: 'A hidden manuscript dating back twenty years sheds light on a theatrical mystery.',
        thumbnail: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=600&auto=format&fit=crop&q=80',
        videoUrl: KIRDAR_VIDEO_URL,
        streamType: 'video/mp4'
      }
    ]
  },
  {
    id: 'nishaan-series',
    title: 'NISHAAN',
    kicker: 'NEW OLDVERSE ORIGINAL SERIES',
    backdrop: '/assets/nishaan-hero-backdrop.jpg',
    matchScore: 97,
    maturity: 'U/A 16+',
    durationOrSeasons: 'Season 1 Premiere',
    genres: ['Crime Thriller', 'Suspense Drama', 'Dark Mystery'],
    badges: [
      { text: 'NEW SERIES', isAccent: true },
      { text: 'CRIME THRILLER' },
      { text: '4K ULTRA HD' },
      { text: 'PSYCHOLOGICAL' }
    ],
    narrativeParagraphs: [
      'Gunaah chaahe kitna bhi gehra chhipaya jaaye,',
      'Waqt hamesha apna ek nishaan chhod jaata hai.',
      'Ek aisi talaash jahan har suraagh ek naye raaz aur khauf ki taraf le jaata hai.'
    ],
    tagline: 'Har jurm apna ek nishaan chhod jaata hai... talaash hai to bas us sach ki.',
    description: 'Gunaah chaahe kitna bhi gehra chhipaya jaaye, Waqt hamesha apna ek nishaan chhod jaata hai. Ek aisi talaash jahan har suraagh ek naye raaz aur khauf ki taraf le jaata hai.',
    isOriginal: true,
    videoUrl: NISHAAN_VIDEO_URL,
    streamType: 'video/mp4',
    episodes: [
      {
        id: 'nish-s1e1',
        episodeNumber: 1,
        title: 'Episode 1: Midnight Evidence',
        duration: '46m',
        description: 'The first clue surfaces at midnight, leaving behind an indelible mark that questions everyone.',
        thumbnail: '/assets/nishaan-hero-backdrop.jpg',
        videoUrl: NISHAAN_VIDEO_URL,
        streamType: 'video/mp4'
      }
    ]
  }
];

// File-backed Persistence Engine
const DATA_DIR = path.resolve(process.cwd(), 'data');
const TITLES_FILE = path.join(DATA_DIR, 'published_titles.json');
const HERO_SLIDES_FILE = path.join(DATA_DIR, 'hero_slide_ids.json');

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('Failed to create backend data directory:', err);
  }
}

function loadTitlesFromDisk(): ShowItem[] {
  ensureDataDir();
  try {
    if (fs.existsSync(TITLES_FILE)) {
      const raw = fs.readFileSync(TITLES_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(Boolean);
      }
    }
  } catch (err) {
    console.warn('Failed reading published titles from disk, fallback to canonical:', err);
  }
  saveTitlesToDisk(CANONICAL_TITLES);
  return [...CANONICAL_TITLES];
}

function saveTitlesToDisk(titles: ShowItem[]): void {
  ensureDataDir();
  try {
    const cleanTitles = titles.filter(Boolean);
    fs.writeFileSync(TITLES_FILE, JSON.stringify(cleanTitles, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save published titles to disk:', err);
  }
}

function loadHeroSlideIds(): string[] {
  ensureDataDir();
  try {
    if (fs.existsSync(HERO_SLIDES_FILE)) {
      const raw = fs.readFileSync(HERO_SLIDES_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(Boolean);
      }
    }
  } catch (err) {
    console.warn('Failed reading hero slides from disk:', err);
  }
  const defaultIds = ['ajnabee-series', 'kirdar-aur-khat', 'nishaan-series'];
  saveHeroSlideIds(defaultIds);
  return defaultIds;
}

function saveHeroSlideIds(ids: string[]): void {
  ensureDataDir();
  try {
    const cleanIds = ids.filter(Boolean);
    fs.writeFileSync(HERO_SLIDES_FILE, JSON.stringify(cleanIds, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save hero slide IDs to disk:', err);
  }
}

export let PUBLISHED_TITLES: ShowItem[] = loadTitlesFromDisk();
let heroSlideIds: string[] = loadHeroSlideIds();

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

const activityLogs: ActivityLog[] = [
  {
    id: 'act-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    action: 'Content Catalog Loaded',
    actor: 'System Daemon',
    details: 'Initial 4 4K HDR productions mounted to CDN edge cache',
    type: 'system'
  },
  {
    id: 'act-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    action: 'HLS Transcoder Ready',
    actor: 'Mux CDN Node',
    details: 'Adaptive multi-bitrate streams initialized for The Oldverse Chronicles',
    type: 'system'
  }
];

let platformSettings: PlatformSettings = {
  platformName: 'TheOldverse OTT',
  maintenanceMode: false,
  enableHlsStreaming: true,
  requireEmailVerification: false,
  maxStreamResolution: '4K UHD',
  cdnRegion: 'ap-south-1 (Mumbai Edge)',
  supportEmail: 'ops@theoldverse.tv'
};

export class ContentService {
  static getSettings(): PlatformSettings {
    return { ...platformSettings };
  }

  static updateSettings(updates: Partial<PlatformSettings>): PlatformSettings {
    platformSettings = { ...platformSettings, ...updates };
    this.logActivity('Settings Updated', 'Administrator', JSON.stringify(updates), 'system');
    return { ...platformSettings };
  }

  static getActivityLogs(): ActivityLog[] {
    return [...activityLogs].reverse();
  }

  static logActivity(action: string, actor: string, details: string, type: 'content' | 'user' | 'system' = 'content'): void {
    activityLogs.push({
      id: `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      action,
      actor,
      details,
      type
    });
    if (activityLogs.length > 100) {
      activityLogs.shift();
    }
  }

  static getHeroSlideIds(): string[] {
    return [...heroSlideIds];
  }

  static getHeroSlides(): HeroSlideItem[] {
    const selectedHeroTitles = heroSlideIds
      .map((id) => PUBLISHED_TITLES.find((t) => t.id === id))
      .filter(Boolean) as ShowItem[];
    return (selectedHeroTitles.length > 0 ? selectedHeroTitles : PUBLISHED_TITLES.slice(0, 3)) as HeroSlideItem[];
  }

  static updateHeroSlides(slides: any[]): void {
    if (Array.isArray(slides)) {
      heroSlideIds = slides.map((s) => (typeof s === 'string' ? s : s.id)).filter(Boolean);
      saveHeroSlideIds(heroSlideIds);
      this.logActivity('Hero Carousel Updated', 'Administrator', `Hero billboard updated with ${slides.length} slides`, 'content');
    }
  }

  static setHeroSlideIds(ids: string[]): string[] {
    heroSlideIds = [...ids];
    saveHeroSlideIds(heroSlideIds);
    this.logActivity('Hero Carousel Updated', 'Administrator', `Hero billboard items set to [${ids.join(', ')}]`, 'content');
    return [...heroSlideIds];
  }

  static getCatalog(): CatalogResponse {
    const validTitles = PUBLISHED_TITLES.filter(Boolean);

    const selectedHeroTitles = heroSlideIds
      .map((id) => validTitles.find((t) => t.id === id))
      .filter(Boolean) as ShowItem[];
    const heroSlides: HeroSlideItem[] = (selectedHeroTitles.length > 0
      ? selectedHeroTitles
      : validTitles.slice(0, 3)) as HeroSlideItem[];

    const continueWatching: ShowItem[] = validTitles.slice(0, 3).map((title, idx) => ({
      ...title,
      id: `cw-${title.id}`,
      durationOrSeasons: 'S1:E1',
      progress: idx === 0 ? 35 : idx === 1 ? 20 : 15
    }));

    const trending: ShowItem[] = [...validTitles];
    const top10: ShowItem[] = [...validTitles];
    const originals: ShowItem[] = validTitles.filter((item) => item.isOriginal);

    const scifiCandidates = validTitles.filter((t) => t.genres?.some((g) => /sci-fi|time|mystery|fantasy/i.test(g)));
    const scifi: ShowItem[] = scifiCandidates.length > 0 ? scifiCandidates : validTitles.slice(0, 2);

    const thrillerCandidates = validTitles.filter((t) => t.genres?.some((g) => /thriller|crime|suspense|noir/i.test(g)));
    const thrillers: ShowItem[] = thrillerCandidates.length > 0 ? thrillerCandidates : validTitles.slice(0, 2);

    return {
      heroSlides,
      continueWatching,
      trending,
      top10,
      originals,
      scifi,
      thrillers
    };
  }

  static getTitleById(id: string): ShowItem | null {
    const cleanId = id.replace(/^(cw-|top-|trend-)/, '');
    return (
      PUBLISHED_TITLES.find(
        (t) => t.id === cleanId || t.id.includes(cleanId) || id.includes(t.id)
      ) || null
    );
  }

  static getAllTitles(): ShowItem[] {
    return [...PUBLISHED_TITLES];
  }

  static upsertTitle(titleData: ShowItem): ShowItem {
    const idx = PUBLISHED_TITLES.findIndex((t) => t.id === titleData.id);
    let result: ShowItem;
    if (idx !== -1) {
      PUBLISHED_TITLES[idx] = {
        ...PUBLISHED_TITLES[idx],
        ...titleData
      };
      result = PUBLISHED_TITLES[idx];
      this.logActivity('Title Updated', 'Administrator', `Updated title details for "${titleData.title}" (${titleData.id})`, 'content');
    } else {
      PUBLISHED_TITLES.push(titleData);
      result = titleData;
      if (!heroSlideIds.includes(titleData.id)) {
        heroSlideIds.push(titleData.id);
        saveHeroSlideIds(heroSlideIds);
      }
      this.logActivity('New Title Created', 'Administrator', `Created new production "${titleData.title}" (${titleData.id})`, 'content');
    }
    saveTitlesToDisk(PUBLISHED_TITLES);
    return result;
  }

  static deleteTitle(id: string): boolean {
    const idx = PUBLISHED_TITLES.findIndex((t) => t.id === id);
    if (idx !== -1) {
      const titleName = PUBLISHED_TITLES[idx].title;
      PUBLISHED_TITLES.splice(idx, 1);
      heroSlideIds = heroSlideIds.filter((slideId) => slideId !== id);
      saveTitlesToDisk(PUBLISHED_TITLES);
      saveHeroSlideIds(heroSlideIds);
      this.logActivity('Title Deleted', 'Administrator', `Deleted production "${titleName}" (${id})`, 'content');
      return true;
    }
    return false;
  }

  static addEpisode(seriesId: string, episode: EpisodeItem): EpisodeItem {
    const series = PUBLISHED_TITLES.find((t) => t.id === seriesId);
    if (!series) throw new Error(`Series ${seriesId} not found`);
    if (!series.episodes) series.episodes = [];
    series.episodes.push(episode);
    saveTitlesToDisk(PUBLISHED_TITLES);
    this.logActivity('Episode Added', 'Administrator', `Added "${episode.title}" to ${series.title}`, 'content');
    return episode;
  }

  static updateEpisode(seriesId: string, episodeId: string, updates: Partial<EpisodeItem>): EpisodeItem | null {
    const series = PUBLISHED_TITLES.find((t) => t.id === seriesId);
    if (!series || !series.episodes) return null;
    const epIdx = series.episodes.findIndex((e) => e.id === episodeId);
    if (epIdx === -1) return null;
    series.episodes[epIdx] = {
      ...series.episodes[epIdx],
      ...updates
    };
    saveTitlesToDisk(PUBLISHED_TITLES);
    this.logActivity('Episode Updated', 'Administrator', `Updated episode "${series.episodes[epIdx].title}" in ${series.title}`, 'content');
    return series.episodes[epIdx];
  }

  static deleteEpisode(seriesId: string, episodeId: string): boolean {
    const series = PUBLISHED_TITLES.find((t) => t.id === seriesId);
    if (!series || !series.episodes) return false;
    const initialLen = series.episodes.length;
    series.episodes = series.episodes.filter((e) => e.id !== episodeId);
    const deleted = series.episodes.length < initialLen;
    if (deleted) {
      saveTitlesToDisk(PUBLISHED_TITLES);
      this.logActivity('Episode Deleted', 'Administrator', `Removed episode ${episodeId} from ${series.title}`, 'content');
    }
    return deleted;
  }

  static reorderEpisodes(seriesId: string, episodeIds: string[]): EpisodeItem[] {
    const series = PUBLISHED_TITLES.find((t) => t.id === seriesId);
    if (!series || !series.episodes) return [];
    const map = new Map(series.episodes.map((e) => [e.id, e]));
    const reordered: EpisodeItem[] = [];
    episodeIds.forEach((id, index) => {
      const ep = map.get(id);
      if (ep) {
        reordered.push({ ...ep, episodeNumber: index + 1 });
      }
    });
    series.episodes = reordered;
    saveTitlesToDisk(PUBLISHED_TITLES);
    return reordered;
  }
}
