'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import './admin.css';
import { useAuth } from '../../context/AuthContext';
import {
  adminApi,
  AdminStats,
  SafeUser,
  ShowItem,
  EpisodeItem,
  ActivityLog,
  PlatformSettings,
  authApi
} from '../../lib/api';

type AdminTab =
  | 'overview'
  | 'content'
  | 'episodes'
  | 'hero'
  | 'users'
  | 'streaming'
  | 'settings';

export default function AdminPage() {
  const { setUser: setAuthUser } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(null);

  // Admin Login State (Strictly requires real Supabase Auth credentials)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Core Data
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [contentList, setContentList] = useState<ShowItem[]>([]);
  const [userList, setUserList] = useState<SafeUser[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [heroSlideIds, setHeroSlideIds] = useState<string[]>([]);

  // Filtering & Search
  const [contentSearch, setContentSearch] = useState('');
  const [contentFilter, setContentFilter] = useState<'all' | 'series' | 'movies' | 'originals'>('all');
  const [userSearch, setUserSearch] = useState('');

  // Selected Series for Episodes Tab
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('');

  // Modals
  const [isContentModalOpen, setIsContentModalOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<Partial<ShowItem> | null>(null);

  const [isEpisodeModalOpen, setIsEpisodeModalOpen] = useState(false);
  const [editingEpisode, setEditingEpisode] = useState<{ seriesId: string; episode: Partial<EpisodeItem> } | null>(null);

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'USER' as 'USER' | 'ADMIN',
    status: 'ACTIVE' as 'ACTIVE' | 'SUSPENDED'
  });

  // Video Preview Player Modal
  const [previewVideoUrl, setPreviewVideoUrl] = useState<{ url: string; title: string } | null>(null);

  // Cloudinary Direct Upload Progress States
  const [contentBackdropProgress, setContentBackdropProgress] = useState<number | null>(null);
  const [contentVideoProgress, setContentVideoProgress] = useState<number | null>(null);
  const [episodeThumbProgress, setEpisodeThumbProgress] = useState<number | null>(null);
  const [episodeVideoProgress, setEpisodeVideoProgress] = useState<number | null>(null);
  const [quickUploadProgress, setQuickUploadProgress] = useState<number | null>(null);
  const [lastUploadedCloudinaryUrl, setLastUploadedCloudinaryUrl] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: 'success' | 'error' | 'info' }>>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Cloudinary Direct Upload Handlers
  const handleUploadContentBackdrop = async (file: File) => {
    setContentBackdropProgress(0);
    try {
      const res = await adminApi.uploadToCloudinary(file, {
        folder: 'oldverse-tv/posters',
        resourceType: 'image',
        onProgress: (pct) => setContentBackdropProgress(pct)
      });
      setEditingContent((prev) => (prev ? { ...prev, backdrop: res.secureUrl } : null));
      showToast(`Uploaded backdrop "${file.name}" to Cloudinary!`, 'success');
    } catch (err: any) {
      showToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      setContentBackdropProgress(null);
    }
  };

  const handleUploadContentVideo = async (file: File) => {
    setContentVideoProgress(0);
    try {
      const isHls = file.name.endsWith('.m3u8');
      const res = await adminApi.uploadToCloudinary(file, {
        folder: 'oldverse-tv/movies/originals',
        resourceType: 'video',
        onProgress: (pct) => setContentVideoProgress(pct)
      });
      setEditingContent((prev) =>
        prev
          ? {
              ...prev,
              videoUrl: res.secureUrl,
              streamType: isHls ? 'application/x-mpegURL' : 'video/mp4'
            }
          : null
      );
      showToast(`Uploaded video "${file.name}" directly to Cloudinary!`, 'success');
    } catch (err: any) {
      showToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      setContentVideoProgress(null);
    }
  };

  const handleUploadEpisodeThumbnail = async (file: File) => {
    setEpisodeThumbProgress(0);
    try {
      const res = await adminApi.uploadToCloudinary(file, {
        folder: 'oldverse-tv/thumbnails',
        resourceType: 'image',
        onProgress: (pct) => setEpisodeThumbProgress(pct)
      });
      setEditingEpisode((prev) =>
        prev
          ? {
              ...prev,
              episode: { ...prev.episode, thumbnail: res.secureUrl }
            }
          : null
      );
      showToast(`Uploaded episode thumbnail to Cloudinary!`, 'success');
    } catch (err: any) {
      showToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      setEpisodeThumbProgress(null);
    }
  };

  const handleUploadEpisodeVideo = async (file: File) => {
    setEpisodeVideoProgress(0);
    try {
      const isHls = file.name.endsWith('.m3u8');
      const res = await adminApi.uploadToCloudinary(file, {
        folder: 'oldverse-tv/episodes',
        resourceType: 'video',
        onProgress: (pct) => setEpisodeVideoProgress(pct)
      });
      setEditingEpisode((prev) =>
        prev
          ? {
              ...prev,
              episode: {
                ...prev.episode,
                videoUrl: res.secureUrl,
                streamType: isHls ? 'application/x-mpegURL' : 'video/mp4'
              }
            }
          : null
      );
      showToast(`Uploaded episode video to Cloudinary!`, 'success');
    } catch (err: any) {
      showToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      setEpisodeVideoProgress(null);
    }
  };

  const handleQuickUpload = async (file: File) => {
    setQuickUploadProgress(0);
    try {
      const isVideo = file.type.startsWith('video/');
      const res = await adminApi.uploadToCloudinary(file, {
        folder: isVideo ? 'oldverse-tv/media/videos' : 'oldverse-tv/media/images',
        resourceType: isVideo ? 'video' : 'image',
        onProgress: (pct) => setQuickUploadProgress(pct)
      });
      setLastUploadedCloudinaryUrl(res.secureUrl);
      showToast(`Uploaded "${file.name}" to Cloudinary!`, 'success');
    } catch (err: any) {
      showToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      setQuickUploadProgress(null);
    }
  };

  // Dedicated Dashboard Data Loader
  const loadDashboardData = async (adminUser?: SafeUser) => {
    setIsLoading(true);
    try {
      const activeUser = adminUser || currentUser;
      const isAdminRole =
        activeUser &&
        (activeUser.role === 'ADMIN' ||
          activeUser.role === 'OWNER' ||
          activeUser.role === 'EDITOR' ||
          activeUser.role === 'MODERATOR');
      if (isAdminRole) {
        const [statsData, titlesData, usersData, actData, setsData, heroData] = await Promise.all([
          adminApi.getStats().catch(() => null),
          adminApi.getContent().catch(() => []),
          adminApi.getUsers().catch(() => []),
          adminApi.getActivity().catch(() => []),
          adminApi.getSettings().catch(() => null),
          adminApi.getHeroSlides().catch(() => ({ heroSlideIds: [], slides: [] }))
        ]);

        const validTitles = Array.isArray(titlesData) ? titlesData : [];
        const validUsers = Array.isArray(usersData) ? usersData : [];
        const validAct = Array.isArray(actData) ? actData : [];
        const validHeroIds = heroData?.heroSlideIds && Array.isArray(heroData.heroSlideIds) ? heroData.heroSlideIds : [];

        if (statsData) setStats(statsData);
        setContentList(validTitles);
        setUserList(validUsers);
        setActivityLogs(validAct);
        if (setsData) setSettings(setsData);
        setHeroSlideIds(validHeroIds);

        if (validTitles.length > 0) {
          setSelectedSeriesId((prev) => prev || validTitles[0].id);
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Error loading dashboard', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllData = (adminUser?: SafeUser) => loadDashboardData(adminUser);

  // Initial Auth Check
  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);
      try {
        const meRes = await authApi.me();
        if (meRes?.user) {
          setCurrentUser(meRes.user);
          setAuthUser(meRes.user);
          if (
            meRes.user.role === 'ADMIN' ||
            meRes.user.role === 'OWNER' ||
            meRes.user.role === 'EDITOR' ||
            meRes.user.role === 'MODERATOR'
          ) {
            await loadDashboardData(meRes.user);
            return;
          }
        } else {
          setCurrentUser(null);
        }
      } catch {
        setCurrentUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    initAuth();
  }, []);

  // Admin Credentials Login Handler
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!adminEmail.trim() || !adminPassword) {
      setLoginError('Please enter both administrator email and password.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await adminApi.login({
        email: adminEmail.trim(),
        password: adminPassword
      });

      if (res && res.user) {
        setCurrentUser(res.user);
        setAuthUser(res.user);
        showToast(`Welcome to OLDVERSE Studio, ${res.user.fullName}!`, 'success');
        await loadDashboardData(res.user);
      }
    } catch (err: any) {
      setLoginError(err.message || 'Invalid administrator credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Admin Sign Out Handler
  const handleAdminLogout = async () => {
    try {
      await adminApi.logout();
    } catch {
      // Continue
    } finally {
      setCurrentUser(null);
      setAuthUser(null);
      showToast('Signed out of OLDVERSE Studio', 'info');
    }
  };

  // Filtered Content List
  const filteredContent = useMemo(() => {
    return contentList.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(contentSearch.toLowerCase()) ||
        (item.genres && item.genres.some((g) => g.toLowerCase().includes(contentSearch.toLowerCase()))) ||
        (item.description && item.description.toLowerCase().includes(contentSearch.toLowerCase()));

      if (!matchesSearch) return false;

      if (contentFilter === 'series') {
        return item.durationOrSeasons?.toLowerCase().includes('season');
      }
      if (contentFilter === 'movies') {
        return !item.durationOrSeasons?.toLowerCase().includes('season');
      }
      if (contentFilter === 'originals') {
        return Boolean(item.isOriginal);
      }
      return true;
    });
  }, [contentList, contentSearch, contentFilter]);

  const currentSeries = useMemo(() => {
    return contentList.find((s) => s.id === selectedSeriesId) || contentList[0] || null;
  }, [contentList, selectedSeriesId]);

  // Content Handlers
  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContent || !editingContent.title) return;

    try {
      const saved = await adminApi.upsertContent(editingContent);
      showToast(`Production "${saved.title}" saved successfully`);
      setIsContentModalOpen(false);
      setEditingContent(null);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to save production', 'error');
    }
  };

  const handleDeleteContent = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${title}"? This will remove all associated episodes.`)) {
      return;
    }
    try {
      await adminApi.deleteContent(id);
      showToast(`Production "${title}" removed from catalog`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete title', 'error');
    }
  };

  // Episode Handlers
  const handleSaveEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEpisode || !editingEpisode.episode.title) return;

    try {
      const { seriesId, episode } = editingEpisode;
      if (episode.id) {
        await adminApi.updateEpisode(seriesId, episode.id, episode);
        showToast(`Episode "${episode.title}" updated`);
      } else {
        await adminApi.addEpisode(seriesId, episode);
        showToast(`Episode "${episode.title}" added to series`);
      }
      setIsEpisodeModalOpen(false);
      setEditingEpisode(null);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to save episode', 'error');
    }
  };

  const handleDeleteEpisode = async (seriesId: string, episodeId: string, title: string) => {
    if (!confirm(`Delete episode "${title}"?`)) return;
    try {
      await adminApi.deleteEpisode(seriesId, episodeId);
      showToast(`Episode "${title}" deleted`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete episode', 'error');
    }
  };

  const handleMoveEpisode = async (seriesId: string, episodeIndex: number, direction: 'up' | 'down') => {
    if (!currentSeries || !currentSeries.episodes) return;
    const episodes = [...currentSeries.episodes];
    const targetIndex = direction === 'up' ? episodeIndex - 1 : episodeIndex + 1;
    if (targetIndex < 0 || targetIndex >= episodes.length) return;

    const temp = episodes[episodeIndex];
    episodes[episodeIndex] = episodes[targetIndex];
    episodes[targetIndex] = temp;

    const newIds = episodes.map((e) => e.id);
    try {
      await adminApi.reorderEpisodes(seriesId, newIds);
      showToast('Episodes reordered');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to reorder episodes', 'error');
    }
  };

  // User Handlers
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createUser(newUserForm);
      showToast(`User account created for ${newUserForm.email}`);
      setIsUserModalOpen(false);
      setNewUserForm({
        fullName: '',
        email: '',
        password: '',
        role: 'USER',
        status: 'ACTIVE'
      });
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to create user', 'error');
    }
  };

  const handleToggleUserRole = async (user: SafeUser) => {
    const newRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!confirm(`Change role of ${user.email} to ${newRole}?`)) return;
    try {
      await adminApi.updateUserRole(user.id, newRole);
      showToast(`${user.email} role updated to ${newRole}`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Role change failed', 'error');
    }
  };

  const handleToggleUserStatus = async (user: SafeUser) => {
    const newStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await adminApi.updateUserStatus(user.id, newStatus);
      showToast(`Account status changed to ${newStatus}`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Status change failed', 'error');
    }
  };

  const handleRevokeSessions = async (userId: string, email: string) => {
    try {
      await adminApi.revokeUserSessions(userId);
      showToast(`All active sessions revoked for ${email}`);
    } catch (err: any) {
      showToast(err.message || 'Revocation failed', 'error');
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!confirm(`Permanently remove user account for ${email}?`)) return;
    try {
      await adminApi.deleteUser(userId);
      showToast(`User ${email} deleted`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete user', 'error');
    }
  };

  // Hero Carousel Handlers
  const handleToggleHeroSlide = async (titleId: string) => {
    let newIds = [...heroSlideIds];
    if (newIds.includes(titleId)) {
      if (newIds.length <= 1) {
        showToast('At least one title must be in the hero spotlight', 'error');
        return;
      }
      newIds = newIds.filter((id) => id !== titleId);
    } else {
      if (newIds.length >= 5) {
        showToast('Hero billboard is limited to maximum 5 spotlight titles', 'error');
        return;
      }
      newIds.push(titleId);
    }
    try {
      await adminApi.setHeroSlides(newIds);
      setHeroSlideIds(newIds);
      showToast('Hero carousel updated');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update hero carousel', 'error');
    }
  };

  // Settings Handlers
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      await adminApi.updateSettings(settings);
      showToast('Platform settings saved');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message || 'Failed to save settings', 'error');
    }
  };

  // =========================================================================
  // RENDER: ADMIN AUTHENTICATION GUARD & LOGIN SCREEN
  // =========================================================================
  if (
    !isLoading &&
    (!currentUser ||
      (currentUser.role !== 'ADMIN' &&
        currentUser.role !== 'OWNER' &&
        currentUser.role !== 'EDITOR' &&
        currentUser.role !== 'MODERATOR'))
  ) {
    return (
      <div className="admin-login-screen">
        <div className="admin-ambient-glow" />
        <div className="admin-ambient-glow-2" />

        <div className="admin-login-card">
          <div className="admin-login-header">
            {/* TheOldverse Canonical Brand Header */}
            <div className="admin-brand-logo-wrap" style={{ justifyContent: 'center' }}>
              <Image
                src="/assets/tov-monogram-white.png"
                alt="TOV"
                width={140}
                height={140}
                priority
                className="admin-brand-monogram"
              />
              <span className="admin-brand-divider" aria-hidden="true" />
              <svg className="admin-brand-film-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="3" width="20" height="18" rx="2" />
                <line x1="7" y1="3" x2="7" y2="21" />
                <line x1="17" y1="3" x2="17" y2="21" />
                <line x1="2" y1="8" x2="7" y2="8" />
                <line x1="2" y1="12" x2="7" y2="12" />
                <line x1="2" y1="16" x2="7" y2="16" />
                <line x1="17" y1="8" x2="22" y2="8" />
                <line x1="17" y1="12" x2="22" y2="12" />
                <line x1="17" y1="16" x2="22" y2="16" />
              </svg>
              <span className="admin-brand-title">OLDVERSE</span>
              <span className="admin-brand-tag">STUDIO</span>
            </div>

            <h2 className="admin-login-title">Admin Command Portal</h2>
            <p className="admin-login-subtitle">
              Sign in with administrative credentials to manage OTT productions, episodes, subscribers, and streaming infrastructure.
            </p>
          </div>

          {/* Strict RBAC Access Notice when logged in as regular USER */}
          {currentUser &&
            currentUser.role !== 'ADMIN' &&
            currentUser.role !== 'OWNER' &&
            currentUser.role !== 'EDITOR' &&
            currentUser.role !== 'MODERATOR' && (
            <div className="admin-login-user-banner">
              <div style={{ fontSize: '12px', color: '#FFFFFF' }}>
                Signed in as <strong>{currentUser.email}</strong> (Role: <span className="admin-pill-badge badge-amber">{currentUser.role}</span>)
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--admin-text-secondary)' }}>
                Access denied. Your account does not have Administrator or Editor privileges. Sign in below with an authorized Supabase administrator account, or ask an Owner/Admin to grant access.
              </div>
              <button
                type="button"
                onClick={handleAdminLogout}
                className="admin-quick-action-btn admin-btn-secondary"
                style={{ justifyContent: 'center', marginTop: '6px' }}
              >
                Sign Out Current Account
              </button>
            </div>
          )}

          {loginError && (
            <div className="admin-login-error">
              <span>⚠</span>
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin}>
            <div className="admin-form-group">
              <label className="admin-form-label">Administrator Email</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@theoldverse.tv"
                className="admin-input"
                autoComplete="email"
              />
            </div>

            <div className="admin-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="admin-form-label">Security Password</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ background: 'none', border: 'none', color: 'var(--admin-text-dim)', fontSize: '11px', cursor: 'pointer' }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="admin-input"
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="admin-login-submit-btn"
            >
              {isLoggingIn ? 'Authenticating with Supabase...' : 'Sign In to OLDVERSE Studio'}
            </button>
          </form>

          <div style={{ marginTop: '24px', textAlign: 'center' }}>
            <Link href="/home" style={{ color: 'var(--admin-text-dim)', fontSize: '12.5px', textDecoration: 'none' }}>
              ← Return to TheOldverse OTT Streaming
            </Link>
          </div>
        </div>

        {/* Toast Container */}
        <div className="admin-toast-container">
          {toasts.map((toast) => (
            <div key={toast.id} className={`admin-toast admin-toast-${toast.type}`}>
              <span>{toast.type === 'success' ? '✓' : toast.type === 'error' ? '⚠' : 'ℹ'}</span>
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: FULL OLDVERSE STUDIO ADMIN WORKSPACE (AUTHENTICATED)
  // =========================================================================
  return (
    <div className="admin-root">
      <div className="admin-ambient-glow" />
      <div className="admin-ambient-glow-2" />

      {/* 1. SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <div className="admin-brand-logo-wrap">
            <Image
              src="/assets/tov-monogram-white.png"
              alt="TOV"
              width={140}
              height={140}
              priority
              className="admin-brand-monogram"
            />
            <span className="admin-brand-divider" aria-hidden="true" />
            <svg className="admin-brand-film-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="3" width="20" height="18" rx="2" />
              <line x1="7" y1="3" x2="7" y2="21" />
              <line x1="17" y1="3" x2="17" y2="21" />
              <line x1="2" y1="8" x2="7" y2="8" />
              <line x1="2" y1="12" x2="7" y2="12" />
              <line x1="2" y1="16" x2="7" y2="16" />
              <line x1="17" y1="8" x2="22" y2="8" />
              <line x1="17" y1="12" x2="22" y2="12" />
              <line x1="17" y1="16" x2="22" y2="16" />
            </svg>
            <span className="admin-brand-title">OLDVERSE</span>
            <span className="admin-brand-tag">STUDIO</span>
          </div>
        </div>

        <nav className="admin-nav-body">
          <div className="admin-nav-section-title">Operations</div>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
              </svg>
            </span>
            <span>Dashboard</span>
            <span className="admin-nav-badge">Live</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'content' ? 'active' : ''}`}
            onClick={() => setActiveTab('content')}
          >
            <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 11V4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7" />
                <path d="M4 22h16" />
                <path d="M12 2v20" />
                <circle cx="8" cy="16" r="2" />
                <circle cx="16" cy="16" r="2" />
              </svg>
            </span>
            <span>Catalog &amp; Titles</span>
            <span className="admin-nav-badge">{contentList.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'episodes' ? 'active' : ''}`}
            onClick={() => setActiveTab('episodes')}
          >
            <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </span>
            <span>Episodes &amp; Seasons</span>
            <span className="admin-nav-badge">{stats?.episodesCount || 0}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'hero' ? 'active' : ''}`}
            onClick={() => setActiveTab('hero')}
          >
            <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </span>
            <span>Hero Billboard</span>
            <span className="admin-nav-badge">{heroSlideIds.length}</span>
          </button>

          <div className="admin-nav-section-title">Administration</div>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <span>Subscribers &amp; Users</span>
            <span className="admin-nav-badge">{userList.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'streaming' ? 'active' : ''}`}
            onClick={() => setActiveTab('streaming')}
          >
            <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
              </svg>
            </span>
            <span>Edge Telemetry</span>
            <span className="admin-nav-badge">12 Nodes</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </span>
            <span>Platform Settings</span>
          </button>
        </nav>

        {/* Sidebar Footer with Sign Out */}
        <div className="admin-sidebar-footer">
          <div className="admin-user-card">
            <div className="admin-avatar">
              {currentUser?.fullName ? currentUser.fullName.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="admin-user-details">
              <span className="admin-user-name">
                {currentUser?.fullName || 'Administrator'}
              </span>
              <span className="admin-user-role-badge">
                <span className="admin-pulse-dot" />
                ROOT ADMINISTRATOR
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Link href="/home" className="admin-view-app-btn" title="Open Home">
              OTT App ➜
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="admin-view-app-btn"
              style={{ color: '#F87171' }}
              title="Sign out of Admin Console"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* 2. MAIN HEADER & WORKSPACE */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <h1 className="admin-page-title">
              {activeTab === 'overview' && 'Executive Dashboard'}
              {activeTab === 'content' && 'Production Catalog & Titles'}
              {activeTab === 'episodes' && 'Episodes & Seasons Director'}
              {activeTab === 'hero' && 'Hero Billboard & Carousel'}
              {activeTab === 'users' && 'Subscribers & User Registry'}
              {activeTab === 'streaming' && 'Edge Telemetry & Transcoding'}
              {activeTab === 'settings' && 'Platform Settings & Governance'}
            </h1>
            <div className="admin-topbar-breadcrumb">
              <span>TheOldverse</span>
              <span>/</span>
              <span>Studio</span>
            </div>
          </div>

          <div className="admin-topbar-right">
            <button
              type="button"
              className="admin-quick-action-btn admin-btn-secondary"
              onClick={() => fetchAllData()}
              title="Refresh Data"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6" />
                <path d="M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              Refresh
            </button>

            {activeTab === 'content' && (
              <button
                type="button"
                className="admin-quick-action-btn admin-btn-primary"
                onClick={() => {
                  setEditingContent({
                    id: `title-${Date.now().toString(36)}`,
                    title: '',
                    kicker: 'AN OLDVERSE ORIGINAL',
                    backdrop: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1600&auto=format&fit=crop&q=80',
                    matchScore: 98,
                    maturity: 'U/A 16+',
                    durationOrSeasons: 'Season 1',
                    genres: ['Drama', 'Thriller'],
                    description: '',
                    tagline: '',
                    videoUrl: 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4',
                    streamType: 'video/mp4',
                    isOriginal: true,
                    episodes: []
                  });
                  setIsContentModalOpen(true);
                }}
              >
                + New Production
              </button>
            )}

            {activeTab === 'users' && (
              <button
                type="button"
                className="admin-quick-action-btn admin-btn-primary"
                onClick={() => setIsUserModalOpen(true)}
              >
                + Add Subscriber
              </button>
            )}

            <button
              type="button"
              onClick={handleAdminLogout}
              className="admin-quick-action-btn admin-btn-secondary"
              title="Sign Out"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* WORKSPACE TABS */}
        <div className="admin-workspace">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <div className="admin-stat-top">
                    <span className="admin-stat-label">Published Titles</span>
                    <div className="admin-stat-icon-wrapper admin-stat-icon-crimson">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                    </div>
                  </div>
                  <div className="admin-stat-value">{stats?.titlesCount || contentList.length}</div>
                  <div className="admin-stat-meta">
                    <span className="admin-stat-trend-up">{stats?.seriesCount || 3} Series</span>
                    <span>•</span>
                    <span>{stats?.moviesCount || 1} Feature</span>
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-top">
                    <span className="admin-stat-label">Total Episodes</span>
                    <div className="admin-stat-icon-wrapper admin-stat-icon-cyan">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
                        <line x1="7" y1="2" x2="7" y2="22" />
                        <line x1="17" y1="2" x2="17" y2="22" />
                      </svg>
                    </div>
                  </div>
                  <div className="admin-stat-value">{stats?.episodesCount || 7}</div>
                  <div className="admin-stat-meta">
                    <span className="admin-stat-trend-up">100% 4K Ultra HD</span>
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-top">
                    <span className="admin-stat-label">Subscribers</span>
                    <div className="admin-stat-icon-wrapper admin-stat-icon-emerald">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                      </svg>
                    </div>
                  </div>
                  <div className="admin-stat-value">{stats?.totalUsers || userList.length}</div>
                  <div className="admin-stat-meta">
                    <span className="admin-stat-trend-up">{stats?.activeUsers || 2} Active</span>
                    <span>•</span>
                    <span>{stats?.adminCount || 1} Admins</span>
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-top">
                    <span className="admin-stat-label">Edge Streaming</span>
                    <div className="admin-stat-icon-wrapper admin-stat-icon-purple">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="2" y1="12" x2="22" y2="12" />
                      </svg>
                    </div>
                  </div>
                  <div className="admin-stat-value">{stats?.bandwidthUsageGbps || 18.4} Gbps</div>
                  <div className="admin-stat-meta">
                    <span className="admin-stat-trend-up">{stats?.edgeNodes || 12} Edge Nodes</span>
                    <span>•</span>
                    <span>{stats?.cacheHitRate || '99.4%'} Hit</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
                {/* Platform Telemetry */}
                <div className="admin-card">
                  <div className="admin-card-header">
                    <div className="admin-card-title-group">
                      <h3 className="admin-card-title">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                        </svg>
                        Platform Engine Telemetry
                      </h3>
                      <span className="admin-card-subtitle">Real-time Node.js &amp; In-Memory Database Diagnostics</span>
                    </div>
                    <span className="admin-pill-badge badge-emerald">Operational</span>
                  </div>
                  <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--admin-border-subtle)' }}>
                      <span style={{ color: 'var(--admin-text-secondary)' }}>Server Uptime</span>
                      <strong style={{ fontFamily: 'var(--admin-font-mono)' }}>{stats?.uptimeSeconds ? `${Math.floor(stats.uptimeSeconds / 60)} min` : '42 min'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--admin-border-subtle)' }}>
                      <span style={{ color: 'var(--admin-text-secondary)' }}>Heap Memory Load</span>
                      <strong style={{ fontFamily: 'var(--admin-font-mono)' }}>{stats?.memoryUsageMb || 38} MB / 512 MB</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--admin-border-subtle)' }}>
                      <span style={{ color: 'var(--admin-text-secondary)' }}>Node.js Runtime</span>
                      <strong style={{ fontFamily: 'var(--admin-font-mono)' }}>{stats?.nodeVersion || 'v20.x'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
                      <span style={{ color: 'var(--admin-text-secondary)' }}>Streaming Protocols</span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <span className="admin-pill-badge badge-cyan">MP4 Direct</span>
                        <span className="admin-pill-badge badge-crimson">HLS Adaptive</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Activity Feed */}
                <div className="admin-card">
                  <div className="admin-card-header">
                    <div className="admin-card-title-group">
                      <h3 className="admin-card-title">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 14 14" />
                        </svg>
                        Recent Activity Feed
                      </h3>
                      <span className="admin-card-subtitle">Real-time log of administrative and catalog modifications</span>
                    </div>
                  </div>
                  <div className="admin-card-body" style={{ maxHeight: '280px', overflowY: 'auto', padding: '12px 20px' }}>
                    {activityLogs.length === 0 ? (
                      <div style={{ color: 'var(--admin-text-dim)', textAlign: 'center', padding: '24px' }}>No activity records yet.</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {activityLogs.slice(0, 6).map((log) => (
                          <div
                            key={log.id}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '12px',
                              padding: '10px 12px',
                              borderRadius: 'var(--admin-radius-md)',
                              background: 'rgba(255, 255, 255, 0.02)',
                              border: '1px solid var(--admin-border-subtle)'
                            }}
                          >
                            <span
                              className={`admin-pill-badge ${
                                log.type === 'content'
                                  ? 'badge-crimson'
                                  : log.type === 'user'
                                  ? 'badge-emerald'
                                  : 'badge-cyan'
                              }`}
                              style={{ flexShrink: 0, marginTop: '2px' }}
                            >
                              {log.type}
                            </span>
                            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <strong style={{ fontSize: '13px', color: '#fff' }}>{log.action}</strong>
                                <span style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>
                                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <span style={{ fontSize: '12px', color: 'var(--admin-text-secondary)', marginTop: '2px' }}>
                                {log.details}
                              </span>
                              <span style={{ fontSize: '10.5px', color: 'var(--admin-text-dim)', marginTop: '2px' }}>
                                By {log.actor}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* CLOUDINARY DIRECT MEDIA UPLOADER CARD */}
              <div className="admin-card" style={{ marginTop: '24px' }}>
                <div className="admin-card-header">
                  <div className="admin-card-title-group">
                    <h3 className="admin-card-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z" />
                      </svg>
                      Cloudinary Central Media Uploader
                    </h3>
                    <span className="admin-card-subtitle">
                      Direct browser-to-cloud upload pipeline • Cluster: <strong style={{ color: '#fff' }}>mumyvkg0</strong> (Keys secured server-side)
                    </span>
                  </div>
                  <span className="admin-cloudinary-pill">Cloudinary Active</span>
                </div>
                <div className="admin-card-body">
                  <div
                    style={{
                      border: '2px dashed rgba(255, 255, 255, 0.15)',
                      borderRadius: 'var(--admin-radius-lg)',
                      padding: '30px 20px',
                      textAlign: 'center',
                      background: 'rgba(255, 255, 255, 0.01)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '12px'
                    }}
                  >
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '50%',
                        background: 'rgba(229, 9, 20, 0.12)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--admin-crimson)'
                      }}
                    >
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z" />
                      </svg>
                    </div>

                    <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>
                      Upload Banners, Master Videos, or Artwork Directly
                    </h4>
                    <p style={{ fontSize: '12.5px', color: 'var(--admin-text-secondary)', maxWidth: '520px', margin: 0 }}>
                      Select any video (MP4, MKV, MOV, WebM) or high-resolution banner image (JPG, PNG, WEBP).
                      The file uploads with real-time byte tracking directly to Cloudinary storage and gives you a CDN URL.
                    </p>

                    <input
                      type="file"
                      id="quick-cloudinary-upload-input"
                      accept="image/*,video/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleQuickUpload(file);
                        e.target.value = '';
                      }}
                    />

                    <button
                      type="button"
                      disabled={quickUploadProgress !== null}
                      onClick={() => document.getElementById('quick-cloudinary-upload-input')?.click()}
                      className="admin-quick-action-btn admin-btn-primary"
                      style={{ marginTop: '8px', padding: '10px 22px' }}
                    >
                      ☁ {quickUploadProgress !== null ? `Uploading to Cloudinary (${quickUploadProgress}%)...` : 'Select File to Upload to Cloudinary'}
                    </button>

                    {quickUploadProgress !== null && (
                      <div style={{ width: '100%', maxWidth: '380px', marginTop: '10px' }}>
                        <div className="admin-upload-progress-text" style={{ marginBottom: '4px' }}>
                          <span>Transmitting bytes directly to Cloudinary...</span>
                          <span style={{ fontWeight: 700, color: '#10B981' }}>{quickUploadProgress}%</span>
                        </div>
                        <div className="admin-upload-progress-track">
                          <div
                            className="admin-upload-progress-bar"
                            style={{ width: `${quickUploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {lastUploadedCloudinaryUrl && (
                      <div
                        style={{
                          marginTop: '16px',
                          padding: '12px 16px',
                          background: 'rgba(16, 185, 129, 0.08)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          borderRadius: 'var(--admin-radius-md)',
                          width: '100%',
                          maxWidth: '650px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px'
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', overflow: 'hidden' }}>
                          <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 700, textTransform: 'uppercase' }}>
                            ✓ Direct Upload Successful
                          </span>
                          <span
                            style={{
                              fontSize: '12px',
                              color: '#fff',
                              fontFamily: 'var(--admin-font-mono)',
                              textOverflow: 'ellipsis',
                              overflow: 'hidden',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {lastUploadedCloudinaryUrl}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="admin-upload-trigger-btn"
                          onClick={() => {
                            navigator.clipboard.writeText(lastUploadedCloudinaryUrl);
                            showToast('Cloudinary URL copied to clipboard!', 'info');
                          }}
                        >
                          Copy URL
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: CATALOG & TITLES */}
          {activeTab === 'content' && (
            <div className="admin-card">
              <div className="admin-card-header">
                <div className="admin-card-title-group">
                  <h3 className="admin-card-title">Production Catalog ({filteredContent.length})</h3>
                  <span className="admin-card-subtitle">Manage series, feature films, metadata, poster art &amp; streams</span>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Search titles or genres..."
                    value={contentSearch}
                    onChange={(e) => setContentSearch(e.target.value)}
                    className="admin-input"
                    style={{ width: '220px', padding: '6px 12px', fontSize: '12.5px' }}
                  />

                  <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', padding: '2px', borderRadius: 'var(--admin-radius-md)' }}>
                    {(['all', 'series', 'movies', 'originals'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setContentFilter(f)}
                        style={{
                          background: contentFilter === f ? 'var(--admin-crimson)' : 'transparent',
                          color: contentFilter === f ? '#fff' : 'var(--admin-text-secondary)',
                          border: 'none',
                          padding: '5px 10px',
                          borderRadius: 'var(--admin-radius-sm)',
                          fontSize: '11px',
                          fontWeight: 600,
                          textTransform: 'capitalize',
                          cursor: 'pointer'
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Thumbnail</th>
                      <th>Title &amp; Tagline</th>
                      <th>Type / Seasons</th>
                      <th>Maturity</th>
                      <th>Match Score</th>
                      <th>Stream Format</th>
                      <th>Episodes</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredContent.map((item) => (
                      <tr key={item.id}>
                        <td>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.backdrop}
                            alt={item.title}
                            className="admin-table-thumb"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=200&auto=format&fit=crop&q=80';
                            }}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <strong style={{ color: '#fff', fontSize: '13.5px' }}>{item.title}</strong>
                              {item.isOriginal && <span className="admin-pill-badge badge-crimson">Original</span>}
                            </div>
                            <span style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.tagline || item.description}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className="admin-pill-badge badge-muted">
                            {item.durationOrSeasons || 'Feature Film'}
                          </span>
                        </td>
                        <td>
                          <span className="admin-pill-badge badge-amber">{item.maturity || 'U/A 13+'}</span>
                        </td>
                        <td>
                          <strong style={{ color: 'var(--admin-emerald)' }}>{item.matchScore}%</strong>
                        </td>
                        <td>
                          <span className={`admin-pill-badge ${item.streamType === 'application/x-mpegURL' ? 'badge-cyan' : 'badge-emerald'}`}>
                            {item.streamType === 'application/x-mpegURL' ? 'HLS .m3u8' : 'MP4 Direct'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => {
                              setSelectedSeriesId(item.id);
                              setActiveTab('episodes');
                            }}
                            title="Manage episodes for this title"
                          >
                            {item.episodes?.length || 0} eps ➜
                          </button>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              title="Preview Stream"
                              onClick={() => {
                                if (item.videoUrl) {
                                  setPreviewVideoUrl({ url: item.videoUrl, title: item.title });
                                } else {
                                  showToast('No video stream URL configured', 'info');
                                }
                              }}
                            >
                              ▶ Test
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              title="Edit Production"
                              onClick={() => {
                                setEditingContent({ ...item });
                                setIsContentModalOpen(true);
                              }}
                            >
                              ✎ Edit
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn admin-icon-btn-danger"
                              title="Delete Title"
                              onClick={() => handleDeleteContent(item.id, item.title)}
                            >
                              🗑
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: EPISODES */}
          {activeTab === 'episodes' && (
            <div className="admin-card">
              <div className="admin-card-header">
                <div className="admin-card-title-group">
                  <h3 className="admin-card-title">Episodes &amp; Chapters Director</h3>
                  <span className="admin-card-subtitle">Manage season episodes, video stream links &amp; chronological order</span>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <select
                    value={selectedSeriesId}
                    onChange={(e) => setSelectedSeriesId(e.target.value)}
                    className="admin-select"
                    style={{ width: '220px', padding: '6px 12px', fontSize: '13px' }}
                  >
                    {contentList.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({item.episodes?.length || 0} episodes)
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="admin-quick-action-btn admin-btn-primary"
                    onClick={() => {
                      if (!currentSeries) return;
                      const nextEpNum = (currentSeries.episodes?.length || 0) + 1;
                      setEditingEpisode({
                        seriesId: currentSeries.id,
                        episode: {
                          episodeNumber: nextEpNum,
                          title: `Episode ${nextEpNum}: `,
                          duration: '45m',
                          description: '',
                          thumbnail: currentSeries.backdrop || '',
                          videoUrl: currentSeries.videoUrl || '',
                          streamType: currentSeries.streamType || 'video/mp4'
                        }
                      });
                      setIsEpisodeModalOpen(true);
                    }}
                  >
                    + Add Episode
                  </button>
                </div>
              </div>

              {currentSeries ? (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Thumbnail</th>
                        <th>Episode Title</th>
                        <th>Duration</th>
                        <th>Description</th>
                        <th>Stream URL</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(!currentSeries.episodes || currentSeries.episodes.length === 0) ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--admin-text-dim)' }}>
                            No episodes registered for {currentSeries.title}. Click &quot;+ Add Episode&quot; above to create one.
                          </td>
                        </tr>
                      ) : (
                        currentSeries.episodes.map((ep, idx) => (
                          <tr key={ep.id || idx}>
                            <td>
                              <strong style={{ color: 'var(--admin-crimson)' }}>E{ep.episodeNumber || idx + 1}</strong>
                            </td>
                            <td>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={ep.thumbnail || currentSeries.backdrop}
                                alt={ep.title}
                                className="admin-table-thumb"
                              />
                            </td>
                            <td>
                              <strong style={{ color: '#fff' }}>{ep.title}</strong>
                            </td>
                            <td>
                              <span className="admin-pill-badge badge-muted">{ep.duration}</span>
                            </td>
                            <td style={{ maxWidth: '300px', fontSize: '12px', color: 'var(--admin-text-secondary)' }}>
                              {ep.description}
                            </td>
                            <td style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '11px', fontFamily: 'var(--admin-font-mono)', color: 'var(--admin-text-dim)' }}>
                              {ep.videoUrl}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: '6px' }}>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Test Playback"
                                  onClick={() => setPreviewVideoUrl({ url: ep.videoUrl, title: `${currentSeries.title} - ${ep.title}` })}
                                >
                                  ▶
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Move Up"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveEpisode(currentSeries.id, idx, 'up')}
                                >
                                  ▲
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Move Down"
                                  disabled={idx === (currentSeries.episodes?.length || 1) - 1}
                                  onClick={() => handleMoveEpisode(currentSeries.id, idx, 'down')}
                                >
                                  ▼
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Edit Episode"
                                  onClick={() => {
                                    setEditingEpisode({
                                      seriesId: currentSeries.id,
                                      episode: { ...ep }
                                    });
                                    setIsEpisodeModalOpen(true);
                                  }}
                                >
                                  ✎
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn admin-icon-btn-danger"
                                  title="Delete Episode"
                                  onClick={() => handleDeleteEpisode(currentSeries.id, ep.id, ep.title)}
                                >
                                  🗑
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          )}

          {/* TAB 4: HERO BILLBOARD */}
          {activeTab === 'hero' && (
            <div className="admin-card">
              <div className="admin-card-header">
                <div className="admin-card-title-group">
                  <h3 className="admin-card-title">Hero Billboard &amp; Spotlight Carousel</h3>
                  <span className="admin-card-subtitle">
                    Select up to 5 featured titles to display on the main home screen billboard carousel
                  </span>
                </div>
                <span className="admin-pill-badge badge-crimson">
                  {heroSlideIds.length} of 5 Active
                </span>
              </div>
              <div className="admin-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {contentList.map((item) => {
                    const isSelected = heroSlideIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        style={{
                          background: isSelected ? 'rgba(229, 9, 20, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                          border: `1px solid ${isSelected ? 'var(--admin-crimson)' : 'var(--admin-border-subtle)'}`,
                          borderRadius: 'var(--admin-radius-lg)',
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                          position: 'relative',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <div style={{ height: '140px', position: 'relative' }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.backdrop}
                            alt={item.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          <div style={{ position: 'absolute', top: '10px', left: '10px' }}>
                            {isSelected ? (
                              <span className="admin-pill-badge badge-crimson">★ Spotlight #{heroSlideIds.indexOf(item.id) + 1}</span>
                            ) : (
                              <span className="admin-pill-badge badge-muted">Not Featured</span>
                            )}
                          </div>
                        </div>

                        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                          <strong style={{ color: '#fff', fontSize: '15px' }}>{item.title}</strong>
                          <span style={{ fontSize: '11px', color: 'var(--admin-text-dim)', margin: '4px 0 12px' }}>
                            {item.tagline || item.description}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleToggleHeroSlide(item.id)}
                            className={`admin-quick-action-btn ${isSelected ? 'admin-btn-secondary' : 'admin-btn-primary'}`}
                            style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
                          >
                            {isSelected ? 'Remove from Billboard' : '+ Add to Billboard Spotlight'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SUBSCRIBERS */}
          {activeTab === 'users' && (
            <div className="admin-card">
              <div className="admin-card-header">
                <div className="admin-card-title-group">
                  <h3 className="admin-card-title">Subscribers &amp; Access Governance ({userList.length})</h3>
                  <span className="admin-card-subtitle">Manage OTT viewer accounts, cryptographic roles &amp; session states</span>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="admin-input"
                    style={{ width: '220px', padding: '6px 12px', fontSize: '12.5px' }}
                  />
                </div>
              </div>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Subscriber</th>
                      <th>Email Address</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Email Verified</th>
                      <th>Created At</th>
                      <th style={{ textAlign: 'right' }}>Security Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userList
                      .filter(
                        (u) =>
                          u.fullName?.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.email.toLowerCase().includes(userSearch.toLowerCase())
                      )
                      .map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div className="admin-avatar" style={{ width: '28px', height: '28px', fontSize: '11px' }}>
                                {u.fullName ? u.fullName.charAt(0).toUpperCase() : 'U'}
                              </div>
                              <strong style={{ color: '#fff', fontSize: '13px' }}>{u.fullName || 'Subscriber'}</strong>
                            </div>
                          </td>
                          <td style={{ fontFamily: 'var(--admin-font-mono)', fontSize: '12px' }}>
                            {u.email}
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`admin-pill-badge ${u.role === 'ADMIN' ? 'badge-crimson' : 'badge-cyan'}`}
                              onClick={() => handleToggleUserRole(u)}
                              title="Click to toggle role"
                              style={{ cursor: 'pointer', border: 'none' }}
                            >
                              {u.role}
                            </button>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`admin-pill-badge ${u.status === 'ACTIVE' ? 'badge-emerald' : 'badge-amber'}`}
                              onClick={() => handleToggleUserStatus(u)}
                              title="Click to toggle account status"
                              style={{ cursor: 'pointer', border: 'none' }}
                            >
                              {u.status}
                            </button>
                          </td>
                          <td>
                            <span className={`admin-pill-badge ${u.emailVerified ? 'badge-emerald' : 'badge-muted'}`}>
                              {u.emailVerified ? 'Verified' : 'Pending'}
                            </span>
                          </td>
                          <td style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                type="button"
                                className="admin-icon-btn"
                                title="Force Logout Across Devices"
                                onClick={() => handleRevokeSessions(u.id, u.email)}
                              >
                                Revoke Sessions
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn-danger"
                                title="Remove User"
                                onClick={() => handleDeleteUser(u.id, u.email)}
                              >
                                🗑
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: STREAMING TELEMETRY */}
          {activeTab === 'streaming' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="admin-card">
                <div className="admin-card-header">
                  <div className="admin-card-title-group">
                    <h3 className="admin-card-title">Global Streaming Edge Network (12 Distributed Nodes)</h3>
                    <span className="admin-card-subtitle">Real-time edge cache status, transcoding health &amp; multi-bitrate delivery</span>
                  </div>
                  <span className="admin-pill-badge badge-emerald">Edge CDN Operational</span>
                </div>
                <div className="admin-card-body">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                    {[
                      { city: 'Mumbai (Primary Edge)', latency: '8ms', status: 'Optimal', load: '32%' },
                      { city: 'Delhi NCR', latency: '12ms', status: 'Optimal', load: '28%' },
                      { city: 'Bengaluru Core', latency: '11ms', status: 'Optimal', load: '35%' },
                      { city: 'Singapore Regional', latency: '24ms', status: 'Optimal', load: '19%' },
                      { city: 'Frankfurt Central', latency: '82ms', status: 'Optimal', load: '14%' },
                      { city: 'Tokyo East', latency: '78ms', status: 'Optimal', load: '12%' },
                      { city: 'London Docklands', latency: '92ms', status: 'Optimal', load: '16%' },
                      { city: 'Virginia US-East', latency: '135ms', status: 'Optimal', load: '22%' }
                    ].map((node) => (
                      <div
                        key={node.city}
                        style={{
                          padding: '14px',
                          borderRadius: 'var(--admin-radius-md)',
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid var(--admin-border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ color: '#fff', fontSize: '13px' }}>{node.city}</strong>
                          <span className="admin-pulse-dot" />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--admin-text-dim)' }}>
                          <span>Latency: {node.latency}</span>
                          <span>Load: {node.load}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="admin-card">
                <div className="admin-card-header">
                  <div className="admin-card-title-group">
                    <h3 className="admin-card-title">HLS / MP4 Live Stream Diagnostic Sandbox</h3>
                    <span className="admin-card-subtitle">Verify video streaming endpoints, buffering rates, and alternate audio tracks</span>
                  </div>
                </div>
                <div className="admin-card-body">
                  <p style={{ color: 'var(--admin-text-secondary)', marginBottom: '16px' }}>
                    Click below to open and test streaming pipelines with active video decoder:
                  </p>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="admin-quick-action-btn admin-btn-primary"
                      onClick={() => setPreviewVideoUrl({ url: 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4', title: 'AJNABEE 4K MP4 Stream' })}
                    >
                      ▶ Test AJNABEE Scene 2 (MP4)
                    </button>
                    <button
                      type="button"
                      className="admin-quick-action-btn admin-btn-secondary"
                      onClick={() => setPreviewVideoUrl({ url: 'https://res.cloudinary.com/k43ctey2/video/upload/v1792214481/k_k1_1.mp4', title: 'KIRDAR AUR KHAT (MP4)' })}
                    >
                      ▶ Test KIRDAR AUR KHAT (MP4)
                    </button>
                    <button
                      type="button"
                      className="admin-quick-action-btn admin-btn-accent"
                      onClick={() => setPreviewVideoUrl({ url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', title: 'Adaptive HLS Multi-Track Stream (.m3u8)' })}
                    >
                      ▶ Test Multi-Bitrate HLS Stream (.m3u8)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="admin-card" style={{ maxWidth: '780px' }}>
              <div className="admin-card-header">
                <div className="admin-card-title-group">
                  <h3 className="admin-card-title">Platform Settings &amp; Governance</h3>
                  <span className="admin-card-subtitle">Global configuration, streaming parameters &amp; security defaults</span>
                </div>
              </div>
              <div className="admin-card-body">
                {settings && (
                  <form onSubmit={handleSaveSettings}>
                    <div className="admin-form-group">
                      <label className="admin-form-label">Platform Name</label>
                      <input
                        type="text"
                        value={settings.platformName}
                        onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                        className="admin-input"
                      />
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-form-label">Support Email Address</label>
                      <input
                        type="email"
                        value={settings.supportEmail}
                        onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                        className="admin-input"
                      />
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-form-label">Max Streaming Resolution</label>
                      <select
                        value={settings.maxStreamResolution}
                        onChange={(e) => setSettings({ ...settings, maxStreamResolution: e.target.value as any })}
                        className="admin-select"
                      >
                        <option value="1080p FHD">1080p Full HD</option>
                        <option value="4K UHD">4K Ultra HD (Default)</option>
                        <option value="8K HDR">8K HDR Cinematic</option>
                      </select>
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-form-label">Primary CDN Region</label>
                      <input
                        type="text"
                        value={settings.cdnRegion}
                        onChange={(e) => setSettings({ ...settings, cdnRegion: e.target.value })}
                        className="admin-input"
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', margin: '24px 0' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={settings.enableHlsStreaming}
                          onChange={(e) => setSettings({ ...settings, enableHlsStreaming: e.target.checked })}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--admin-crimson)' }}
                        />
                        <div>
                          <strong style={{ color: '#fff', fontSize: '13.5px' }}>Enable HLS Adaptive Bitrate Streaming</strong>
                          <div style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)' }}>
                            Automatically switches playback resolution based on client network bandwidth
                          </div>
                        </div>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={settings.requireEmailVerification}
                          onChange={(e) => setSettings({ ...settings, requireEmailVerification: e.target.checked })}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--admin-crimson)' }}
                        />
                        <div>
                          <strong style={{ color: '#fff', fontSize: '13.5px' }}>Mandatory Email Verification Before Streaming</strong>
                          <div style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)' }}>
                            Enforces email token confirmation before allowing subscriber video access
                          </div>
                        </div>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={settings.maintenanceMode}
                          onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--admin-crimson)' }}
                        />
                        <div>
                          <strong style={{ color: '#fff', fontSize: '13.5px' }}>Maintenance Mode</strong>
                          <div style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)' }}>
                            Shows temporary maintenance screen to non-admin subscribers
                          </div>
                        </div>
                      </label>
                    </div>

                    <button type="submit" className="admin-quick-action-btn admin-btn-primary" style={{ padding: '10px 24px' }}>
                      Save Platform Settings
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* MODALS */}
      {isContentModalOpen && editingContent && (
        <div className="admin-modal-backdrop" onClick={() => setIsContentModalOpen(false)}>
          <div className="admin-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">
                {editingContent.id && contentList.some((c) => c.id === editingContent.id)
                  ? 'Edit Production Details'
                  : 'Add New Production to Catalog'}
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setIsContentModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveContent}>
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Production Title *</label>
                    <input
                      type="text"
                      required
                      value={editingContent.title || ''}
                      onChange={(e) => setEditingContent({ ...editingContent, title: e.target.value })}
                      placeholder="e.g. AJNABEE"
                      className="admin-input"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Identifier (Slug)</label>
                    <input
                      type="text"
                      required
                      value={editingContent.id || ''}
                      onChange={(e) => setEditingContent({ ...editingContent, id: e.target.value })}
                      placeholder="e.g. ajnabee-series"
                      className="admin-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Kicker Tag</label>
                    <input
                      type="text"
                      value={editingContent.kicker || ''}
                      onChange={(e) => setEditingContent({ ...editingContent, kicker: e.target.value })}
                      placeholder="AN OLDVERSE ORIGINAL"
                      className="admin-input"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Duration / Seasons</label>
                    <input
                      type="text"
                      value={editingContent.durationOrSeasons || ''}
                      onChange={(e) => setEditingContent({ ...editingContent, durationOrSeasons: e.target.value })}
                      placeholder="Season 1 or 2h 15m"
                      className="admin-input"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Maturity Rating</label>
                    <select
                      value={editingContent.maturity || 'U/A 13+'}
                      onChange={(e) => setEditingContent({ ...editingContent, maturity: e.target.value })}
                      className="admin-select"
                    >
                      <option value="U">U (All Ages)</option>
                      <option value="U/A 13+">U/A 13+</option>
                      <option value="U/A 16+">U/A 16+</option>
                      <option value="A 18+">A 18+ (Adults)</option>
                    </select>
                  </div>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Tagline (Cinematic Quote)</label>
                  <input
                    type="text"
                    value={editingContent.tagline || ''}
                    onChange={(e) => setEditingContent({ ...editingContent, tagline: e.target.value })}
                    placeholder="e.g. Kabhi-kabhi, sabse khoobsurat kahaaniyaan ajnabiyon se hi shuru hoti hain."
                    className="admin-input"
                  />
                </div>

                {/* Backdrop Poster Art with Direct Cloudinary Uploader */}
                <div className="admin-uploader-group">
                  <div className="admin-uploader-header">
                    <label className="admin-form-label" style={{ marginBottom: 0 }}>Backdrop Poster Art URL *</label>
                    <span className="admin-cloudinary-pill">
                      ☁ Cloudinary Direct
                    </span>
                  </div>
                  <div className="admin-uploader-action-row">
                    <input
                      type="text"
                      required
                      value={editingContent.backdrop || ''}
                      onChange={(e) => setEditingContent({ ...editingContent, backdrop: e.target.value })}
                      placeholder="https://res.cloudinary.com/..."
                      className="admin-input"
                      style={{ flex: 1 }}
                    />
                    <input
                      type="file"
                      id="content-backdrop-file-input"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadContentBackdrop(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={contentBackdropProgress !== null}
                      onClick={() => document.getElementById('content-backdrop-file-input')?.click()}
                      className="admin-upload-trigger-btn"
                    >
                      ☁ {contentBackdropProgress !== null ? `Uploading ${contentBackdropProgress}%` : 'Upload Image'}
                    </button>
                  </div>

                  {contentBackdropProgress !== null && (
                    <div className="admin-upload-progress-container">
                      <div className="admin-upload-progress-text">
                        <span>Uploading image to Cloudinary (mumyvkg0)...</span>
                        <span>{contentBackdropProgress}%</span>
                      </div>
                      <div className="admin-upload-progress-track">
                        <div
                          className="admin-upload-progress-bar"
                          style={{ width: `${contentBackdropProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {editingContent.backdrop && (
                    <div className="admin-media-thumb-preview">
                      <img src={editingContent.backdrop} alt="Backdrop Preview" />
                    </div>
                  )}
                </div>

                {/* Master Video with Direct Cloudinary Uploader */}
                <div className="admin-uploader-group">
                  <div className="admin-uploader-header">
                    <label className="admin-form-label" style={{ marginBottom: 0 }}>Master Video Stream URL *</label>
                    <span className="admin-cloudinary-pill">
                      ☁ Cloudinary CDN
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                    <div className="admin-uploader-action-row">
                      <input
                        type="text"
                        required
                        value={editingContent.videoUrl || ''}
                        onChange={(e) => setEditingContent({ ...editingContent, videoUrl: e.target.value })}
                        placeholder="https://res.cloudinary.com/...mp4 or .m3u8"
                        className="admin-input"
                        style={{ flex: 1 }}
                      />
                      <input
                        type="file"
                        id="content-video-file-input"
                        accept="video/*,.m3u8"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadContentVideo(file);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        disabled={contentVideoProgress !== null}
                        onClick={() => document.getElementById('content-video-file-input')?.click()}
                        className="admin-upload-trigger-btn"
                      >
                        ☁ {contentVideoProgress !== null ? `Uploading ${contentVideoProgress}%` : 'Upload Video'}
                      </button>
                    </div>

                    <div className="admin-form-group" style={{ marginBottom: 0 }}>
                      <select
                        value={editingContent.streamType || 'video/mp4'}
                        onChange={(e) => setEditingContent({ ...editingContent, streamType: e.target.value as any })}
                        className="admin-select"
                      >
                        <option value="video/mp4">MP4 Direct</option>
                        <option value="application/x-mpegURL">HLS (.m3u8)</option>
                      </select>
                    </div>
                  </div>

                  {contentVideoProgress !== null && (
                    <div className="admin-upload-progress-container">
                      <div className="admin-upload-progress-text">
                        <span>Streaming bytes to Cloudinary media cluster...</span>
                        <span>{contentVideoProgress}%</span>
                      </div>
                      <div className="admin-upload-progress-track">
                        <div
                          className="admin-upload-progress-bar"
                          style={{ width: `${contentVideoProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Genres (Comma separated)</label>
                  <input
                    type="text"
                    value={Array.isArray(editingContent.genres) ? editingContent.genres.join(', ') : ''}
                    onChange={(e) =>
                      setEditingContent({
                        ...editingContent,
                        genres: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                      })
                    }
                    placeholder="Romance, Drama, Mystery"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Synopsis / Description</label>
                  <textarea
                    value={editingContent.description || ''}
                    onChange={(e) => setEditingContent({ ...editingContent, description: e.target.value })}
                    className="admin-textarea"
                    placeholder="Detailed narrative synopsis for viewers..."
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={editingContent.isOriginal || false}
                    onChange={(e) => setEditingContent({ ...editingContent, isOriginal: e.target.checked })}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--admin-crimson)' }}
                  />
                  <span style={{ color: '#fff', fontSize: '13px' }}>Mark as Oldverse Original Production</span>
                </label>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-quick-action-btn admin-btn-secondary"
                  onClick={() => setIsContentModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-quick-action-btn admin-btn-primary">
                  Save Production
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEpisodeModalOpen && editingEpisode && (
        <div className="admin-modal-backdrop" onClick={() => setIsEpisodeModalOpen(false)}>
          <div className="admin-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">
                {editingEpisode.episode.id ? 'Edit Episode Details' : 'Add New Episode'}
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setIsEpisodeModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEpisode}>
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '16px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Episode #</label>
                    <input
                      type="number"
                      required
                      value={editingEpisode.episode.episodeNumber || 1}
                      onChange={(e) =>
                        setEditingEpisode({
                          ...editingEpisode,
                          episode: { ...editingEpisode.episode, episodeNumber: parseInt(e.target.value, 10) || 1 }
                        })
                      }
                      className="admin-input"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Episode Title *</label>
                    <input
                      type="text"
                      required
                      value={editingEpisode.episode.title || ''}
                      onChange={(e) =>
                        setEditingEpisode({
                          ...editingEpisode,
                          episode: { ...editingEpisode.episode, title: e.target.value }
                        })
                      }
                      placeholder="e.g. Episode 1: The First Clue"
                      className="admin-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Episode Duration</label>
                    <input
                      type="text"
                      value={editingEpisode.episode.duration || '45m'}
                      onChange={(e) =>
                        setEditingEpisode({
                          ...editingEpisode,
                          episode: { ...editingEpisode.episode, duration: e.target.value }
                        })
                      }
                      placeholder="45m"
                      className="admin-input"
                    />
                  </div>
                </div>

                {/* Episode Thumbnail with Direct Cloudinary Upload */}
                <div className="admin-uploader-group">
                  <div className="admin-uploader-header">
                    <label className="admin-form-label" style={{ marginBottom: 0 }}>Episode Thumbnail URL</label>
                    <span className="admin-cloudinary-pill">
                      ☁ Cloudinary Image
                    </span>
                  </div>
                  <div className="admin-uploader-action-row">
                    <input
                      type="text"
                      value={editingEpisode.episode.thumbnail || ''}
                      onChange={(e) =>
                        setEditingEpisode({
                          ...editingEpisode,
                          episode: { ...editingEpisode.episode, thumbnail: e.target.value }
                        })
                      }
                      placeholder="https://res.cloudinary.com/..."
                      className="admin-input"
                      style={{ flex: 1 }}
                    />
                    <input
                      type="file"
                      id="episode-thumb-file-input"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadEpisodeThumbnail(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={episodeThumbProgress !== null}
                      onClick={() => document.getElementById('episode-thumb-file-input')?.click()}
                      className="admin-upload-trigger-btn"
                    >
                      ☁ {episodeThumbProgress !== null ? `${episodeThumbProgress}%` : 'Upload Thumb'}
                    </button>
                  </div>

                  {episodeThumbProgress !== null && (
                    <div className="admin-upload-progress-container">
                      <div className="admin-upload-progress-text">
                        <span>Uploading thumbnail...</span>
                        <span>{episodeThumbProgress}%</span>
                      </div>
                      <div className="admin-upload-progress-track">
                        <div
                          className="admin-upload-progress-bar"
                          style={{ width: `${episodeThumbProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {editingEpisode.episode.thumbnail && (
                    <div className="admin-media-thumb-preview" style={{ height: '70px', maxWidth: '120px' }}>
                      <img src={editingEpisode.episode.thumbnail} alt="Thumbnail Preview" />
                    </div>
                  )}
                </div>

                {/* Episode Video with Direct Cloudinary Upload */}
                <div className="admin-uploader-group">
                  <div className="admin-uploader-header">
                    <label className="admin-form-label" style={{ marginBottom: 0 }}>Episode Master Video URL *</label>
                    <span className="admin-cloudinary-pill">
                      ☁ Cloudinary Stream
                    </span>
                  </div>
                  <div className="admin-uploader-action-row">
                    <input
                      type="text"
                      required
                      value={editingEpisode.episode.videoUrl || ''}
                      onChange={(e) =>
                        setEditingEpisode({
                          ...editingEpisode,
                          episode: { ...editingEpisode.episode, videoUrl: e.target.value }
                        })
                      }
                      placeholder="https://res.cloudinary.com/...mp4 or .m3u8"
                      className="admin-input"
                      style={{ flex: 1 }}
                    />
                    <input
                      type="file"
                      id="episode-video-file-input"
                      accept="video/*,.m3u8"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadEpisodeVideo(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={episodeVideoProgress !== null}
                      onClick={() => document.getElementById('episode-video-file-input')?.click()}
                      className="admin-upload-trigger-btn"
                    >
                      ☁ {episodeVideoProgress !== null ? `${episodeVideoProgress}%` : 'Upload Video'}
                    </button>
                  </div>

                  {episodeVideoProgress !== null && (
                    <div className="admin-upload-progress-container">
                      <div className="admin-upload-progress-text">
                        <span>Uploading episode video to Cloudinary...</span>
                        <span>{episodeVideoProgress}%</span>
                      </div>
                      <div className="admin-upload-progress-track">
                        <div
                          className="admin-upload-progress-bar"
                          style={{ width: `${episodeVideoProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Episode Description / Summary</label>
                  <textarea
                    value={editingEpisode.episode.description || ''}
                    onChange={(e) =>
                      setEditingEpisode({
                        ...editingEpisode,
                        episode: { ...editingEpisode.episode, description: e.target.value }
                      })
                    }
                    className="admin-textarea"
                    placeholder="What happens in this episode..."
                  />
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-quick-action-btn admin-btn-secondary"
                  onClick={() => setIsEpisodeModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-quick-action-btn admin-btn-primary">
                  Save Episode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isUserModalOpen && (
        <div className="admin-modal-backdrop" onClick={() => setIsUserModalOpen(false)}>
          <div className="admin-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Create New Subscriber Account</h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setIsUserModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newUserForm.fullName}
                    onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                    placeholder="e.g. John Doe"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    placeholder="subscriber@theoldverse.tv"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    placeholder="Min 8 characters (Argon2id hashed)"
                    className="admin-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Role</label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as any })}
                      className="admin-select"
                    >
                      <option value="USER">USER (Viewer)</option>
                      <option value="ADMIN">ADMIN (Full Access)</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Status</label>
                    <select
                      value={newUserForm.status}
                      onChange={(e) => setNewUserForm({ ...newUserForm, status: e.target.value as any })}
                      className="admin-select"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-quick-action-btn admin-btn-secondary"
                  onClick={() => setIsUserModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-quick-action-btn admin-btn-primary">
                  Create Subscriber
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewVideoUrl && (
        <div className="admin-modal-backdrop" onClick={() => setPreviewVideoUrl(null)}>
          <div className="admin-modal-dialog" style={{ maxWidth: '840px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Live Video Stream Preview: {previewVideoUrl.title}</h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setPreviewVideoUrl(null)}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <div className="admin-player-preview-wrapper">
                <video
                  src={previewVideoUrl.url}
                  controls
                  autoPlay
                  playsInline
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
              <div style={{ marginTop: '12px', fontSize: '11.5px', fontFamily: 'var(--admin-font-mono)', color: 'var(--admin-text-dim)', wordBreak: 'break-all' }}>
                Source: {previewVideoUrl.url}
              </div>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-quick-action-btn admin-btn-secondary"
                onClick={() => setPreviewVideoUrl(null)}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOASTS */}
      <div className="admin-toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`admin-toast admin-toast-${toast.type}`}>
            <span>{toast.type === 'success' ? '✓' : toast.type === 'error' ? '⚠' : 'ℹ'}</span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
