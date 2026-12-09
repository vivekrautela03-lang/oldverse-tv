'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { ShareModal } from '../../components/ShareModal';
import { ShowHoverPreview } from '../../components/ShowHoverPreview';
import { SeriesDetailView } from '../../components/SeriesDetailView';
import { RowSlider } from '../../components/RowSlider';
import { AllSeriesExplorer } from '../../components/AllSeriesExplorer';
import { CookiePreferencesModal } from '../../components/CookiePreferencesModal';
import { AccountModal, AVATAR_PRESETS } from '../../components/AccountModal';
import { SpotifyMusicView } from '../../components/SpotifyMusicView';
import dynamic from 'next/dynamic';
import { contentApi, playbackApi } from '../../lib/api';
import '../../styles/mobile-prime-ott.css';

const OTVVideoPlayer = dynamic(
  () => import('../../components/OTVVideoPlayer').then((mod) => mod.OTVVideoPlayer),
  { ssr: false }
);

interface ShowItem {
  id: string;
  title: string;
  backdrop: string;
  matchScore: number;
  maturity: string;
  durationOrSeasons: string;
  genres: string[];
  description: string;
  progress?: number;
  episodesCount?: number;
  isOriginal?: boolean;
  videoUrl?: string;
}

interface HeroSlideItem extends ShowItem {
  kicker: string;
  badges: Array<{ text: string; isAccent?: boolean }>;
  narrativeParagraphs: string[];
  tagline: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  category: 'episodes' | 'releases' | 'trending' | 'announcements';
  read: boolean;
  thumbnail?: string;
  showId?: string;
  actionText?: string;
  badgeText?: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'New Episode: AJNABEE Scene 2',
    message: 'Scene-2 is now streaming in 4K HDR! Watch how the tender college romance deepens with unforgettable moments.',
    time: '15 mins ago',
    category: 'episodes',
    read: false,
    thumbnail: '/assets/ajnabee-hero-backdrop.jpg',
    showId: 'ajnabee-series',
    actionText: 'Watch Episode ▶',
    badgeText: 'New Episode'
  },
  {
    id: 'notif-2',
    title: 'World Premiere: KIRDAR AUR KHAT',
    message: 'The acclaimed psychological noir and theatrical saga by Oldverse Original is now streaming worldwide.',
    time: '2 hours ago',
    category: 'releases',
    read: false,
    thumbnail: '/assets/kirdar-aur-katha-backdrop.jpg',
    showId: 'kirdar-aur-khat',
    actionText: 'Stream Now ▶',
    badgeText: 'Premiere'
  },
  {
    id: 'notif-3',
    title: 'Trending #1 in India: NISHAAN',
    message: 'Crime thriller sensation NISHAAN has crossed 1.2M streams this week. Don’t miss the suspense drama.',
    time: 'Yesterday',
    category: 'trending',
    read: false,
    thumbnail: '/assets/nishaan-hero-backdrop.jpg',
    showId: 'nishaan-series',
    actionText: 'Watch Series ▶',
    badgeText: 'Trending'
  },
  {
    id: 'notif-4',
    title: 'Dolby Atmos Spatial Audio Enabled',
    message: 'Oldverse has enabled lossless Dolby Atmos spatial sound across smart TVs and mobile devices.',
    time: '2 days ago',
    category: 'announcements',
    read: true,
    actionText: 'Explore Features',
    badgeText: 'System'
  },
  {
    id: 'notif-5',
    title: 'Continue Watching: AJNABEE',
    message: 'You paused Scene 2 earlier. Pick up right where you left off at 01:24.',
    time: '3 days ago',
    category: 'episodes',
    read: true,
    thumbnail: '/assets/ajnabee-hero-backdrop.jpg',
    showId: 'ajnabee-series',
    actionText: 'Resume ▶',
    badgeText: 'Reminder'
  }
];

const AJNABEE_VIDEO_URL = 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4';
const KIRDAR_VIDEO_URL = 'https://res.cloudinary.com/k43ctey2/video/upload/v1792214481/k_k1_1.mp4';
const NISHAAN_VIDEO_URL = 'https://res.cloudinary.com/k43ctey2/video/upload/v1792218273/WhatsApp_Video_2026-10-17_at_11.46.47_AM_1.mp4';

// Featured multi-slide hero carousel items
const HERO_SLIDES: HeroSlideItem[] = [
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
    description: `They met as strangers.\nThey stayed for the little moments.\nAnd somewhere between bus rides, stolen glances, and cups of chai... something began to change.\n\nKabhi-kabhi, sabse khoobsurat kahaaniyaan ajnabiyon se hi shuru hoti hain.`,
    isOriginal: true,
    videoUrl: AJNABEE_VIDEO_URL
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
    description: `Har kirdar ke paas ek aisi dastaan hoti hai jo rangmanch ke pardo ke peeche dafan reh jaati hai.\nKuch ansune khat, kuch adhure waade, aur dilon mein basi kashmakash jo panno se nikal kar zindagi ban gayi.\n\nKuch khat kirdaron ke darmiyaan dafan reh gaye... aur kuch dastaan ban gaye.`,
    isOriginal: true,
    videoUrl: KIRDAR_VIDEO_URL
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
    description: `Gunaah chaahe kitna bhi gehra chhipaya jaaye,\nWaqt hamesha apna ek nishaan chhod jaata hai.\nEk aisi talaash jahan har suraagh ek naye raaz aur khauf ki taraf le jaata hai.\n\nHar jurm apna ek nishaan chhod jaata hai... talaash hai to bas us sach ki.`,
    isOriginal: true,
    videoUrl: NISHAAN_VIDEO_URL
  }
];

// Canonical Authentic Oldverse Original Productions (No fake or mock data)
const CANONICAL_SHOWS: ShowItem[] = [
  {
    id: 'ajnabee-series',
    title: 'AJNABEE',
    backdrop: '/assets/ajnabee-hero-backdrop.jpg',
    matchScore: 99,
    maturity: 'U/A 13+',
    durationOrSeasons: 'Season 1',
    genres: ['Romance', 'College Drama'],
    description: 'Aarav and Meera share their first quiet conversation over cutting chai at the campus bus stop.',
    progress: 35,
    isOriginal: true,
    videoUrl: AJNABEE_VIDEO_URL
  },
  {
    id: 'kirdar-aur-khat',
    title: 'KIRDAR AUR KHAT',
    backdrop: '/assets/kirdar-aur-katha-backdrop.jpg',
    matchScore: 98,
    maturity: 'U/A 16+',
    durationOrSeasons: 'Season 1 Premiere',
    genres: ['Drama', 'Mystery Noir'],
    description: 'The first unopened letter arrives at the empty auditorium, initiating a haunting revelation.',
    progress: 20,
    isOriginal: true,
    videoUrl: KIRDAR_VIDEO_URL
  },
  {
    id: 'nishaan-series',
    title: 'NISHAAN',
    backdrop: '/assets/nishaan-hero-backdrop.jpg',
    matchScore: 97,
    maturity: 'U/A 16+',
    durationOrSeasons: 'Season 1 Premiere',
    genres: ['Crime Thriller', 'Suspense Drama'],
    description: 'The first clue surfaces at midnight, leaving behind an indelible mark that questions everyone.',
    progress: 15,
    isOriginal: true,
    videoUrl: NISHAAN_VIDEO_URL
  }
];

const CATALOG: {
  continueWatching: ShowItem[];
  trending: ShowItem[];
  top10: ShowItem[];
  originals: ShowItem[];
  scifi: ShowItem[];
  thrillers: ShowItem[];
} = {
  continueWatching: [...CANONICAL_SHOWS],
  trending: [...CANONICAL_SHOWS],
  top10: [...CANONICAL_SHOWS],
  originals: [...CANONICAL_SHOWS],
  scifi: [CANONICAL_SHOWS[0], CANONICAL_SHOWS[1]],
  thrillers: [CANONICAL_SHOWS[2], CANONICAL_SHOWS[1]]
};

