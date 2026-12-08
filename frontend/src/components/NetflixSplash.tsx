'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';

interface NetflixSplashProps {
  onComplete?: () => void;
}

export const NetflixSplash: React.FC<NetflixSplashProps> = ({ onComplete }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isFading, setIsFading] = useState(false);

  const runSplash = useCallback(() => {
    setIsVisible(true);
    setIsFading(false);

    // Keep it simple: show static logo, then start fade-out at 2.2s, finish at 2.8s
    const tFade = setTimeout(() => {
      setIsFading(true);
    }, 2200);

    const tEnd = setTimeout(() => {
      setIsVisible(false);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('theoldverse_splash_seen', 'true');
      }
      if (onComplete) onComplete();
    }, 2800);

    return () => {
      clearTimeout(tFade);
      clearTimeout(tEnd);
    };
  }, [onComplete]);

  useEffect(() => {
    const seen = typeof window !== 'undefined' ? sessionStorage.getItem('theoldverse_splash_seen') : null;
    if (seen === 'true') {
      setIsVisible(false);
      return;
    }

    const cleanup = runSplash();

    const handleReplay = () => {
      runSplash();
    };

    window.addEventListener('replay-theoldverse-splash', handleReplay);

    return () => {
      if (cleanup) cleanup();
      window.removeEventListener('replay-theoldverse-splash', handleReplay);
    };
  }, [runSplash]);

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={`oldverse-splash-screen ${isFading ? 'fade-out' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="TheOldverse Production Intro"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#FFFFFF',
        zIndex: 99999,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: isFading ? 0 : 1,
        transition: 'opacity 0.6s ease',
        cursor: 'default'
      }}
    >

      {/* Simple, Static Black Logo on Pure White Background - No animation on the logo */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          maxWidth: '90vw'
        }}
      >
        <Image
          src="/assets/theoldverse-logo-black.png"
          alt="The Oldverse Productions"
          width={580}
          height={326}
          priority
          style={{
            maxWidth: '560px',
            width: '84vw',
            height: 'auto',
            objectFit: 'contain'
          }}
        />
      </div>
    </div>
  );
};
