'use client';

import React, { useState, useEffect } from 'react';
import './MusicComingSoon.css';

interface SpotifyMusicViewProps {
  onPlayVideo?: (videoUrl: string, title: string) => void;
}

export const SpotifyMusicView: React.FC<SpotifyMusicViewProps> = () => {
  const [isNotified, setIsNotified] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem('oldverse_music_early_access') === 'true') {
        setIsNotified(true);
      }
    } catch {
      // Safe fallback
    }
  }, []);

  const handleToggleNotify = () => {
    const next = !isNotified;
    setIsNotified(next);
    try {
      localStorage.setItem('oldverse_music_early_access', String(next));
    } catch {
      // Safe fallback
    }
  };

  return (
    <main className="ov-music-soon" aria-label="Oldverse Music TV Coming Soon">
      <div className="ov-music-card">
        <div className="ov-music-pill">
          <span className="ov-pulse-dot" />
          <span>Oldverse Music TV</span>
        </div>

        <div className="ov-mascot-wrap">
          <img
            src="/assets/music-tv-mascot.jpg"
            alt="TheOldverse Music TV Coming Soon"
            className="ov-mascot-img"
          />
        </div>

        <h1 className="ov-music-heading">Music TV is Coming Soon</h1>

        <p className="ov-music-lead">
          Original soundtracks, 4K music videos, and studio sessions are tuning up right now on TheOldverse TV.
        </p>

        <button
          type="button"
          className={`ov-notify-btn ${isNotified ? 'notified' : ''}`}
          onClick={handleToggleNotify}
        >
          {isNotified ? (
            <>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>You&apos;ll Be Notified</span>
            </>
          ) : (
            <>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span>Notify Me</span>
            </>
          )}
        </button>

        {isNotified && (
          <p className="ov-notify-note">
            We&apos;ll let you know as soon as Oldverse Music TV goes live.
          </p>
        )}
      </div>
    </main>
  );
};
