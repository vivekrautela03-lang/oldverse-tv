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

export interface AvatarPreset {
  id: string;
  name: string;
  bg: string;
  text: string;
  variant: 'classic' | 'glasses' | 'bob' | 'hoodie' | 'cap' | 'smile' | 'bun' | 'kids';
  accent: string;
  icon?: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'classic-blue',
    name: 'Classic',
    bg: 'linear-gradient(145deg, #00A8E1 0%, #0F4C81 100%)',
    text: '#FFFFFF',
    variant: 'classic',
    accent: '#E0F2FE'
  },
  {
    id: 'cinema-red',
    name: 'Crimson',
    bg: 'linear-gradient(145deg, #E50914 0%, #7F1D1D 100%)',
    text: '#FFFFFF',
    variant: 'hoodie',
    accent: '#FEE2E2'
  },
  {
    id: 'studio-gold',
    name: 'Scholar',
    bg: 'linear-gradient(145deg, #F59E0B 0%, #92400E 100%)',
    text: '#FFFFFF',
    variant: 'glasses',
    accent: '#FEF3C7'
  },
  {
    id: 'midnight-purple',
    name: 'Violet',
    bg: 'linear-gradient(145deg, #8B5CF6 0%, #4C1D95 100%)',
    text: '#FFFFFF',
    variant: 'bob',
    accent: '#EDE9FE'
  },
  {
    id: 'emerald-sage',
    name: 'Emerald',
    bg: 'linear-gradient(145deg, #10B981 0%, #065F46 100%)',
    text: '#FFFFFF',
    variant: 'smile',
    accent: '#D1FAE5'
  },
  {
    id: 'ocean-teal',
    name: 'Explorer',
    bg: 'linear-gradient(145deg, #06B6D4 0%, #155E75 100%)',
    text: '#FFFFFF',
    variant: 'cap',
    accent: '#CFFAFE'
  },
  {
    id: 'sunset-coral',
    name: 'Rose',
    bg: 'linear-gradient(145deg, #F43F5E 0%, #9F1239 100%)',
    text: '#FFFFFF',
    variant: 'bun',
    accent: '#FFE4E6'
  },
  {
    id: 'kids-sky',
    name: 'Kids',
    bg: 'linear-gradient(145deg, #38BDF8 0%, #2563EB 100%)',
    text: '#FFFFFF',
    variant: 'kids',
    accent: '#E0F2FE'
  }
];

const LEGACY_AVATAR_MAP: Record<string, string> = {
  crimson: 'cinema-red',
  monogram: 'classic-blue',
  cyan: 'ocean-teal',
  violet: 'midnight-purple',
  emerald: 'emerald-sage',
  amber: 'studio-gold',
  stealth: 'classic-blue',
  coral: 'sunset-coral',
  azure: 'classic-blue',
  kids: 'kids-sky'
};

export function resolveAvatarPreset(avatarId?: string): AvatarPreset {
  const mappedId = avatarId ? LEGACY_AVATAR_MAP[avatarId] || avatarId : 'classic-blue';
  return AVATAR_PRESETS.find((a) => a.id === mappedId) || AVATAR_PRESETS[0];
}

/**
 * Reusable OTT Human-Figure Avatar (Prime Video / Netflix style vector portrait)
 */