// Sleek Branded "Coming Soon" Card Box Component
const ComingSoonCard: React.FC<{
  title?: string;
  category?: string;
  isVertical?: boolean;
}> = ({
  title = 'New Oldverse Original',
  category = 'In Production',
  isVertical = false
}) => (
  <div
    className={`ott-card-item coming-soon-card ${isVertical ? 'vertical-original-card' : ''}`}
    style={{
      background: 'linear-gradient(145deg, #16161B 0%, #0E0E12 100%)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      textAlign: 'center',
      padding: isVertical ? '32px 18px' : '20px 16px',
      position: 'relative',
      overflow: 'hidden',
      cursor: 'default',
      userSelect: 'none',
      minWidth: isVertical ? '220px' : '280px',
      minHeight: isVertical ? '330px' : '160px',
      borderRadius: '8px',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
    }}
  >
    {/* Subtle Red Ambient Glow */}
    <div
      style={{
        position: 'absolute',
        width: '130px',
        height: '130px',
        background: 'radial-gradient(circle, rgba(229, 9, 20, 0.18) 0%, transparent 70%)',
        top: '40%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none'
      }}
    />

    <div
      style={{
        width: '44px',
        height: '44px',
        borderRadius: '50%',
        background: 'rgba(255, 255, 255, 0.05)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '12px',
        zIndex: 1
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E50914" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    </div>

    <span
      className="otv-badge"
      style={{
        fontSize: '10px',
        fontWeight: 800,
        letterSpacing: '0.08em',
        background: 'rgba(229, 9, 20, 0.18)',
        color: '#FF6B72',
        border: '1px solid rgba(229, 9, 20, 0.35)',
        padding: '3px 9px',
        borderRadius: '4px',
        marginBottom: '8px',
        zIndex: 1
      }}
    >
      COMING SOON
    </span>

    <h4
      style={{
        fontSize: '13.5px',
        fontWeight: 700,
        color: '#FFFFFF',
        margin: '0 0 4px 0',
        zIndex: 1,
        letterSpacing: '0.02em'
      }}
    >
      {title}
    </h4>

    <span
      style={{
        fontSize: '11px',
        color: '#A1A1AA',
        zIndex: 1
      }}
    >
      {category} • 4K Ultra HD
    </span>
  </div>
);

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout, updateProfile } = useAuth();

  // Navigation & UI States
  const [isNavScrolled, setIsNavScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'tv' | 'movies' | 'originals' | 'popular' | 'mylist'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState('All');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const heroTouchStartXRef = useRef<number | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSeriesExplorerOpen, setIsSeriesExplorerOpen] = useState(false);
  const [seriesExplorerCategory, setSeriesExplorerCategory] = useState('All');

  const openSeriesExplorer = (category: string = 'All') => {
    setSeriesExplorerCategory(category);
    setIsSeriesExplorerOpen(true);
    setIsProfileOpen(false);
  };

  // Prime Video / Netflix Style Hover Preview Popover State
  const [hoveredShow, setHoveredShow] = useState<ShowItem | null>(null);
  const [hoverAnchorRect, setHoverAnchorRect] = useState<DOMRect | null>(null);
  const [isHoverOpen, setIsHoverOpen] = useState(false);
  const hoverTimerRef = useRef<NodeJS.Timeout | null>(null);
  const leaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleCardMouseEnter = (show: ShowItem, element: HTMLElement) => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = setTimeout(() => {
      const rect = element.getBoundingClientRect();
      setHoverAnchorRect(rect);
      setHoveredShow(show);
      setIsHoverOpen(true);
    }, 280);
  };

  const handleCardMouseLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    leaveTimerRef.current = setTimeout(() => {
      setIsHoverOpen(false);
      setHoveredShow(null);
    }, 220);
  };

  const handleMouseEnterPopup = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  };

  const handleMouseLeavePopup = () => {
    leaveTimerRef.current = setTimeout(() => {
      setIsHoverOpen(false);
      setHoveredShow(null);
    }, 200);
  };

  // Close hover popup when scrolling window
  useEffect(() => {
    const handleScroll = () => {
      if (isHoverOpen) {
        setIsHoverOpen(false);
        setHoveredShow(null);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isHoverOpen]);

  // Notifications State
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isNotificationScreenOpen, setIsNotificationScreenOpen] = useState(false);
  const [notifCategoryFilter, setNotifCategoryFilter] = useState<'all' | 'unread' | 'episodes' | 'releases' | 'trending' | 'announcements'>('all');

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    if (notifCategoryFilter === 'unread') return notifications.filter((n) => !n.read);
    if (notifCategoryFilter === 'episodes') return notifications.filter((n) => n.category === 'episodes');
    if (notifCategoryFilter === 'releases') return notifications.filter((n) => n.category === 'releases');
    if (notifCategoryFilter === 'trending') return notifications.filter((n) => n.category === 'trending');
    if (notifCategoryFilter === 'announcements') return notifications.filter((n) => n.category === 'announcements');
    return notifications;
  }, [notifications, notifCategoryFilter]);

  // Dynamic Catalog and Hero Slides state initialized with curated fallbacks
  const [catalog, setCatalog] = useState(CATALOG);
  const [heroSlides, setHeroSlides] = useState<HeroSlideItem[]>(HERO_SLIDES);
  const [cinemaInitialTime, setCinemaInitialTime] = useState<number>(0);
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [currentAvatarId, setCurrentAvatarId] = useState('crimson');

  useEffect(() => {
    const backendAvatar = user?.preferences?.avatarId;
    if (backendAvatar) {
      setCurrentAvatarId(backendAvatar);
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_user_avatar', backendAvatar);
      }
      return;
    }
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('oldverse_user_avatar');
      if (saved) setCurrentAvatarId(saved);
    }
  }, [user?.preferences?.avatarId, isAccountModalOpen]);

  const activeAvatarConfig = AVATAR_PRESETS.find((a) => a.id === currentAvatarId) || AVATAR_PRESETS[0];

  // Synchronize with backend content catalog and continue watching endpoints
  useEffect(() => {
    let isMounted = true;
    async function syncBackendData() {
      try {
        const [catRes, cwRes] = await Promise.allSettled([
          contentApi.getCatalog(),
          playbackApi.getContinueWatching()
        ]);
        if (!isMounted) return;
        if (catRes.status === 'fulfilled' && catRes.value) {
          const val = catRes.value;
          if (val.heroSlides && Array.isArray(val.heroSlides)) {
            const cleanSlides = val.heroSlides.filter(Boolean) as HeroSlideItem[];
            if (cleanSlides.length > 0) {
              setHeroSlides(cleanSlides);
            }
          }
          setCatalog((prev) => ({
            ...prev,
            continueWatching: val.continueWatching && Array.isArray(val.continueWatching)
              ? val.continueWatching.filter(Boolean)
              : prev.continueWatching,
            trending: val.trending && Array.isArray(val.trending)
              ? val.trending.filter(Boolean)
              : prev.trending,
            top10: val.top10 && Array.isArray(val.top10)
              ? val.top10.filter(Boolean)
              : prev.top10,
            originals: val.originals && Array.isArray(val.originals)
              ? val.originals.filter(Boolean)
              : prev.originals,
            scifi: val.scifi && Array.isArray(val.scifi)
              ? val.scifi.filter(Boolean)
              : prev.scifi,
            thrillers: val.thrillers && Array.isArray(val.thrillers)
              ? val.thrillers.filter(Boolean)
              : prev.thrillers
          }));
        }
        if (cwRes.status === 'fulfilled' && cwRes.value?.length) {
          const records = cwRes.value;
          setCatalog((prev) => ({
            ...prev,
            continueWatching: (prev.continueWatching || []).filter(Boolean).map((item) => {
              const match = records.find(
                (r) => r.titleId === item.id || (r.titleId && item.id.includes(r.titleId))
              );
              if (match) {
                return { ...item, progress: Math.round(match.progressPercent) };
              }
              return item;
            })
          }));
        }
      } catch (e) {
        console.warn('Backend content sync fallback:', e);
      }
    }
    syncBackendData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Flatten unique shows across heroSlides and all catalog categories for global search
  const allCatalogShows = useMemo<ShowItem[]>(() => {
    const map = new Map<string, ShowItem>();
    (heroSlides || []).filter(Boolean).forEach((item) => {
      if (item && item.id) {
        map.set(item.id, item);
      }
    });
    Object.values(catalog || {}).forEach((list) => {
      if (Array.isArray(list)) {
        list.filter(Boolean).forEach((item) => {
          if (item && item.id && !map.has(item.id)) {
            map.set(item.id, item);
          }
        });
      }
    });
    return Array.from(map.values());
  }, [heroSlides, catalog]);

  // Filter shows based on searchQuery
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allCatalogShows.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      const matchGenre = item.genres?.some((g) => g.toLowerCase().includes(q));
      return matchTitle || matchDesc || matchGenre;
    });
  }, [searchQuery, allCatalogShows]);

  // Filter by selected genre pill
  const filteredSearchResults = useMemo(() => {
    if (searchFilter === 'All') return searchResults;
    return searchResults.filter((item) =>
      item.genres?.some((g) => g.toLowerCase().includes(searchFilter.toLowerCase()))
    );
  }, [searchResults, searchFilter]);

  // Hero Multi-Slide State
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);

  // Hero Video Control States
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const [isHeroMuted, setIsHeroMuted] = useState(true);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isHeroMinimized, setIsHeroMinimized] = useState(false);
  const heroInactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-minimize hero text 2.5s after video starts playing
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isVideoPlaying) {
      timer = setTimeout(() => {
        setIsHeroMinimized(true);
      }, 2500);
    } else {
      setIsHeroMinimized(false);
    }
    return () => clearTimeout(timer);
  }, [isVideoPlaying, activeHeroIndex]);

  // Handle user mouse movement over the hero area: expand on interaction, collapse after 4s idle
  const handleHeroUserActivity = () => {
    setIsHeroMinimized(false);
    if (heroInactivityTimerRef.current) {
      clearTimeout(heroInactivityTimerRef.current);
    }
    if (isVideoPlaying) {
      heroInactivityTimerRef.current = setTimeout(() => {
        setIsHeroMinimized(true);
      }, 4000);
    }
  };

  // Fullscreen Cinema Player Modal State
  const [cinemaShow, setCinemaShow] = useState<ShowItem | null>(null);

  // Show Details "More Info" Modal State
  const [detailsShow, setDetailsShow] = useState<ShowItem | null>(null);

  // My List state (synced with backend user.preferences.myListIds + localStorage)
  const [myListIds, setMyListIds] = useState<string[]>(['ajnabee-series', 'kirdar-aur-khat']);

  useEffect(() => {
    if (user?.preferences?.myListIds) {
      setMyListIds(user.preferences.myListIds);
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_my_list', JSON.stringify(user.preferences.myListIds));
      }
      return;
    }
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('oldverse_my_list');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) setMyListIds(parsed);
        }
      } catch {
        // Ignore parse fallback
      }
    }
  }, [user?.preferences?.myListIds]);

  // Authentication check
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/');
    }
  }, [isLoading, isAuthenticated, router]);

  // Navbar background scroll trigger
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsNavScrolled(true);
      } else {
        setIsNavScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Global outside click handler to close dropdowns
  useEffect(() => {
    const handleClickOutside = () => {
      setIsProfileOpen(false);
      setIsNotificationOpen(false);
      setIsMobileMenuOpen(false);
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  // Notification Actions
  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const toggleNotificationRead = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const deleteNotification = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleNotificationAction = (item: NotificationItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    // Mark as read
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );

    // If item links to a show, open cinema player directly
    if (item.showId) {
      const targetShow = allCatalogShows.find((s) => s.id === item.showId);
      if (targetShow) {
        openCinemaModal(targetShow);
        setIsNotificationOpen(false);
        return;
      }
    }

    // Otherwise navigate to notification screen
    setIsNotificationScreenOpen(true);
    setIsNotificationOpen(false);
  };

  // Hero slide switching actions
  const switchHeroSlide = (index: number) => {
    setActiveHeroIndex(index);
    setIsHeroMinimized(false);
    setIsVideoPlaying(false);
    if (heroVideoRef.current) {
      heroVideoRef.current.currentTime = 0;
      heroVideoRef.current.play().catch(() => {});
    }
  };

  const prevHeroSlide = () => {
    switchHeroSlide((activeHeroIndex - 1 + heroSlides.length) % heroSlides.length);
  };

  const nextHeroSlide = () => {
    switchHeroSlide((activeHeroIndex + 1) % heroSlides.length);
  };

  // Toggle hero video audio mute/unmute
  const toggleHeroMute = () => {
    if (heroVideoRef.current) {
      heroVideoRef.current.muted = !isHeroMuted;
      setIsHeroMuted(!isHeroMuted);
    }
  };

  const restartHeroVideo = () => {
    if (heroVideoRef.current) {
      heroVideoRef.current.currentTime = 0;
      heroVideoRef.current.play();
    }
  };

  // Cinema modal actions & episode labels
  const [cinemaEpisodeLabel, setCinemaEpisodeLabel] = useState<string>('S1:E1');

  const openCinemaModal = (show: ShowItem, episodeLabel: string = 'S1:E1', customVideoUrl?: string) => {
    const chosenVideoUrl = customVideoUrl || show.videoUrl || AJNABEE_VIDEO_URL;
    setCinemaInitialTime(0);
    setCinemaShow({
      ...show,
      videoUrl: chosenVideoUrl
    });
    setCinemaEpisodeLabel(episodeLabel);

    // Fetch saved progress in background without blocking player launch
    playbackApi.getProgress(show.id).then((saved) => {
      if (saved && saved.currentTime > 0) {
        setCinemaInitialTime(saved.currentTime);
      }
    }).catch(() => {});
  };

  const closeCinemaModal = () => {
    setCinemaShow(null);
    setCinemaInitialTime(0);
  };

  const toggleMyList = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMyListIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_my_list', JSON.stringify(next));
      }
      if (isAuthenticated) {
        updateProfile({ myListIds: next }).catch(() => {});
      }
      return next;
    });
  };

  // Launch cinema player automatically if navigated from /account with ?watch=<titleId>
  useEffect(() => {
    if (typeof window === 'undefined' || !isAuthenticated || allCatalogShows.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const watchId = params.get('watch');
    if (watchId) {
      const match = allCatalogShows.find((s) => s.id === watchId);
      if (match) {
        openCinemaModal(match);
        params.delete('watch');
        const nextUrl = params.toString() ? `/home?${params.toString()}` : '/home';
        window.history.replaceState({}, '', nextUrl);
      }
    }
  }, [isAuthenticated, allCatalogShows]);

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '18px',
          backgroundColor: '#0A0A0B'
        }}
      >
        <div
          className="btn-spinner"
          style={{
            display: 'block',
            width: '44px',
            height: '44px',
            borderWidth: '3.5px',
            borderTopColor: '#FFFFFF',
            borderColor: '#27272A'
          }}
        />
        <p style={{ color: '#A1A1AA', fontSize: '0.95rem', fontWeight: 600, letterSpacing: '1px' }}>
          LOADING THEOLDVERSE TV...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const activeHero = heroSlides[activeHeroIndex] || heroSlides[0];

  return (
    <div className="netflix-ott-root">
      {/* =====================================================================
          1. FIXED NETFLIX TOP NAVBAR
          ===================================================================== */}
      <header className={`netflix-top-nav ${isNavScrolled ? 'scrolled' : ''}`}>
        <div className="nav-left-cluster">
          {/* Mobile Prime-Style Menu Dropdown Trigger */}
          <button
            type="button"
            className="mobile-menu-trigger"
            onClick={(e) => {
              e.stopPropagation();
              setIsMobileSearchOpen(false);
              setIsProfileOpen(false);
              setIsNotificationOpen(false);
              setIsMobileMenuOpen((prev) => !prev);
            }}
            aria-expanded={isMobileMenuOpen}
            aria-label="Open Navigation Menu"
          >
            <span>Menu</span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              style={{
                transform: isMobileMenuOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.18s ease'
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {/* Official Oldverse TV Brand Logo */}
          <div
            className="nav-brand-logo-wrap"
            onClick={() => {
              setActiveTab('home');
              setIsNotificationScreenOpen(false);
              setSearchQuery('');
            }}
            title="TheOldverse TV"
            style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
          >
            <Image
              src="/assets/theoldverse-brand-logo-white-hd.png"
              alt="TheOldverse TV"
              width={180}
              height={58}
              priority
              style={{
                height: '38px',
                width: 'auto',
                objectFit: 'contain'
              }}
            />
          </div>

          {/* Navigation Links */}
          <ul className="nav-menu-links">
            <li>
              <button
                type="button"
                className={`nav-menu-link-btn ${activeTab === 'home' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('home');
                  setIsNotificationScreenOpen(false);
                  setIsSeriesExplorerOpen(false);
                }}
              >
                Home
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-menu-link-btn ${isSeriesExplorerOpen ? 'active' : ''}`}
                onClick={() => {
                  openSeriesExplorer('All');
                  setIsNotificationScreenOpen(false);
                }}
              >
                TV Series
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-menu-link-btn ${activeTab === 'tv' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('tv');
                  setIsNotificationScreenOpen(false);
                  setIsSeriesExplorerOpen(false);
                }}
              >
                Music TV
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-menu-link-btn ${activeTab === 'movies' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('movies');
                  setIsNotificationScreenOpen(false);
                  setIsSeriesExplorerOpen(false);
                }}
              >
                Movies
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-menu-link-btn ${activeTab === 'originals' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
                onClick={() => {
                  openSeriesExplorer('Originals');
                  setIsNotificationScreenOpen(false);
                }}
              >
                Originals
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-menu-link-btn ${activeTab === 'popular' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
                onClick={() => {
                  openSeriesExplorer('Trending');
                  setIsNotificationScreenOpen(false);
                }}
              >
                New &amp; Popular
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-menu-link-btn ${activeTab === 'mylist' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('mylist');
                  setIsNotificationScreenOpen(false);
                  setIsSeriesExplorerOpen(false);
                }}
              >
                My List ({myListIds.length})
              </button>
            </li>
            {['ADMIN', 'OWNER', 'EDITOR', 'MODERATOR'].includes(user.role) && (
              <li>
                <button
                  type="button"
                  className="nav-menu-link-btn"
                  style={{ color: '#E50914', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}
                  onClick={() => router.push('/admin')}
                  title="Manage Catalog, Episodes, Users & Streams"
                >
                  <span>Studio</span>
                  <span style={{ fontSize: '9px', background: '#E50914', color: '#fff', padding: '1px 5px', borderRadius: '3px', letterSpacing: '0.5px' }}>{user.role}</span>
                </button>
              </li>
            )}
          </ul>
        </div>

        {/* Right Tools: Search, Notifications, Profile Dropdown */}
        <div className="nav-right-cluster">
          {/* Mobile Search Icon Toggle */}
          <button
            type="button"
            className={`mobile-search-toggle-btn ${isMobileSearchOpen || searchQuery ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setIsMobileMenuOpen(false);
              setIsProfileOpen(false);
              setIsNotificationOpen(false);
              setIsMobileSearchOpen((prev) => !prev);
            }}
            aria-label="Search Catalog"
            title="Search"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>

          {/* Search Input */}
          <div className="nav-search-wrapper">
            <svg
              className="nav-search-icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Titles, people, genres..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearchQuery('');
              }}
              className="nav-search-input"
              aria-label="Search Catalog"
            />
            {searchQuery && (
              <button
                type="button"
                className="nav-search-clear-btn"
                onClick={() => setSearchQuery('')}
                title="Clear Search"
                aria-label="Clear Search"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>

          {/* Notifications Bell & Dropdown */}
          <div className="nav-notif-wrapper">
            <button
              type="button"
              className={`nav-icon-btn ${isNotificationOpen ? 'active' : ''}`}
              title="Notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              onClick={(e) => {
                e.stopPropagation();
                setIsProfileOpen(false);
                setIsNotificationOpen(!isNotificationOpen);
              }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unreadCount > 0 ? (
                <span className="nav-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              ) : (
                <div className="notification-dot" />
              )}
            </button>

            {/* Notifications Dropdown Flyout */}
            {isNotificationOpen && (
              <div
                className="nav-notif-dropdown"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="notif-dropdown-header">
                  <div className="notif-dropdown-title-row">
                    <span className="notif-dropdown-title">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="notif-unread-count-pill">{unreadCount} New</span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notif-mark-read-text-btn"
                      onClick={markAllNotificationsAsRead}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="notif-dropdown-list">
                  {notifications.length === 0 ? (
                    <div className="notif-dropdown-empty">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      </svg>
                      <span>No notifications</span>
                    </div>
                  ) : (
                    notifications.slice(0, 5).map((notif) => (
                      <div
                        key={notif.id}
                        className={`notif-dropdown-item ${!notif.read ? 'is-unread' : ''}`}
                        onClick={(e) => handleNotificationAction(notif, e)}
                      >
                        {notif.thumbnail ? (
                          <div className="notif-item-thumb-wrap">
                            <Image
                              src={notif.thumbnail}
                              alt={notif.title}
                              width={80}
                              height={48}
                              className="notif-item-thumb"
                            />
                            {!notif.read && <span className="notif-unread-dot" />}
                          </div>
                        ) : (
                          <div className="notif-item-icon-wrap">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="16" x2="12" y2="12" />
                              <line x1="12" y1="8" x2="12.01" y2="8" />
                            </svg>
                            {!notif.read && <span className="notif-unread-dot" />}
                          </div>
                        )}
                        <div className="notif-item-content">
                          <div className="notif-item-top">
                            <span className="notif-item-title">{notif.title}</span>
                            <span className="notif-item-time">{notif.time}</span>
                          </div>
                          <p className="notif-item-msg">{notif.message}</p>
                          {notif.actionText && (
                            <span className="notif-item-action-link">{notif.actionText}</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="notif-dropdown-footer">
                  <button
                    type="button"
                    className="notif-view-all-btn"
                    onClick={() => {
                      setIsNotificationOpen(false);
                      setIsNotificationScreenOpen(true);
                      setSearchQuery('');
                    }}
                  >
                    <span>View All Notifications</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar with Working Sign-Out Dropdown */}
          <div
            className="nav-profile-chip"
            onClick={(e) => {
              e.stopPropagation();
              setIsProfileOpen(!isProfileOpen);
            }}
          >
            <div
              className="nav-avatar-img"
              style={{
                background: activeAvatarConfig.bg,
                color: activeAvatarConfig.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '15px'
              }}
            >
              {activeAvatarConfig.icon || (user.fullName ? user.fullName.charAt(0).toUpperCase() : 'O')}
            </div>
            <svg
              width="10"
              height="6"
              viewBox="0 0 10 6"
              fill="currentColor"
              style={{
                color: '#D4D4D8',
                transform: isProfileOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s ease'
              }}
            >
              <path d="M0 0l5 5 5-5z" />
            </svg>

            {/* Dropdown Menu */}
            {isProfileOpen && (
              <div className="nav-profile-dropdown" onClick={(e) => e.stopPropagation()}>
                <div className="dropdown-user-header">
                  <div className="dropdown-user-name" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>{user.fullName || 'Subscriber'}</span>
                    {user.emailVerified && (
                      <span title="Verified Email" style={{ fontSize: '10px', color: '#10B981', fontWeight: 700 }}>✓</span>
                    )}
                  </div>
                  <div className="dropdown-user-email">{user.email}</div>
                </div>

                {['ADMIN', 'OWNER', 'EDITOR', 'MODERATOR'].includes(user.role) && (
                  <button
                    type="button"
                    className="dropdown-link-item"
                    style={{ color: '#FFFFFF', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                    onClick={() => router.push('/admin')}
                  >
                    <span>OLDVERSE Studio ({user.role})</span>
                    <span style={{ fontSize: '10px', background: 'rgba(255, 255, 255, 0.2)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.3)', padding: '1px 6px', borderRadius: '4px' }}>{user.role}</span>
                  </button>
                )}

                <button
                  type="button"
                  className="dropdown-link-item"
                  onClick={() => {
                    setIsAccountModalOpen(true);
                    setIsProfileOpen(false);
                  }}
                >
                  Account &amp; Profile Center
                </button>

                <button
                  type="button"
                  className="dropdown-link-item"
                  onClick={() => {
                    router.push('/account');
                    setIsProfileOpen(false);
                  }}
                >
                  Manage Profiles &amp; History
                </button>

                <button
                  type="button"
                  className="dropdown-link-item"
                  onClick={() => {
                    setActiveTab('mylist');
                    setIsProfileOpen(false);
                  }}
                >
                  My Saved List ({myListIds.length})
                </button>

                <button
                  type="button"
                  className="dropdown-link-item"
                  onClick={() => {
                    router.push('/legal/help');
                    setIsProfileOpen(false);
                  }}
                >
                  Help Centre
                </button>

                <button
                  type="button"
                  className="dropdown-signout-btn"
                  onClick={() => logout()}
                >
                  Sign Out of TheOldverse
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Slide-Down Navigation Menu (Prime-Style "Menu v") */}
      {isMobileMenuOpen && (
        <div
          className="mobile-nav-drawer"
          onClick={(e) => e.stopPropagation()}
          role="menu"
          aria-label="Mobile Menu"
        >
          <button
            type="button"
            className={`mobile-nav-drawer-btn ${activeTab === 'home' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('home');
              setIsNotificationScreenOpen(false);
              setIsSeriesExplorerOpen(false);
              setSearchQuery('');
              setIsMobileMenuOpen(false);
            }}
          >
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-drawer-btn ${isSeriesExplorerOpen ? 'active' : ''}`}
            onClick={() => {
              openSeriesExplorer('All');
              setIsNotificationScreenOpen(false);
              setIsMobileMenuOpen(false);
            }}
          >
            <span>TV Series</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-drawer-btn ${activeTab === 'tv' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('tv');
              setIsNotificationScreenOpen(false);
              setIsSeriesExplorerOpen(false);
              setIsMobileMenuOpen(false);
            }}
          >
            <span>Music TV</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-drawer-btn ${activeTab === 'movies' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('movies');
              setIsNotificationScreenOpen(false);
              setIsSeriesExplorerOpen(false);
              setIsMobileMenuOpen(false);
            }}
          >
            <span>Movies</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-drawer-btn ${activeTab === 'originals' ? 'active' : ''}`}
            onClick={() => {
              openSeriesExplorer('Originals');
              setIsNotificationScreenOpen(false);
              setIsMobileMenuOpen(false);
            }}
          >
            <span>Originals</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-drawer-btn ${activeTab === 'mylist' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('mylist');
              setIsNotificationScreenOpen(false);
              setIsSeriesExplorerOpen(false);
              setIsMobileMenuOpen(false);
            }}
          >
            <span>My List</span>
            <span style={{ fontSize: '0.78rem', color: '#A1A1AA' }}>{myListIds.length}</span>
          </button>
          {['ADMIN', 'OWNER', 'EDITOR', 'MODERATOR'].includes(user.role) && (
            <button
              type="button"
              className="mobile-nav-drawer-btn"
              style={{ color: '#FF6B72' }}
              onClick={() => {
                setIsMobileMenuOpen(false);
                router.push('/admin');
              }}
            >
              <span>Oldverse Studio</span>
              <span style={{ fontSize: '0.7rem', background: '#E50914', color: '#FFF', padding: '2px 6px', borderRadius: '4px' }}>
                {user.role}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Mobile Slide-Down Search Panel */}
      {isMobileSearchOpen && (
        <div className="mobile-search-bar-panel" onClick={(e) => e.stopPropagation()}>
          <input
            type="text"
            className="mobile-search-input"
            placeholder="Search movies, series, genres..."
            value={searchQuery}
            autoFocus
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setSearchQuery('');
                setIsMobileSearchOpen(false);
              }
            }}
          />
          <button
            type="button"
            className="mobile-search-close"
            onClick={() => {
              setSearchQuery('');
              setIsMobileSearchOpen(false);
            }}
          >
            Close
          </button>
        </div>
      )}

      {/* =====================================================================
          DEDICATED SEARCH RESULTS SCREEN (WHEN SEARCHING)
          ===================================================================== */}
      {searchQuery.trim().length > 0 ? (
        <main className="search-results-screen">
          <div className="search-results-header">
            <div className="search-results-title-bar">
              <button
                type="button"
                className="btn-search-back"
                onClick={() => setSearchQuery('')}
                aria-label="Back to Browse"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                <span>Back to Browse</span>
              </button>

              <div className="search-results-query-cluster">
                <h1 className="search-results-heading">
                  Results for &ldquo;<span className="query-highlight">{searchQuery}</span>&rdquo;
                </h1>
                <span className="search-results-count-badge">
                  {searchResults.length} {searchResults.length === 1 ? 'Title' : 'Titles'}
                </span>
              </div>
            </div>

            {/* Quick Genre Filter Chips */}
            <div className="search-filter-pills-row">
              {['All', 'Drama', 'Romance', 'Mystery', 'Crime', 'Sci-Fi', 'Thriller'].map((genre) => (
                <button
                  key={genre}
                  type="button"
                  className={`search-filter-pill ${searchFilter === genre ? 'active' : ''}`}
                  onClick={() => setSearchFilter(genre)}
                >
                  {genre}
                </button>
              ))}
              <button
                type="button"
                className="btn-clear-search-link"
                onClick={() => setSearchQuery('')}
              >
                Clear Search &times;
              </button>
            </div>
          </div>

          {/* If Results Found: Responsive OTT Card Grid */}
          {filteredSearchResults.length > 0 ? (
            <div className="search-results-grid">
              {filteredSearchResults.map((show) => {
                const isSaved = myListIds.includes(show.id);
                return (
                  <div
                    key={show.id}
                    className="search-card-item"
                    onClick={() => setDetailsShow(show)}
                    onMouseEnter={(e) => handleCardMouseEnter(show, e.currentTarget)}
                    onMouseLeave={handleCardMouseLeave}
                  >
                    <div className="search-card-poster-wrap">
                      <Image
                        src={show.backdrop}
                        alt={show.title}
                        width={400}
                        height={225}
                        className="search-card-img"
                      />
                      <div className="search-card-top-badges">
                        {show.isOriginal && <span className="badge-original-mark">ORIGINAL</span>}
                        <span className="badge-quality-mark">4K UHD</span>
                      </div>

                      {/* Hover Overlay with Action Buttons */}
                      <div className="search-card-hover-actions">
                        <button
                          type="button"
                          className="search-action-play"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCinemaModal(show);
                          }}
                          aria-label={`Play ${show.title}`}
                          title="Play Now"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className={`search-action-icon ${isSaved ? 'in-list' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleMyList(show.id);
                          }}
                          aria-label={isSaved ? 'Remove from My List' : 'Add to My List'}
                          title={isSaved ? 'Remove from My List' : 'Add to My List'}
                        >
                          {isSaved ? (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="12" y1="5" x2="12" y2="19" />
                              <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                          )}
                        </button>
                        <button
                          type="button"
                          className="search-action-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailsShow(show);
                          }}
                          aria-label={`Info for ${show.title}`}
                          title="Show Details"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="16" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12.01" y2="8" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="search-card-details">
                      <h3 className="search-card-title">{show.title}</h3>
                      <div className="search-card-meta-row">
                        <span className="search-card-match">{show.matchScore}% Match</span>
                        <span className="search-card-maturity">{show.maturity}</span>
                        <span className="search-card-duration">{show.durationOrSeasons}</span>
                      </div>
                      <div className="search-card-genres-row">
                        {show.genres.map((g, idx) => (
                          <span key={idx} className="search-genre-tag">{g}</span>
                        ))}
                      </div>
                      <p className="search-card-desc">
                        {show.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Empty State */
            <div className="search-no-results-box">
              <div className="search-empty-icon-wrap">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  <line x1="8" y1="11" x2="14" y2="11" />
                </svg>
              </div>
              <h2 className="search-empty-title">
                No matches found for &ldquo;{searchQuery}&rdquo;
              </h2>
              <p className="search-empty-subtitle">
                Try searching with different terms, director or actor names, or browse suggested titles below.
              </p>
              <div className="search-empty-suggestions">
                <span className="suggestion-label">Suggestions:</span>
                {['AJNABEE', 'KIRDAR AUR KHAT', 'NISHAAN', 'Drama', 'Romance', 'Thriller', 'Sci-Fi'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="suggestion-chip"
                    onClick={() => setSearchQuery(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>

              {/* Recommended Shows Row */}
              <div className="search-recommended-section">
                <h3 className="search-recommended-title">Recommended on TheOldverse</h3>
                <div className="search-results-grid">
                  {heroSlides.map((show) => (
                    <div
                      key={show.id}
                      className="search-card-item"
                      onClick={() => setDetailsShow(show)}
                      onMouseEnter={(e) => handleCardMouseEnter(show, e.currentTarget)}
                      onMouseLeave={handleCardMouseLeave}
                    >
                      <div className="search-card-poster-wrap">
                        <Image
                          src={show.backdrop}
                          alt={show.title}
                          width={400}
                          height={225}
                          className="search-card-img"
                        />
                        <div className="search-card-top-badges">
                          <span className="badge-original-mark">FEATURED</span>
                          <span className="badge-quality-mark">4K UHD</span>
                        </div>
                        <div className="search-card-hover-actions">
                          <button
                            type="button"
                            className="search-action-play"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCinemaModal(show);
                            }}
                            title="Play Now"
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                              <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="search-action-icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailsShow(show);
                            }}
                            title="Details"
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="16" x2="12" y2="12" />
                              <line x1="12" y1="8" x2="12.01" y2="8" />
                            </svg>
                          </button>
                        </div>
                      </div>
                      <div className="search-card-details">
                        <h3 className="search-card-title">{show.title}</h3>
                        <div className="search-card-meta-row">
                          <span className="search-card-match">{show.matchScore}% Match</span>
                          <span className="search-card-maturity">{show.maturity}</span>
                          <span className="search-card-duration">{show.durationOrSeasons}</span>
                        </div>
                        <p className="search-card-desc">{show.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      ) : isNotificationScreenOpen ? (
        <main className="notifications-screen">
          <div className="notif-screen-container">
            {/* Notifications Header & Controls */}
            <div className="notif-screen-header">
              <div className="notif-screen-header-left">
                <button
                  type="button"
                  className="btn-notif-back"
                  onClick={() => setIsNotificationScreenOpen(false)}
                  aria-label="Back to Browse"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                  <span>Back to Browse</span>
                </button>

                <div className="notif-screen-title-cluster">
                  <div className="notif-screen-title-row">
                    <h1 className="notif-screen-heading">Notifications</h1>
                    <span className="notif-screen-total-badge">
                      {notifications.length} {notifications.length === 1 ? 'Alert' : 'Alerts'}
                    </span>
                    {unreadCount > 0 && (
                      <span className="notif-screen-unread-badge">
                        {unreadCount} Unread
                      </span>
                    )}
                  </div>
                  <p className="notif-screen-subtitle">
                    All your personalized updates, new episodes, trailer premieres, and platform notifications in one place.
                  </p>
                </div>
              </div>

              <div className="notif-screen-actions">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notif-btn-secondary"
                    onClick={markAllNotificationsAsRead}
                    title="Mark all notifications as read"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Mark All Read</span>
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    className="notif-btn-danger"
                    onClick={clearAllNotifications}
                    title="Clear all notifications"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                    <span>Clear All</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter Pills */}
            <div className="notif-filter-pills-row">
              {[
                { id: 'all', label: 'All', count: notifications.length },
                { id: 'unread', label: 'Unread', count: unreadCount },
                { id: 'episodes', label: 'Episodes', count: notifications.filter(n => n.category === 'episodes').length },
                { id: 'releases', label: 'Releases', count: notifications.filter(n => n.category === 'releases').length },
                { id: 'trending', label: 'Trending', count: notifications.filter(n => n.category === 'trending').length },
                { id: 'announcements', label: 'System', count: notifications.filter(n => n.category === 'announcements').length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`notif-filter-pill ${notifCategoryFilter === tab.id ? 'active' : ''}`}
                  onClick={() => setNotifCategoryFilter(tab.id as any)}
                >
                  <span>{tab.label}</span>
                  <span className="notif-pill-count">{tab.count}</span>
                </button>
              ))}
            </div>

            {/* Notifications Cards Grid */}
            {filteredNotifications.length === 0 ? (
              <div className="notif-empty-state">
                <div className="notif-empty-icon-wrap">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    <line x1="2" y1="2" x2="22" y2="22" />
                  </svg>
                </div>
                <h2 className="notif-empty-title">
                  {notifCategoryFilter === 'unread' ? 'You’re all caught up!' : 'No notifications in this category'}
                </h2>
                <p className="notif-empty-subtitle">
                  {notifCategoryFilter === 'unread'
                    ? 'No unread notifications at the moment. Check back soon for new episodes and releases.'
                    : 'You have cleared or have no alerts in this section.'}
                </p>
                {notifCategoryFilter !== 'all' ? (
                  <button
                    type="button"
                    className="notif-empty-btn"
                    onClick={() => setNotifCategoryFilter('all')}
                  >
                    View All Notifications
                  </button>
                ) : (
                  <button
                    type="button"
                    className="notif-empty-btn"
                    onClick={() => setIsNotificationScreenOpen(false)}
                  >
                    Back to Browse
                  </button>
                )}
              </div>
            ) : (
              <div className="notif-cards-stack">
                {filteredNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`notif-card ${!notif.read ? 'is-unread' : ''}`}
                    onClick={(e) => handleNotificationAction(notif, e)}
                  >
                    {/* Unread Indicator Accent */}
                    {!notif.read && <div className="notif-card-glow-bar" />}

                    {/* Poster Thumbnail */}
                    {notif.thumbnail ? (
                      <div className="notif-card-thumb-wrap">
                        <Image
                          src={notif.thumbnail}
                          alt={notif.title}
                          width={240}
                          height={135}
                          className="notif-card-thumb"
                        />
                        <div className="notif-card-play-overlay">
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                        </div>
                      </div>
                    ) : (
                      <div className="notif-card-fallback-thumb">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="16" x2="12" y2="12" />
                          <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                      </div>
                    )}

                    {/* Content Details */}
                    <div className="notif-card-body">
                      <div className="notif-card-meta-line">
                        {notif.badgeText && (
                          <span className={`notif-tag-badge notif-tag-${notif.category}`}>
                            {notif.badgeText}
                          </span>
                        )}
                        <span className="notif-card-timestamp">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          {notif.time}
                        </span>
                        {!notif.read && <span className="notif-card-unread-pill">NEW</span>}
                      </div>

                      <h3 className="notif-card-title">{notif.title}</h3>
                      <p className="notif-card-message">{notif.message}</p>

                      {/* Action buttons bar */}
                      <div className="notif-card-actions-bar">
                        {notif.actionText && (
                          <button
                            type="button"
                            className="notif-primary-action-btn"
                            onClick={(e) => handleNotificationAction(notif, e)}
                          >
                            <span>{notif.actionText}</span>
                          </button>
                        )}

                        <div className="notif-card-utility-actions">
                          <button
                            type="button"
                            className="notif-card-icon-btn"
                            onClick={(e) => toggleNotificationRead(notif.id, e)}
                            title={notif.read ? 'Mark as Unread' : 'Mark as Read'}
                            aria-label={notif.read ? 'Mark as Unread' : 'Mark as Read'}
                          >
                            {notif.read ? (
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10" />
                              </svg>
                            ) : (
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            )}
                          </button>

                          <button
                            type="button"
                            className="notif-card-icon-btn notif-btn-delete"
                            onClick={(e) => deleteNotification(notif.id, e)}
                            title="Dismiss Notification"
                            aria-label="Dismiss Notification"
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      ) : activeTab === 'tv' ? (
        <SpotifyMusicView
          onPlayVideo={(videoUrl, title) => {
            openCinemaModal({
              id: 'mv-video',
              title,
              videoUrl,
              backdrop: '/assets/ajnabee-hero-backdrop.jpg',
              matchScore: 99,
              maturity: 'U',
              durationOrSeasons: 'Music Video',
              genres: ['Music Video', 'OST'],
              description: title
            });
          }}
        />
      ) : (
        <>
          {/* =====================================================================
              2. HERO BILLBOARD (FEATURING MULTI-SERIES SLIDER: AJNABEE & KIRDAR AUR KHAT)
              ===================================================================== */}
          <section
        className={`netflix-hero-billboard ${isVideoPlaying ? 'is-video-playing' : ''} ${isHeroMinimized ? 'is-minimized' : ''}`}
        onMouseMove={handleHeroUserActivity}
        onMouseEnter={handleHeroUserActivity}
        onTouchStart={(e) => {
          heroTouchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (heroTouchStartXRef.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? heroTouchStartXRef.current;
          const deltaX = endX - heroTouchStartXRef.current;
          heroTouchStartXRef.current = null;
          if (Math.abs(deltaX) > 45) {
            if (deltaX < 0) nextHeroSlide();
            else prevHeroSlide();
          }
        }}
      >
        {/* Mobile Top-Right Circular Mute Button (Prime Video Style) */}
        <button
          type="button"
          className="mobile-hero-mute-btn"
          onClick={(e) => {
            e.stopPropagation();
            toggleHeroMute();
          }}
          aria-label={isHeroMuted ? 'Unmute preview' : 'Mute preview'}
          title={isHeroMuted ? 'Unmute' : 'Mute'}
        >
          {isHeroMuted ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </button>
        {/* Full-Bleed Video Background with key for smooth slide transitions & auto advance on end */}
        <video
          key={activeHero.id}
          ref={heroVideoRef}
          src={activeHero.videoUrl}
          autoPlay
          muted={isHeroMuted}
          playsInline
          onPlay={() => setIsVideoPlaying(true)}
          onPlaying={() => setIsVideoPlaying(true)}
          onPause={() => {
            setIsVideoPlaying(false);
            setIsHeroMinimized(false);
          }}
          onEnded={() => {
            setIsVideoPlaying(false);
            setIsHeroMinimized(false);
            nextHeroSlide();
          }}
          className="hero-video-bg"
        />

        {/* Cinematic Vignettes for Readability & Seamless Blending */}
        <div className="hero-vignette-top" />
        <div className="hero-vignette-left" />
        <div className="hero-vignette-bottom" />

        {/* Billboard Left Info */}
        <div className={`hero-billboard-content ${isHeroMinimized ? 'is-minimized' : ''}`}>
          <div className="hero-premium-pill otv-badge" style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.25)' }}>
            <span>100% FREE STREAMING</span>
          </div>

          <h1 className="hero-title-main otv-cinematic-title otv-heading-hero">
            {activeHero.title}
          </h1>

          <div className="hero-meta-row">
            <span className="hero-meta-text otv-body-sm">{activeHero.durationOrSeasons}</span>
            <span className="hero-meta-dot">•</span>
            <span className="hero-meta-text otv-body-sm">{activeHero.genres.join(' • ')}</span>
            <span className="hero-meta-dot">•</span>
            <span className="hero-meta-badge-maturity otv-badge">{activeHero.maturity}</span>
            <span className="hero-meta-dot">•</span>
            <span className="hero-meta-match otv-meta-tag">{activeHero.matchScore}% Match</span>
          </div>

          <div className="hero-synopsis-text">
            <p className="hero-synopsis-desc otv-body-lead">
              {activeHero.description || activeHero.tagline}
            </p>
          </div>

          <div className="hero-action-btns-row">
            <button
              type="button"
              className="btn-hero-play"
              onClick={() => openCinemaModal(activeHero)}
              aria-label={`Watch ${activeHero.title} Now`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>Watch Now</span>
            </button>

            <button
              type="button"
              className={`btn-hero-list ${myListIds.includes(activeHero.id) ? 'in-list' : ''}`}
              onClick={() => toggleMyList(activeHero.id)}
              title={myListIds.includes(activeHero.id) ? 'Remove from Favourites' : 'Add to Favourites'}
              aria-label="Add to Favourites"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill={myListIds.includes(activeHero.id) ? '#FFFFFF' : 'none'} stroke="currentColor" strokeWidth="2.2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span>{myListIds.includes(activeHero.id) ? 'In Favourites' : 'Add to Favourites'}</span>
            </button>

            <button
              type="button"
              className="btn-hero-info"
              onClick={() => setDetailsShow(activeHero)}
              aria-label={`More Details about ${activeHero.title}`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>Details</span>
            </button>
          </div>
        </div>

        {/* Billboard Right Floating Controls: Prev/Next Slide, Sound & Age Badge */}
        <div className="hero-right-controls">
          <div className="hero-carousel-nav" aria-label="Hero Slide Navigation">
            <button
              type="button"
              className="hero-nav-arrow"
              onClick={prevHeroSlide}
              title="Previous Featured Series"
              aria-label="Previous Slide"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <span className="hero-slide-counter">
              {activeHeroIndex + 1} / {heroSlides.length}
            </span>
            <button
              type="button"
              className="hero-nav-arrow"
              onClick={nextHeroSlide}
              title="Next Featured Series"
              aria-label="Next Slide"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="btn-sound-toggle"
            onClick={restartHeroVideo}
            title="Replay Video from Beginning"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
          </button>

          {/* Volume On / Off Button in bottom right corner */}
          <button
            type="button"
            className="btn-sound-toggle"
            onClick={toggleHeroMute}
            title={isHeroMuted ? 'Turn Sound On' : 'Turn Sound Off'}
            aria-label={isHeroMuted ? 'Turn Sound On' : 'Turn Sound Off'}
          >
            {isHeroMuted ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            )}
          </button>

          <div className="hero-maturity-badge">
            {activeHero.maturity}
          </div>
        </div>
      </section>

      {/* Mobile-Only Compact Action Strip & Prime-Style Carousel Pagination Dots */}
      <div className="mobile-hero-meta-strip">
        <div className="mobile-hero-tag-cluster">
          <span className="mobile-hero-kicker-badge">NEW SERIES</span>
          <span className="mobile-hero-free-tag">● Watch Free</span>
        </div>

        <div className="mobile-hero-quick-actions">
          <button
            type="button"
            className="mobile-hero-play-pill"
            onClick={() => openCinemaModal(activeHero)}
            aria-label={`Play ${activeHero.title}`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <span>Play</span>
          </button>

          <button
            type="button"
            className={`mobile-hero-icon-pill ${myListIds.includes(activeHero.id) ? 'in-list' : ''}`}
            onClick={() => toggleMyList(activeHero.id)}
            aria-label={myListIds.includes(activeHero.id) ? 'Remove from My List' : 'Add to My List'}
          >
            {myListIds.includes(activeHero.id) ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="mobile-hero-icon-pill"
            onClick={() => setDetailsShow(activeHero)}
            aria-label={`Details for ${activeHero.title}`}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>
        </div>
      </div>

      <div className="mobile-hero-dots-bar" role="tablist" aria-label="Featured Titles">
        {heroSlides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            role="tab"
            aria-selected={idx === activeHeroIndex}
            aria-label={`Show ${slide.title}`}
            className={`mobile-hero-dot ${idx === activeHeroIndex ? 'active' : ''}`}
            onClick={() => switchHeroSlide(idx)}
          />
        ))}
      </div>

      {/* =====================================================================
          3. NETFLIX CAROUSEL ROWS
          ===================================================================== */}
      <main className="netflix-rows-section">
        {/* ROW 1: Continue Watching */}
        <RowSlider
          title="Continue Watching"
          badge="Resume"
          exploreText="Explore All"
          itemCount={(catalog.continueWatching || []).filter(Boolean).length}
          onExplore={() => openSeriesExplorer('Continue Watching')}
        >
          {(catalog.continueWatching || []).filter(Boolean).map((item) => (
            <div
              key={item.id}
              className="ott-card-item"
              onClick={() => setDetailsShow(item)}
              onMouseEnter={(e) => handleCardMouseEnter(item, e.currentTarget)}
              onMouseLeave={handleCardMouseLeave}
            >
              <Image
                src={item.backdrop}
                alt={item.title}
                width={320}
                height={180}
                className="card-backdrop-img"
              />
              <div className="card-info-overlay">
                <div className="card-title-text otv-heading-card">{item.title}</div>
                <div className="card-meta-chips">
                  <span className="card-match-score otv-meta-tag">{item.matchScore}% Match</span>
                  <span className="card-badge-hd otv-badge">HD</span>
                  <span className="card-genres otv-body-sm">{item.durationOrSeasons}</span>
                </div>
              </div>
              {item.progress && (
                <div className="card-progress-bar-bg">
                  <div
                    className="card-progress-bar-fill"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </RowSlider>

        {/* ROW 2: Trending Now on TheOldverse */}
        <RowSlider
          title="Trending Now"
          badge="Hot"
          exploreText="Explore All"
          itemCount={(catalog.trending || []).filter(Boolean).length + 1}
          onExplore={() => openSeriesExplorer('Trending')}
        >
          {(catalog.trending || []).filter(Boolean).map((item) => (
            <div
              key={item.id}
              className="ott-card-item"
              onClick={() => setDetailsShow(item)}
              onMouseEnter={(e) => handleCardMouseEnter(item, e.currentTarget)}
              onMouseLeave={handleCardMouseLeave}
            >
              <Image
                src={item.backdrop}
                alt={item.title}
                width={320}
                height={180}
                className="card-backdrop-img"
              />
              <div className="card-info-overlay">
                <div className="card-title-text otv-heading-card">{item.title}</div>
                <div className="card-meta-chips">
                  <span className="card-match-score otv-meta-tag">{item.matchScore}% Match</span>
                  <span className="card-badge-hd otv-badge">4K</span>
                  <span className="card-genres otv-body-sm">{item.genres?.[0] || 'Original'}</span>
                </div>
              </div>
            </div>
          ))}
          <ComingSoonCard title="Next Big Premiere" category="Original Production" />
        </RowSlider>

        {/* ROW 3: Top 10 in India Today (Classic Netflix Stylized Giant Numbers) */}
        <RowSlider
          title="Top 10 TV Shows on TheOldverse Today"
          badge="India #1"
          exploreText="Full Ranking ›"
          itemCount={(catalog.top10 || []).filter(Boolean).length}
          onExplore={() => openSeriesExplorer('Top 10')}
        >
          {(catalog.top10 || []).filter(Boolean).map((item, idx) => (
            <div
              key={item.id}
              className="top10-card-wrapper"
              onClick={() => setDetailsShow(item)}
              onMouseEnter={(e) => handleCardMouseEnter(item, e.currentTarget)}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="top10-rank-num">{idx + 1}</div>
              <div className="top10-poster-card">
                <Image
                  src={item.backdrop}
                  alt={item.title}
                  width={220}
                  height={320}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div className="card-info-overlay">
                  <div className="card-title-text otv-heading-card" style={{ fontSize: '0.85rem' }}>
                    {item.title}
                  </div>
                  <div className="card-meta-chips">
                    <span className="card-match-score otv-meta-tag">{item.matchScore}%</span>
                    <span className="card-badge-hd otv-badge">4K</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </RowSlider>

        {/* ROW 4: TheOldverse Originals (Vertical Poster Showcase) */}
        <RowSlider
          title="TheOldverse Originals"
          badge="Originals"
          exploreText="Originals Hub ›"
          itemCount={(catalog.originals || []).filter(Boolean).length + 1}
          onExplore={() => openSeriesExplorer('Originals')}
        >
          {(catalog.originals || []).filter(Boolean).map((item) => (
            <div
              key={item.id}
              className="vertical-original-card"
              onClick={() => setDetailsShow(item)}
              onMouseEnter={(e) => handleCardMouseEnter(item, e.currentTarget)}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="original-badge-flag otv-badge">ORIGINAL</div>
              <Image
                src={item.backdrop}
                alt={item.title}
                width={240}
                height={360}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div className="card-info-overlay">
                <div className="card-title-text otv-heading-card" style={{ fontSize: '0.9rem' }}>
                  {item.title}
                </div>
                <div className="card-meta-chips">
                  <span className="card-match-score otv-meta-tag">{item.matchScore}% Match</span>
                  <span className="card-badge-hd otv-badge">4K HDR</span>
                </div>
              </div>
            </div>
          ))}
          <ComingSoonCard isVertical={true} title="More Originals In Production" category="Oldverse Studios" />
        </RowSlider>

        {/* ROW 5: Mind-Bending Sci-Fi */}
        <RowSlider
          title="Mind-Bending Sci-Fi &amp; Parallel Realities"
          exploreText="Explore All"
          itemCount={(catalog.scifi || []).filter(Boolean).length + 1}
          onExplore={() => openSeriesExplorer('Sci-Fi')}
        >
          {(catalog.scifi || []).filter(Boolean).map((item) => (
            <div
              key={item.id}
              className="ott-card-item"
              onClick={() => setDetailsShow(item)}
              onMouseEnter={(e) => handleCardMouseEnter(item, e.currentTarget)}
              onMouseLeave={handleCardMouseLeave}
            >
              <Image
                src={item.backdrop}
                alt={item.title}
                width={320}
                height={180}
                className="card-backdrop-img"
              />
              <div className="card-info-overlay">
                <div className="card-title-text otv-heading-card">{item.title}</div>
                <div className="card-meta-chips">
                  <span className="card-match-score otv-meta-tag">{item.matchScore}% Match</span>
                  <span className="card-badge-hd otv-badge">5.1</span>
                  <span className="card-genres otv-body-sm">{item.genres?.join(', ') || 'Sci-Fi'}</span>
                </div>
              </div>
            </div>
          ))}
          <ComingSoonCard title="Parallel Timeline" category="Sci-Fi Series" />
        </RowSlider>

        {/* ROW 6: Psychological Thrillers & Noir */}
        <RowSlider
          title="High-Stakes Thrillers &amp; Crime Dramas"
          exploreText="Explore All"
          itemCount={(catalog.thrillers || []).filter(Boolean).length + 1}
          onExplore={() => openSeriesExplorer('Thrillers')}
        >
          {(catalog.thrillers || []).filter(Boolean).map((item) => (
            <div
              key={item.id}
              className="ott-card-item"
              onClick={() => setDetailsShow(item)}
              onMouseEnter={(e) => handleCardMouseEnter(item, e.currentTarget)}
              onMouseLeave={handleCardMouseLeave}
            >
              <Image
                src={item.backdrop}
                alt={item.title}
                width={320}
                height={180}
                className="card-backdrop-img"
              />
              <div className="card-info-overlay">
                <div className="card-title-text">{item.title}</div>
                <div className="card-meta-chips">
                  <span className="card-match-score">{item.matchScore}% Match</span>
                  <span className="card-badge-hd">HD</span>
                  <span className="card-genres">{item.genres?.[0] || 'Thriller'}</span>
                </div>
              </div>
            </div>
          ))}
          <ComingSoonCard title="Midnight Dossier" category="Crime Noir" />
        </RowSlider>
      </main>
        </>
      )}

      {/* =====================================================================
          4. FULLSCREEN OTV VIDEO.JS CINEMA PLAYER MODAL
          ===================================================================== */}
      {cinemaShow && (
        <OTVVideoPlayer
          src={cinemaShow.videoUrl || AJNABEE_VIDEO_URL}
          type={cinemaShow.videoUrl?.includes('.m3u8') ? 'application/x-mpegURL' : 'video/mp4'}
          title={cinemaShow.title}
          episodeTitle={cinemaEpisodeLabel}
          poster={cinemaShow.backdrop}
          initialTime={cinemaInitialTime}
          autoPlay={true}
          onClose={closeCinemaModal}
          onProgressSave={(time, dur, pct) => {
            playbackApi.saveProgress({
              titleId: cinemaShow.id,
              episodeTitle: cinemaEpisodeLabel,
              currentTime: time,
              duration: dur,
              progressPercent: pct
            }).then(() => {
              setCatalog((prev) => ({
                ...prev,
                continueWatching: prev.continueWatching.map((item) =>
                  item.id === cinemaShow.id ? { ...item, progress: Math.round(pct) } : item
                )
              }));
            }).catch(() => {});
          }}
        />
      )}

      {/* =====================================================================
          5. PRIME VIDEO / MX IMMERSIVE SERIES DETAIL VIEW (HERO + EPISODES)
          ===================================================================== */}
      <SeriesDetailView
        show={detailsShow}
        isOpen={Boolean(detailsShow)}
        onClose={() => setDetailsShow(null)}
        onPlayEpisode={(s, ep) => {
          setDetailsShow(null);
          openCinemaModal(s, ep.title, ep.videoUrl);
        }}
        onToggleMyList={(id) => toggleMyList(id)}
        isInMyList={detailsShow ? myListIds.includes(detailsShow.id) : false}
        onShare={() => setIsShareOpen(true)}
        relatedShows={allCatalogShows.filter((s) => s.id !== detailsShow?.id).slice(0, 8)}
      />

      {/* =====================================================================
          6. MONOCHROME NETFLIX FOOTER
          ===================================================================== */}
      <footer className="netflix-ott-footer">
        <div className="footer-top-phone">
          Questions? Contact <a href="mailto:support@theoldverse.tv" className="footer-phone-link">support@theoldverse.tv</a>
        </div>

        <div className="footer-links-grid">
          <Link href="/legal/faq" className="footer-link-item">FAQ &amp; Help Desk</Link>
          <Link href="/legal/terms" className="footer-link-item">Terms of Use</Link>
          <Link href="/legal/privacy" className="footer-link-item">Privacy Policy</Link>
          <button
            type="button"
            className="footer-link-item"
            onClick={() => setIsCookieModalOpen(true)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'inherit',
              font: 'inherit',
              textAlign: 'left',
              cursor: 'pointer'
            }}
          >
            Cookie Preferences
          </button>

          <Link href="/legal/content-policy" className="footer-link-item">Content Policy</Link>
          <Link href="/legal/copyright" className="footer-link-item">Copyright &amp; IP</Link>
          <Link href="/legal/grievance" className="footer-link-item">Grievance Redressal</Link>
          <Link href="/legal/subscription" className="footer-link-item">Subscription &amp; Plans</Link>

          <Link href="/legal/refund" className="footer-link-item">Refund Policy</Link>
          <Link href="/legal/community-guidelines" className="footer-link-item">Community Guidelines</Link>
          <Link href="/legal/corporate" className="footer-link-item">Corporate Information</Link>
          <Link href="/legal/accessibility" className="footer-link-item">Accessibility</Link>
        </div>

        <button
          type="button"
          className="footer-service-code-btn"
          onClick={() => alert('Platform: TheOldverse TV OTT • Build v2.1.0-prod')}
        >
          Service Code
        </button>

        <div className="footer-copyright-text">
          &copy; 2026 The Oldverse. All rights reserved.
        </div>
      </footer>

      {/* Global Interactive Cookie Preferences Modal */}
      <CookiePreferencesModal
        isOpen={isCookieModalOpen}
        onClose={() => setIsCookieModalOpen(false)}
      />

      {/* Interactive Account & Profile Modal */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onOpenCookiePreferences={() => setIsCookieModalOpen(true)}
        onPlayShowById={(titleId) => {
          const target = allCatalogShows.find((s) => s.id === titleId);
          if (target) {
            openCinemaModal(target);
          }
        }}
        onMyListChange={(nextIds) => setMyListIds(nextIds)}
      />

      {/* =====================================================================
          7. NETFLIX MOBILE BOTTOM NAVIGATION BAR
          ===================================================================== */}
      <nav className="netflix-mobile-bottom-nav" aria-label="Mobile Navigation">
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'home' && !isNotificationScreenOpen ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('home');
            setIsNotificationScreenOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="Home"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'tv' && !isNotificationScreenOpen ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('tv');
            setIsNotificationScreenOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="Music TV"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
            <polyline points="17 2 12 7 7 2" />
          </svg>
          <span>Music TV</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'movies' && !isNotificationScreenOpen ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('movies');
            setIsNotificationScreenOpen(false);
            window.scrollTo({ top: 380, behavior: 'smooth' });
          }}
          aria-label="Movies"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <rect x="2" y="3" width="20" height="18" rx="2" />
            <line x1="7" y1="3" x2="7" y2="21" />
            <line x1="17" y1="3" x2="17" y2="21" />
            <line x1="2" y1="9" x2="22" y2="9" />
            <line x1="2" y1="15" x2="22" y2="15" />
          </svg>
          <span>Movies</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'originals' && !isNotificationScreenOpen ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('originals');
            setIsNotificationScreenOpen(false);
            window.scrollTo({ top: 380, behavior: 'smooth' });
          }}
          aria-label="Originals"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          <span>Originals</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${isSeriesExplorerOpen ? 'active' : ''}`}
          onClick={() => {
            openSeriesExplorer('All');
            setIsNotificationScreenOpen(false);
          }}
          aria-label="All Series"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
            <line x1="7" y1="2" x2="7" y2="22" />
            <line x1="17" y1="2" x2="17" y2="22" />
            <line x1="2" y1="12" x2="22" y2="12" />
          </svg>
          <span>Series</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'mylist' && !isNotificationScreenOpen && !isSeriesExplorerOpen ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('mylist');
            setIsNotificationScreenOpen(false);
            setIsSeriesExplorerOpen(false);
            window.scrollTo({ top: 380, behavior: 'smooth' });
          }}
          aria-label="My List"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>My List</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${isAccountModalOpen ? 'active' : ''}`}
          onClick={() => {
            setIsAccountModalOpen(true);
            setIsNotificationScreenOpen(false);
          }}
          aria-label="Account"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>Account</span>
        </button>
      </nav>

      {/* Share with Friend Modal */}
      <ShareModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />

      {/* Prime Video / Netflix Style Interactive Hover Preview Popover */}
      <ShowHoverPreview
        show={hoveredShow}
        anchorRect={hoverAnchorRect}
        isOpen={isHoverOpen}
        onClose={() => {
          setIsHoverOpen(false);
          setHoveredShow(null);
        }}
        onPlay={(show) => openCinemaModal(show)}
        onOpenDetails={(show) => setDetailsShow(show)}
        onToggleMyList={(id, e) => toggleMyList(id, e)}
        isInMyList={hoveredShow ? myListIds.includes(hoveredShow.id) : false}
        onMouseEnterPopup={handleMouseEnterPopup}
        onMouseLeavePopup={handleMouseLeavePopup}
      />

      {/* All Series Full Catalog Explorer Modal */}
      <AllSeriesExplorer
        isOpen={isSeriesExplorerOpen}
        onClose={() => setIsSeriesExplorerOpen(false)}
        allSeries={allCatalogShows}
        initialCategory={seriesExplorerCategory}
        onSelectShow={(show) => setDetailsShow(show)}
        onPlayShow={(show) => openCinemaModal(show)}
        onToggleMyList={(id) => toggleMyList(id)}
        myListIds={myListIds}
      />
    </div>
  );
}
