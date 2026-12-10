'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Native Capacitor Mobile Runtime Bridge (Android & iOS)
 * Zero-impact on web browsers: activates ONLY when Capacitor.isNativePlatform() is true.
 * Handles Status Bar, Splash Screen, Android Hardware Back Button (protecting active video),
 * Deep Links (oldversetv:// & https://oldverse-tv.vercel.app), and Network offline recovery.
 */
export const NativeMobileBridge: React.FC = () => {
  const router = useRouter();
  const [isOffline, setIsOffline] = useState(false);
  const [exitToast, setExitToast] = useState(false);
  const lastBackPressRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cap = (window as any).Capacitor;
    if (!cap?.isNativePlatform?.()) return;

    const plugins = cap.Plugins || {};
    const cleanups: Array<() => void> = [];

    // 1. Style native Status Bar (Obsidian dark + light icons)
    if (plugins.StatusBar) {
      plugins.StatusBar.setStyle?.({ style: 'DARK' }).catch(() => {});
      plugins.StatusBar.setBackgroundColor?.({ color: '#08080A' }).catch(() => {});
    }

    // 2. Hide native Splash Screen once React hydrated cleanly
    if (plugins.SplashScreen) {
      plugins.SplashScreen.hide?.({ fadeOutDuration: 300 }).catch(() => {});
    }

    // 3. Real-time Network connectivity monitoring
    if (plugins.Network) {
      plugins.Network.getStatus?.()
        .then((status: { connected?: boolean }) => {
          setIsOffline(status?.connected === false);
        })
        .catch(() => {});

      const netListener = plugins.Network.addListener?.(
        'networkStatusChange',
        (status: { connected?: boolean }) => {
          setIsOffline(status?.connected === false);
        }
      );
      if (netListener?.then) {
        netListener.then((h: any) => cleanups.push(() => h?.remove?.())).catch(() => {});
      }
    }

    // 4. Deep Link Handler (oldversetv:// and App Links / Universal Links)
    if (plugins.App) {
      const urlListener = plugins.App.addListener?.('appUrlOpen', (event: { url?: string }) => {
        if (!event?.url) return;
        try {
          const parsed = new URL(event.url);
          const targetPath = `${parsed.pathname || '/home'}${parsed.search || ''}${parsed.hash || ''}`;
          if (targetPath.startsWith('/')) {
            router.push(targetPath);
          }
        } catch {
          // Ignore malformed deep link
        }
      });
      if (urlListener?.then) {
        urlListener.then((h: any) => cleanups.push(() => h?.remove?.())).catch(() => {});
      }

      // 5. Intelligent Android Hardware Back Button Handler
      // - Never unexpectedly closes an active fullscreen video session
      // - Steps back through modals/history cleanly
      // - Double-tap back from homepage minimizes the app
      const backListener = plugins.App.addListener?.('backButton', ({ canGoBack }: { canGoBack?: boolean }) => {
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
          return;
        }

        const activeVideo = document.querySelector('video');
        const isPlayerOpen = Boolean(document.querySelector('.prime-player-overlay, .otv-player-fullscreen'));
        if (isPlayerOpen && activeVideo) {
          window.history.back();
          return;
        }

        const path = window.location.pathname;
        if ((canGoBack || window.history.length > 1) && path !== '/home' && path !== '/') {
          window.history.back();
          return;
        }

        if (window.history.state && window.history.state.otvStep) {
          window.history.back();
          return;
        }

        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          plugins.App.minimizeApp?.().catch(() => plugins.App.exitApp?.());
        } else {
          lastBackPressRef.current = now;
          setExitToast(true);
          setTimeout(() => setExitToast(false), 2000);
        }
      });
      if (backListener?.then) {
        backListener.then((h: any) => cleanups.push(() => h?.remove?.())).catch(() => {});
      }
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [router]);

  if (!isOffline && !exitToast) return null;

  return (
    <>
      {isOffline && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            top: 'calc(10px + env(safe-area-inset-top, 0px))',
            left: '14px',
            right: '14px',
            zIndex: 99995,
            background: 'rgba(229, 9, 20, 0.94)',
            color: '#FFFFFF',
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.82rem',
            fontWeight: 700,
            textAlign: 'center',
            boxShadow: '0 10px 30px rgba(0,0,0,0.6)'
          }}
        >
          No internet connection — waiting to reconnect to Oldverse TV...
        </div>
      )}
      {exitToast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99995,
            background: 'rgba(17, 17, 21, 0.94)',
            border: '1px solid rgba(255,255,255,0.16)',
            color: '#FFFFFF',
            padding: '9px 18px',
            borderRadius: '999px',
            fontSize: '0.8rem',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            boxShadow: '0 12px 32px rgba(0,0,0,0.7)'
          }}
        >
          Press back again to minimize Oldverse TV
        </div>
      )}
    </>
  );
};