export const AvatarFigure: React.FC<{
  avatarId?: string;
  size?: number;
  rounded?: 'circle' | 'square';
  className?: string;
}> = ({ avatarId, size = 48, rounded = 'circle', className }) => {
  const preset = resolveAvatarPreset(avatarId);

  return (
    <div
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: rounded === 'circle' ? '50%' : `${Math.max(10, Math.round(size * 0.24))}px`,
        background: preset.bg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.28), 0 4px 12px rgba(0,0,0,0.35)'
      }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle top light */}
        <circle cx="32" cy="14" r="24" fill="rgba(255,255,255,0.12)" />

        {/* Hair / Back accents per human figure style */}
        {preset.variant === 'bob' && (
          <path
            d="M18 27C18 17.5 24 12 32 12C40 12 46 17.5 46 27V36C46 38.5 43.5 40 41 39V27C41 21 37 18 32 18C27 18 23 21 23 27V39C20.5 40 18 38.5 18 36V27Z"
            fill="rgba(15, 23, 42, 0.45)"
          />
        )}
        {preset.variant === 'bun' && (
          <>
            <circle cx="32" cy="11" r="6" fill="rgba(15, 23, 42, 0.42)" />
            <path
              d="M20 25C20 17.5 25 13 32 13C39 13 44 17.5 44 25V31H20V25Z"
              fill="rgba(15, 23, 42, 0.35)"
            />
          </>
        )}

        {/* Shoulders / Torso */}
        <path
          d="M11 62C12.5 48.5 21 42 32 42C43 42 51.5 48.5 53 62H11Z"
          fill={preset.accent}
          fillOpacity="0.95"
        />

        {/* Collar / Hoodie detail */}
        {preset.variant === 'hoodie' && (
          <path
            d="M23 44L32 52L41 44"
            stroke="rgba(15, 23, 42, 0.25)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Head */}
        <circle cx="32" cy="25" r="11.5" fill={preset.accent} />

        {/* Cap brim for Explorer */}
        {preset.variant === 'cap' && (
          <>
            <path d="M20 22C20.5 15.5 25.5 12 32 12C38.5 12 43.5 15.5 44 22H20Z" fill="rgba(15, 23, 42, 0.36)" />
            <rect x="19" y="20" width="28" height="3.2" rx="1.6" fill="rgba(15, 23, 42, 0.46)" />
          </>
        )}

        {/* Glasses for Scholar */}
        {preset.variant === 'glasses' && (
          <g stroke="rgba(15, 23, 42, 0.65)" strokeWidth="2">
            <circle cx="27" cy="25.5" r="3.4" fill="rgba(255,255,255,0.22)" />
            <circle cx="37" cy="25.5" r="3.4" fill="rgba(255,255,255,0.22)" />
            <line x1="30.4" y1="25.5" x2="33.6" y2="25.5" />
          </g>
        )}

        {/* Friendly minimalist smile on Smile & Kids portraits */}
        {(preset.variant === 'smile' || preset.variant === 'kids') && (
          <>
            <circle cx="28" cy="24" r="1.4" fill="rgba(15, 23, 42, 0.55)" />
            <circle cx="36" cy="24" r="1.4" fill="rgba(15, 23, 42, 0.55)" />
            <path
              d={preset.variant === 'kids' ? 'M26.5 28.5C28 31.5 36 31.5 37.5 28.5' : 'M28 29C29.5 31 34.5 31 36 29'}
              stroke="rgba(15, 23, 42, 0.55)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  );
};

const GENRE_OPTIONS = [
  'Drama',
  'Romance',
  'Crime Thriller',
  'Mystery Noir',
  'College Drama',
  'Sci-Fi',
  'Music & Live'
];

const AGE_RATINGS: Array<{
  value: 'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+';
  label: string;
}> = [
  { value: 'ALL', label: 'All Ages (U)' },
  { value: 'U/A 7+', label: 'Kids 7+ (U/A 7+)' },
  { value: 'U/A 13+', label: 'Teens 13+ (U/A 13+)' },
  { value: 'U/A 16+', label: 'Young Adults 16+ (U/A 16+)' },
  { value: 'A 18+', label: 'All Content (18+)' }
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
    durationOrSeasons: 'Season 1'
  },
  'nishaan-series': {
    title: 'NISHAAN',
    backdrop: '/assets/nishaan-hero-backdrop.jpg',
    maturity: 'U/A 16+',
    genres: ['Crime Thriller', 'Suspense'],
    durationOrSeasons: 'Season 1'
  }
};

type AccountTab = 'profile' | 'watchlist' | 'profiles' | 'settings';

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
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function detectDeviceLabel(): string {
  if (typeof window === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Edge';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Chrome';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  else if (ua.includes('Firefox/')) browser = 'Firefox';

  let os = 'Device';
  if (ua.includes('Android')) os = 'Android Phone';
  else if (ua.includes('iPhone')) os = 'iPhone';
  else if (ua.includes('iPad')) os = 'iPad';
  else if (ua.includes('Windows')) os = 'Windows PC';
  else if (ua.includes('Mac OS X')) os = 'Mac';

  return `${browser} on ${os}`;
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

  // Profile State
  const [fullName, setFullName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('classic-blue');
  const [displayLanguage, setDisplayLanguage] = useState<'en' | 'hi'>('en');
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>(['Drama', 'Romance']);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Profiles & Kids State
  const [profiles, setProfiles] = useState<ViewerProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState('primary');
  const [maturityRating, setMaturityRating] = useState<'ALL' | 'U/A 7+' | 'U/A 13+' | 'U/A 16+' | 'A 18+'>('A 18+');
  const [kidsMode, setKidsMode] = useState(false);
  const [isAddingProfile, setIsAddingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileAvatar, setNewProfileAvatar] = useState('ocean-teal');
  const [newProfileKids, setNewProfileKids] = useState(false);
  const [profilesMsg, setProfilesMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingProfiles, setIsSavingProfiles] = useState(false);

  // Watchlist & History State
  const [watchHistory, setWatchHistory] = useState<PlaybackProgressRecord[]>([]);
  const [catalogMap, setCatalogMap] = useState<Record<string, ShowItem>>({});
  const [myListIds, setMyListIds] = useState<string[]>([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);
  const [activityMsg, setActivityMsg] = useState('');

  // Playback, Notifications & Password State
  const [playback, setPlayback] = useState<PlaybackPreferences>({
    quality: 'auto',
    audio: 'original',
    subtitles: 'off',
    subtitleSize: 'medium',
    autoplayNext: true,
    autoplayPreviews: true,
    skipIntro: true
  });
  const [notifications, setNotifications] = useState<NotificationPreferences>({
    newReleases: true,
    recommendations: true,
    watchlistUpdates: true,
    securityAlerts: true
  });
  const [settingsMsg, setSettingsMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [deviceLabel, setDeviceLabel] = useState('Web Browser');

  // Hydrate from user.preferences
  useEffect(() => {
    if (!user) return;
    const prefs = user.preferences;

    setFullName(user.fullName || '');
    const resolvedAvatar = resolveAvatarPreset(
      prefs?.avatarId ||
        (typeof window !== 'undefined' ? localStorage.getItem('oldverse_user_avatar') || undefined : undefined)
    ).id;
    setSelectedAvatar(resolvedAvatar);
    setDisplayLanguage(prefs?.displayLanguage || 'en');
    setFavoriteGenres(prefs?.favoriteGenres?.length ? prefs.favoriteGenres : ['Drama', 'Romance']);
    setMaturityRating(prefs?.maturityRating || 'A 18+');
    setKidsMode(Boolean(prefs?.kidsMode));

    const defaultPrimary: ViewerProfile = {
      id: 'primary',
      name: (user.fullName || 'Main').split(' ')[0],
      avatarId: resolvedAvatar,
      isKids: false,
      maturityRating: prefs?.maturityRating || 'A 18+',
      language: prefs?.displayLanguage || 'en'
    };
    const nextProfiles = prefs?.profiles?.length
      ? prefs.profiles.map((p) => ({ ...p, avatarId: resolveAvatarPreset(p.avatarId).id }))
      : [defaultPrimary];
    setProfiles(nextProfiles);
    setActiveProfileId(prefs?.activeProfileId || nextProfiles[0].id);
    setMyListIds(prefs?.myListIds || []);

    if (prefs?.playback) setPlayback(prefs.playback);
    if (prefs?.notifications) setNotifications(prefs.notifications);
    setDeviceLabel(detectDeviceLabel());
  }, [user, isOpen]);

  // Load live watch history & catalog info
  useEffect(() => {
    if (!isOpen || !user) return;
    let active = true;
    async function loadData() {
      setIsLoadingActivity(true);
      try {
        const [historyRes, catalogRes] = await Promise.allSettled([
          playbackApi.getHistory(),
          contentApi.getCatalog()
        ]);
        if (!active) return;
        if (historyRes.status === 'fulfilled') setWatchHistory(historyRes.value || []);
        if (catalogRes.status === 'fulfilled' && catalogRes.value) {
          const map: Record<string, ShowItem> = {};
          [
            ...(catalogRes.value.heroSlides || []),
            ...(catalogRes.value.trending || []),
            ...(catalogRes.value.originals || [])
          ].forEach((item) => {
            if (item?.id) map[item.id] = item;
          });
          setCatalogMap(map);
        }
      } finally {
        if (active) setIsLoadingActivity(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [isOpen, user]);

  // ESC closes modal mode
  useEffect(() => {
    if (mode !== 'modal') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, mode, onClose]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  if (!isOpen || !user) return null;

  const resolveShowMeta = (titleId: string) => {
    const live = catalogMap[titleId];
    if (live) {
      return {
        title: live.title,
        backdrop: live.backdrop,
        maturity: live.maturity,
        durationOrSeasons: live.durationOrSeasons
      };
    }
    return (
      FALLBACK_CATALOG_MAP[titleId] || {
        title: titleId.replace(/[-_]/g, ' ').toUpperCase(),
        backdrop: '/assets/ajnabee-hero-backdrop.jpg',
        maturity: 'U/A 13+',
        durationOrSeasons: 'Oldverse Original'
      }
    );
  };

  // --- Handlers ---

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setProfileMsg({ type: 'error', text: 'Please enter at least 2 characters for your name.' });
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
        displayLanguage,
        favoriteGenres,
        profiles: updatedProfiles
      });
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_user_avatar', selectedAvatar);
      }
      setProfileMsg({ type: 'success', text: 'Profile saved!' });
      setTimeout(() => setProfileMsg(null), 3500);
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err?.message || 'Could not save profile.' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSwitchProfile = async (profileId: string) => {
    const target = profiles.find((p) => p.id === profileId);
    if (!target) return;
    setIsSavingProfiles(true);
    setProfilesMsg(null);
    try {
      await updateProfile({
        activeProfileId: target.id,
        avatarId: target.avatarId,
        kidsMode: target.isKids,
        maturityRating: target.maturityRating
      });
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_user_avatar', target.avatarId);
      }
      setProfilesMsg({ type: 'success', text: `Switched to "${target.name}".` });
      setTimeout(() => setProfilesMsg(null), 3000);
    } catch (err: any) {
      setProfilesMsg({ type: 'error', text: err?.message || 'Could not switch profile.' });
    } finally {
      setIsSavingProfiles(false);
    }
  };

  const handleAddProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    if (profiles.length >= 5) {
      setProfilesMsg({ type: 'error', text: 'You can add up to 5 profiles.' });
      return;
    }

    setIsSavingProfiles(true);
    setProfilesMsg(null);
    try {
      const created: ViewerProfile = {
        id: `prof-${Date.now()}`,
        name: trimmed.slice(0, 24),
        avatarId: newProfileKids ? 'kids-sky' : newProfileAvatar,
        isKids: newProfileKids,
        maturityRating: newProfileKids ? 'U/A 7+' : 'A 18+',
        language: displayLanguage
      };
      const next = [...profiles, created];
      await updateProfile({ profiles: next });
      setProfiles(next);
      setNewProfileName('');
      setNewProfileKids(false);
      setIsAddingProfile(false);
      setProfilesMsg({ type: 'success', text: `Added profile "${created.name}".` });
      setTimeout(() => setProfilesMsg(null), 3000);
    } catch (err: any) {
      setProfilesMsg({ type: 'error', text: err?.message || 'Could not add profile.' });
    } finally {
      setIsSavingProfiles(false);
    }
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (profileId === 'primary' || profiles.length <= 1) return;
    setIsSavingProfiles(true);
    try {
      const next = profiles.filter((p) => p.id !== profileId);
      const nextActive = activeProfileId === profileId ? next[0].id : activeProfileId;
      await updateProfile({ profiles: next, activeProfileId: nextActive });
      setProfiles(next);
      setActiveProfileId(nextActive);
      setProfilesMsg({ type: 'success', text: 'Profile removed.' });
      setTimeout(() => setProfilesMsg(null), 3000);
    } finally {
      setIsSavingProfiles(false);
    }
  };

  const handleUpdateKidsAndAge = async (nextRating: typeof maturityRating, nextKids: boolean) => {
    setMaturityRating(nextRating);
    setKidsMode(nextKids);
    try {
      await updateProfile({ maturityRating: nextRating, kidsMode: nextKids });
      setProfilesMsg({ type: 'success', text: 'Parental settings updated.' });
      setTimeout(() => setProfilesMsg(null), 2500);
    } catch {
      setProfilesMsg({ type: 'error', text: 'Could not save parental setting.' });
    }
  };

  const handleRemoveHistory = async (titleId: string) => {
    await playbackApi.removeProgress(titleId).catch(() => {});
    setWatchHistory((prev) => prev.filter((item) => item.titleId !== titleId));
    setActivityMsg('Removed from watch history.');
    setTimeout(() => setActivityMsg(''), 2500);
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Clear all watch history?')) return;
    await playbackApi.clearHistory().catch(() => {});
    setWatchHistory([]);
    setActivityMsg('Watch history cleared.');
    setTimeout(() => setActivityMsg(''), 2500);
  };

  const handleRemoveMyList = async (titleId: string) => {
    const next = myListIds.filter((id) => id !== titleId);
    setMyListIds(next);
    onMyListChange?.(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('oldverse_my_list', JSON.stringify(next));
    }
    await updateProfile({ myListIds: next }).catch(() => {});
  };

  const handleWatchTitle = (titleId: string) => {
    if (onPlayShowById) {
      onClose();
      onPlayShowById(titleId);
    } else {
      router.push(`/home?watch=${encodeURIComponent(titleId)}`);
    }
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    setSettingsMsg(null);
    try {
      await updateProfile({ playback, notifications });
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_playback_quality', playback.quality);
        localStorage.setItem('oldverse_preferred_audio', playback.audio);
        localStorage.setItem('oldverse_preferred_subtitles', playback.subtitles);
        localStorage.setItem('oldverse_subtitle_size', playback.subtitleSize);
        localStorage.setItem('oldverse_autoplay_next', String(playback.autoplayNext));
        localStorage.setItem('oldverse_autoplay_previews', String(playback.autoplayPreviews));
        localStorage.setItem('oldverse_skip_intro', String(playback.skipIntro));
      }
      setSettingsMsg({ type: 'success', text: 'Settings saved!' });
      setTimeout(() => setSettingsMsg(null), 3000);
    } catch (err: any) {
      setSettingsMsg({ type: 'error', text: err?.message || 'Failed to save settings.' });
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: 'Password must be at least 8 characters long.' });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setPasswordMsg({ type: 'success', text: 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err?.message || 'Current password is incorrect.' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    if (!window.confirm('Sign out from all devices?')) return;
    try {
      await authApi.logoutAll();
    } finally {
      await logout();
    }
  };

  const tabs: Array<{ id: AccountTab; label: string; badge?: string; icon: React.ReactNode }> = [
    {
      id: 'profile',
      label: 'My Profile',
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      )
    },
    {
      id: 'watchlist',
      label: 'My List & History',
      badge: `${myListIds.length + watchHistory.length}`,
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
      )
    },
    {
      id: 'profiles',
      label: 'Profiles & Kids',
      badge: `${profiles.length}`,
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    },
    {
      id: 'settings',
      label: 'Settings & Security',
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
        </svg>
      )
    }
  ];

  const shell = (
    <div
      className={`ov-account-shell ${mode === 'page' ? 'mode-page' : 'mode-modal'}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Clean Top Bar */}
      <div className="ov-account-topbar">
        <div className="ov-account-topbar-left">
          <AvatarFigure avatarId={selectedAvatar} size={42} rounded="circle" />
          <div style={{ minWidth: 0 }}>
            <h2 className="ov-account-title">My Account</h2>
            <p className="ov-account-subtitle">
              {activeProfile?.name || user.fullName} &bull; {user.email}
            </p>
          </div>
        </div>

        <div className="ov-account-topbar-actions">
          {mode === 'modal' && (
            <Link href="/account" onClick={onClose} className="ov-icon-btn">
              Full Page
            </Link>
          )}
          {mode === 'modal' && (
            <button type="button" onClick={onClose} className="ov-close-btn" aria-label="Close">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Main Navigation + Content */}
      <div className="ov-account-body">
        <aside className="ov-account-sidebar" aria-label="Account sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`ov-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && <span className="ov-nav-badge">{tab.badge}</span>}
            </button>
          ))}
        </aside>

        <div className="ov-account-content">
          {/* ================================================================
              1. MY PROFILE
              ================================================================ */}
          {activeTab === 'profile' && (
            <>
              <div className="ov-profile-banner">
                <AvatarFigure avatarId={selectedAvatar} size={74} rounded="circle" />
                <div className="ov-profile-banner-info">
                  <div className="ov-profile-name-row">
                    <h3 className="ov-profile-name">{fullName || user.fullName}</h3>
                    {user.emailVerified && <span className="ov-pill ov-pill-verified">✓ Verified</span>}
                    {kidsMode && <span className="ov-pill ov-pill-kids">Kids Mode</span>}
                  </div>
                  <p className="ov-profile-email">{user.email}</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Choose Your Avatar</h4>
                    <p className="ov-card-desc">Pick a profile icon that appears across Oldverse TV.</p>
                  </div>
                </div>

                <div className="ov-avatar-grid">
                  {AVATAR_PRESETS.map((av) => {
                    const selected = selectedAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        className={`ov-avatar-option ${selected ? 'selected' : ''}`}
                        onClick={() => setSelectedAvatar(av.id)}
                      >
                        <AvatarFigure avatarId={av.id} size={54} rounded="circle" />
                        <span className="ov-avatar-label">{av.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="ov-form-grid">
                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-name">Your Name</label>
                    <input
                      id="ov-name"
                      type="text"
                      className="ov-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      minLength={2}
                      placeholder="Enter your name"
                    />
                  </div>

                  <div className="ov-field">
                    <label className="ov-label" htmlFor="ov-language">App Language</label>
                    <select
                      id="ov-language"
                      className="ov-select"
                      value={displayLanguage}
                      onChange={(e) => setDisplayLanguage(e.target.value as 'en' | 'hi')}
                    >
                      <option value="en">English</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                    </select>
                  </div>

                  <div className="ov-field full">
                    <label className="ov-label">What Do You Like to Watch?</label>
                    <div className="ov-chip-wrap">
                      {GENRE_OPTIONS.map((genre) => {
                        const selected = favoriteGenres.includes(genre);
                        return (
                          <button
                            key={genre}
                            type="button"
                            className={`ov-chip ${selected ? 'selected' : ''}`}
                            onClick={() =>
                              setFavoriteGenres((prev) =>
                                prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
                              )
                            }
                          >
                            {selected ? '✓ ' : '+ '}
                            {genre}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {profileMsg && (
                  <div className={`ov-banner ${profileMsg.type}`}>
                    {profileMsg.type === 'success' ? '✓ ' : '! '}
                    {profileMsg.text}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="ov-btn-primary" disabled={isSavingProfile}>
                    {isSavingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </>
          )}

          {/* ================================================================
              2. MY LIST & WATCH HISTORY
              ================================================================ */}
          {activeTab === 'watchlist' && (
            <>
              {activityMsg && <div className="ov-banner success">✓ {activityMsg}</div>}

              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">My Saved List ({myListIds.length})</h4>
                    <p className="ov-card-desc">Shows and series you saved to watch later.</p>
                  </div>
                </div>

                {myListIds.length === 0 ? (
                  <div className="ov-empty-box">
                    No saved titles yet. Tap &ldquo;+&rdquo; on any show from Home to add it here.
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
                            </p>
                          </div>
                          <div className="ov-media-actions">
                            <button
                              type="button"
                              className="ov-btn-primary"
                              style={{ padding: '7px 14px', fontSize: '0.8rem' }}
                              onClick={() => handleWatchTitle(titleId)}
                            >
                              ▶ Watch
                            </button>
                            <button
                              type="button"
                              className="ov-btn-secondary"
                              style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                              onClick={() => handleRemoveMyList(titleId)}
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

              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Watch History</h4>
                    <p className="ov-card-desc">Pick up right where you paused or clear your history.</p>
                  </div>
                  {watchHistory.length > 0 && (
                    <button type="button" className="ov-btn-danger" onClick={handleClearHistory}>
                      Clear History
                    </button>
                  )}
                </div>

                {isLoadingActivity ? (
                  <div className="ov-empty-box">Loading watch history...</div>
                ) : watchHistory.length === 0 ? (
                  <div className="ov-empty-box">
                    Nothing watched yet. Play any episode and your progress will appear here.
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
                              {formatSeconds(item.currentTime)} / {formatSeconds(item.duration)} &bull; {Math.round(item.progressPercent)}% watched
                            </p>
                            <div className="ov-progress-track">
                              <div
                                className="ov-progress-fill"
                                style={{ width: `${Math.min(100, Math.max(5, item.progressPercent))}%` }}
                              />
                            </div>
                          </div>
                          <div className="ov-media-actions">
                            <button
                              type="button"
                              className="ov-btn-primary"
                              style={{ padding: '7px 14px', fontSize: '0.8rem' }}
                              onClick={() => handleWatchTitle(item.titleId)}
                            >
                              ▶ Resume
                            </button>
                            <button
                              type="button"
                              className="ov-btn-secondary"
                              style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                              onClick={() => handleRemoveHistory(item.titleId)}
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
              3. PROFILES & KIDS
              ================================================================ */}
          {activeTab === 'profiles' && (
            <>
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Who&apos;s Watching?</h4>
                    <p className="ov-card-desc">Add up to 5 profiles for family members or kids.</p>
                  </div>
                  {profiles.length < 5 && !isAddingProfile && (
                    <button type="button" className="ov-btn-primary" onClick={() => setIsAddingProfile(true)}>
                      + Add Profile
                    </button>
                  )}
                </div>

                <div className="ov-profiles-grid">
                  {profiles.map((prof) => {
                    const isActive = prof.id === activeProfileId;
                    return (
                      <div key={prof.id} className={`ov-profile-tile ${isActive ? 'active' : ''}`}>
                        <AvatarFigure avatarId={prof.avatarId} size={62} rounded="circle" />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#FFFFFF' }}>{prof.name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: '2px' }}>
                            {prof.isKids ? 'Kids Profile' : prof.maturityRating}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                          {isActive ? (
                            <span className="ov-pill ov-pill-verified">Active</span>
                          ) : (
                            <button
                              type="button"
                              className="ov-btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '0.76rem' }}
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
                              style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                              disabled={isSavingProfiles}
                              onClick={() => handleDeleteProfile(prof.id)}
                            >
                              Delete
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
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px'
                    }}
                  >
                    <div className="ov-form-grid">
                      <div className="ov-field">
                        <label className="ov-label">Profile Name</label>
                        <input
                          type="text"
                          className="ov-input"
                          value={newProfileName}
                          onChange={(e) => setNewProfileName(e.target.value)}
                          placeholder="e.g., Family or Kids"
                          maxLength={24}
                          required
                        />
                      </div>
                      <div className="ov-field">
                        <label className="ov-label">Choose Avatar</label>
                        <select
                          className="ov-select"
                          value={newProfileKids ? 'kids-sky' : newProfileAvatar}
                          onChange={(e) => setNewProfileAvatar(e.target.value)}
                          disabled={newProfileKids}
                        >
                          {AVATAR_PRESETS.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={newProfileKids}
                        onChange={(e) => setNewProfileKids(e.target.checked)}
                        style={{ width: '16px', height: '16px' }}
                      />
                      <span>Make this a Kids Profile (shows family-friendly content only)</span>
                    </label>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                      <button type="button" className="ov-btn-secondary" onClick={() => setIsAddingProfile(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="ov-btn-primary" disabled={isSavingProfiles}>
                        {isSavingProfiles ? 'Adding...' : 'Add Profile'}
                      </button>
                    </div>
                  </form>
                )}

                {profilesMsg && (
                  <div className={`ov-banner ${profilesMsg.type}`}>
                    {profilesMsg.type === 'success' ? '✓ ' : '! '}
                    {profilesMsg.text}
                  </div>
                )}
              </div>

              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Kids &amp; Age Controls</h4>
                    <p className="ov-card-desc">Control what age ratings can be watched on this profile.</p>
                  </div>
                </div>

                <div className="ov-toggle-row">
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Kids Mode</div>
                    <div style={{ fontSize: '0.78rem', color: '#9CA3AF', marginTop: '2px' }}>
                      Keep browsing safe for younger viewers.
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`ov-switch ${kidsMode ? 'on' : 'off'}`}
                    onClick={() => handleUpdateKidsAndAge(kidsMode ? 'A 18+' : 'U/A 7+', !kidsMode)}
                    aria-label="Toggle Kids Mode"
                  >
                    <span className="ov-switch-knob" />
                  </button>
                </div>

                <div className="ov-field">
                  <label className="ov-label" htmlFor="ov-age-limit">Allowed Content Rating</label>
                  <select
                    id="ov-age-limit"
                    className="ov-select"
                    value={maturityRating}
                    onChange={(e) => {
                      const val = e.target.value as typeof maturityRating;
                      handleUpdateKidsAndAge(val, val === 'ALL' || val === 'U/A 7+');
                    }}
                  >
                    {AGE_RATINGS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              4. SETTINGS & SECURITY
              ================================================================ */}
          {activeTab === 'settings' && (
            <>
              {/* Video, Audio & Subtitles */}
              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Video &amp; Subtitles</h4>
                    <p className="ov-card-desc">Adjust streaming quality, audio language, and subtitles.</p>
                  </div>
                </div>

                <div className="ov-form-grid">
                  <div className="ov-field">
                    <label className="ov-label">Video Quality</label>
                    <select
                      className="ov-select"
                      value={playback.quality}
                      onChange={(e) => setPlayback((p) => ({ ...p, quality: e.target.value as PlaybackPreferences['quality'] }))}
                    >
                      <option value="auto">Auto (Best for your network)</option>
                      <option value="4k">4K Ultra HD</option>
                      <option value="1080p">Full HD (1080p)</option>
                      <option value="data-saver">Data Saver (480p)</option>
                    </select>
                  </div>

                  <div className="ov-field">
                    <label className="ov-label">Audio Language</label>
                    <select
                      className="ov-select"
                      value={playback.audio}
                      onChange={(e) => setPlayback((p) => ({ ...p, audio: e.target.value as PlaybackPreferences['audio'] }))}
                    >
                      <option value="original">Original Audio</option>
                      <option value="hi">Hindi</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div className="ov-field">
                    <label className="ov-label">Subtitles</label>
                    <select
                      className="ov-select"
                      value={playback.subtitles}
                      onChange={(e) => setPlayback((p) => ({ ...p, subtitles: e.target.value as PlaybackPreferences['subtitles'] }))}
                    >
                      <option value="off">Off</option>
                      <option value="en">English</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                    </select>
                  </div>

                  <div className="ov-field">
                    <label className="ov-label">Subtitle Size</label>
                    <select
                      className="ov-select"
                      value={playback.subtitleSize}
                      onChange={(e) => setPlayback((p) => ({ ...p, subtitleSize: e.target.value as PlaybackPreferences['subtitleSize'] }))}
                    >
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                    </select>
                  </div>
                </div>

                <div className="ov-sub-preview">
                  <span style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>Subtitle Preview</span>
                  <span
                    className="ov-sub-preview-text"
                    style={{
                      fontSize:
                        playback.subtitleSize === 'small'
                          ? '0.84rem'
                          : playback.subtitleSize === 'large'
                          ? '1.2rem'
                          : '1rem'
                    }}
                  >
                    &ldquo;Some stories begin with a single moment.&rdquo;
                  </span>
                </div>

                {[
                  { key: 'autoplayNext' as const, title: 'Autoplay Next Episode', desc: 'Automatically start the next episode when one finishes.' },
                  { key: 'skipIntro' as const, title: 'Skip Intro Button', desc: 'Show quick skip button during opening titles.' }
                ].map((item) => (
                  <div key={item.key} className="ov-toggle-row">
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{item.title}</div>
                      <div style={{ fontSize: '0.77rem', color: '#9CA3AF', marginTop: '2px' }}>{item.desc}</div>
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

                {/* Notifications */}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h4 className="ov-card-title">Notifications</h4>
                  {[
                    { key: 'newReleases' as const, title: 'New Episodes & Releases', desc: 'Get notified when new Oldverse Originals drop.' },
                    { key: 'recommendations' as const, title: 'Show Recommendations', desc: 'Picks based on what you enjoy watching.' }
                  ].map((item) => (
                    <div key={item.key} className="ov-toggle-row">
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{item.title}</div>
                        <div style={{ fontSize: '0.77rem', color: '#9CA3AF', marginTop: '2px' }}>{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        className={`ov-switch ${notifications[item.key] ? 'on' : 'off'}`}
                        onClick={() => setNotifications((n) => ({ ...n, [item.key]: !n[item.key] }))}
                        aria-label={item.title}
                      >
                        <span className="ov-switch-knob" />
                      </button>
                    </div>
                  ))}
                </div>

                {settingsMsg && (
                  <div className={`ov-banner ${settingsMsg.type}`}>
                    {settingsMsg.type === 'success' ? '✓ ' : '! '}
                    {settingsMsg.text}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="ov-btn-primary" disabled={isSavingSettings} onClick={handleSaveSettings}>
                    {isSavingSettings ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>
              </div>

              {/* Password & Devices */}
              <form onSubmit={handleChangePassword} className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Change Password</h4>
                    <p className="ov-card-desc">Update your account password anytime.</p>
                  </div>
                  <button
                    type="button"
                    className="ov-btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                    onClick={() => setShowPasswords((v) => !v)}
                  >
                    {showPasswords ? 'Hide' : 'Show'}
                  </button>
                </div>

                <div className="ov-form-grid">
                  <div className="ov-field full">
                    <label className="ov-label">Current Password</label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      className="ov-input"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      placeholder="Enter current password"
                    />
                  </div>
                  <div className="ov-field">
                    <label className="ov-label">New Password</label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      className="ov-input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      placeholder="At least 8 characters"
                    />
                  </div>
                  <div className="ov-field">
                    <label className="ov-label">Confirm New Password</label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      className="ov-input"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Re-enter new password"
                    />
                  </div>
                </div>

                {passwordMsg && (
                  <div className={`ov-banner ${passwordMsg.type}`}>
                    {passwordMsg.type === 'success' ? '✓ ' : '! '}
                    {passwordMsg.text}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="ov-btn-primary" disabled={isUpdatingPassword}>
                    {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>

              <div className="ov-card">
                <div className="ov-card-header">
                  <div>
                    <h4 className="ov-card-title">Signed-In Device &amp; Privacy</h4>
                    <p className="ov-card-desc">Currently signed in on {deviceLabel}.</p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center' }}>
                  {onOpenCookiePreferences && (
                    <button
                      type="button"
                      className="ov-btn-secondary"
                      onClick={() => {
                        if (mode === 'modal') onClose();
                        onOpenCookiePreferences();
                      }}
                    >
                      Cookie Preferences
                    </button>
                  )}

                  <button type="button" className="ov-btn-danger" onClick={handleLogoutAllDevices}>
                    Sign Out of All Devices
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
          <Link href="/legal/privacy" onClick={mode === 'modal' ? onClose : undefined}>Privacy</Link>
          <Link href="/legal/terms" onClick={mode === 'modal' ? onClose : undefined}>Terms</Link>
          <Link href="/legal/help" onClick={mode === 'modal' ? onClose : undefined}>Help</Link>
        </div>

        <button
          type="button"
          className="ov-btn-danger"
          onClick={() => {
            if (mode === 'modal') onClose();
            logout();
          }}
        >
          Sign Out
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
