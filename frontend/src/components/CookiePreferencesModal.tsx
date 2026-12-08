'use client';

import React, { useState, useEffect } from 'react';

export interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  functional: boolean;
  marketing: boolean;
  timestamp: string;
}

const DEFAULT_PREFERENCES: CookiePreferences = {
  essential: true,
  analytics: true,
  functional: true,
  marketing: false,
  timestamp: ''
};

const STORAGE_KEY = 'oldverse_cookie_preferences';

export function getStoredCookiePreferences(): CookiePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveCookiePreferences(prefs: CookiePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...prefs, timestamp: new Date().toISOString() }));
  } catch {
    // Ignore storage errors
  }
}

interface CookiePreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  isHindi?: boolean;
}

export const CookiePreferencesModal: React.FC<CookiePreferencesModalProps> = ({
  isOpen,
  onClose,
  isHindi = false
}) => {
  const [preferences, setPreferences] = useState<CookiePreferences>(DEFAULT_PREFERENCES);
  const [savedNotification, setSavedNotification] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const stored = getStoredCookiePreferences();
      if (stored) {
        setPreferences(stored);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (customPrefs: CookiePreferences) => {
    saveCookiePreferences(customPrefs);
    setPreferences(customPrefs);
    setSavedNotification(true);
    setTimeout(() => {
      setSavedNotification(false);
      onClose();
    }, 800);
  };

  const handleAcceptAll = () => {
    handleSave({
      essential: true,
      analytics: true,
      functional: true,
      marketing: true,
      timestamp: new Date().toISOString()
    });
  };

  const handleRejectNonEssential = () => {
    handleSave({
      essential: true,
      analytics: false,
      functional: false,
      marketing: false,
      timestamp: new Date().toISOString()
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          backgroundColor: '#121216',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '12px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>
              {isHindi ? 'कुकी प्राथमिकता केंद्र' : 'Cookie Preference Centre'}
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#A1A1AA' }}>
              {isHindi ? 'अपनी गोपनीयता और डेटा प्राथमिकताओं को कस्टमाइज़ करें' : 'Manage your privacy and data collection preferences on Oldverse TV'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#A1A1AA',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            ✕
          </button>
        </div>

        {/* Categories List */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Category 1: Essential */}
          <div
            style={{
              padding: '14px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.06)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '14px' }}>
                {isHindi ? '1. आवश्यक कुकीज़ (Essential)' : '1. Strictly Necessary Cookies'}
              </strong>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#10B981',
                  background: 'rgba(16, 185, 129, 0.15)',
                  padding: '2px 8px',
                  borderRadius: '4px'
                }}
              >
                {isHindi ? 'सदैव सक्रिय' : 'Always Active'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: '#A1A1AA', lineHeight: '1.4' }}>
              {isHindi
                ? 'सुरक्षित सत्र प्रमाणीकरण (otv_session), CSRF सुरक्षा और वीडियो प्लेयर एक्सेस के लिए आवश्यक।'
                : 'Required for secure login authentication (otv_session), CSRF defence, and player streaming integrity.'}
            </p>
          </div>

          {/* Category 2: Analytics & Performance */}
          <div
            style={{
              padding: '14px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.06)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '14px' }}>
                {isHindi ? '2. एनालिटिक्स एवं परफॉरमेंस' : '2. Analytics & Streaming Diagnostics'}
              </strong>
              <label style={{ position: 'relative', display: 'inline-block', width: '38px', height: '22px' }}>
                <input
                  type="checkbox"
                  checked={preferences.analytics}
                  onChange={(e) => setPreferences({ ...preferences, analytics: e.target.checked })}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span
                  style={{
                    position: 'absolute',
                    cursor: 'pointer',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: preferences.analytics ? '#FFFFFF' : '#27272A',
                    transition: '0.2s',
                    borderRadius: '22px'
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      height: '16px',
                      width: '16px',
                      left: preferences.analytics ? '19px' : '3px',
                      bottom: '3px',
                      backgroundColor: 'white',
                      transition: '0.2s',
                      borderRadius: '50%'
                    }}
                  />
                </span>
              </label>
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: '#A1A1AA', lineHeight: '1.4' }}>
              {isHindi
                ? 'स्ट्रीम बफरिंग, वीडियो लोड समय और प्लेबैक त्रुटियों को मापने में मदद करता है।'
                : 'Measures playback error rates, adaptive CDN bitrate switching, and video buffer health.'}
            </p>
          </div>

          {/* Category 3: Functional Preferences */}
          <div
            style={{
              padding: '14px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.06)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '14px' }}>
                {isHindi ? '3. कार्यात्मक प्राथमिकताएं' : '3. Functional Preferences'}
              </strong>
              <label style={{ position: 'relative', display: 'inline-block', width: '38px', height: '22px' }}>
                <input
                  type="checkbox"
                  checked={preferences.functional}
                  onChange={(e) => setPreferences({ ...preferences, functional: e.target.checked })}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span
                  style={{
                    position: 'absolute',
                    cursor: 'pointer',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: preferences.functional ? '#FFFFFF' : '#27272A',
                    transition: '0.2s',
                    borderRadius: '22px'
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      height: '16px',
                      width: '16px',
                      left: preferences.functional ? '19px' : '3px',
                      bottom: '3px',
                      backgroundColor: 'white',
                      transition: '0.2s',
                      borderRadius: '50%'
                    }}
                  />
                </span>
              </label>
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: '#A1A1AA', lineHeight: '1.4' }}>
              {isHindi
                ? 'आपकी भाषा पसंद, ऑडियो वॉल्यूम और उपशीर्षक प्राथमिकताओं को याद रखता है।'
                : 'Stores your preferred interface language, audio volume level, and subtitle styling across visits.'}
            </p>
          </div>

          {/* Category 4: Marketing / Targeted Ads */}
          <div
            style={{
              padding: '14px',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.06)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong style={{ color: '#FFFFFF', fontSize: '14px' }}>
                {isHindi ? '4. विज्ञापन एवं विपणन' : '4. Advertising & Marketing'}
              </strong>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#71717A',
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '2px 8px',
                  borderRadius: '4px'
                }}
              >
                {isHindi ? 'अक्षम (कोई विज्ञापन नहीं)' : 'None Deployed'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: '#A1A1AA', lineHeight: '1.4' }}>
              {isHindi
                ? 'Oldverse TV पर कोई तृतीय-पक्ष विज्ञापन ट्रैकर या वाणिज्यिक मार्केटिंग कुकीज़ सक्रिय नहीं हैं।'
                : 'Oldverse TV does not deploy cross-site tracking cookies or third-party marketing ad networks.'}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: '#0E0E12',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          {savedNotification ? (
            <span style={{ color: '#10B981', fontSize: '13px', fontWeight: 600 }}>
              ✓ {isHindi ? 'प्राथमिकताएं सहेजी गईं!' : 'Preferences saved successfully!'}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleRejectNonEssential}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '6px',
                color: '#A1A1AA',
                padding: '8px 14px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {isHindi ? 'केवल आवश्यक स्वीकारें' : 'Reject Non-Essential'}
            </button>
          )}

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleSave(preferences)}
              style={{
                background: '#27272A',
                border: 'none',
                borderRadius: '6px',
                color: '#FFFFFF',
                padding: '8px 16px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {isHindi ? 'प्राथमिकताएं सहेजें' : 'Save Preferences'}
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              style={{
                background: '#FFFFFF',
                border: 'none',
                borderRadius: '6px',
                color: '#000000',
                padding: '8px 16px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {isHindi ? 'सभी स्वीकार करें' : 'Accept All'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
