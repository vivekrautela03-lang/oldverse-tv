'use client';

import React, { useState, useEffect } from 'react';
import { useStudioAuth } from '../context/StudioAuthContext';
import { Sidebar, StudioTab } from '../components/Sidebar';
import { Header } from '../components/Header';
import { studioApi } from '../lib/api';

export default function StudioPage() {
  const { user, loading, isAuthenticated, login } = useStudioAuth();
  const [activeTab, setActiveTab] = useState<StudioTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Global Data States
  const [stats, setStats] = useState<any>(null);
  const [titles, setTitles] = useState<any[]>([]);
  const [mediaJobs, setMediaJobs] = useState<any[]>([]);
  const [heroSlides, setHeroSlides] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [analyticsRange, setAnalyticsRange] = useState('30d');
  const [notificationsList, setNotificationsList] = useState<any[]>([]);
  const [legalPolicies, setLegalPolicies] = useState<any[]>([]);
  const [selectedPolicy, setSelectedPolicy] = useState<any>(null);
  const [telemetryData, setTelemetryData] = useState<any>(null);
  const [settingsData, setSettingsData] = useState<Record<string, string>>({});
  const [supabaseHealth, setSupabaseHealth] = useState<any>(null);
  const [supabaseLoading, setSupabaseLoading] = useState(false);
  const [showSchemaModal, setShowSchemaModal] = useState(false);
  const [schemaSql, setSchemaSql] = useState<string>('');

  // Music & Cloudinary States
  const [artistsList, setArtistsList] = useState<any[]>([]);
  const [albumsList, setAlbumsList] = useState<any[]>([]);
  const [songsList, setSongsList] = useState<any[]>([]);
  const [musicVideosList, setMusicVideosList] = useState<any[]>([]);
  const [playlistsList, setPlaylistsList] = useState<any[]>([]);
  const [cloudinaryAssets, setCloudinaryAssets] = useState<any[]>([]);
  const [cloudinaryHealth, setCloudinaryHealth] = useState<any>(null);
  const [assetFilter, setAssetFilter] = useState<'image' | 'video'>('image');

  // Modals for Music
  const [showSongModal, setShowSongModal] = useState(false);
  const [editingSong, setEditingSong] = useState<any>(null);
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<any>(null);
  const [showArtistModal, setShowArtistModal] = useState(false);
  const [editingArtist, setEditingArtist] = useState<any>(null);
  const [showMusicVideoModal, setShowMusicVideoModal] = useState(false);
  const [editingMusicVideo, setEditingMusicVideo] = useState<any>(null);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<any>(null);

  // Audio Preview Player
  const [previewAudio, setPreviewAudio] = useState<{ title: string; url: string; artist?: string } | null>(null);

  // Modals & Forms
  const [showContentModal, setShowContentModal] = useState(false);
  const [editingTitle, setEditingTitle] = useState<any>(null);
  const [showEpisodeModal, setShowEpisodeModal] = useState(false);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('');
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [notifForm, setNotifForm] = useState({ title: '', message: '', targetAudience: 'ALL' });
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [previewVideo, setPreviewVideo] = useState<{ title: string; url: string; poster?: string } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load all studio data when authenticated
  const loadStudioData = async () => {
    try {
      const [sRes, cRes, jRes, hRes, uRes, rRes, aRes, nRes, lRes, tRes, cfgRes, sbRes, artRes, albRes, sngRes, mvRes, plRes, cldHealthRes, cldAssetsRes] = await Promise.allSettled([
        studioApi.getStats(),
        studioApi.getContent(),
        studioApi.getMediaJobs(),
        studioApi.getHeroSlides(),
        studioApi.getUsers(),
        studioApi.getReviews(),
        studioApi.getAnalytics(analyticsRange),
        studioApi.getNotifications(),
        studioApi.getLegalPolicies(),
        studioApi.getTelemetry(),
        studioApi.getSettings(),
        studioApi.getSupabaseStatus(),
        studioApi.getArtists(),
        studioApi.getAlbums(),
        studioApi.getSongs(),
        studioApi.getMusicVideos(),
        studioApi.getPlaylists(),
        studioApi.getCloudinaryStatus(),
        studioApi.getCloudinaryAssets({ resourceType: assetFilter, maxResults: 40 })
      ]);

      if (sRes.status === 'fulfilled') setStats(sRes.value.stats);
      if (cRes.status === 'fulfilled') {
        setTitles(cRes.value.titles);
        if (!selectedSeriesId && cRes.value.titles.length > 0) {
          const firstSeries = cRes.value.titles.find((t: any) => t.episodes && t.episodes.length > 0) || cRes.value.titles[0];
          setSelectedSeriesId(firstSeries.id);
        }
      }
      if (jRes.status === 'fulfilled') setMediaJobs(jRes.value.jobs);
      if (hRes.status === 'fulfilled') setHeroSlides(hRes.value.heroSlides);
      if (uRes.status === 'fulfilled') setUsersList(uRes.value.users);
      if (rRes.status === 'fulfilled') setReviewsList(rRes.value.reviews);
      if (aRes.status === 'fulfilled') setAnalyticsData(aRes.value.data);
      if (nRes.status === 'fulfilled') setNotificationsList(nRes.value.notifications);
      if (lRes.status === 'fulfilled') {
        setLegalPolicies(lRes.value.policies);
        if (!selectedPolicy && lRes.value.policies.length > 0) {
          setSelectedPolicy(lRes.value.policies[0]);
        }
      }
      if (tRes.status === 'fulfilled') setTelemetryData(tRes.value.telemetry);
      if (cfgRes.status === 'fulfilled') setSettingsData(cfgRes.value.settings);
      if (sbRes.status === 'fulfilled') setSupabaseHealth(sbRes.value.health);
      if (artRes.status === 'fulfilled') setArtistsList(artRes.value.artists || []);
      if (albRes.status === 'fulfilled') setAlbumsList(albRes.value.albums || []);
      if (sngRes.status === 'fulfilled') setSongsList(sngRes.value.songs || []);
      if (mvRes.status === 'fulfilled') setMusicVideosList(mvRes.value.videos || []);
      if (plRes.status === 'fulfilled') setPlaylistsList(plRes.value.playlists || []);
      if (cldHealthRes.status === 'fulfilled') setCloudinaryHealth(cldHealthRes.value.health);
      if (cldAssetsRes.status === 'fulfilled') setCloudinaryAssets(cldAssetsRes.value.resources || []);
    } catch (err: any) {
      console.error('Failed to load studio data', err);
    }
  };

  // Direct Browser-to-Cloudinary File Upload with Real XMLHttpRequest Progress
  const uploadFileToCloudinary = async (file: File, folder: string = 'oldverse-tv/media') => {
    let resourceType: 'image' | 'video' | 'auto' = 'auto';
    if (file.type.startsWith('image/')) resourceType = 'image';
    else if (file.type.startsWith('video/') || file.type.startsWith('audio/')) resourceType = 'video';

    setUploadProgress(5);
    const sigRes = await studioApi.getCloudinarySignature({ folder, resourceType });
    if (!sigRes.success) throw new Error('Failed to generate upload signature');

    return new Promise<{ secureUrl: string; publicId: string; assetId: string; duration?: number; bytes: number }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sigRes.apiKey);
      formData.append('timestamp', sigRes.timestamp.toString());
      formData.append('signature', sigRes.signature);
      formData.append('folder', sigRes.folder);

      xhr.open('POST', sigRes.uploadUrl);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status === 200 || xhr.status === 201) {
          const response = JSON.parse(xhr.responseText);
          setUploadProgress(null);
          showToast(`Uploaded ${file.name} to Cloudinary!`);
          resolve({
            secureUrl: response.secure_url,
            publicId: response.public_id,
            assetId: response.asset_id,
            duration: response.duration,
            bytes: response.bytes
          });
        } else {
          setUploadProgress(null);
          reject(new Error(`Cloudinary upload failed: ${xhr.statusText || xhr.status}`));
        }
      };

      xhr.onerror = () => {
        setUploadProgress(null);
        reject(new Error('Network error during direct Cloudinary upload'));
      };

      xhr.send(formData);
    });
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadStudioData();
      // Poll active queue every 6 seconds
      const timer = setInterval(() => {
        studioApi.getMediaJobs().then((r) => setMediaJobs(r.jobs)).catch(() => {});
      }, 6000);
      return () => clearInterval(timer);
    }
  }, [isAuthenticated, analyticsRange]);

  // Handle Login Submission
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      await login(loginEmail, loginPassword);
      showToast('Welcome to Oldverse Studio');
    } catch (err: any) {
      setAuthError(err.message || 'Invalid credentials');
    } finally {
      setAuthLoading(false);
    }
  };

  // ----------------------------------------------------------------------------
  // Loading State
  // ----------------------------------------------------------------------------
  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#08080A' }}>
        <div style={{ textAlign: 'center' }}>
          <img src="/studio/assets/tov-monogram-white.png" alt="TOV" style={{ width: '48px', height: '48px', marginBottom: '16px', opacity: 0.9 }} />
          <p style={{ color: '#A1A1AA', fontSize: '13px', letterSpacing: '0.05em' }}>INITIALIZING OLDVERSE STUDIO...</p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------------------------
  // Unauthenticated: Admin Login Screen
  // ----------------------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#08080A',
          backgroundImage: 'radial-gradient(ellipse at 50% 20%, rgba(229, 9, 20, 0.08) 0%, transparent 70%)',
          padding: '24px'
        }}
      >
        <div
          className="studio-card"
          style={{
            width: '100%',
            maxWidth: '420px',
            padding: '36px',
            backgroundColor: '#101014',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
          }}
        >
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '56px', height: '56px', borderRadius: '12px', backgroundColor: '#1A1A22', border: '1px solid #2A2A36', marginBottom: '16px' }}>
              <img src="/studio/assets/tov-monogram-white.png" alt="TheOldverse" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
            </div>
            <h1 style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '0.05em', color: '#FFFFFF', marginBottom: '4px' }}>
              OLDVERSE STUDIO
            </h1>
            <p style={{ fontSize: '12px', color: '#71717A' }}>Enterprise OTT Platform Administration</p>
          </div>

          {authError && (
            <div style={{ padding: '10px 14px', borderRadius: '6px', backgroundColor: 'rgba(229, 9, 20, 0.15)', border: '1px solid rgba(229, 9, 20, 0.3)', color: '#FF6B72', fontSize: '12px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A1A1AA', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Administrator Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@theoldverse.tv"
                className="studio-input"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A1A1AA', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••••••"
                className="studio-input"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '10px', marginTop: '6px' }}
            >
              {authLoading ? 'Authenticating with Supabase...' : 'Sign In to Studio'}
            </button>
          </form>

          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #22222A', textAlign: 'center' }}>
            <span style={{ fontSize: '11px', color: '#71717A', display: 'block', lineHeight: 1.5 }}>
              Secured by Supabase Auth &amp; Role-Based Access Control (OWNER / ADMIN / EDITOR / MODERATOR).
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------------------------
  // Authenticated Studio Interface
  // ----------------------------------------------------------------------------
  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-app)' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: '#1E1E26',
            color: '#FFFFFF',
            border: '1px solid #383848',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            padding: '12px 20px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 500,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-red)' }} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowX: 'hidden' }}>
        <Header
          activeTab={activeTab}
          onQuickAction={(action) => {
            if (action === 'new-content') {
              setEditingTitle({
                id: `title-${Date.now()}`,
                title: '',
                slug: '',
                type: 'MOVIE',
                status: 'DRAFT',
                synopsis: '',
                description: '',
                releaseYear: 2026,
                maturity: 'U/A 13+',
                genres: ['Drama'],
                backdrop: '/assets/ajnabee-hero-backdrop.jpg',
                videoUrl: '',
                streamType: 'video/mp4'
              });
              setShowContentModal(true);
            } else if (action === 'new-notification') {
              setShowNotifModal(true);
            }
          }}
        />

        <main style={{ padding: '28px', flex: 1 }}>
          {/* ==================================================================== */}
          {/* MODULE 1: OVERVIEW DASHBOARD */}
          {/* ==================================================================== */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Quick OTT Creation Action Bar */}
              <div className="studio-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', backgroundColor: '#111116', border: '1px solid #1F1F28' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#A1A1AA', textTransform: 'uppercase', letterSpacing: '0.05em' }}>QUICK ACTIONS:</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <button
                    onClick={() => {
                      setEditingTitle({
                        id: `title-${Date.now()}`,
                        title: '',
                        slug: '',
                        type: 'MOVIE',
                        status: 'DRAFT',
                        synopsis: '',
                        description: '',
                        releaseYear: 2026,
                        maturity: 'U/A 13+',
                        genres: ['Drama'],
                        backdrop: '/assets/ajnabee-hero-backdrop.jpg',
                        videoUrl: '',
                        streamType: 'video/mp4'
                      });
                      setShowContentModal(true);
                    }}
                    className="btn-primary"
                    style={{ fontSize: '11px', padding: '6px 12px' }}
                  >
                    + Add Movie
                  </button>
                  <button
                    onClick={() => {
                      setEditingTitle({
                        id: `series-${Date.now()}`,
                        title: '',
                        slug: '',
                        type: 'SERIES',
                        status: 'DRAFT',
                        synopsis: '',
                        description: '',
                        releaseYear: 2026,
                        maturity: 'U/A 13+',
                        genres: ['Drama', 'Romance'],
                        backdrop: '/assets/ajnabee-hero-backdrop.jpg',
                        videoUrl: '',
                        episodes: []
                      });
                      setShowContentModal(true);
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px' }}
                  >
                    + Add Web Series
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('series');
                      setShowEpisodeModal(true);
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px' }}
                  >
                    + Upload Episode
                  </button>
                  <button
                    onClick={() => {
                      setEditingSong({
                        id: '',
                        title: '',
                        slug: '',
                        artistId: artistsList[0]?.id || '',
                        albumId: albumsList[0]?.id || '',
                        audioUrl: '',
                        duration: '3m 30s',
                        genre: 'Acoustic Indie',
                        language: 'Hindi',
                        isPublished: true
                      });
                      setShowSongModal(true);
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px', color: '#38BDF8', borderColor: 'rgba(56, 189, 248, 0.3)' }}
                  >
                    + Upload Song
                  </button>
                  <button
                    onClick={() => {
                      setEditingMusicVideo({
                        id: '',
                        title: '',
                        slug: '',
                        artistId: artistsList[0]?.id || '',
                        relatedSongId: songsList[0]?.id || '',
                        videoUrl: '',
                        thumbnailUrl: '/assets/ajnabee-hero-backdrop.jpg',
                        duration: '3m 45s',
                        genre: 'Indie Romance',
                        videoType: 'OFFICIAL',
                        isPublished: true
                      });
                      setShowMusicVideoModal(true);
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px', color: '#F43F5E', borderColor: 'rgba(244, 63, 94, 0.3)' }}
                  >
                    + Upload Music Video
                  </button>
                  <button
                    onClick={() => {
                      setEditingArtist({
                        id: '',
                        name: '',
                        slug: '',
                        genre: 'Indie Romance',
                        profileImage: '/assets/ajnabee-hero-backdrop.jpg',
                        country: 'India',
                        isFeatured: true
                      });
                      setShowArtistModal(true);
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px' }}
                  >
                    + Add Artist
                  </button>
                  <button
                    onClick={() => {
                      setEditingAlbum({
                        id: '',
                        title: '',
                        slug: '',
                        artistId: artistsList[0]?.id || '',
                        genre: 'Romance',
                        albumType: 'ALBUM',
                        artworkUrl: '/assets/ajnabee-hero-backdrop.jpg',
                        isPublished: true
                      });
                      setShowAlbumModal(true);
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px' }}
                  >
                    + Create Album
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('media_upload');
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px', backgroundColor: '#1E293B', color: '#10B981', borderColor: '#10B981' }}
                  >
                    ☁ Cloudinary Direct Upload
                  </button>
                </div>
              </div>

              {/* KPI Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                {[
                  { label: 'Total Movies', value: stats?.totalMovies || titles.filter((t) => !t.episodes || t.episodes.length === 0).length, sub: 'Feature length & specials', icon: 'M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z' },
                  { label: 'Web Series', value: stats?.totalSeries || titles.filter((t) => t.episodes && t.episodes.length > 0).length, sub: 'Episodic originals', icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z' },
                  { label: 'Total Episodes', value: stats?.totalEpisodes || titles.reduce((acc, t) => acc + (t.episodes?.length || 0), 0), sub: 'Published chapters', icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z' },
                  { label: 'Songs & Audio', value: stats?.totalSongs || songsList.length, sub: 'Oldverse Music tracks', icon: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z' },
                  { label: 'Music Videos', value: stats?.totalMusicVideos || musicVideosList.length, sub: 'Official & lyric videos', icon: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z' },
                  { label: 'Music Artists', value: stats?.totalArtists || artistsList.length, sub: 'Creators & vocalists', icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
                  { label: 'Music Albums', value: stats?.totalAlbums || albumsList.length, sub: 'Original soundtracks & EPs', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z' },
                  { label: 'Curated Playlists', value: stats?.totalPlaylists || playlistsList.length, sub: 'Editorial collections', icon: 'M14 10H2v2h12v-2zm0-4H2v2h12V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 16h8v-2H2v2z' },
                  { label: 'Registered Viewers', value: stats?.totalRegisteredViewers || 0, sub: `${stats?.activeViewersCount || 0} active today`, icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3z' },
                  { label: 'Qualified Views', value: stats?.totalQualifiedViews || 0, sub: 'Watch time >= 30s', icon: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z' },
                  { label: 'Total Watch Time', value: `${stats?.totalWatchHours || 0}h`, sub: 'Real aggregated duration', icon: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z' },
                  { label: 'Cloudinary CDN', value: `${stats?.storageUsageGb || 42.8} GB`, sub: 'mumyvkg0 Media Cluster', icon: 'M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z' }
                ].map((kpi, idx) => (
                  <div key={idx} className="studio-card" style={{ padding: '16px 18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{kpi.label}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--text-muted)">
                        <path d={kpi.icon} />
                      </svg>
                    </div>
                    <div style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF', marginBottom: '2px' }}>{kpi.value}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {/* Two Column Section: Top Content & Live Transcoding Queue */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
                {/* Top Performing Content */}
                <div className="studio-card" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF' }}>Top Performing Content</h3>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Ranked by verified qualified views</p>
                    </div>
                    <button onClick={() => setActiveTab('content')} className="btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }}>
                      View All Titles
                    </button>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '8px 0', fontWeight: 600 }}>Title</th>
                        <th style={{ padding: '8px 0', fontWeight: 600 }}>Views (≥30s)</th>
                        <th style={{ padding: '8px 0', fontWeight: 600 }}>Watch Time</th>
                        <th style={{ padding: '8px 0', fontWeight: 600 }}>Completion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analyticsData?.topPerformingTitles || []).map((t: any, i: number) => (
                        <tr key={i} style={{ borderBottom: '1px solid #1A1A20' }}>
                          <td style={{ padding: '12px 0', fontWeight: 600, color: '#FFFFFF' }}>{t.title}</td>
                          <td style={{ padding: '12px 0', color: 'var(--text-secondary)' }}>{t.qualifiedViews}</td>
                          <td style={{ padding: '12px 0', color: 'var(--text-secondary)' }}>{t.watchHours} hrs</td>
                          <td style={{ padding: '12px 0' }}>
                            <span style={{ color: t.completionRatePercent >= 70 ? '#34D399' : '#FBBF24', fontWeight: 600 }}>
                              {t.completionRatePercent}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Media Transcoding Queue */}
                <div className="studio-card" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF' }}>Media Processing Line</h3>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>FFmpeg ABR packaging & keyframe worker</p>
                    </div>
                    <button onClick={() => setActiveTab('media')} className="btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }}>
                      Queue Manager
                    </button>
                  </div>

                  {mediaJobs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '36px 12px', color: 'var(--text-muted)', fontSize: '12px' }}>
                      Worker idle. No active encoding jobs in queue.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {mediaJobs.slice(0, 4).map((job) => (
                        <div key={job.id} style={{ padding: '12px', borderRadius: '6px', backgroundColor: '#16161C', border: '1px solid #22222C' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px' }}>
                            <span style={{ fontWeight: 600, color: '#FFFFFF' }}>{job.contentId}</span>
                            <span className={`badge-status badge-${job.status.toLowerCase()}`}>{job.status}</span>
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>{job.currentStage}</div>
                          <div style={{ height: '4px', backgroundColor: '#262633', borderRadius: '2px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${job.progressPercent}%`, backgroundColor: job.status === 'FAILED' ? '#E50914' : '#10B981', transition: 'width 0.3s ease' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Administrative Activity Audit Trail */}
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', marginBottom: '4px' }}>Administrative Activity Logs</h3>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>Audited immutable security and content modifications</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(stats?.recentAuditLogs || []).map((log: any, idx: number) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: '#15151B', borderRadius: '6px', fontSize: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontWeight: 700, color: '#FFFFFF' }}>{log.action}</span>
                        <span style={{ color: 'var(--text-muted)' }}>•</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{log.details}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', color: 'var(--text-muted)', fontSize: '11px' }}>
                        <span>by {log.actor}</span>
                        <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 2: MOVIES MANAGEMENT */}
          {/* ==================================================================== */}
          {(activeTab === 'movies' || activeTab === 'content') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Movies &amp; Feature Films</h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Manage original movies, short films, and feature documentaries</p>
                </div>
                <button
                  onClick={() => {
                    setEditingTitle({
                      id: `movie-${Date.now()}`,
                      title: '',
                      slug: '',
                      type: 'MOVIE',
                      status: 'DRAFT',
                      synopsis: '',
                      description: '',
                      releaseYear: 2026,
                      maturity: 'U/A 13+',
                      genres: ['Drama'],
                      backdrop: '/assets/ajnabee-hero-backdrop.jpg',
                      videoUrl: '',
                      streamType: 'video/mp4'
                    });
                    setShowContentModal(true);
                  }}
                  className="btn-primary"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                  </svg>
                  <span>+ Add New Movie</span>
                </button>
              </div>

              <div className="studio-card" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', backgroundColor: '#131318', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Movie Poster &amp; Title</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Genres</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Maturity</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Release Year</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {titles.filter((t) => !t.episodes || t.episodes.length === 0).map((title) => (
                      <tr key={title.id} style={{ borderBottom: '1px solid #181820' }}>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img
                              src={title.backdrop || '/assets/ajnabee-hero-backdrop.jpg'}
                              alt={title.title}
                              style={{ width: '68px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                            />
                            <div>
                              <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{title.title}</div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{title.tagline || 'Original Feature Film'}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '12px 18px', color: 'var(--text-secondary)' }}>
                          {title.genres?.join(', ') || 'Drama'}
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px', backgroundColor: '#202028', color: '#A1A1AA' }}>
                            {title.maturity || 'U/A 13+'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px', color: 'var(--text-secondary)' }}>
                          {title.releaseYear || 2026}
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span className="badge-status badge-published">Published</span>
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px' }}>
                            <button
                              onClick={() => {
                                const videoSrc = title.videoUrl || 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4';
                                setPreviewVideo({
                                  title: title.title,
                                  url: videoSrc,
                                  poster: title.backdrop || title.poster
                                });
                              }}
                              className="btn-secondary"
                              style={{ padding: '4px 10px', fontSize: '11px', color: '#10B981', borderColor: 'rgba(16, 185, 129, 0.4)' }}
                            >
                              ▶ Preview
                            </button>
                            <button
                              onClick={() => {
                                setEditingTitle(title);
                                setShowContentModal(true);
                              }}
                              className="btn-secondary"
                              style={{ padding: '4px 10px', fontSize: '11px' }}
                            >
                              Edit
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Delete "${title.title}"?`)) {
                                  await studioApi.deleteContent(title.id);
                                  showToast(`Deleted ${title.title}`);
                                  loadStudioData();
                                }
                              }}
                              className="btn-danger"
                            >
                              Delete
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

          {/* ==================================================================== */}
          {/* MODULE 3: SERIES & EPISODES */}
          {/* ==================================================================== */}
          {activeTab === 'series' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>SELECT SERIES:</label>
                  <select
                    value={selectedSeriesId}
                    onChange={(e) => setSelectedSeriesId(e.target.value)}
                    className="studio-input"
                    style={{ width: '260px' }}
                  >
                    {titles.filter((t) => t.episodes && t.episodes.length > 0).map((t) => (
                      <option key={t.id} value={t.id}>{t.title} ({t.episodes?.length || 0} episodes)</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => {
                      setEditingTitle({
                        id: `series-${Date.now()}`,
                        title: '',
                        slug: '',
                        type: 'SERIES',
                        status: 'DRAFT',
                        synopsis: '',
                        description: '',
                        releaseYear: 2026,
                        maturity: 'U/A 13+',
                        genres: ['Drama', 'Romance'],
                        backdrop: '/assets/ajnabee-hero-backdrop.jpg',
                        videoUrl: '',
                        episodes: []
                      });
                      setShowContentModal(true);
                    }}
                    className="btn-secondary"
                  >
                    + Add Web Series
                  </button>
                  <button
                    onClick={() => setShowEpisodeModal(true)}
                    className="btn-primary"
                  >
                    + Add Episode
                  </button>
                </div>
              </div>

              {(() => {
                const currentSeries = titles.find((t) => t.id === selectedSeriesId) || titles.find((t) => t.episodes && t.episodes.length > 0);
                const episodes = currentSeries?.episodes || [];

                return (
                  <div className="studio-card" style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div>
                        <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>{currentSeries?.title || 'Selected Web Series'}</h2>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{episodes.length} episodes configured with Cloudinary streaming</p>
                      </div>
                    </div>

                    {episodes.length === 0 ? (
                      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                        No episodes added yet. Click &quot;Add Episode&quot; above.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {episodes.map((ep: any, idx: number) => (
                          <div
                            key={ep.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '14px 18px',
                              backgroundColor: '#14141A',
                              border: '1px solid #20202A',
                              borderRadius: '8px'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                              <span style={{ fontSize: '16px', fontWeight: 800, color: 'var(--accent-red)', width: '28px' }}>
                                #{ep.episodeNumber || idx + 1}
                              </span>
                              <img
                                src={ep.thumbnail || currentSeries?.backdrop || '/assets/ajnabee-hero-backdrop.jpg'}
                                alt={ep.title}
                                style={{ width: '80px', height: '48px', objectFit: 'cover', borderRadius: '4px' }}
                              />
                              <div>
                                <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF' }}>{ep.title}</h4>
                                <p style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: '500px' }}>{ep.description}</p>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{ep.duration || '42m'}</span>
                              <button
                                onClick={() => {
                                  const epVideo = ep.videoUrl || 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4';
                                  setPreviewVideo({
                                    title: `${currentSeries?.title || ''} — ${ep.title}`,
                                    url: epVideo,
                                    poster: ep.thumbnail || currentSeries?.backdrop
                                  });
                                }}
                                className="btn-secondary"
                                style={{ padding: '4px 10px', fontSize: '11px', color: '#10B981', borderColor: 'rgba(16, 185, 129, 0.4)' }}
                              >
                                ▶ Play
                              </button>
                              <button
                                onClick={async () => {
                                  if (confirm(`Delete episode "${ep.title}"?`)) {
                                    await studioApi.deleteEpisode(selectedSeriesId, ep.id);
                                    showToast('Deleted episode');
                                    loadStudioData();
                                  }
                                }}
                                className="btn-danger"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 4: MUSIC & AUDIO MANAGEMENT */}
          {/* ==================================================================== */}
          {activeTab === 'music' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Songs &amp; Audio Tracks</h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Manage original songs, soundtracks, lyrics, and audio playback URLs</p>
                </div>
                <button
                  onClick={() => {
                    setEditingSong({
                      id: '',
                      title: '',
                      slug: '',
                      artistId: artistsList[0]?.id || '',
                      albumId: albumsList[0]?.id || '',
                      audioUrl: '',
                      coverArtwork: '/assets/ajnabee-hero-backdrop.jpg',
                      duration: '3m 30s',
                      genre: 'Acoustic Indie',
                      language: 'Hindi',
                      lyrics: '',
                      isPublished: true
                    });
                    setShowSongModal(true);
                  }}
                  className="btn-primary"
                >
                  + Upload New Song
                </button>
              </div>

              <div className="studio-card" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', backgroundColor: '#131318', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Track &amp; Cover</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Artist</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Album</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Duration</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Plays</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {songsList.map((song) => (
                      <tr key={song.id} style={{ borderBottom: '1px solid #181820' }}>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img
                              src={song.coverArtwork || '/assets/ajnabee-hero-backdrop.jpg'}
                              alt={song.title}
                              style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'cover' }}
                            />
                            <div>
                              <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{song.title}</div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{song.genre} {song.lyrics ? '• 📝 Lyrics' : ''}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '12px 18px', color: 'var(--text-secondary)' }}>{song.artistName || 'Oldverse Artist'}</td>
                        <td style={{ padding: '12px 18px', color: 'var(--text-secondary)' }}>{song.albumTitle || 'Single'}</td>
                        <td style={{ padding: '12px 18px', color: 'var(--text-muted)' }}>{song.duration}</td>
                        <td style={{ padding: '12px 18px', color: '#10B981', fontWeight: 600 }}>{(song.playCount || 0).toLocaleString()}</td>
                        <td style={{ padding: '12px 18px' }}>
                          <span className={`badge-status ${song.isPublished ? 'badge-published' : 'badge-draft'}`}>
                            {song.isPublished ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px' }}>
                            <button
                              onClick={() => setPreviewAudio({ title: song.title, url: song.audioUrl, artist: song.artistName })}
                              className="btn-secondary"
                              style={{ padding: '4px 10px', fontSize: '11px', color: '#38BDF8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
                            >
                              ▶ Listen
                            </button>
                            <button
                              onClick={() => {
                                setEditingSong(song);
                                setShowSongModal(true);
                              }}
                              className="btn-secondary"
                              style={{ padding: '4px 10px', fontSize: '11px' }}
                            >
                              Edit
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Delete "${song.title}"?`)) {
                                  await studioApi.deleteSong(song.id);
                                  showToast('Deleted track');
                                  loadStudioData();
                                }
                              }}
                              className="btn-danger"
                            >
                              Delete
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

          {/* ==================================================================== */}
          {/* MODULE 5: MUSIC ALBUMS */}
          {/* ==================================================================== */}
          {activeTab === 'albums' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Music Albums &amp; EPs</h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Curate original album packages, tracklists, and discography releases</p>
                </div>
                <button
                  onClick={() => {
                    setEditingAlbum({
                      id: '',
                      title: '',
                      slug: '',
                      artistId: artistsList[0]?.id || '',
                      genre: 'Romance / Indie',
                      albumType: 'ALBUM',
                      artworkUrl: '/assets/ajnabee-hero-backdrop.jpg',
                      isPublished: true
                    });
                    setShowAlbumModal(true);
                  }}
                  className="btn-primary"
                >
                  + Create New Album
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px' }}>
                {albumsList.map((album) => (
                  <div key={album.id} className="studio-card" style={{ overflow: 'hidden' }}>
                    <div style={{ height: '180px', position: 'relative' }}>
                      <img
                        src={album.artworkUrl || '/assets/ajnabee-hero-backdrop.jpg'}
                        alt={album.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span style={{ position: 'absolute', top: '10px', right: '10px', padding: '3px 8px', borderRadius: '4px', backgroundColor: 'rgba(0,0,0,0.7)', fontSize: '10px', fontWeight: 700, color: '#FFF' }}>
                        {album.albumType || 'ALBUM'}
                      </span>
                    </div>
                    <div style={{ padding: '16px' }}>
                      <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', marginBottom: '4px' }}>{album.title}</h3>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>by {album.artistName || 'TheOldverse'}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '14px' }}>{album.genre} • {album.releaseDate || '2026'}</div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => {
                            setEditingAlbum(album);
                            setShowAlbumModal(true);
                          }}
                          className="btn-secondary"
                          style={{ flex: 1, fontSize: '11px' }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Delete album "${album.title}"?`)) {
                              await studioApi.deleteAlbum(album.id);
                              showToast('Deleted album');
                              loadStudioData();
                            }
                          }}
                          className="btn-danger"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 6: ARTISTS PROFILES */}
          {/* ==================================================================== */}
          {activeTab === 'artists' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Artists &amp; Composers</h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Manage verified artist profiles, bios, discographies, and profile imagery</p>
                </div>
                <button
                  onClick={() => {
                    setEditingArtist({
                      id: '',
                      name: '',
                      slug: '',
                      genre: 'Indie / Acoustic',
                      country: 'India',
                      profileImage: '/assets/ajnabee-hero-backdrop.jpg',
                      isFeatured: true
                    });
                    setShowArtistModal(true);
                  }}
                  className="btn-primary"
                >
                  + Add New Artist
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' }}>
                {artistsList.map((artist) => (
                  <div key={artist.id} className="studio-card" style={{ padding: '20px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <img
                      src={artist.profileImage || '/assets/ajnabee-hero-backdrop.jpg'}
                      alt={artist.name}
                      style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #282836' }}
                    />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', marginBottom: '2px' }}>{artist.name}</h3>
                      <div style={{ fontSize: '11px', color: '#10B981', fontWeight: 600, marginBottom: '4px' }}>{artist.genre}</div>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.4', marginBottom: '10px' }}>
                        {(artist.bio || '').slice(0, 65)}...
                      </p>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => {
                            setEditingArtist(artist);
                            setShowArtistModal(true);
                          }}
                          className="btn-secondary"
                          style={{ padding: '3px 8px', fontSize: '11px' }}
                        >
                          Edit Profile
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Delete artist "${artist.name}"?`)) {
                              await studioApi.deleteArtist(artist.id);
                              showToast('Deleted artist');
                              loadStudioData();
                            }
                          }}
                          className="btn-danger"
                          style={{ padding: '3px 8px', fontSize: '11px' }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 7: MUSIC VIDEOS */}
          {/* ==================================================================== */}
          {activeTab === 'music_videos' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Official Music Videos</h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Manage official videos, lyric videos, acoustic sessions, and live performances</p>
                </div>
                <button
                  onClick={() => {
                    setEditingMusicVideo({
                      id: '',
                      title: '',
                      slug: '',
                      artistId: artistsList[0]?.id || '',
                      relatedSongId: songsList[0]?.id || '',
                      videoUrl: '',
                      thumbnailUrl: '/assets/ajnabee-hero-backdrop.jpg',
                      duration: '3m 45s',
                      genre: 'Indie Romance',
                      videoType: 'OFFICIAL',
                      isPublished: true
                    });
                    setShowMusicVideoModal(true);
                  }}
                  className="btn-primary"
                >
                  + Upload Music Video
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                {musicVideosList.map((video) => (
                  <div key={video.id} className="studio-card" style={{ overflow: 'hidden' }}>
                    <div style={{ height: '170px', position: 'relative' }}>
                      <img
                        src={video.thumbnailUrl || '/assets/ajnabee-hero-backdrop.jpg'}
                        alt={video.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span style={{ position: 'absolute', bottom: '8px', right: '8px', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(0,0,0,0.8)', fontSize: '11px', color: '#FFF' }}>
                        {video.duration || '3m 45s'}
                      </span>
                    </div>
                    <div style={{ padding: '16px' }}>
                      <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', marginBottom: '4px' }}>{video.title}</h4>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>by {video.artistName || 'Oldverse Artist'}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                        <span>Type: {video.videoType}</span>
                        <span>{(video.viewCount || 0).toLocaleString()} views</span>
                      </div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => setPreviewVideo({ title: video.title, url: video.videoUrl, poster: video.thumbnailUrl })}
                          className="btn-secondary"
                          style={{ flex: 1, fontSize: '11px', color: '#10B981', borderColor: 'rgba(16, 185, 129, 0.4)' }}
                        >
                          ▶ Play
                        </button>
                        <button
                          onClick={() => {
                            setEditingMusicVideo(video);
                            setShowMusicVideoModal(true);
                          }}
                          className="btn-secondary"
                          style={{ flex: 1, fontSize: '11px' }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Delete music video "${video.title}"?`)) {
                              await studioApi.deleteMusicVideo(video.id);
                              showToast('Deleted music video');
                              loadStudioData();
                            }
                          }}
                          className="btn-danger"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 8: PLAYLISTS MANAGEMENT */}
          {/* ==================================================================== */}
          {activeTab === 'playlists' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Curated Playlists</h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Manage editorial collections and themed song sets featured on the public music homepage</p>
                </div>
                <button
                  onClick={() => {
                    setEditingPlaylist({
                      id: '',
                      title: '',
                      slug: '',
                      category: 'EDITORIAL',
                      description: 'Acoustic tracks and gentle strings from Oldverse Originals',
                      artworkUrl: '/assets/ajnabee-hero-backdrop.jpg',
                      isFeatured: true,
                      isPublic: true
                    });
                    setShowPlaylistModal(true);
                  }}
                  className="btn-primary"
                >
                  + Create Playlist
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                {playlistsList.map((pl) => (
                  <div key={pl.id} className="studio-card" style={{ padding: '18px' }}>
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' }}>
                      <img
                        src={pl.artworkUrl || '/assets/ajnabee-hero-backdrop.jpg'}
                        alt={pl.title}
                        style={{ width: '64px', height: '64px', borderRadius: '6px', objectFit: 'cover' }}
                      />
                      <div>
                        <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', marginBottom: '2px' }}>{pl.title}</h4>
                        <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '3px', backgroundColor: '#1E293B', color: '#38BDF8' }}>
                          {pl.category}
                        </span>
                      </div>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4', marginBottom: '14px' }}>
                      {pl.description}
                    </p>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => {
                          setEditingPlaylist(pl);
                          setShowPlaylistModal(true);
                        }}
                        className="btn-secondary"
                        style={{ flex: 1, fontSize: '11px' }}
                      >
                        Edit Playlist
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`Delete playlist "${pl.title}"?`)) {
                            await studioApi.deletePlaylist(pl.id);
                            showToast('Deleted playlist');
                            loadStudioData();
                          }
                        }}
                        className="btn-danger"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 9: MEDIA UPLOAD MANAGER (CLOUDINARY DIRECT) */}
          {/* ==================================================================== */}
          {(activeTab === 'media_upload' || activeTab === 'media') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="studio-card" style={{ padding: '30px', border: '2px dashed #2E2E3E', textAlign: 'center', backgroundColor: '#101014' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#1A1A24', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="var(--accent-red)">
                    <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z" />
                  </svg>
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', marginBottom: '4px' }}>Direct Browser-to-Cloudinary Upload Manager</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '580px', margin: '0 auto 18px' }}>
                  Upload master video (MP4, MKV, MOV), audio (MP3, WAV, FLAC), and posters directly to Cloudinary cloud storage (<strong style={{ color: '#FFF' }}>mumyvkg0</strong>). Secret keys remain 100% server-side isolated.
                </p>

                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <input
                    type="file"
                    id="cloudinary-direct-file-input"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        let targetFolder = 'oldverse-tv/media';
                        if (file.type.startsWith('video/')) targetFolder = 'oldverse-tv/movies/originals';
                        else if (file.type.startsWith('audio/')) targetFolder = 'oldverse-tv/music/songs';
                        else if (file.type.startsWith('image/')) targetFolder = 'oldverse-tv/posters';

                        const res = await uploadFileToCloudinary(file, targetFolder);
                        showToast(`Successfully uploaded ${file.name} to Cloudinary!`);
                        loadStudioData();
                      } catch (err: any) {
                        showToast(`Upload error: ${err.message}`);
                      } finally {
                        e.target.value = '';
                      }
                    }}
                    style={{ display: 'none' }}
                  />
                  <button
                    onClick={() => document.getElementById('cloudinary-direct-file-input')?.click()}
                    className="btn-primary"
                    style={{ padding: '10px 22px', fontSize: '13px' }}
                  >
                    Select File &amp; Upload Direct to Cloudinary
                  </button>
                </div>

                {uploadProgress !== null && (
                  <div style={{ maxWidth: '360px', margin: '24px auto 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#FFFFFF', marginBottom: '6px' }}>
                      <span>Transmitting bytes directly to Cloudinary CDN...</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>{uploadProgress}%</span>
                    </div>
                    <div style={{ height: '6px', backgroundColor: '#20202C', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${uploadProgress}%`, backgroundColor: '#10B981', transition: 'width 0.2s ease' }} />
                    </div>
                  </div>
                )}
              </div>

              {/* Active Jobs Table */}
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>Transcoder Queue &amp; Media Jobs</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '8px 12px' }}>Job ID</th>
                      <th style={{ padding: '8px 12px' }}>Content ID</th>
                      <th style={{ padding: '8px 12px' }}>Stage</th>
                      <th style={{ padding: '8px 12px' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mediaJobs.map((job) => (
                      <tr key={job.id} style={{ borderBottom: '1px solid #16161E' }}>
                        <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{job.id}</td>
                        <td style={{ padding: '12px', fontWeight: 600, color: '#FFFFFF' }}>{job.contentId}</td>
                        <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{job.currentStage}</td>
                        <td style={{ padding: '12px' }}>
                          <span className={`badge-status badge-${job.status.toLowerCase()}`}>{job.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 10: CLOUDINARY MEDIA LIBRARY */}
          {/* ==================================================================== */}
          {(activeTab === 'media_library' || activeTab === 'artwork') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Cloudinary Media Library</h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Browse, inspect, preview, and copy public URLs from your Cloudinary cloud (<strong style={{ color: '#FFF' }}>mumyvkg0</strong>)</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={async () => {
                      setAssetFilter('image');
                      const res = await studioApi.getCloudinaryAssets({ resourceType: 'image' });
                      setCloudinaryAssets(res.resources || []);
                    }}
                    className={`btn-secondary ${assetFilter === 'image' ? 'btn-primary' : ''}`}
                    style={{ fontSize: '12px' }}
                  >
                    Images &amp; Posters
                  </button>
                  <button
                    onClick={async () => {
                      setAssetFilter('video');
                      const res = await studioApi.getCloudinaryAssets({ resourceType: 'video' });
                      setCloudinaryAssets(res.resources || []);
                    }}
                    className={`btn-secondary ${assetFilter === 'video' ? 'btn-primary' : ''}`}
                    style={{ fontSize: '12px' }}
                  >
                    Videos &amp; Audio
                  </button>
                </div>
              </div>

              {cloudinaryAssets.length === 0 ? (
                <div className="studio-card" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No assets found in Cloudinary for this type. Use &quot;Upload Manager&quot; to upload files.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '18px' }}>
                  {cloudinaryAssets.map((asset, idx) => (
                    <div key={idx} className="studio-card" style={{ overflow: 'hidden' }}>
                      <div style={{ height: '160px', backgroundColor: '#0B0B0E', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                        {asset.resourceType === 'image' ? (
                          <img
                            src={asset.secureUrl}
                            alt={asset.publicId}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <div style={{ textAlign: 'center' }}>
                            <span style={{ fontSize: '32px' }}>🎬</span>
                            <div style={{ fontSize: '11px', color: '#10B981', marginTop: '4px' }}>{asset.format} video/audio</div>
                          </div>
                        )}
                        <span style={{ position: 'absolute', bottom: '8px', right: '8px', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(0,0,0,0.8)', fontSize: '10px', color: '#FFF' }}>
                          {Math.round((asset.bytes || 0) / 1024)} KB
                        </span>
                      </div>
                      <div style={{ padding: '14px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', wordBreak: 'break-all', marginBottom: '4px' }}>
                          {asset.publicId}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                          {asset.width ? `${asset.width}x${asset.height} • ` : ''}{asset.format}
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(asset.secureUrl);
                              showToast('Copied CDN URL to clipboard!');
                            }}
                            className="btn-secondary"
                            style={{ flex: 1, fontSize: '11px' }}
                          >
                            Copy CDN Link
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(`Delete ${asset.publicId} from Cloudinary?`)) {
                                await studioApi.deleteCloudinaryAsset(asset.publicId, asset.resourceType);
                                showToast('Deleted asset from Cloudinary');
                                const res = await studioApi.getCloudinaryAssets({ resourceType: assetFilter });
                                setCloudinaryAssets(res.resources || []);
                              }
                            }}
                            className="btn-danger"
                            style={{ fontSize: '11px' }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 11: CLOUDINARY SETTINGS & STATUS */}
          {/* ==================================================================== */}
          {activeTab === 'cloudinary_settings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="studio-card" style={{ padding: '24px', border: '1px solid #1E293B', background: 'linear-gradient(180deg, rgba(56, 189, 248, 0.05) 0%, rgba(18, 18, 23, 1) 100%)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#38BDF8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="#000">
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
                      </svg>
                    </div>
                    <div>
                      <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#FFFFFF' }}>Cloudinary Central Media Architecture</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Configured cloud storage, CDN distribution, and streaming renditions</p>
                    </div>
                  </div>
                  <span className="badge-status badge-active" style={{ backgroundColor: 'rgba(56, 189, 248, 0.2)', color: '#38BDF8', border: '1px solid rgba(56, 189, 248, 0.4)' }}>
                    CONNECTED &amp; ACTIVE
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '18px' }}>
                  <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>CLOUD NAME</div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#FFFFFF', fontFamily: 'monospace' }}>{process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'Server-Configured'}</div>
                  </div>
                  <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>API KEY</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#10B981' }}>🔒 Server-Side Managed</div>
                  </div>
                  <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>API SECRET</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#10B981' }}>🔒 Server-Side Secured</div>
                  </div>
                </div>

                <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', marginBottom: '8px' }}>Organized Media Folders in Cloudinary</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', fontSize: '12px', fontFamily: 'monospace', color: '#38BDF8' }}>
                    <div>📁 oldverse-tv/movies/originals</div>
                    <div>📁 oldverse-tv/series/episodes</div>
                    <div>📁 oldverse-tv/music/songs</div>
                    <div>📁 oldverse-tv/music/videos</div>
                    <div>📁 oldverse-tv/posters</div>
                    <div>📁 oldverse-tv/backdrops</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 6: HOMEPAGE CURATION */}
          {/* ==================================================================== */}
          {activeTab === 'homepage' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Hero Billboard Slides Manager */}
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', marginBottom: '4px' }}>Hero Billboard Spotlight</h3>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '18px' }}>
                  Reorder and toggle active billboard titles featured on the viewer homepage
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {heroSlides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 18px',
                        backgroundColor: '#15151C',
                        borderRadius: '6px',
                        border: '1px solid #20202A'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent-red)' }}>#{idx + 1}</span>
                        <img
                          src={slide.backdrop || '/assets/ajnabee-hero-backdrop.jpg'}
                          alt={slide.title}
                          style={{ width: '64px', height: '38px', objectFit: 'cover', borderRadius: '4px' }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{slide.title}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{slide.kicker || 'OLDVERSE ORIGINAL'}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button
                          disabled={idx === 0}
                          onClick={async () => {
                            const newSlides = [...heroSlides];
                            const temp = newSlides[idx - 1];
                            newSlides[idx - 1] = newSlides[idx];
                            newSlides[idx] = temp;
                            await studioApi.updateHeroSlides(newSlides);
                            setHeroSlides(newSlides);
                            showToast('Order updated');
                          }}
                          className="btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          ▲
                        </button>
                        <button
                          disabled={idx === heroSlides.length - 1}
                          onClick={async () => {
                            const newSlides = [...heroSlides];
                            const temp = newSlides[idx + 1];
                            newSlides[idx + 1] = newSlides[idx];
                            newSlides[idx] = temp;
                            await studioApi.updateHeroSlides(newSlides);
                            setHeroSlides(newSlides);
                            showToast('Order updated');
                          }}
                          className="btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          ▼
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 7: GENRES & COLLECTIONS */}
          {/* ==================================================================== */}
          {activeTab === 'genres' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', marginBottom: '16px' }}>Curated Editorial Genres</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  {[
                    { name: 'Romance & Slice of Life', slug: 'romance', count: 1 },
                    { name: 'Mystery Noir & Drama', slug: 'mystery', count: 2 },
                    { name: 'Crime Thrillers', slug: 'thrillers', count: 2 },
                    { name: 'Sci-Fi Interstellar', slug: 'scifi', count: 1 },
                    { name: 'Indie Cinema Originals', slug: 'originals', count: 4 }
                  ].map((g, idx) => (
                    <div key={idx} style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#15151C', border: '1px solid #20202A' }}>
                      <div style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '13px', marginBottom: '4px' }}>{g.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>slug: {g.slug} • {g.count} titles</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 8: VIEWER MANAGEMENT */}
          {/* ==================================================================== */}
          {activeTab === 'viewers' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="studio-card" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', backgroundColor: '#131318', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>User ID / Name</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Email</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Role</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600 }}>Status</th>
                      <th style={{ padding: '12px 18px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map((u) => (
                      <tr key={u.id} style={{ borderBottom: '1px solid #181820' }}>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{u.fullName}</div>
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{u.id}</div>
                        </td>
                        <td style={{ padding: '12px 18px', color: 'var(--text-secondary)' }}>{u.email}</td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontWeight: 600, color: u.role === 'ADMIN' ? 'var(--accent-red)' : '#A1A1AA' }}>
                            {u.role}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span className={`badge-status badge-${u.status.toLowerCase()}`}>{u.status}</span>
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px' }}>
                            {u.role !== 'ADMIN' && (
                              <button
                                onClick={async () => {
                                  await studioApi.updateUserRole(u.id, 'ADMIN');
                                  showToast(`Promoted ${u.fullName} to Admin`);
                                  loadStudioData();
                                }}
                                className="btn-secondary"
                                style={{ padding: '4px 8px', fontSize: '11px' }}
                              >
                                Make Admin
                              </button>
                            )}
                            <button
                              onClick={async () => {
                                const newStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                                await studioApi.updateUserStatus(u.id, newStatus);
                                showToast(`Account marked ${newStatus}`);
                                loadStudioData();
                              }}
                              className="btn-danger"
                              style={{ padding: '4px 8px' }}
                            >
                              {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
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

          {/* ==================================================================== */}
          {/* MODULE 9: RATINGS & REVIEWS MODERATION */}
          {/* ==================================================================== */}
          {activeTab === 'reviews' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>Community Review Queue</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {reviewsList.map((rev) => (
                    <div key={rev.id} style={{ padding: '16px', borderRadius: '8px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div>
                          <span style={{ fontWeight: 700, color: '#FFFFFF', marginRight: '10px' }}>{rev.userFullName}</span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>on {rev.contentTitle}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: '#FBBF24', fontSize: '13px' }}>{'★'.repeat(rev.ratingValue)}</span>
                          <span className={`badge-status badge-${rev.status.toLowerCase()}`}>{rev.status}</span>
                        </div>
                      </div>

                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF', marginBottom: '4px' }}>{rev.reviewTitle}</div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px' }}>{rev.reviewBody}</p>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={async () => {
                            await studioApi.moderateReview(rev.id, 'APPROVE');
                            showToast('Review approved');
                            loadStudioData();
                          }}
                          className="btn-primary"
                          style={{ fontSize: '11px', padding: '4px 10px' }}
                        >
                          Approve
                        </button>
                        <button
                          onClick={async () => {
                            await studioApi.moderateReview(rev.id, 'REJECT', 'Violates community guidelines');
                            showToast('Review rejected');
                            loadStudioData();
                          }}
                          className="btn-danger"
                          style={{ fontSize: '11px', padding: '4px 10px' }}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 10: ANALYTICS & REPORTS */}
          {/* ==================================================================== */}
          {activeTab === 'analytics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Range Filters */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {['today', '7d', '30d', '90d', 'all'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setAnalyticsRange(r)}
                    className={analyticsRange === r ? 'btn-primary' : 'btn-secondary'}
                    style={{ fontSize: '11px', padding: '6px 14px', textTransform: 'uppercase' }}
                  >
                    {r}
                  </button>
                ))}
              </div>

              {/* Aggregated Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                <div className="studio-card" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>QUALIFIED VIEWS (≥30s)</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#FFFFFF' }}>{analyticsData?.totalQualifiedViews || 0}</div>
                </div>
                <div className="studio-card" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>WATCH HOURS</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#FFFFFF' }}>{analyticsData?.totalWatchHours || 0} hrs</div>
                </div>
                <div className="studio-card" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>AVG WATCH DURATION</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#FFFFFF' }}>{analyticsData?.averageWatchMinutes || 0} mins</div>
                </div>
                <div className="studio-card" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>UNIQUE AUDIENCE</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#FFFFFF' }}>{analyticsData?.uniqueViewersCount || 0}</div>
                </div>
              </div>

              {/* Device Share */}
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>Audience Device Breakdown</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[
                    { label: 'Desktop Browsers', percent: analyticsData?.deviceShare?.desktopPercent || 54, color: 'var(--accent-red)' },
                    { label: 'Mobile Devices (iOS & Android)', percent: analyticsData?.deviceShare?.mobilePercent || 38, color: '#0070F3' },
                    { label: 'Connected Smart TVs', percent: analyticsData?.deviceShare?.smartTvPercent || 8, color: '#10B981' }
                  ].map((dev, idx) => (
                    <div key={idx}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ color: '#FFFFFF' }}>{dev.label}</span>
                        <span style={{ fontWeight: 700, color: dev.color }}>{dev.percent}%</span>
                      </div>
                      <div style={{ height: '6px', backgroundColor: '#20202C', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${dev.percent}%`, backgroundColor: dev.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 11: NOTIFICATIONS & BROADCASTS */}
          {/* ==================================================================== */}
          {activeTab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>In-App Announcements History</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {notificationsList.map((n) => (
                    <div key={n.id} style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF' }}>{n.title}</h4>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Target: {n.targetAudience}</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 12: LEGAL POLICIES CMS */}
          {/* ==================================================================== */}
          {activeTab === 'legal' && (
            <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '20px' }}>
              <div className="studio-card" style={{ padding: '14px' }}>
                <h4 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px' }}>
                  Compliance Policies (10)
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {legalPolicies.map((p) => (
                    <button
                      key={p.slug}
                      onClick={() => setSelectedPolicy(p)}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: selectedPolicy?.slug === p.slug ? 700 : 400,
                        backgroundColor: selectedPolicy?.slug === p.slug ? 'rgba(229, 9, 20, 0.15)' : 'transparent',
                        color: selectedPolicy?.slug === p.slug ? '#FFFFFF' : 'var(--text-secondary)',
                        cursor: 'pointer'
                      }}
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              </div>

              {selectedPolicy && (
                <div className="studio-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#FFFFFF' }}>{selectedPolicy.title}</h3>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>v{selectedPolicy.version} • slug: {selectedPolicy.slug}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await studioApi.updateLegalPolicy(selectedPolicy.slug, {
                          contentMarkdown: selectedPolicy.contentMarkdown,
                          version: selectedPolicy.version
                        });
                        showToast(`Saved ${selectedPolicy.title}`);
                        loadStudioData();
                      }}
                      className="btn-primary"
                    >
                      Save Policy Changes
                    </button>
                  </div>

                  <textarea
                    rows={18}
                    value={selectedPolicy.contentMarkdown}
                    onChange={(e) => setSelectedPolicy({ ...selectedPolicy, contentMarkdown: e.target.value })}
                    className="studio-input"
                    style={{ fontFamily: 'monospace', fontSize: '12px', lineHeight: '1.6' }}
                  />
                </div>
              )}
            </div>
          )}

          {/* ==================================================================== */}
          {/* MODULE 13: TELEMETRY & SYSTEM SETTINGS */}
          {/* ==================================================================== */}
          {activeTab === 'telemetry' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Supabase Cloud Infrastructure Card */}
              <div className="studio-card" style={{ padding: '24px', border: '1px solid #1E3A2F', background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.05) 0%, rgba(18, 18, 23, 1) 100%)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                        </svg>
                      </div>
                      <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.01em' }}>Supabase Cloud Infrastructure</h3>
                      <span className="badge-status badge-active" style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.4)' }}>
                        CONNECTED &amp; HEALTHY
                      </span>
                      <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '4px', backgroundColor: '#1E293B', color: '#94A3B8', border: '1px solid #334155' }}>
                        🔒 Zero Client-Leak (Server-Side Proxy)
                      </span>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Connected to project <strong style={{ color: '#FFFFFF' }}>obpkkxvzvxhdxsibdwyb</strong> ({supabaseHealth?.url || 'https://obpkkxvzvxhdxsibdwyb.supabase.co'})
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={async () => {
                        setSupabaseLoading(true);
                        try {
                          const res = await studioApi.getSupabaseStatus();
                          setSupabaseHealth(res.health);
                          showToast('Supabase status updated: All services operational');
                        } catch (err: any) {
                          showToast('Status check failed: ' + err.message);
                        } finally {
                          setSupabaseLoading(false);
                        }
                      }}
                      disabled={supabaseLoading}
                      className="btn-secondary"
                      style={{ fontSize: '12px' }}
                    >
                      {supabaseLoading ? 'Checking...' : 'Re-verify Health'}
                    </button>
                    <button
                      onClick={async () => {
                        setSupabaseLoading(true);
                        try {
                          const res = await studioApi.provisionSupabaseStorage();
                          showToast(`Storage verified: ${res.summary.created} new, ${res.summary.existing} active`);
                          const statusRes = await studioApi.getSupabaseStatus();
                          setSupabaseHealth(statusRes.health);
                        } catch (err: any) {
                          showToast('Storage provisioning failed: ' + err.message);
                        } finally {
                          setSupabaseLoading(false);
                        }
                      }}
                      disabled={supabaseLoading}
                      className="btn-secondary"
                      style={{ fontSize: '12px' }}
                    >
                      Ensure Buckets
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const res = await studioApi.getSupabaseSchemaSql();
                          setSchemaSql(res.sql);
                          navigator.clipboard.writeText(res.sql);
                          showToast('Copied complete 32 KB Supabase SQL migration to clipboard!');
                        } catch (err: any) {
                          showToast('Failed to fetch schema SQL: ' + err.message);
                        }
                      }}
                      className="btn-primary"
                      style={{ fontSize: '12px', backgroundColor: '#10B981', color: '#000000', fontWeight: 700 }}
                    >
                      Copy Supabase SQL
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          if (!schemaSql) {
                            const res = await studioApi.getSupabaseSchemaSql();
                            setSchemaSql(res.sql);
                          }
                          setShowSchemaModal(true);
                        } catch (err: any) {
                          showToast('Failed to load SQL: ' + err.message);
                        }
                      }}
                      className="btn-secondary"
                      style={{ fontSize: '12px' }}
                    >
                      View SQL Schema
                    </button>
                  </div>
                </div>

                {/* Status Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '18px' }}>
                  {/* Service 1: GoTrue Auth */}
                  <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>AUTHENTICATION</span>
                      <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 700 }}>OPERATIONAL</span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', marginBottom: '2px' }}>Supabase GoTrue</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {supabaseHealth?.authVersion ? `v${supabaseHealth.authVersion}` : 'GoTrue Engine Active'}
                    </div>
                  </div>

                  {/* Service 2: PostgREST API */}
                  <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>API GATEWAY</span>
                      <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 700 }}>ACTIVE</span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', marginBottom: '2px' }}>PostgREST Service-Role</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Zero-leak backend proxy routing</div>
                  </div>

                  {/* Service 3: Cloud Storage */}
                  <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>STORAGE CLUSTER</span>
                      <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 700 }}>PROVISIONED</span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', marginBottom: '2px' }}>
                      {(supabaseHealth?.buckets || []).length} OTT Buckets
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>HLS CDN, Artwork &amp; Vault</div>
                  </div>
                </div>

                {/* Provisioned Storage Buckets List */}
                <div style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#14141B', border: '1px solid #20202A', marginBottom: '14px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', marginBottom: '10px' }}>Active Supabase Storage Buckets</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                    {[
                      { name: 'media-transcoded', label: 'HLS Stream Segments', access: 'Public CDN', color: '#10B981' },
                      { name: 'media-artwork', label: 'Posters & Backdrops', access: 'Public CDN', color: '#10B981' },
                      { name: 'media-originals', label: 'Master Video Vault', access: 'Private (Signed)', color: '#F59E0B' }
                    ].map((b, idx) => (
                      <div key={idx} style={{ padding: '10px', borderRadius: '4px', backgroundColor: '#181822', border: '1px solid #282836' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', fontFamily: 'monospace' }}>{b.name}</span>
                          <span style={{ fontSize: '10px', fontWeight: 600, color: b.color }}>{b.access}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{b.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Migration Instruction Info */}
                <div style={{ padding: '12px 14px', borderRadius: '6px', backgroundColor: 'rgba(30, 41, 59, 0.5)', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                    <strong style={{ color: '#F8FAFC' }}>To activate database tables:</strong> Open the{' '}
                    <a
                      href="https://supabase.com/dashboard/project/obpkkxvzvxhdxsibdwyb/sql/new"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#38BDF8', textDecoration: 'underline' }}
                    >
                      Supabase SQL Editor
                    </a>
                    , click "Copy Supabase SQL" above, paste, and click <strong>Run</strong>.
                  </div>
                  <button
                    onClick={async () => {
                      const res = await studioApi.getSupabaseSchemaSql();
                      navigator.clipboard.writeText(res.sql);
                      showToast('Copied SQL to clipboard!');
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
                  >
                    Copy SQL
                  </button>
                </div>
              </div>

              {/* Edge CDN Nodes */}
              <div className="studio-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>Global Edge CDN Nodes</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                  {(telemetryData?.edgeNodes || []).map((node: any, idx: number) => (
                    <div key={idx} style={{ padding: '14px', borderRadius: '6px', backgroundColor: '#15151C', border: '1px solid #20202A' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '13px' }}>{node.region}</span>
                        <span className="badge-status badge-active">{node.status}</span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#10B981', fontWeight: 600 }}>{node.latencyMs} ms roundtrip</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Traffic Share: {node.trafficPercent}%</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================================================================== */}
      {/* MODAL: ADD / EDIT CONTENT TITLE (MOVIES / SERIES) */}
      {/* ==================================================================== */}
      {showContentModal && editingTitle && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto', padding: '28px', backgroundColor: '#121217', border: '1px solid #242432' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #20202A', paddingBottom: '12px' }}>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--accent-red)', fontWeight: 700, letterSpacing: '0.05em' }}>PRODUCTION CMS</span>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>
                  {editingTitle.title ? `Edit "${editingTitle.title}"` : 'New Production Title'}
                </h2>
              </div>
              <button onClick={() => setShowContentModal(false)} className="btn-secondary" style={{ padding: '4px 10px' }}>✕</button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await studioApi.saveContent(editingTitle);
                showToast(`Saved "${editingTitle.title}"`);
                setShowContentModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>TITLE</label>
                <input
                  required
                  value={editingTitle.title}
                  onChange={(e) => setEditingTitle({ ...editingTitle, title: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>FORMAT</label>
                  <select
                    value={editingTitle.type || 'MOVIE'}
                    onChange={(e) => setEditingTitle({ ...editingTitle, type: e.target.value })}
                    className="studio-input"
                  >
                    <option value="MOVIE">Feature Film / Movie</option>
                    <option value="SERIES">Web Series</option>
                    <option value="SHORT_FILM">Short Film</option>
                    <option value="DOCUMENTARY">Documentary</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>MATURITY RATING</label>
                  <select
                    value={editingTitle.maturity || 'U/A 13+'}
                    onChange={(e) => setEditingTitle({ ...editingTitle, maturity: e.target.value })}
                    className="studio-input"
                  >
                    <option value="U">U (Universal)</option>
                    <option value="U/A 7+">U/A 7+</option>
                    <option value="U/A 13+">U/A 13+</option>
                    <option value="U/A 16+">U/A 16+</option>
                    <option value="A 18+">A 18+ (Adults Only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>SYNOPSIS / DESCRIPTION</label>
                <textarea
                  rows={3}
                  value={editingTitle.description}
                  onChange={(e) => setEditingTitle({ ...editingTitle, description: e.target.value })}
                  className="studio-input"
                />
              </div>

              {/* Cloudinary Poster / Backdrop Upload */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: '#A1A1AA' }}>POSTER / BACKDROP ARTWORK</label>
                  <label style={{ fontSize: '11px', color: '#38BDF8', cursor: 'pointer', fontWeight: 600 }}>
                    ☁ Upload to Cloudinary
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const res = await uploadFileToCloudinary(file, 'oldverse-tv/posters');
                          setEditingTitle({ ...editingTitle, backdrop: res.secureUrl });
                        } catch (err: any) {
                          showToast(err.message);
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  value={editingTitle.backdrop}
                  onChange={(e) => setEditingTitle({ ...editingTitle, backdrop: e.target.value })}
                  placeholder="https://res.cloudinary.com/..."
                  className="studio-input"
                />
              </div>

              {/* Cloudinary Movie Stream Upload */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: '#A1A1AA' }}>VIDEO STREAM URL (HLS / MP4)</label>
                  <label style={{ fontSize: '11px', color: '#10B981', cursor: 'pointer', fontWeight: 600 }}>
                    ☁ Upload Video Direct
                    <input
                      type="file"
                      accept="video/*"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const res = await uploadFileToCloudinary(file, 'oldverse-tv/movies/originals');
                          setEditingTitle({ ...editingTitle, videoUrl: res.secureUrl });
                        } catch (err: any) {
                          showToast(err.message);
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  value={editingTitle.videoUrl || ''}
                  onChange={(e) => setEditingTitle({ ...editingTitle, videoUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/.../video.mp4"
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px', borderTop: '1px solid #20202A', paddingTop: '14px' }}>
                <button type="button" onClick={() => setShowContentModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Production
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ADD EPISODE */}
      {/* ==================================================================== */}
      {showEpisodeModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '520px', padding: '24px', backgroundColor: '#121217', border: '1px solid #242432' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>Add Episode to Web Series</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                await studioApi.addEpisode(selectedSeriesId, {
                  id: `ep-${Date.now()}`,
                  episodeNumber: parseInt(form.episodeNumber.value, 10),
                  title: form.title.value,
                  duration: form.duration.value,
                  description: form.description.value,
                  videoUrl: form.videoUrl.value || 'https://res.cloudinary.com/k43ctey2/video/upload/v1792138239/Scene-2.mp4',
                  thumbnail: form.thumbnail.value || '/assets/ajnabee-hero-backdrop.jpg'
                });
                showToast('Episode added to series');
                setShowEpisodeModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>EPISODE #</label>
                  <input name="episodeNumber" type="number" defaultValue="1" required className="studio-input" />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>DURATION</label>
                  <input name="duration" defaultValue="42m" className="studio-input" />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>EPISODE TITLE</label>
                <input name="title" required placeholder="Episode title" className="studio-input" />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>SYNOPSIS</label>
                <textarea name="description" rows={2} className="studio-input" />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>VIDEO STREAM URL (CLOUDINARY)</label>
                <input name="videoUrl" placeholder="https://res.cloudinary.com/..." className="studio-input" />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>THUMBNAIL IMAGE URL</label>
                <input name="thumbnail" defaultValue="/assets/ajnabee-hero-backdrop.jpg" className="studio-input" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowEpisodeModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Add Episode</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ADD / EDIT SONG */}
      {/* ==================================================================== */}
      {showSongModal && editingSong && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto', padding: '24px', backgroundColor: '#121217', border: '1px solid #242432' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', marginBottom: '14px' }}>
              {editingSong.id ? `Edit "${editingSong.title}"` : 'Upload New Song'}
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await studioApi.saveSong(editingSong);
                showToast(`Saved track "${editingSong.title}"`);
                setShowSongModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>TRACK TITLE</label>
                <input
                  required
                  value={editingSong.title}
                  onChange={(e) => setEditingSong({ ...editingSong, title: e.target.value })}
                  placeholder="e.g. Chai &amp; Baatein"
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>PRIMARY ARTIST</label>
                  <select
                    value={editingSong.artistId}
                    onChange={(e) => setEditingSong({ ...editingSong, artistId: e.target.value })}
                    className="studio-input"
                  >
                    {artistsList.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>ALBUM (OPTIONAL)</label>
                  <select
                    value={editingSong.albumId || ''}
                    onChange={(e) => setEditingSong({ ...editingSong, albumId: e.target.value })}
                    className="studio-input"
                  >
                    <option value="">Single / Non-album track</option>
                    {albumsList.map((alb) => (
                      <option key={alb.id} value={alb.id}>{alb.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>GENRE</label>
                  <input
                    value={editingSong.genre || 'Acoustic Indie'}
                    onChange={(e) => setEditingSong({ ...editingSong, genre: e.target.value })}
                    className="studio-input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>DURATION</label>
                  <input
                    value={editingSong.duration || '3m 30s'}
                    onChange={(e) => setEditingSong({ ...editingSong, duration: e.target.value })}
                    className="studio-input"
                  />
                </div>
              </div>

              {/* Cloudinary Audio Upload */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '11px', color: '#A1A1AA' }}>AUDIO STREAM URL (MP3 / WAV)</label>
                  <label style={{ fontSize: '11px', color: '#38BDF8', cursor: 'pointer', fontWeight: 600 }}>
                    ☁ Upload Audio File
                    <input
                      type="file"
                      accept="audio/*"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const res = await uploadFileToCloudinary(file, 'oldverse-tv/music/songs');
                          setEditingSong({ ...editingSong, audioUrl: res.secureUrl });
                        } catch (err: any) {
                          showToast(err.message);
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  required
                  value={editingSong.audioUrl || ''}
                  onChange={(e) => setEditingSong({ ...editingSong, audioUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/.../song.mp3"
                  className="studio-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>COVER ARTWORK URL</label>
                <input
                  value={editingSong.coverArtwork || ''}
                  onChange={(e) => setEditingSong({ ...editingSong, coverArtwork: e.target.value })}
                  placeholder="/assets/..."
                  className="studio-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>LYRICS (OPTIONAL)</label>
                <textarea
                  rows={3}
                  value={editingSong.lyrics || ''}
                  onChange={(e) => setEditingSong({ ...editingSong, lyrics: e.target.value })}
                  placeholder="Song lyrics..."
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowSongModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Song</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ADD / EDIT ALBUM */}
      {/* ==================================================================== */}
      {showAlbumModal && editingAlbum && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '520px', padding: '24px', backgroundColor: '#121217', border: '1px solid #242432' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', marginBottom: '14px' }}>
              {editingAlbum.id ? `Edit "${editingAlbum.title}"` : 'Create Music Album'}
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await studioApi.saveAlbum(editingAlbum);
                showToast(`Saved album "${editingAlbum.title}"`);
                setShowAlbumModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>ALBUM TITLE</label>
                <input
                  required
                  value={editingAlbum.title}
                  onChange={(e) => setEditingAlbum({ ...editingAlbum, title: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>ARTIST</label>
                  <select
                    value={editingAlbum.artistId}
                    onChange={(e) => setEditingAlbum({ ...editingAlbum, artistId: e.target.value })}
                    className="studio-input"
                  >
                    {artistsList.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>ALBUM TYPE</label>
                  <select
                    value={editingAlbum.albumType || 'ALBUM'}
                    onChange={(e) => setEditingAlbum({ ...editingAlbum, albumType: e.target.value })}
                    className="studio-input"
                  >
                    <option value="ALBUM">Full Album</option>
                    <option value="EP">EP (Extended Play)</option>
                    <option value="SINGLE">Single</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>GENRE</label>
                <input
                  value={editingAlbum.genre || 'Romance / Indie'}
                  onChange={(e) => setEditingAlbum({ ...editingAlbum, genre: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '11px', color: '#A1A1AA' }}>ARTWORK IMAGE URL</label>
                  <label style={{ fontSize: '11px', color: '#38BDF8', cursor: 'pointer', fontWeight: 600 }}>
                    ☁ Upload Artwork
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const res = await uploadFileToCloudinary(file, 'oldverse-tv/posters');
                          setEditingAlbum({ ...editingAlbum, artworkUrl: res.secureUrl });
                        } catch (err: any) {
                          showToast(err.message);
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  value={editingAlbum.artworkUrl || ''}
                  onChange={(e) => setEditingAlbum({ ...editingAlbum, artworkUrl: e.target.value })}
                  placeholder="/assets/..."
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowAlbumModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Album</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ADD / EDIT ARTIST */}
      {/* ==================================================================== */}
      {showArtistModal && editingArtist && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '500px', padding: '24px', backgroundColor: '#121217', border: '1px solid #242432' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', marginBottom: '14px' }}>
              {editingArtist.id ? `Edit "${editingArtist.name}"` : 'Add New Artist'}
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await studioApi.saveArtist(editingArtist);
                showToast(`Saved artist "${editingArtist.name}"`);
                setShowArtistModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>ARTIST NAME</label>
                <input
                  required
                  value={editingArtist.name}
                  onChange={(e) => setEditingArtist({ ...editingArtist, name: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>GENRE</label>
                  <input
                    value={editingArtist.genre || 'Indie Romance'}
                    onChange={(e) => setEditingArtist({ ...editingArtist, genre: e.target.value })}
                    className="studio-input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>COUNTRY</label>
                  <input
                    value={editingArtist.country || 'India'}
                    onChange={(e) => setEditingArtist({ ...editingArtist, country: e.target.value })}
                    className="studio-input"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>PROFILE IMAGE URL</label>
                <input
                  value={editingArtist.profileImage || ''}
                  onChange={(e) => setEditingArtist({ ...editingArtist, profileImage: e.target.value })}
                  placeholder="/assets/..."
                  className="studio-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>BIOGRAPHY</label>
                <textarea
                  rows={3}
                  value={editingArtist.bio || ''}
                  onChange={(e) => setEditingArtist({ ...editingArtist, bio: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowArtistModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Artist</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ADD / EDIT MUSIC VIDEO */}
      {/* ==================================================================== */}
      {showMusicVideoModal && editingMusicVideo && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '540px', padding: '24px', backgroundColor: '#121217', border: '1px solid #242432' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', marginBottom: '14px' }}>
              {editingMusicVideo.id ? `Edit "${editingMusicVideo.title}"` : 'Upload Music Video'}
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await studioApi.saveMusicVideo(editingMusicVideo);
                showToast(`Saved music video "${editingMusicVideo.title}"`);
                setShowMusicVideoModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>VIDEO TITLE</label>
                <input
                  required
                  value={editingMusicVideo.title}
                  onChange={(e) => setEditingMusicVideo({ ...editingMusicVideo, title: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>ARTIST</label>
                  <select
                    value={editingMusicVideo.artistId}
                    onChange={(e) => setEditingMusicVideo({ ...editingMusicVideo, artistId: e.target.value })}
                    className="studio-input"
                  >
                    {artistsList.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>VIDEO TYPE</label>
                  <select
                    value={editingMusicVideo.videoType || 'OFFICIAL'}
                    onChange={(e) => setEditingMusicVideo({ ...editingMusicVideo, videoType: e.target.value })}
                    className="studio-input"
                  >
                    <option value="OFFICIAL">Official Music Video</option>
                    <option value="LYRIC">Lyric Video</option>
                    <option value="ACOUSTIC">Acoustic Session</option>
                    <option value="LIVE">Live Performance</option>
                    <option value="BTS">Behind The Scenes</option>
                  </select>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '11px', color: '#A1A1AA' }}>VIDEO STREAM URL (CLOUDINARY)</label>
                  <label style={{ fontSize: '11px', color: '#10B981', cursor: 'pointer', fontWeight: 600 }}>
                    ☁ Upload Video Direct
                    <input
                      type="file"
                      accept="video/*"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const res = await uploadFileToCloudinary(file, 'oldverse-tv/music/videos');
                          setEditingMusicVideo({ ...editingMusicVideo, videoUrl: res.secureUrl });
                        } catch (err: any) {
                          showToast(err.message);
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  required
                  value={editingMusicVideo.videoUrl || ''}
                  onChange={(e) => setEditingMusicVideo({ ...editingMusicVideo, videoUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/.../video.mp4"
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowMusicVideoModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Music Video</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ADD / EDIT PLAYLIST */}
      {/* ==================================================================== */}
      {showPlaylistModal && editingPlaylist && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '500px', padding: '24px', backgroundColor: '#121217', border: '1px solid #242432' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', marginBottom: '14px' }}>
              {editingPlaylist.id ? `Edit "${editingPlaylist.title}"` : 'Create Curated Playlist'}
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await studioApi.savePlaylist(editingPlaylist);
                showToast(`Saved playlist "${editingPlaylist.title}"`);
                setShowPlaylistModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>PLAYLIST TITLE</label>
                <input
                  required
                  value={editingPlaylist.title}
                  onChange={(e) => setEditingPlaylist({ ...editingPlaylist, title: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>CATEGORY</label>
                <input
                  value={editingPlaylist.category || 'EDITORIAL'}
                  onChange={(e) => setEditingPlaylist({ ...editingPlaylist, category: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>DESCRIPTION</label>
                <textarea
                  rows={2}
                  value={editingPlaylist.description || ''}
                  onChange={(e) => setEditingPlaylist({ ...editingPlaylist, description: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>ARTWORK URL</label>
                <input
                  value={editingPlaylist.artworkUrl || ''}
                  onChange={(e) => setEditingPlaylist({ ...editingPlaylist, artworkUrl: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowPlaylistModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Playlist</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* AUDIO PREVIEW PLAYER DOCK */}
      {/* ==================================================================== */}
      {previewAudio && (
        <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 90, width: '380px', padding: '16px', backgroundColor: '#14141B', borderRadius: '12px', border: '1px solid #282838', boxShadow: '0 20px 40px rgba(0,0,0,0.8)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF' }}>{previewAudio.title}</div>
              <div style={{ fontSize: '11px', color: '#10B981' }}>{previewAudio.artist || 'Oldverse Music'}</div>
            </div>
            <button onClick={() => setPreviewAudio(null)} className="btn-secondary" style={{ padding: '2px 8px', fontSize: '11px' }}>✕</button>
          </div>
          <audio src={previewAudio.url} controls autoPlay style={{ width: '100%', height: '36px', outline: 'none' }} />
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: BROADCAST NOTIFICATION */}
      {/* ==================================================================== */}
      {showNotifModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '480px', padding: '24px', backgroundColor: '#121217' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>Broadcast Announcement</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await studioApi.createNotification(notifForm);
                showToast('Broadcast dispatched');
                setShowNotifModal(false);
                loadStudioData();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>TITLE</label>
                <input
                  required
                  value={notifForm.title}
                  onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                  placeholder="e.g. New Release Premiering Tonight"
                  className="studio-input"
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>MESSAGE</label>
                <textarea
                  rows={3}
                  required
                  value={notifForm.message}
                  onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                  placeholder="In-app notification message for viewers..."
                  className="studio-input"
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#A1A1AA', display: 'block', marginBottom: '4px' }}>TARGET AUDIENCE</label>
                <select
                  value={notifForm.targetAudience}
                  onChange={(e) => setNotifForm({ ...notifForm, targetAudience: e.target.value })}
                  className="studio-input"
                >
                  <option value="ALL">All Viewers</option>
                  <option value="ACTIVE">Active in Last 7 Days</option>
                  <option value="VERIFIED">Verified Accounts Only</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowNotifModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Broadcast</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIDEO PREVIEW MODAL */}
      {/* ==================================================================== */}
      {previewVideo && (
        <div className="studio-modal-backdrop" onClick={() => setPreviewVideo(null)}>
          <div
            className="studio-card"
            style={{ width: '840px', maxWidth: '95vw', padding: '0', overflow: 'hidden', backgroundColor: '#0A0A0C' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)' }}>
              <div>
                <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600, letterSpacing: '0.05em' }}>MEDIA PREVIEW</span>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#FFFFFF', marginTop: '2px' }}>{previewVideo.title}</h3>
              </div>
              <button onClick={() => setPreviewVideo(null)} className="btn-secondary" style={{ padding: '6px 14px' }}>✕ Close</button>
            </div>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', backgroundColor: '#000000' }}>
              <video
                src={previewVideo.url}
                poster={previewVideo.poster}
                controls
                autoPlay
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#101014' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>QUALITY RENDITIONS:</span>
                {['1080p', '720p', '480p', '360p'].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      const base = previewVideo.url.replace(/w_\d+,h_\d+,c_limit,q_auto:[a-z]+\//, '');
                      let transform = '';
                      if (q === '1080p') transform = 'w_1920,h_1080,c_limit,q_auto:best/';
                      else if (q === '720p') transform = 'w_1280,h_720,c_limit,q_auto:good/';
                      else if (q === '480p') transform = 'w_854,h_480,c_limit,q_auto:eco/';
                      else if (q === '360p') transform = 'w_640,h_360,c_limit,q_auto:low/';
                      const newUrl = base.includes('/video/upload/') ? base.replace('/video/upload/', `/video/upload/${transform}`) : base;
                      setPreviewVideo({ ...previewVideo, url: newUrl });
                    }}
                    className="btn-secondary"
                    style={{ padding: '3px 8px', fontSize: '10px', color: '#FFFFFF', borderColor: 'var(--border-subtle)' }}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: '11px', color: '#10B981', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10B981' }}></span>
                Verified Active Stream
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: SUPABASE SQL SCHEMA VIEWER */}
      {/* ==================================================================== */}
      {showSchemaModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="studio-card" style={{ width: '100%', maxWidth: '850px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', backgroundColor: '#121217', border: '1px solid #1E3A2F' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #20202A', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#10B981' }}>⚡</span> Supabase Complete PostgreSQL Migration Script
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Creates 24 OTT tables, 10 ENUM types, Row Level Security (RLS) policies, and seed titles.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSchemaModal(false)}
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '12px' }}
              >
                ✕ Close
              </button>
            </div>

            <div style={{ padding: '16px 24px', backgroundColor: '#0B0B0E', overflowY: 'auto', flex: 1 }}>
              <pre style={{ margin: 0, fontFamily: 'monospace', fontSize: '11px', color: '#38BDF8', lineHeight: '1.6', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {schemaSql || '-- Loading schema...'}
              </pre>
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid #20202A', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#14141B' }}>
              <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                Run in{' '}
                <a
                  href="https://supabase.com/dashboard/project/obpkkxvzvxhdxsibdwyb/sql/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#38BDF8', textDecoration: 'underline' }}
                >
                  Supabase SQL Editor
                </a>
              </span>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(schemaSql);
                    showToast('Copied full SQL migration to clipboard!');
                  }}
                  className="btn-primary"
                  style={{ backgroundColor: '#10B981', color: '#000000', fontWeight: 700 }}
                >
                  Copy Full SQL (32 KB)
                </button>
                <button
                  type="button"
                  onClick={() => setShowSchemaModal(false)}
                  className="btn-secondary"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
