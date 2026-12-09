'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import {
  authApi,
  contentApi,
  playbackApi,
  PlaybackProgressRecord,
  ShowItem,
  ViewerProfile,
  PlaybackPreferences,
  NotificationPreferences
} from '../lib/api';
import './AccountHub.css';

export const AVATAR_PRESETS = [
  { id: 'crimson', name: 'Oldverse Noir', bg: 'linear-gradient(135deg, #E50914 0%, #7F1D1D 100%)', text: '#FFFFFF', icon: '🎬' },
  { id: 'monogram', name: 'Initials', bg: 'linear-gradient(135deg, #27272A 0%, #09090B 100%)', text: '#FFFFFF', icon: '' },
  { id: 'cyan', name: 'Cyber Neon', bg: 'linear-gradient(135deg, #06B6D4 0%, #0E7490 100%)', text: '#FFFFFF', icon: '⚡' },
  { id: 'violet', name: 'Midnight', bg: 'linear-gradient(135deg, #8B5CF6 0%, #5B21B6 100%)', text: '#FFFFFF', icon: '🌌' },
  { id: 'emerald', name: 'Emerald', bg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', text: '#FFFFFF', icon: '✨' },
  { id: 'amber', name: 'Gold Crown', bg: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)', text: '#FFFFFF', icon: '👑' },
  { id: 'stealth', name: 'Phantom', bg: 'linear-gradient(135deg, #3F3F46 0%, #18181B 100%)', text: '#FFFFFF', icon: '🎭' },
  { id: 'coral', name: 'Coral Rose', bg: 'linear-gradient(135deg, #F43F5E 0%, #BE123C 100%)', text: '#FFFFFF', icon: '🔥' },
  { id: 'azure', name: 'Royal Blue', bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', text: '#FFFFFF', icon: '🚀' },
  { id: 'kids', name: 'Kids Fun', bg: 'linear-gradient(135deg, #38BDF8 0%, #2563EB 100%)', text: '#FFFFFF', icon: '🧸' }
];

const GENRE_OPTIONS = [
  'Drama',
  'Romance',
  'Crime Thriller',
  'Mystery Noir',
  'College Drama',
  'Slice of Life',
  'Sci-Fi',
  'Suspense',
  'Documentary',
  'Music & Live'
];

const MATURITY_LEVELS: Array<{
  value: 'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+';
  label: string;
  desc: string;
}> = [
  { value: 'ALL', label: 'All Ages (U)', desc: 'Family-friendly stories suitable for all viewers' },
  { value: 'U/A 7+', label: 'U/A 7+', desc: 'Suitable for children ages 7 and older' },
  { value: 'U/A 13+', label: 'U/A 13+', desc: 'Suitable for teens and older audiences' },
  { value: 'U/A 16+', label: 'U/A 16+', desc: 'Includes intense drama, mystery & crime thrillers' },
  { value: 'A 18+', label: 'Unrestricted (18+)', desc: 'Full unrestricted access to the entire Oldverse catalog' }
];

const FALLBACK_CATALOG_MAP: Record<string, { title: string; backdrop: string; maturity: string; genres: string[]; durationOrSeasons: string }> = {
  'ajnabee-series': {
    title: 'AJNABEE',
    backdrop: '/assets/ajnabee-hero-backdrop.jpg',
    maturity: 'U/A 13+',
    genres: ['Romance', 'College Drama'],
    durationOrSeasons: 'Season 1'
  },
  'kirdar-aur-khat': {
    title: 'KIRDAR AUR KHAT',
    backdrop: '/assets/kirdar-aur-katha-backdrop.jpg',
    maturity: 'U/A 16+',
    genres: ['Drama', 'Mystery Noir'],
    durationOrSeasons: 'Season 1 Premiere'
  },
  'nishaan-series': {
    title: 'NISHAAN',
    backdrop: '/assets/nishaan-hero-backdrop.jpg',
    maturity: 'U/A 16+',
    genres: ['Crime Thriller', 'Suspense Drama'],
    durationOrSeasons: 'Season 1 Premiere'
  }
};

type AccountTab = 'profile' | 'profiles' | 'activity' | 'playback' | 'security';

export interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCookiePreferences?: () => void;
  mode?: 'modal' | 'page';
  initialTab?: AccountTab;
  onPlayShowById?: (titleId: string) => void;
  onMyListChange?: (nextIds: string[]) => void;
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const rem = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatRelativeDate(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getInitials(name?: string): string {
  if (!name) return 'OV';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function detectClientEnvironment(): { browser: string; os: string; viewport: string } {
  if (typeof window === 'undefined') {
    return { browser: 'Web Browser', os: 'Desktop', viewport: 'HD' };
  }
  const ua = navigator.userAgent || '';
  let browser = 'Web Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Google Chrome';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Apple Safari';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';

  let os = 'Desktop';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  const viewport = `${window.screen?.width || window.innerWidth} × ${window.screen?.height || window.innerHeight}`;
  return { browser, os, viewport };
}

function evaluatePasswordStrength(pwd: string) {
  const checks = {
    length: pwd.length >= 8,
    mixedCase: /[a-z]/.test(pwd) && /[A-Z]/.test(pwd),
    number: /\d/.test(pwd),
    special: /[^A-Za-z0-9]/.test(pwd)
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  const color = score <= 1 ? '#EF4444' : score === 2 ? '#F59E0B' : score === 3 ? '#38BDF8' : '#10B981';
  return { checks, score, label, color };
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onOpenCookiePreferences,
  mode = 'modal',
  initialTab = 'profile',
  onPlayShowById,
  onMyListChange
}) => {
  const router = useRouter();
  const { user, updateProfile, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);

  // Profile Identity States
  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('crimson');
  const [displayLanguage, setDisplayLanguage] = useState<'en' | 'hi'>('en');
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>(['Drama', 'Crime Thriller', 'Romance']);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');
  const [profileErrorMsg, setProfileErrorMsg] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Viewer Profiles & Maturity Controls
  const [profiles, setProfiles] = useState<ViewerProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState('primary');
  const [maturityRating, setMaturityRating] = useState<'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+'>('A 18+');
  const [kidsMode, setKidsMode] = useState(false);
  const [isAddingProfile, setIsAddingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileAvatar, setNewProfileAvatar] = useState('cyan');
  const [newProfileKids, setNewProfileKids] = useState(false);
  const [newProfileMaturity, setNewProfileMaturity] = useState<'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+'>('U/A 16+');
  const [profilesFeedback, setProfilesFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingProfiles, setIsSavingProfiles] = useState(false);

  // Viewing Activity & Watchlist
  const [watchHistory, setWatchHistory] = useState<PlaybackProgressRecord[]>([]);
  const [catalogMap, setCatalogMap] = useState<Record<string, ShowItem>>({});
  const [myListIds, setMyListIds] = useState<string[]>([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);
  const [activityFeedback, setActivityFeedback] = useState<string>('');

  // Playback & Accessibility
  const [playback, setPlayback] = useState<PlaybackPreferences>({
    quality: 'auto',
    audio: 'original',
    subtitles: 'off',
    subtitleSize: 'medium',
    autoplayNext: true,
    autoplayPreviews: true,
    skipIntro: true
  });
  const [isSavingPlayback, setIsSavingPlayback] = useState(false);
  const [playbackFeedback, setPlaybackFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Notifications & Privacy
  const [notifications, setNotifications] = useState<NotificationPreferences>({
    newReleases: true,
    recommendations: true,
    watchlistUpdates: true,
    securityAlerts: true
  });
  const [notifFeedback, setNotifFeedback] = useState('');

  // Security & Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState('');
  const [passwordErrorMsg, setPasswordErrorMsg] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSigningOutAll, setIsSigningOutAll] = useState(false);
  const [clientEnv, setClientEnv] = useState({ browser: 'Web Browser', os: 'Desktop', viewport: 'HD' });

  // Hydrate all state from real backend user.preferences + localStorage fallback
  useEffect(() => {
    if (!user) return;
    const prefs = user.preferences;

    setFullName(user.fullName || '');
    setHandle(prefs?.handle || (user.email ? user.email.split('@')[0] : 'member'));
    setBio(prefs?.bio || '');

    const storedAvatar =
      prefs?.avatarId ||
      (typeof window !== 'undefined' ? localStorage.getItem('oldverse_user_avatar') : null) ||
      'crimson';
    setSelectedAvatar(storedAvatar);

    setDisplayLanguage(prefs?.displayLanguage || 'en');
    setFavoriteGenres(prefs?.favoriteGenres?.length ? prefs.favoriteGenres : ['Drama', 'Crime Thriller', 'Romance']);
    setMaturityRating(prefs?.maturityRating || 'A 18+');
    setKidsMode(Boolean(prefs?.kidsMode));

    const defaultPrimary: ViewerProfile = {
      id: 'primary',
      name: (user.fullName || 'Main Profile').split(' ')[0],
      avatarId: storedAvatar,
      isKids: false,
      maturityRating: prefs?.maturityRating || 'A 18+',
      language: prefs?.displayLanguage || 'en'
    };
    const nextProfiles = prefs?.profiles?.length ? prefs.profiles : [defaultPrimary];
    setProfiles(nextProfiles);
    setActiveProfileId(prefs?.activeProfileId || nextProfiles[0].id);

    setMyListIds(prefs?.myListIds || []);

    if (prefs?.playback) {
      setPlayback(prefs.playback);
    }
    if (prefs?.notifications) {
      setNotifications(prefs.notifications);
    }

    setClientEnv(detectClientEnvironment());
  }, [user, isOpen]);

  // Fetch live viewing history & catalog metadata when opened
  useEffect(() => {
    if (!isOpen || !user) return;
    let active = true;

    async function loadLiveActivity() {
      setIsLoadingActivity(true);
      try {
        const [historyRes, catalogRes] = await Promise.allSettled([
          playbackApi.getHistory(),
          contentApi.getCatalog()
        ]);
        if (!active) return;

        if (historyRes.status === 'fulfilled') {
          setWatchHistory(historyRes.value || []);
        }

        if (catalogRes.status === 'fulfilled' && catalogRes.value) {
          const map: Record<string, ShowItem> = {};
          const addItems = (items?: ShowItem[]) => {
            if (!Array.isArray(items)) return;
            for (const item of items) {
              if (item && item.id) map[item.id] = item;
            }
          };
          addItems(catalogRes.value.heroSlides);
          addItems(catalogRes.value.continueWatching);
          addItems(catalogRes.value.trending);
          addItems(catalogRes.value.top10);
          addItems(catalogRes.value.originals);
          addItems(catalogRes.value.scifi);
          addItems(catalogRes.value.thrillers);
          setCatalogMap(map);
        }
      } catch {
        // Silent fallback
      } finally {
        if (active) setIsLoadingActivity(false);
      }
    }

    loadLiveActivity();
    return () => {
      active = false;
    };
  }, [isOpen, user]);

  // ESC closes modal mode only
  useEffect(() => {
    if (mode !== 'modal') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, mode, onClose]);

  const activeProfile = useMemo(() => {
    return profiles.find((p) => p.id === activeProfileId) || profiles[0];
  }, [profiles, activeProfileId]);

  const currentAvatarConfig = useMemo(() => {
    return AVATAR_PRESETS.find((a) => a.id === selectedAvatar) || AVATAR_PRESETS[0];
  }, [selectedAvatar]);

  const passwordEval = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  if (!isOpen || !user) return null;

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '2026';

  const resolveShowMeta = (titleId: string) => {
    const live = catalogMap[titleId];
    if (live) {
      return {
        title: live.title,
        backdrop: live.backdrop,
        maturity: live.maturity,
        genres: live.genres || [],
        durationOrSeasons: live.durationOrSeasons
      };
    }
    const fallback = FALLBACK_CATALOG_MAP[titleId];
    if (fallback) return fallback;
    return {
      title: titleId.replace(/[-_]/g, ' ').toUpperCase(),
      backdrop: '/assets/ajnabee-hero-backdrop.jpg',
      maturity: 'U/A 13+',
      genres: ['Oldverse Original'],
      durationOrSeasons: 'Original Series'
    };
  };

  // --- Handlers ---

  const toggleGenre = (genre: string) => {
    setFavoriteGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : prev.length < 10 ? [...prev, genre] : prev
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccessMsg('');
    setProfileErrorMsg('');

    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setProfileErrorMsg('Display name must be at least 2 characters.');
      return;
    }

    const cleanHandle = handle.trim().replace(/^@+/, '');
    if (cleanHandle && !/^[a-zA-Z0-9._-]+$/.test(cleanHandle)) {
      setProfileErrorMsg('Handle can only contain letters, numbers, dots, hyphens, and underscores.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const updatedProfiles = profiles.map((p, idx) =>
        idx === 0 || p.id === 'primary'
          ? { ...p, name: cleanName.split(' ')[0] || p.name, avatarId: selectedAvatar, language: displayLanguage }
          : p
      );

      await updateProfile({
        fullName: cleanName,
        avatarId: selectedAvatar,
        bio: bio.trim(),
        handle: cleanHandle || undefined,
        displayLanguage,
        favoriteGenres,
        profiles: updatedProfiles
      });

      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_user_avatar', selectedAvatar);
      }

      setProfileSuccessMsg('Profile & preferences synced to your Oldverse account.');
      setTimeout(() => setProfileSuccessMsg(''), 4000);
    } catch (err: any) {
      setProfileErrorMsg(err?.message || 'Failed to save profile changes.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSwitchProfile = async (profileId: string) => {
    const target = profiles.find((p) => p.id === profileId);
    if (!target) return;
    setIsSavingProfiles(true);
    setProfilesFeedback(null);
    try {
      await updateProfile({
        activeProfileId: target.id,
        avatarId: target.avatarId,
        kidsMode: target.isKids,
        maturityRating: target.maturityRating,
        displayLanguage: target.language
      });
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_user_avatar', target.avatarId);
      }
      setProfilesFeedback({ type: 'success', text: `Switched active viewer profile to "${target.name}".` });
      setTimeout(() => setProfilesFeedback(null), 3500);
    } catch (err: any) {
      setProfilesFeedback({ type: 'error', text: err?.message || 'Failed to switch profile.' });
    } finally {
      setIsSavingProfiles(false);
    }
  };

  const handleAddProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) {
      setProfilesFeedback({ type: 'error', text: 'Please enter a profile name.' });
      return;
    }
    if (profiles.length >= 5) {
      setProfilesFeedback({ type: 'error', text: 'Maximum of 5 viewer profiles reached.' });
      return;
    }

    setIsSavingProfiles(true);
    setProfilesFeedback(null);
    try {
      const created: ViewerProfile = {
        id: `prof-${Date.now()}`,
        name: trimmed.slice(0, 32),
        avatarId: newProfileKids ? 'kids' : newProfileAvatar,
        isKids: newProfileKids,
        maturityRating: newProfileKids ? 'U/A 7+' : newProfileMaturity,
        language: displayLanguage
      };
      const nextProfiles = [...profiles, created];
      await updateProfile({ profiles: nextProfiles });
      setProfiles(nextProfiles);
      setNewProfileName('');
      setNewProfileKids(false);
      setIsAddingProfile(false);
      setProfilesFeedback({ type: 'success', text: `Created viewer profile "${created.name}".` });
      setTimeout(() => setProfilesFeedback(null), 3500);
    } catch (err: any) {
      setProfilesFeedback({ type: 'error', text: err?.message || 'Could not add viewer profile.' });
    } finally {
      setIsSavingProfiles(false);
    }
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (profileId === 'primary' || profiles.length <= 1) return;
    setIsSavingProfiles(true);
    setProfilesFeedback(null);
    try {
      const nextProfiles = profiles.filter((p) => p.id !== profileId);
      const nextActive = activeProfileId === profileId ? nextProfiles[0].id : activeProfileId;
      await updateProfile({ profiles: nextProfiles, activeProfileId: nextActive });
      setProfiles(nextProfiles);
      setActiveProfileId(nextActive);
      setProfilesFeedback({ type: 'success', text: 'Viewer profile removed.' });
      setTimeout(() => setProfilesFeedback(null), 3000);
    } catch (err: any) {
      setProfilesFeedback({ type: 'error', text: err?.message || 'Failed to remove profile.' });
    } finally {
      setIsSavingProfiles(false);
    }
  };

  const handleSaveMaturity = async (nextRating: typeof maturityRating, nextKids: boolean) => {
    setMaturityRating(nextRating);
    setKidsMode(nextKids);
    setIsSavingProfiles(true);
    setProfilesFeedback(null);
    try {
      await updateProfile({ maturityRating: nextRating, kidsMode: nextKids });
      setProfilesFeedback({ type: 'success', text: 'Parental & maturity settings saved.' });
      setTimeout(() => setProfilesFeedback(null), 3000);
    } catch (err: any) {
      setProfilesFeedback({ type: 'error', text: err?.message || 'Failed to update parental settings.' });
    } finally {
      setIsSavingProfiles(false);
    }
  };

  const handleRemoveHistoryItem = async (titleId: string) => {
    try {
      await playbackApi.removeProgress(titleId);
      setWatchHistory((prev) => prev.filter((item) => item.titleId !== titleId));
      setActivityFeedback('Removed from viewing history.');
      setTimeout(() => setActivityFeedback(''), 3000);
    } catch {
      setActivityFeedback('Could not remove item right now.');
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Clear your entire viewing history and Continue Watching progress?')) return;
    try {
      await playbackApi.clearHistory();
      setWatchHistory([]);
      setActivityFeedback('Viewing history cleared.');
      setTimeout(() => setActivityFeedback(''), 3000);
    } catch {
      setActivityFeedback('Could not clear viewing history.');
    }
  };

  const handleRemoveFromMyList = async (titleId: string) => {
    const nextIds = myListIds.filter((id) => id !== titleId);
    setMyListIds(nextIds);
    onMyListChange?.(nextIds);
    try {
      await updateProfile({ myListIds: nextIds });
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_my_list', JSON.stringify(nextIds));
      }
      setActivityFeedback('Updated your saved watchlist.');
      setTimeout(() => setActivityFeedback(''), 3000);
    } catch {
      setActivityFeedback('Failed to sync watchlist removal.');
    }
  };

  const handleWatchTitle = (titleId: string) => {
    if (onPlayShowById) {
      onClose();
      onPlayShowById(titleId);
    } else {
      router.push(`/home?watch=${encodeURIComponent(titleId)}`);
    }
  };

  const handleSavePlayback = async () => {
    setIsSavingPlayback(true);
    setPlaybackFeedback(null);
    try {
      await updateProfile({ playback });
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_playback_quality', playback.quality);
        localStorage.setItem('oldverse_preferred_audio', playback.audio);
        localStorage.setItem('oldverse_preferred_subtitles', playback.subtitles);
        localStorage.setItem('oldverse_subtitle_size', playback.subtitleSize);
        localStorage.setItem('oldverse_autoplay_next', String(playback.autoplayNext));
        localStorage.setItem('oldverse_autoplay_previews', String(playback.autoplayPreviews));
        localStorage.setItem('oldverse_skip_intro', String(playback.skipIntro));
      }
      setPlaybackFeedback({ type: 'success', text: 'Playback & accessibility preferences saved.' });
      setTimeout(() => setPlaybackFeedback(null), 3500);
    } catch (err: any) {
      setPlaybackFeedback({ type: 'error', text: err?.message || 'Failed to save playback settings.' });
    } finally {
      setIsSavingPlayback(false);
    }
  };

  const handleToggleNotification = async (key: keyof NotificationPreferences) => {
    const next = { ...notifications, [key]: !notifications[key] };
    setNotifications(next);
    try {
      await updateProfile({ notifications: next });
      setNotifFeedback('Notification preference saved.');
      setTimeout(() => setNotifFeedback(''), 2500);
    } catch {
      setNotifications(notifications);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccessMsg('');
    setPasswordErrorMsg('');

    if (newPassword !== confirmPassword) {
      setPasswordErrorMsg('New passwords do not match.');
      return;
    }
    if (passwordEval.score < 4) {
      setPasswordErrorMsg('Password must be 8+ characters with uppercase, lowercase, number, and special character.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      setPasswordSuccessMsg(res.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordErrorMsg(err?.message || 'Failed to update password. Verify your current password.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    if (!window.confirm('Sign out from all browsers and devices signed into your Oldverse account?')) return;
    setIsSigningOutAll(true);
    try {
      await authApi.logoutAll();
      await logout();
    } catch {
      await logout();
    } finally {
      setIsSigningOutAll(false);
    }
  };

  const handleExportAccountData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      platform: 'TheOldverse TV',
      account: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        emailVerified: user.emailVerified,
        role: user.role,
        createdAt: user.createdAt
      },
      preferences: user.preferences || null,
      viewingHistory: watchHistory
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `theoldverse-account-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ id: AccountTab; label: string; icon: React.ReactNode; badge?: string }> = [
    {
      id: 'profile',
      label: 'Profile & Identity',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      )
    },
    {
      id: 'profiles',
      label: 'Profiles & Parental',
      badge: `${profiles.length}`,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    },
    {
      id: 'activity',
      label: 'History & My List',
      badge: `${watchHistory.length + myListIds.length}`,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      )
    },
    {
      id: 'playback',
      label: 'Playback & Subtitles',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <polygon points="5 3 19 12 5 21 5 3" />
        </svg>
      )
    },
    {
      id: 'security',
      label: 'Security & Privacy',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      )
    }
  ];

  const shell = (
    <div
      className={`ov-account-shell ${mode === 'page' ? 'mode-page' : 'mode-modal'}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Header Bar */}
      <div className="ov-account-topbar">
        <div className="ov-account-topbar-left">
          <div
            className="ov-account-mini-avatar"
            style={{ background: currentAvatarConfig.bg, color: currentAvatarConfig.text }}
          >
            {currentAvatarConfig.icon || getInitials(user.fullName)}
          </div>
          <div>
            <h2 className="ov-account-title">
              <span>Account &amp; Profile Center</span>
              {kidsMode && <span className="ov-pill ov-pill-kids">Kids Mode</span>}
            </h2>
            <p className="ov-account-subtitle">
              {user.email} &bull; Active profile: <strong style={{ color: '#E4E4E7' }}>{activeProfile?.name || user.fullName}</strong>
            </p>
          </div>
        </div>

        <div className="ov-account-topbar-actions">
          {mode === 'modal' && (
            <Link href="/account" onClick={onClose} className="ov-icon-btn">
              <span>Full Page View</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </Link>
          )}
          {mode === 'modal' && (
            <button type="button" onClick={onClose} className="ov-close-btn" aria-label="Close Account Modal">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Area */}
      <div className="ov-account-body">
        {/* Sidebar Navigation */}
        <aside className="ov-account-sidebar" aria-label="Account Sections">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`ov-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && <span className="ov-nav-badge">{item.badge}</span>}
            </button>
          ))}

          <div className="ov-sidebar-divider" />

          {['ADMIN', 'OWNER', 'EDITOR', 'MODERATOR'].includes(user.role) && (
            <Link href="/studio" onClick={mode === 'modal' ? onClose : undefined} className="ov-nav-btn" style={{ textDecoration: 'none' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              <span>Oldverse Studio</span>
            </Link>
          )}

          <div className="ov-sidebar-meta">
            <div style={{ color: '#D4D4D8', fontWeight: 600, marginBottom: '2px' }}>TheOldverse ID</div>
            <div>Member since {memberSince}</div>
            <div style={{ color: user.emailVerified ? '#34D399' : '#FBBF24', marginTop: '4px' }}>
              {user.emailVerified ? '● Email Verified' : '● Verification Pending'}
            </div>
          </div>
        </aside>

        {/* Active Tab Content */}
        <div className="ov-account-content">
          {/* ================================================================
              TAB 1: PROFILE & IDENTITY
              ================================================================ */}
          {activeTab === 'profile' && (
            <>
              {/* Hero Identity Card */}
              <div className="ov-hero-card">
                <div className="ov-hero-top">
                  <div
                    className="ov-hero-avatar"
                    style={{ background: currentAvatarConfig.bg, color: currentAvatarConfig.text }}
                  >
                    {currentAvatarConfig.icon || getInitials(fullName || user.fullName)}
                  </div>
                  <div className="ov-hero-info">
                    <div className="ov-hero-name-row">
                      <h3 className="ov-hero-name">{fullName || user.fullName}</h3>
                      {user.emailVerified && (
                        <span className="ov-pill ov-pill-verified">✓ Verified</span>
                      )}
                      {user.role !== 'USER' && (
                        <span className="ov-pill ov-pill-role">{user.role}</span>
                      )}
                    </div>
                    <p className="ov-hero-handle">
                      @{handle || 'member'} &bull; {user.email} &bull; Joined {memberSince}
                    </p>
                    {bio.trim() ? (
                      <p className="ov-hero-bio">{bio}</p>
                    ) : (
                      <p className="ov-hero-bio" style={{ color: '#71717A', fontStyle: 'italic' }}>
                        Add a short bio or cinema tagline to personalize your Oldverse profile.
                      </p>
                    )}
                  </div>
                </div>

                {/* Live OTT Stats */}
                <div className="ov-stats-grid">
                  <div className="ov-stat-box">
                    <div className="ov-stat-label">My Watchlist</div>
                    <div className="ov-stat-value">{myListIds.length} Titles</div>
                  </div>
                  <div className="ov-stat-box">
                    <div className="ov-stat-label">Watched</div>
                    <div className="ov-stat-value">{watchHistory.length} Items</div>
                  </div>
                  <div className="ov-stat-box">
                    <div className="ov-stat-label">Viewer Profiles</div>
                    <div className="ov-stat-value">{profiles.length} / 5</div>
                  </div>
                  <div className="ov-stat-box">
                    <div className="ov-stat-label">Maturity Limit</div>
                    <div className="ov-stat-value">{kidsMode ? 'Kids Safe' : maturityRating}</div>
                  </div>
                </div>
              </div>

              {/* Profile Details Form */}
              <form onSubmit={handleSaveProfile} className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Personal Profile Details</h4>
                    <p className="ov-card-desc">Update your display name, handle, avatar, language, and taste preferences.</p>
                  </div>
                </div>

                {/* Avatar Picker */}
                <div className="ov-field">
                  <label className="ov-label">Choose Profile Avatar</label>
                  <div className="ov-avatar-grid">
                    {AVATAR_PRESETS.map((av) => {
                      const isSelected = selectedAvatar === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          className={`ov-avatar-choice ${isSelected ? 'selected' : ''}`}
                          onClick={() => setSelectedAvatar(av.id)}
                          title={av.name}
                        >
                          <div className="ov-avatar-swatch" style={{ background: av.bg, color: av.text }}>
                            {av.icon || getInitials(fullName || user.fullName)}
                          </div>
                          <span className="ov-avatar-label">{av.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="ov-form-grid">
                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-fullname">Display Name</label>
                    <input
                      id="ov-fullname"
                      type="text"
                      className="ov-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="Your full name"
                    />
                  </div>

                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-handle">Profile Handle</label>
                    <input
                      id="ov-handle"
                      type="text"
                      className="ov-input"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value.replace(/^@+/, ''))}
                      maxLength={30}
                      placeholder="yourhandle"
                    />
                  </div>

                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-email">Registered Email</label>
                    <input id="ov-email" type="email" className="ov-input" value={user.email} disabled />
                  </div>

                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-lang">Interface Language</label>
                    <select
                      id="ov-lang"
                      className="ov-select"
                      value={displayLanguage}
                      onChange={(e) => setDisplayLanguage(e.target.value as 'en' | 'hi')}
                    >
                      <option value="en">English (Global)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                    </select>
                  </div>

                  <div className="ov-field full">
                    <label className="ov-label" htmlFor="ov-bio">
                      Bio / Cinema Tagline <span style={{ color: '#71717A', fontWeight: 400 }}>({bio.length}/180)</span>
                    </label>
                    <textarea
                      id="ov-bio"
                      className="ov-textarea"
                      value={bio}
                      onChange={(e) => setBio(e.target.value.slice(0, 180))}
                      placeholder="e.g., Late-night noir thrillers, indie dramas, and chai."
                    />
                  </div>
                </div>

                {/* Taste & Favorite Genres */}
                <div className="ov-field">
                  <label className="ov-label">Favorite Genres (Personalizes Your Feed)</label>
                  <div className="ov-chip-wrap">
                    {GENRE_OPTIONS.map((genre) => {
                      const active = favoriteGenres.includes(genre);
                      return (
                        <button
                          key={genre}
                          type="button"
                          className={`ov-chip ${active ? 'selected' : ''}`}
                          onClick={() => toggleGenre(genre)}
                        >
                          {active ? '✓ ' : '+ '}
                          {genre}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {profileSuccessMsg && <div className="ov-banner success">✓ {profileSuccessMsg}</div>}
                {profileErrorMsg && <div className="ov-banner error">! {profileErrorMsg}</div>}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="ov-btn-primary" disabled={isSavingProfile}>
                    {isSavingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                  </button>
                </div>
              </form>
            </>
          )}

          {/* ================================================================
              TAB 2: VIEWER PROFILES & PARENTAL CONTROLS
              ================================================================ */}
          {activeTab === 'profiles' && (
            <>
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Who&apos;s Watching — Viewer Profiles</h4>
                    <p className="ov-card-desc">
                      Create up to 5 personalized viewer profiles for family members with independent maturity limits.
                    </p>
                  </div>
                  {profiles.length < 5 && !isAddingProfile && (
                    <button type="button" className="ov-btn-primary" onClick={() => setIsAddingProfile(true)}>
                      + Add Profile
                    </button>
                  )}
                </div>

                <div className="ov-profiles-grid">
                  {profiles.map((prof) => {
                    const av = AVATAR_PRESETS.find((a) => a.id === prof.avatarId) || AVATAR_PRESETS[0];
                    const isActive = prof.id === activeProfileId;
                    return (
                      <div key={prof.id} className={`ov-profile-tile ${isActive ? 'active' : ''}`}>
                        <div className="ov-avatar-swatch" style={{ width: '58px', height: '58px', fontSize: '26px', background: av.bg }}>
                          {av.icon || getInitials(prof.name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FFFFFF' }}>{prof.name}</div>
                          <div style={{ fontSize: '0.73rem', color: '#A1A1AA', marginTop: '2px' }}>
                            {prof.isKids ? 'Kids Profile • U/A 7+' : `Maturity: ${prof.maturityRating}`}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', width: '100%', justifyContent: 'center', marginTop: '4px' }}>
                          {isActive ? (
                            <span className="ov-pill ov-pill-verified">● Active</span>
                          ) : (
                            <button
                              type="button"
                              className="ov-btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                              disabled={isSavingProfiles}
                              onClick={() => handleSwitchProfile(prof.id)}
                            >
                              Switch
                            </button>
                          )}
                          {prof.id !== 'primary' && profiles.length > 1 && (
                            <button
                              type="button"
                              className="ov-btn-danger"
                              style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                              disabled={isSavingProfiles}
                              onClick={() => handleDeleteProfile(prof.id)}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isAddingProfile && (
                  <form
                    onSubmit={handleAddProfile}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px'
                    }}
                  >
                    <h5 style={{ margin: 0, fontSize: '0.9rem', color: '#FFFFFF' }}>Create New Viewer Profile</h5>
                    <div className="ov-form-grid">
                      <div className="ov-field">
                        <label className="ov-label">Profile Name</label>
                        <input
                          type="text"
                          className="ov-input"
                          value={newProfileName}
                          onChange={(e) => setNewProfileName(e.target.value)}
                          placeholder="e.g., Family, Riya, Kids"
                          maxLength={32}
                          required
                        />
                      </div>
                      <div className="ov-field">
                        <label className="ov-label">Avatar Style</label>
                        <select
                          className="ov-select"
                          value={newProfileAvatar}
                          onChange={(e) => setNewProfileAvatar(e.target.value)}
                          disabled={newProfileKids}
                        >
                          {AVATAR_PRESETS.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.icon ? `${a.icon} ` : ''}{a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="ov-field">
                        <label className="ov-label">Content Maturity Limit</label>
                        <select
                          className="ov-select"
                          value={newProfileKids ? 'U/A 7+' : newProfileMaturity}
                          onChange={(e) => setNewProfileMaturity(e.target.value as any)}
                          disabled={newProfileKids}
                        >
                          {MATURITY_LEVELS.map((m) => (
                            <option key={m.value} value={m.value}>{m.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="ov-field" style={{ justifyContent: 'center' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.84rem', color: '#E4E4E7' }}>
                          <input
                            type="checkbox"
                            checked={newProfileKids}
                            onChange={(e) => setNewProfileKids(e.target.checked)}
                            style={{ width: '16px', height: '16px', accentColor: '#E50914' }}
                          />
                          <span>Kids Profile (restricts mature titles automatically)</span>
                        </label>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                      <button type="button" className="ov-btn-secondary" onClick={() => setIsAddingProfile(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="ov-btn-primary" disabled={isSavingProfiles}>
                        {isSavingProfiles ? 'Creating...' : 'Create Profile'}
                      </button>
                    </div>
                  </form>
                )}

                {profilesFeedback && (
                  <div className={`ov-banner ${profilesFeedback.type}`}>
                    {profilesFeedback.type === 'success' ? '✓' : '!'} {profilesFeedback.text}
                  </div>
                )}
              </div>

              {/* Parental & Content Maturity Controls */}
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Parental Controls &amp; Maturity Rating</h4>
                    <p className="ov-card-desc">Choose the maximum content rating allowed for your active viewing experience.</p>
                  </div>
                </div>

                <div className="ov-toggle-row">
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#FFFFFF' }}>Kids Safe Mode</div>
                    <div style={{ fontSize: '0.76rem', color: '#8E8E98', marginTop: '2px' }}>
                      Hides intense crime thrillers and mature noir series across the homepage.
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`ov-switch ${kidsMode ? 'on' : 'off'}`}
                    onClick={() => handleSaveMaturity(kidsMode ? 'A 18+' : 'U/A 7+', !kidsMode)}
                    aria-label="Toggle Kids Safe Mode"
                  >
                    <span className="ov-switch-knob" />
                  </button>
                </div>

                <div style={{ display: 'grid', gap: '8px' }}>
                  {MATURITY_LEVELS.map((level) => {
                    const selected = maturityRating === level.value;
                    return (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => handleSaveMaturity(level.value, level.value === 'ALL' || level.value === 'U/A 7+')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '12px 15px',
                          borderRadius: '10px',
                          border: selected ? '1px solid #E50914' : '1px solid rgba(255, 255, 255, 0.08)',
                          background: selected ? 'rgba(229, 9, 20, 0.1)' : 'rgba(255, 255, 255, 0.025)',
                          color: '#FFFFFF',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{level.label}</div>
                          <div style={{ fontSize: '0.75rem', color: '#A1A1AA', marginTop: '2px' }}>{level.desc}</div>
                        </div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: selected ? '#E50914' : '#52525B' }}>
                          {selected ? '● Selected' : 'Select'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              TAB 3: VIEWING ACTIVITY & MY SAVED WATCHLIST
              ================================================================ */}
          {activeTab === 'activity' && (
            <>
              {activityFeedback && <div className="ov-banner success">✓ {activityFeedback}</div>}

              {/* Viewing Activity / Continue Watching */}
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Viewing Activity &amp; Continue Watching</h4>
                    <p className="ov-card-desc">
                      Titles you&apos;ve streamed on TheOldverse. Resume where you left off or remove titles from history.
                    </p>
                  </div>
                  {watchHistory.length > 0 && (
                    <button type="button" className="ov-btn-danger" onClick={handleClearHistory}>
                      Clear All History
                    </button>
                  )}
                </div>

                {isLoadingActivity ? (
                  <div className="ov-empty-box">Loading your viewing history...</div>
                ) : watchHistory.length === 0 ? (
                  <div className="ov-empty-box">
                    <div style={{ fontSize: '1.3rem', marginBottom: '6px' }}>🎬</div>
                    <div style={{ color: '#E4E4E7', fontWeight: 600 }}>No viewing activity yet</div>
                    <div style={{ marginTop: '4px', fontSize: '0.8rem' }}>
                      Start streaming any Oldverse Original and your watch progress will sync here automatically.
                    </div>
                  </div>
                ) : (
                  <div className="ov-media-list">
                    {watchHistory.map((item) => {
                      const meta = resolveShowMeta(item.titleId);
                      return (
                        <div key={item.titleId} className="ov-media-row">
                          <img src={meta.backdrop} alt={meta.title} className="ov-media-thumb" />
                          <div className="ov-media-meta">
                            <h5 className="ov-media-title">{meta.title}</h5>
                            <p className="ov-media-sub">
                              {item.episodeTitle ? `${item.episodeTitle} • ` : ''}
                              {formatSeconds(item.currentTime)} / {formatSeconds(item.duration)} ({Math.round(item.progressPercent)}%) &bull;{' '}
                              {formatRelativeDate(item.lastWatchedAt)}
                            </p>
                            <div className="ov-progress-track">
                              <div
                                className="ov-progress-fill"
                                style={{ width: `${Math.min(100, Math.max(4, item.progressPercent))}%` }}
                              />
                            </div>
                          </div>
                          <div className="ov-media-actions">
                            <button
                              type="button"
                              className="ov-btn-primary"
                              style={{ padding: '7px 13px', fontSize: '0.78rem' }}
                              onClick={() => handleWatchTitle(item.titleId)}
                            >
                              ▶ Resume
                            </button>
                            <button
                              type="button"
                              className="ov-btn-secondary"
                              style={{ padding: '7px 11px', fontSize: '0.78rem' }}
                              onClick={() => handleRemoveHistoryItem(item.titleId)}
                              title="Remove from history"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* My Saved Watchlist */}
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">My Saved Watchlist ({myListIds.length})</h4>
                    <p className="ov-card-desc">Your curated queue of Oldverse Originals, dramas, and thrillers.</p>
                  </div>
                </div>

                {myListIds.length === 0 ? (
                  <div className="ov-empty-box">
                    <div style={{ color: '#E4E4E7', fontWeight: 600 }}>Your watchlist is empty</div>
                    <div style={{ marginTop: '4px', fontSize: '0.8rem' }}>
                      Click &ldquo;+ My List&rdquo; on any title from Home to bookmark it here across devices.
                    </div>
                  </div>
                ) : (
                  <div className="ov-media-list">
                    {myListIds.map((titleId) => {
                      const meta = resolveShowMeta(titleId);
                      return (
                        <div key={titleId} className="ov-media-row">
                          <img src={meta.backdrop} alt={meta.title} className="ov-media-thumb" />
                          <div className="ov-media-meta">
                            <h5 className="ov-media-title">{meta.title}</h5>
                            <p className="ov-media-sub">
                              {meta.maturity} &bull; {meta.durationOrSeasons}
                              {meta.genres.length > 0 ? ` • ${meta.genres.slice(0, 2).join(', ')}` : ''}
                            </p>
                          </div>
                          <div className="ov-media-actions">
                            <button
                              type="button"
                              className="ov-btn-primary"
                              style={{ padding: '7px 13px', fontSize: '0.78rem' }}
                              onClick={() => handleWatchTitle(titleId)}
                            >
                              ▶ Watch
                            </button>
                            <button
                              type="button"
                              className="ov-btn-secondary"
                              style={{ padding: '7px 11px', fontSize: '0.78rem' }}
                              onClick={() => handleRemoveFromMyList(titleId)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ================================================================
              TAB 4: PLAYBACK & ACCESSIBILITY
              ================================================================ */}
          {activeTab === 'playback' && (
            <>
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Streaming Quality &amp; Data Usage</h4>
                    <p className="ov-card-desc">Choose default video resolution for your Oldverse player sessions.</p>
                  </div>
                </div>

                <div className="ov-quality-grid">
                  {[
                    { id: 'auto', title: 'Auto (Recommended)', sub: 'Adapts dynamically to your internet speed' },
                    { id: '4k', title: '4K Ultra HD + HDR', sub: 'Cinema-grade clarity • ~7 GB/hr' },
                    { id: '1080p', title: 'Full HD 1080p', sub: 'Crisp high definition • ~3 GB/hr' },
                    { id: 'data-saver', title: 'Data Saver (480p)', sub: 'Low mobile data consumption • ~0.7 GB/hr' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`ov-quality-card ${playback.quality === opt.id ? 'selected' : ''}`}
                      onClick={() => setPlayback((p) => ({ ...p, quality: opt.id as PlaybackPreferences['quality'] }))}
                    >
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>{opt.title}</div>
                      <div style={{ fontSize: '0.75rem', color: '#A1A1AA', marginTop: '4px' }}>{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Audio, Subtitles &amp; Accessibility</h4>
                    <p className="ov-card-desc">Customize soundtrack language and subtitle readability.</p>
                  </div>
                </div>

                <div className="ov-form-grid">
                  <div className="ov-field">
                    <label className="ov-label">Preferred Audio Language</label>
                    <select
                      className="ov-select"
                      value={playback.audio}
                      onChange={(e) => setPlayback((p) => ({ ...p, audio: e.target.value as PlaybackPreferences['audio'] }))}
                    >
                      <option value="original">Original Language Track</option>
                      <option value="hi">Hindi (Dolby Audio)</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div className="ov-field">
                    <label className="ov-label">Default Subtitles / CC</label>
                    <select
                      className="ov-select"
                      value={playback.subtitles}
                      onChange={(e) => setPlayback((p) => ({ ...p, subtitles: e.target.value as PlaybackPreferences['subtitles'] }))}
                    >
                      <option value="off">Off</option>
                      <option value="en">English (CC)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                    </select>
                  </div>
                </div>

                <div className="ov-field">
                  <label className="ov-label">Subtitle Text Size</label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {(['small', 'medium', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`ov-chip ${playback.subtitleSize === sz ? 'selected' : ''}`}
                        onClick={() => setPlayback((p) => ({ ...p, subtitleSize: sz }))}
                      >
                        {sz.charAt(0).toUpperCase() + sz.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Subtitle Preview */}
                <div className="ov-sub-preview">
                  <div style={{ fontSize: '0.68rem', color: '#71717A', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Live Subtitle Preview
                  </div>
                  <span
                    className="ov-sub-preview-text"
                    style={{
                      fontSize:
                        playback.subtitleSize === 'small'
                          ? '0.82rem'
                          : playback.subtitleSize === 'large'
                          ? '1.22rem'
                          : '1rem'
                    }}
                  >
                    &ldquo;Kabhi-kabhi, sabse khoobsurat kahaaniyaan ajnabiyon se hi shuru hoti hain.&rdquo;
                  </span>
                </div>
              </div>

              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Binge &amp; Autoplay Controls</h4>
                  </div>
                </div>

                {[
                  {
                    key: 'autoplayNext' as const,
                    title: 'Autoplay Next Episode',
                    desc: 'Automatically start the next episode when credits roll.'
                  },
                  {
                    key: 'autoplayPreviews' as const,
                    title: 'Autoplay Trailer Previews',
                    desc: 'Play muted cinematic previews while browsing titles on Home.'
                  },
                  {
                    key: 'skipIntro' as const,
                    title: 'Smart Skip Intro & Recaps',
                    desc: 'Automatically offer quick skip during opening title sequences.'
                  }
                ].map((item) => (
                  <div key={item.key} className="ov-toggle-row">
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#FFFFFF' }}>{item.title}</div>
                      <div style={{ fontSize: '0.75rem', color: '#8E8E98', marginTop: '2px' }}>{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      className={`ov-switch ${playback[item.key] ? 'on' : 'off'}`}
                      onClick={() => setPlayback((p) => ({ ...p, [item.key]: !p[item.key] }))}
                      aria-label={item.title}
                    >
                      <span className="ov-switch-knob" />
                    </button>
                  </div>
                ))}

                {playbackFeedback && (
                  <div className={`ov-banner ${playbackFeedback.type}`}>
                    {playbackFeedback.type === 'success' ? '✓' : '!'} {playbackFeedback.text}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="ov-btn-primary"
                    disabled={isSavingPlayback}
                    onClick={handleSavePlayback}
                  >
                    {isSavingPlayback ? 'Saving...' : 'Save Playback Preferences'}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              TAB 5: SECURITY, NOTIFICATIONS & PRIVACY
              ================================================================ */}
          {activeTab === 'security' && (
            <>
              {/* Notifications Preferences */}
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Notification Preferences</h4>
                    <p className="ov-card-desc">Control what alerts and release updates you receive from TheOldverse.</p>
                  </div>
                  {notifFeedback && <span style={{ fontSize: '0.76rem', color: '#34D399', fontWeight: 600 }}>✓ {notifFeedback}</span>}
                </div>

                {[
                  { key: 'newReleases' as const, title: 'New Originals & Episode Drops', desc: 'Get alerted when new episodes of Ajnabee, Kirdar Aur Khat, and Nishaan premiere.' },
                  { key: 'recommendations' as const, title: 'Personalized Recommendations', desc: 'Curated picks based on your favorite genres and viewing history.' },
                  { key: 'watchlistUpdates' as const, title: 'Watchlist & Continue Watching Reminders', desc: 'Helpful nudges when saved shows release new scenes.' },
                  { key: 'securityAlerts' as const, title: 'Account Security Alerts', desc: 'Important notifications about password changes and sign-ins.' }
                ].map((item) => (
                  <div key={item.key} className="ov-toggle-row">
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#FFFFFF' }}>{item.title}</div>
                      <div style={{ fontSize: '0.75rem', color: '#8E8E98', marginTop: '2px' }}>{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      className={`ov-switch ${notifications[item.key] ? 'on' : 'off'}`}
                      onClick={() => handleToggleNotification(item.key)}
                      aria-label={item.title}
                    >
                      <span className="ov-switch-knob" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Change Password */}
              <form onSubmit={handleChangePassword} className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Change Password</h4>
                    <p className="ov-card-desc">Update your account password. Use at least 8 characters with uppercase, lowercase, number, and symbol.</p>
                  </div>
                </div>

                <div className="ov-form-grid">
                  <div className="ov-field full">
                    <label className="ov-label" htmlFor="ov-cur-pwd">Current Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="ov-cur-pwd"
                        type={showCurrentPwd ? 'text' : 'password'}
                        className="ov-input"
                        style={{ paddingRight: '64px' }}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        placeholder="Enter current password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPwd((v) => !v)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: '#A1A1AA',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {showCurrentPwd ? 'HIDE' : 'SHOW'}
                      </button>
                    </div>
                  </div>

                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-new-pwd">New Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="ov-new-pwd"
                        type={showNewPwd ? 'text' : 'password'}
                        className="ov-input"
                        style={{ paddingRight: '64px' }}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        placeholder="Min. 8 strong chars"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPwd((v) => !v)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: '#A1A1AA',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {showNewPwd ? 'HIDE' : 'SHOW'}
                      </button>
                    </div>
                  </div>

                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-confirm-pwd">Confirm New Password</label>
                    <input
                      id="ov-confirm-pwd"
                      type={showNewPwd ? 'text' : 'password'}
                      className="ov-input"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Repeat new password"
                    />
                  </div>
                </div>

                {newPassword.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                      <span style={{ color: '#A1A1AA' }}>Password Strength</span>
                      <span style={{ color: passwordEval.color, fontWeight: 700 }}>{passwordEval.label}</span>
                    </div>
                    <div style={{ height: '5px', borderRadius: '999px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${(passwordEval.score / 4) * 100}%`,
                          height: '100%',
                          background: passwordEval.color,
                          transition: 'width 0.2s ease'
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.73rem', color: '#A1A1AA' }}>
                      <span style={{ color: passwordEval.checks.length ? '#34D399' : '#71717A' }}>
                        {passwordEval.checks.length ? '✓' : '○'} 8+ chars
                      </span>
                      <span style={{ color: passwordEval.checks.mixedCase ? '#34D399' : '#71717A' }}>
                        {passwordEval.checks.mixedCase ? '✓' : '○'} Upper &amp; lower
                      </span>
                      <span style={{ color: passwordEval.checks.number ? '#34D399' : '#71717A' }}>
                        {passwordEval.checks.number ? '✓' : '○'} Number
                      </span>
                      <span style={{ color: passwordEval.checks.special ? '#34D399' : '#71717A' }}>
                        {passwordEval.checks.special ? '✓' : '○'} Symbol
                      </span>
                    </div>
                  </div>
                )}

                {passwordSuccessMsg && <div className="ov-banner success">✓ {passwordSuccessMsg}</div>}
                {passwordErrorMsg && <div className="ov-banner error">! {passwordErrorMsg}</div>}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="ov-btn-primary" disabled={isUpdatingPassword}>
                    {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
                  </button>
                </div>
              </form>

              {/* Active Devices, Sessions & Data Privacy */}
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Active Session &amp; Privacy Tools</h4>
                    <p className="ov-card-desc">Manage signed-in devices, cookie controls, and download a copy of your account data.</p>
                  </div>
                </div>

                <div className="ov-toggle-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        background: 'rgba(16, 185, 129, 0.12)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '18px'
                      }}
                    >
                      💻
                    </div>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>
                        {clientEnv.browser} on {clientEnv.os}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#34D399', marginTop: '2px' }}>
                        Active Now &bull; Secure HttpOnly Session &bull; Display {clientEnv.viewport}
                      </div>
                    </div>
                  </div>
                  <span className="ov-pill ov-pill-verified">THIS DEVICE</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    <button type="button" className="ov-btn-secondary" onClick={handleExportAccountData}>
                      ↓ Download My Data (JSON)
                    </button>
                    {onOpenCookiePreferences && (
                      <button
                        type="button"
                        className="ov-btn-secondary"
                        onClick={() => {
                          if (mode === 'modal') onClose();
                          onOpenCookiePreferences();
                        }}
                      >
                        Manage Cookie Privacy
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="ov-btn-danger"
                    disabled={isSigningOutAll}
                    onClick={handleLogoutAllDevices}
                  >
                    {isSigningOutAll ? 'Signing Out...' : 'Sign Out of All Devices'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="ov-account-footer">
        <div className="ov-footer-links">
          <Link href="/legal/privacy" onClick={mode === 'modal' ? onClose : undefined}>Privacy Policy</Link>
          <Link href="/legal/terms" onClick={mode === 'modal' ? onClose : undefined}>Terms of Use</Link>
          <Link href="/legal/help" onClick={mode === 'modal' ? onClose : undefined}>Help Centre</Link>
          <Link href="/legal/accessibility" onClick={mode === 'modal' ? onClose : undefined}>Accessibility</Link>
        </div>

        <button
          type="button"
          className="ov-btn-danger"
          onClick={() => {
            if (mode === 'modal') onClose();
            logout();
          }}
        >
          <span>Sign Out of TheOldverse</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </div>
  );

  if (mode === 'page') {
    return shell;
  }

  return (
    <div className="ov-account-overlay" onClick={onClose}>
      {shell}
    </div>
  );
};
