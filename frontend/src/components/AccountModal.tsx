'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../lib/api';
import Link from 'next/link';

export const AVATAR_PRESETS = [
  { id: 'crimson', name: 'Oldverse Noir', bg: 'linear-gradient(135deg, #27272A 0%, #09090B 100%)', text: '#FFFFFF', icon: '🎬' },
  { id: 'cyan', name: 'Cyber Neon', bg: 'linear-gradient(135deg, #06B6D4 0%, #0E7490 100%)', text: '#FFFFFF', icon: '⚡' },
  { id: 'violet', name: 'Midnight Violet', bg: 'linear-gradient(135deg, #8B5CF6 0%, #5B21B6 100%)', text: '#FFFFFF', icon: '🌌' },
  { id: 'emerald', name: 'Emerald', bg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)', text: '#FFFFFF', icon: '✨' },
  { id: 'amber', name: 'Gold Amber', bg: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)', text: '#FFFFFF', icon: '👑' },
  { id: 'stealth', name: 'Phantom Dark', bg: 'linear-gradient(135deg, #3F3F46 0%, #18181B 100%)', text: '#FFFFFF', icon: '🎭' },
  { id: 'coral', name: 'Coral Rose', bg: 'linear-gradient(135deg, #F43F5E 0%, #BE123C 100%)', text: '#FFFFFF', icon: '🔥' },
  { id: 'azure', name: 'Royal Azure', bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', text: '#FFFFFF', icon: '🚀' }
];

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCookiePreferences?: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onOpenCookiePreferences
}) => {
  const { user, updateProfile, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<'profile' | 'plan' | 'security' | 'playback'>('profile');

  // Profile Form States
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [selectedAvatar, setSelectedAvatar] = useState('crimson');
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');
  const [profileErrorMsg, setProfileErrorMsg] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Password Form States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState('');
  const [passwordErrorMsg, setPasswordErrorMsg] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Playback Preferences
  const [playbackQuality, setPlaybackQuality] = useState('auto');
  const [preferredAudio, setPreferredAudio] = useState('original');
  const [preferredSubtitles, setPreferredSubtitles] = useState('off');
  const [autoplayNext, setAutoplayNext] = useState(true);
  const [autoplayPreviews, setAutoplayPreviews] = useState(true);
  const [playbackSavedMsg, setPlaybackSavedMsg] = useState('');

  // Sync user state and localStorage on mount / open
  useEffect(() => {
    if (user?.fullName) {
      setFullName(user.fullName);
    }
    if (typeof window !== 'undefined') {
      const savedAvatar = localStorage.getItem('oldverse_user_avatar');
      if (savedAvatar) setSelectedAvatar(savedAvatar);

      const savedQuality = localStorage.getItem('oldverse_playback_quality');
      if (savedQuality) setPlaybackQuality(savedQuality);

      const savedAudio = localStorage.getItem('oldverse_preferred_audio');
      if (savedAudio) setPreferredAudio(savedAudio);

      const savedSubs = localStorage.getItem('oldverse_preferred_subtitles');
      if (savedSubs) setPreferredSubtitles(savedSubs);

      const savedAutoplayNext = localStorage.getItem('oldverse_autoplay_next');
      if (savedAutoplayNext !== null) setAutoplayNext(savedAutoplayNext === 'true');

      const savedAutoplayPreviews = localStorage.getItem('oldverse_autoplay_previews');
      if (savedAutoplayPreviews !== null) setAutoplayPreviews(savedAutoplayPreviews === 'true');
    }
  }, [user, isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentAvatarConfig = AVATAR_PRESETS.find((a) => a.id === selectedAvatar) || AVATAR_PRESETS[0];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccessMsg('');
    setProfileErrorMsg('');
    setIsUpdatingProfile(true);

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('oldverse_user_avatar', selectedAvatar);
      }
      if (fullName.trim() !== user?.fullName) {
        await updateProfile(fullName.trim());
      }
      setProfileSuccessMsg('Profile changes saved successfully.');
      setTimeout(() => setProfileSuccessMsg(''), 4000);
    } catch (err: any) {
      setProfileErrorMsg(err.message || 'Failed to update profile name.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccessMsg('');
    setPasswordErrorMsg('');

    if (newPassword.length < 8) {
      setPasswordErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErrorMsg('New passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      setPasswordSuccessMsg(res.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccessMsg(''), 4000);
    } catch (err: any) {
      setPasswordErrorMsg(err.message || 'Failed to update password.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSavePlayback = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('oldverse_playback_quality', playbackQuality);
      localStorage.setItem('oldverse_preferred_audio', preferredAudio);
      localStorage.setItem('oldverse_preferred_subtitles', preferredSubtitles);
      localStorage.setItem('oldverse_autoplay_next', String(autoplayNext));
      localStorage.setItem('oldverse_autoplay_previews', String(autoplayPreviews));
    }
    setPlaybackSavedMsg('Playback preferences updated.');
    setTimeout(() => setPlaybackSavedMsg(''), 3000);
  };

  const handleLogoutAllDevices = async () => {
    if (confirm('Are you sure you want to sign out from all browsers and devices? You will need to sign in again.')) {
      try {
        await authApi.logoutAll();
        logout();
      } catch (err) {
        logout();
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Oldverse TV Account Settings"
      className="account-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      onClick={onClose}
    >
      <div
        className="account-modal-content-card"
        style={{
          backgroundColor: '#121217',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '860px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.9), 0 0 40px rgba(255, 255, 255, 0.05)',
          overflow: 'hidden',
          animation: 'fadeInScale 0.22s ease-out'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          className="account-modal-header"
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#0A0A0D'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '10px',
                background: currentAvatarConfig.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)'
              }}
            >
              {currentAvatarConfig.icon}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF' }}>
                  {user?.fullName || 'Subscriber'}
                </h2>
                <span
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                    color: '#FFFFFF',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    border: '1px solid rgba(255, 255, 255, 0.25)'
                  }}
                >
                  {user?.role || 'FREE ACCESS'}
                </span>
              </div>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.8125rem', color: '#A1A1AA' }}>
                {user?.email} &bull; Member since {new Date(user?.createdAt || Date.now()).getFullYear()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Account Modal"
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: 'none',
              color: '#A1A1AA',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
              e.currentTarget.style.color = '#FFFFFF';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
              e.currentTarget.style.color = '#A1A1AA';
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          className="account-modal-tabs-bar"
          style={{
            display: 'flex',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: '#0F0F13',
            overflowX: 'auto',
            padding: '0 16px'
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            style={{
              padding: '14px 18px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'profile' ? '2px solid #FFFFFF' : '2px solid transparent',
              color: activeTab === 'profile' ? '#FFFFFF' : '#A1A1AA',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'color 0.15s ease'
            }}
          >
            Profile &amp; Avatar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('plan')}
            style={{
              padding: '14px 18px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'plan' ? '2px solid #FFFFFF' : '2px solid transparent',
              color: activeTab === 'plan' ? '#FFFFFF' : '#A1A1AA',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'color 0.15s ease'
            }}
          >
            Membership &amp; Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('playback')}
            style={{
              padding: '14px 18px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'playback' ? '2px solid #FFFFFF' : '2px solid transparent',
              color: activeTab === 'playback' ? '#FFFFFF' : '#A1A1AA',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'color 0.15s ease'
            }}
          >
            Playback Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            style={{
              padding: '14px 18px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'security' ? '2px solid #FFFFFF' : '2px solid transparent',
              color: activeTab === 'security' ? '#FFFFFF' : '#A1A1AA',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'color 0.15s ease'
            }}
          >
            Security &amp; Devices
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="account-modal-body" style={{ padding: '24px', overflowY: 'auto', flex: 1, color: '#ECECEF' }}>
          {/* TAB 1: PROFILE & AVATAR */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: '1rem', color: '#FFFFFF', fontWeight: 600 }}>
                  Choose Your Streaming Avatar
                </h3>
                <p style={{ margin: '0 0 14px 0', fontSize: '0.8125rem', color: '#71717A' }}>
                  Pick your personalized cinematic icon displayed on watchlists and player controls.
                </p>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(70px, 1fr))',
                    gap: '12px'
                  }}
                >
                  {AVATAR_PRESETS.map((avatar) => {
                    const isSelected = selectedAvatar === avatar.id;
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        onClick={() => setSelectedAvatar(avatar.id)}
                        style={{
                          height: '66px',
                          borderRadius: '12px',
                          background: avatar.bg,
                          border: isSelected ? '3px solid #FFFFFF' : '2px solid transparent',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transform: isSelected ? 'scale(1.06)' : 'scale(1)',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 0 16px rgba(255, 255, 255, 0.4)' : 'none'
                        }}
                      >
                        <span style={{ fontSize: '24px' }}>{avatar.icon}</span>
                        <span style={{ fontSize: '9px', fontWeight: 600, color: '#FFFFFF', marginTop: '2px' }}>
                          {avatar.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full Name & Email Fields */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#D4D4D8', marginBottom: '8px' }}>
                    Display Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#FFFFFF',
                      fontSize: '0.9rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#D4D4D8', marginBottom: '8px' }}>
                    Registered Email Address
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      color: '#71717A',
                      fontSize: '0.9rem',
                      cursor: 'not-allowed',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Status & Feedback */}
              {profileSuccessMsg && (
                <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid #10B981', color: '#10B981', fontSize: '0.85rem' }}>
                  {profileSuccessMsg}
                </div>
              )}
              {profileErrorMsg && (
                <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid #EF4444', color: '#EF4444', fontSize: '0.85rem' }}>
                  {profileErrorMsg}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#000000',
                    border: 'none',
                    padding: '11px 24px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    cursor: isUpdatingProfile ? 'wait' : 'pointer',
                    transition: 'opacity 0.15s ease'
                  }}
                >
                  {isUpdatingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: MEMBERSHIP & PLAN */}
          {activeTab === 'plan' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(20, 20, 28, 0.9) 100%)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '12px',
                  padding: '22px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <span
                      style={{
                        backgroundColor: '#FFFFFF',
                        color: '#000000',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: '4px',
                        letterSpacing: '0.06em'
                      }}
                    >
                      100% FREE STREAMING
                    </span>
                    <h3 style={{ margin: '8px 0 4px 0', fontSize: '1.35rem', color: '#FFFFFF', fontWeight: 700 }}>
                      Oldverse Free OTT Streaming Plan
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#A1A1AA' }}>
                      Status: Unlimited Free Access &bull; No credit card or subscription needed
                    </p>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF' }}>₹0.00</div>
                    <span style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 600 }}>Active &bull; Unlimited</span>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '12px',
                    marginTop: '20px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    paddingTop: '16px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.825rem', color: '#D4D4D8' }}>
                    <span style={{ color: '#FFFFFF' }}>✓</span> 4K Ultra HD + HDR10
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.825rem', color: '#D4D4D8' }}>
                    <span style={{ color: '#FFFFFF' }}>✓</span> Spatial Dolby Atmos Audio
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.825rem', color: '#D4D4D8' }}>
                    <span style={{ color: '#FFFFFF' }}>✓</span> 4 Screens Simultaneous
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.825rem', color: '#D4D4D8' }}>
                    <span style={{ color: '#FFFFFF' }}>✓</span> 100% Free Full Catalog Access
                  </div>
                </div>
              </div>

              {/* Billing / Help Shortcuts */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', borderRadius: '10px', padding: '16px' }}>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#FFFFFF' }}>Plan Terms</h4>
                  <p style={{ margin: '0 0 12px 0', fontSize: '0.8rem', color: '#71717A' }}>
                    All movies, series, episodes, and music on Oldverse TV are completely free.
                  </p>
                  <Link href="/legal/subscription" onClick={onClose} style={{ color: '#FFFFFF', fontSize: '0.8rem', fontWeight: 600, textDecoration: 'underline' }}>
                    Read Platform Terms &rarr;
                  </Link>
                </div>

                <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', borderRadius: '10px', padding: '16px' }}>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#FFFFFF' }}>Need Help with Your Account?</h4>
                  <p style={{ margin: '0 0 12px 0', fontSize: '0.8rem', color: '#71717A' }}>
                    Contact our 24/7 technical desk for playback assistance or inquiries.
                  </p>
                  <Link href="/legal/help" onClick={onClose} style={{ color: '#FFFFFF', fontSize: '0.8rem', fontWeight: 600, textDecoration: 'underline' }}>
                    Open Help Centre &rarr;
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PLAYBACK SETTINGS */}
          {activeTab === 'playback' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '6px' }}>
                  Default Video Quality
                </label>
                <p style={{ margin: '0 0 10px 0', fontSize: '0.8rem', color: '#71717A' }}>
                  Choose default streaming bitrate. Higher bitrates consume more mobile data.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                  {[
                    { id: 'auto', label: 'Auto (Recommended)', desc: 'Adapts to network speed' },
                    { id: 'saver', label: 'Data Saver (480p)', desc: 'Consumes lowest data' },
                    { id: 'hd', label: 'High Definition (1080p)', desc: 'Crisp picture quality' },
                    { id: '4k', label: 'Ultra HD (4K)', desc: 'Maximum bitrate & HDR' }
                  ].map((q) => {
                    const isSelected = playbackQuality === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setPlaybackQuality(q.id)}
                        style={{
                          backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                          border: isSelected ? '1px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '8px',
                          padding: '12px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: isSelected ? '#FFFFFF' : '#D4D4D8' }}>
                          {q.label}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#71717A', marginTop: '2px' }}>{q.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Audio & Subtitle Defaults */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#D4D4D8', marginBottom: '8px' }}>
                    Preferred Audio Track
                  </label>
                  <select
                    value={preferredAudio}
                    onChange={(e) => setPreferredAudio(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#FFFFFF',
                      fontSize: '0.875rem',
                      outline: 'none'
                    }}
                  >
                    <option value="original" style={{ background: '#18181B' }}>Original Audio (Director&apos;s Cut)</option>
                    <option value="hi" style={{ background: '#18181B' }}>Hindi (हिंदी डब)</option>
                    <option value="en" style={{ background: '#18181B' }}>English</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#D4D4D8', marginBottom: '8px' }}>
                    Preferred Subtitles
                  </label>
                  <select
                    value={preferredSubtitles}
                    onChange={(e) => setPreferredSubtitles(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#FFFFFF',
                      fontSize: '0.875rem',
                      outline: 'none'
                    }}
                  >
                    <option value="off" style={{ background: '#18181B' }}>Off (Default)</option>
                    <option value="en" style={{ background: '#18181B' }}>English (CC)</option>
                    <option value="hi" style={{ background: '#18181B' }}>Hindi (हिंदी सबटाइटल्स)</option>
                  </select>
                </div>
              </div>

              {/* Autoplay Toggles */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#FFFFFF' }}>Autoplay Next Episode</div>
                    <div style={{ fontSize: '0.78rem', color: '#71717A' }}>Automatically start next episode when current finishes.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoplayNext}
                    onChange={(e) => setAutoplayNext(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#FFFFFF', cursor: 'pointer' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#FFFFFF' }}>Autoplay Previews While Browsing</div>
                    <div style={{ fontSize: '0.78rem', color: '#71717A' }}>Play trailers on billboard and hero slides with sound muted.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoplayPreviews}
                    onChange={(e) => setAutoplayPreviews(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#FFFFFF', cursor: 'pointer' }}
                  />
                </div>
              </div>

              {playbackSavedMsg && (
                <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid #10B981', color: '#10B981', fontSize: '0.85rem' }}>
                  {playbackSavedMsg}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={handleSavePlayback}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#000000',
                    border: 'none',
                    padding: '11px 24px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    cursor: 'pointer'
                  }}
                >
                  Save Playback Preferences
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY & DEVICES */}
          {activeTab === 'security' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Password Change Form */}
              <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h3 style={{ margin: '0', fontSize: '1rem', color: '#FFFFFF', fontWeight: 600 }}>
                  Update Password
                </h3>
                <p style={{ margin: '0 0 6px 0', fontSize: '0.8rem', color: '#71717A' }}>
                  Use at least 8 characters. Passwords are protected using Argon2id salted encryption.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#D4D4D8', marginBottom: '6px' }}>Current Password</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        color: '#FFFFFF',
                        fontSize: '0.875rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#D4D4D8', marginBottom: '6px' }}>New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      placeholder="Min 8 characters"
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        color: '#FFFFFF',
                        fontSize: '0.875rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#D4D4D8', marginBottom: '6px' }}>Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Repeat new password"
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        color: '#FFFFFF',
                        fontSize: '0.875rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                {passwordSuccessMsg && (
                  <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid #10B981', color: '#10B981', fontSize: '0.85rem' }}>
                    {passwordSuccessMsg}
                  </div>
                )}
                {passwordErrorMsg && (
                  <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid #EF4444', color: '#EF4444', fontSize: '0.85rem' }}>
                    {passwordErrorMsg}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    disabled={isUpdatingPassword}
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: '#000000',
                      border: 'none',
                      padding: '11px 22px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      cursor: isUpdatingPassword ? 'wait' : 'pointer'
                    }}
                  >
                    {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>

              {/* Active Devices & Sessions */}
              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '18px' }}>
                <h3 style={{ margin: '0 0 6px 0', fontSize: '1rem', color: '#FFFFFF', fontWeight: 600 }}>
                  Active Devices &amp; Security Sessions
                </h3>
                <p style={{ margin: '0 0 14px 0', fontSize: '0.8rem', color: '#71717A' }}>
                  Devices that are currently signed into your Oldverse TV account.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '8px',
                      padding: '12px 16px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '20px' }}>💻</span>
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#FFFFFF' }}>
                          Current Web Browser Session
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#10B981' }}>Active Now &bull; Signed In via HttpOnly Cookie</div>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.75rem', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', padding: '3px 8px', borderRadius: '4px', fontWeight: 600 }}>
                      THIS DEVICE
                    </span>
                  </div>
                </div>

                <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={handleLogoutAllDevices}
                    style={{
                      background: 'none',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      color: '#EF4444',
                      padding: '9px 16px',
                      borderRadius: '8px',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    Sign Out of All Devices
                  </button>

                  {onOpenCookiePreferences && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCookiePreferences();
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#A1A1AA',
                        fontSize: '0.8125rem',
                        textDecoration: 'underline',
                        cursor: 'pointer'
                      }}
                    >
                      Manage Cookie Privacy Preferences
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          className="account-modal-footer"
          style={{
            padding: '16px 24px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#0A0A0D',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', color: '#71717A' }}>
            <Link href="/legal/privacy" onClick={onClose} style={{ color: 'inherit', textDecoration: 'none' }}>
              Privacy Policy
            </Link>
            <Link href="/legal/terms" onClick={onClose} style={{ color: 'inherit', textDecoration: 'none' }}>
              Terms of Use
            </Link>
            <Link href="/legal/help" onClick={onClose} style={{ color: 'inherit', textDecoration: 'none' }}>
              Help Desk
            </Link>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              logout();
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#EF4444',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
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
    </div>
  );
};
