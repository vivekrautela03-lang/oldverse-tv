'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import './InstallAppPopup.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'oldverse_install_popup_dismissed_at';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const InstallAppPopup: React.FC = () => {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<'android' | 'ios' | 'desktop'>('desktop');
  const [isVisible, setIsVisible] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [hasApkDownload, setHasApkDownload] = useState(false);

  // Register lightweight service worker for native PWA installability
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Never show on admin routes
    if (pathname?.startsWith('/admin')) return;

    // Never show if already running as installed PWA or inside native Capacitor Android/iOS app
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as any).standalone) ||
      Boolean((window as any).Capacitor?.isNativePlatform?.());

    if (isStandalone) return;

    // Respect recent dismissal
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) {
        return;
      }
    } catch {
      // Ignore storage restrictions
    }

    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const isAndroid = /Android/i.test(ua);
    const detected: 'android' | 'ios' | 'desktop' = isIos ? 'ios' : isAndroid ? 'android' : 'desktop';
    setPlatform(detected);

    // Check whether direct Android APK is hosted under /downloads/oldverse-tv.apk
    if (isAndroid) {
      fetch('/downloads/oldverse-tv.apk', { method: 'HEAD' })
        .then((res) => {
          if (res.ok) setHasApkDownload(true);
        })
        .catch(() => {});
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    const onAppInstalled = () => {
      setIsVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    // On iOS Safari or Android (where APK/install guide is available), show gently after 2.8s
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (isIos || isAndroid) {
      timer = setTimeout(() => {
        setIsVisible(true);
      }, 2800);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      if (timer) clearTimeout(timer);
    };
  }, [pathname]);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setIsInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsVisible(false);
      }
    } catch {
      // Ignore prompt cancel
    } finally {
      setDeferredPrompt(null);
      setIsInstalling(false);
    }
  };

  if (!isVisible) return null;

  return (
    <aside className="ov-install-backdrop" role="dialog" aria-label="Install Oldverse TV App">
      <div className="ov-install-card">
        <div className="ov-install-top">
          <div className="ov-install-icon-box">
            <img src="/assets/tov-monogram-white.png" alt="Oldverse TV" />
          </div>
          <div className="ov-install-info">
            <div className="ov-install-badge">
              <span>●</span>
              <span>OLDVERSE TV APP</span>
            </div>
            <h3 className="ov-install-title">Install Oldverse TV</h3>
            <p className="ov-install-sub">
              {platform === 'ios'
                ? 'Add Oldverse TV to your iPhone Home Screen for fullscreen cinema playback.'
                : 'Install directly on your device for instant fullscreen streaming & quick launch.'}
            </p>
          </div>
          <button
            type="button"
            className="ov-install-close"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
          >
            &times;
          </button>
        </div>

        {platform === 'ios' ? (
          <>
            <div className="ov-install-ios-steps">
              <div className="ov-install-ios-step">
                <span className="ov-install-step-num">1</span>
                <span>
                  Tap the <strong>Share</strong> icon in Safari&apos;s toolbar below
                </span>
              </div>
              <div className="ov-install-ios-step">
                <span className="ov-install-step-num">2</span>
                <span>
                  Scroll and tap <strong>Add to Home Screen</strong>
                </span>
              </div>
            </div>
            <div className="ov-install-actions">
              <button type="button" className="ov-install-primary" onClick={handleDismiss}>
                Got It
              </button>
            </div>
          </>
        ) : (
          <div className="ov-install-actions">
            {deferredPrompt ? (
              <button
                type="button"
                className="ov-install-primary"
                onClick={handleInstallClick}
                disabled={isInstalling}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>{isInstalling ? 'Installing...' : 'Install App'}</span>
              </button>
            ) : hasApkDownload ? (
              <a
                href="/downloads/oldverse-tv.apk"
                download="Oldverse-TV.apk"
                className="ov-install-primary"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Download Android App (APK)</span>
              </a>
            ) : (
              <button type="button" className="ov-install-primary" onClick={handleDismiss}>
                Tap Browser Menu (⋮) → Install App
              </button>
            )}

            {deferredPrompt && hasApkDownload && (
              <a
                href="/downloads/oldverse-tv.apk"
                download="Oldverse-TV.apk"
                className="ov-install-secondary"
              >
                APK
              </a>
            )}

            <button type="button" className="ov-install-secondary" onClick={handleDismiss}>
              Not Now
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
