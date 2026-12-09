'use client';

import React, { useState, useEffect, useRef } from 'react';
import './MusicComingSoon.css';

interface SpotifyMusicViewProps {
  onPlayVideo?: (videoUrl: string, title: string) => void;
}

const UPCOMING_RELEASES = [
  {
    id: 'ost-ajnabee',
    title: 'AJNABEE — Original Soundtrack',
    genre: 'Acoustic Indie • Hindi',
    description: 'Chai & Baatein, Rastey Anjaane, and soulful unplugged melodies from Season 1.',
    image: '/assets/ajnabee-hero-backdrop.jpg',
    tag: 'SERIES OST',
    baseCount: 1240
  },
  {
    id: 'ost-kirdar',
    title: 'KIRDAR AUR KHAT — Noir Score',
    genre: 'Orchestral & Flute',
    description: 'Atmospheric string arrangements and haunting midnight themes composed in-house.',
    image: '/assets/kirdar-aur-katha-backdrop.jpg',
    tag: 'STUDIO SCORE',
    baseCount: 890
  },
  {
    id: 'ost-nishaan',
    title: 'NISHAAN — Dark Synth Anthem',
    genre: 'Thriller • Cinematic Bass',
    description: 'Pulse-pounding suspense cues and the signature Awakening theme.',
    image: '/assets/nishaan-hero-backdrop.jpg',
    tag: 'ORIGINAL EP',
    baseCount: 1085
  }
];

const UPCOMING_FEATURES = [
  {
    title: 'Spatial Studio Audio',
    desc: 'Crystal-clear lossless soundtracks mastered for headphones and home speakers.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
      </svg>
    )
  },
  {
    title: '4K Music Videos',
    desc: 'Official full-length music videos, lyric films, and exclusive director cuts.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" />
      </svg>
    )
  },
  {
    title: 'Unplugged Live Sets',
    desc: 'Intimate acoustic studio performances by Oldverse composers and indie artists.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" />
      </svg>
    )
  },
  {
    title: 'Synced Lyrics',
    desc: 'Real-time line-by-line Hindi & English lyrics synced with every soundtrack.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    )
  }
];

export const SpotifyMusicView: React.FC<SpotifyMusicViewProps> = () => {
  const [isNotified, setIsNotified] = useState(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem('oldverse_music_early_access') === 'true') {
        setIsNotified(true);
      }
      const savedLikes = localStorage.getItem('oldverse_music_likes');
      if (savedLikes) {
        const parsed = JSON.parse(savedLikes);
        if (Array.isArray(parsed)) setLikedIds(parsed);
      }
    } catch {
      // Safe fallback
    }
  }, []);

  const stopPreview = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    setIsPreviewPlaying(false);
  };

  const toggleSoundscapePreview = () => {
    if (isPreviewPlaying) {
      stopPreview();
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const chords = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [196.0, 246.94, 293.66, 392.0]   // G6
      ];

      let step = 0;

      const triggerChord = () => {
        if (!audioCtxRef.current) return;
        const now = audioCtxRef.current.currentTime;
        const notes = chords[step % chords.length];
        step++;

        notes.forEach((freq, idx) => {
          const osc = audioCtxRef.current!.createOscillator();
          const gain = audioCtxRef.current!.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.045 : 0.025, now + 0.35);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

          osc.connect(gain);
          gain.connect(audioCtxRef.current!.destination);
          osc.start(now + idx * 0.06);
          osc.stop(now + 2.6);
        });
      };

      triggerChord();
      synthIntervalRef.current = setInterval(triggerChord, 2600);
      setIsPreviewPlaying(true);
    } catch {
      setIsPreviewPlaying(false);
    }
  };

  useEffect(() => {
    return () => {
      if (synthIntervalRef.current) clearInterval(synthIntervalRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleToggleNotify = () => {
    const next = !isNotified;
    setIsNotified(next);
    try {
      localStorage.setItem('oldverse_music_early_access', String(next));
    } catch {
      // Ignore storage error
    }
  };

  const handleToggleLike = (id: string) => {
    setLikedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('oldverse_music_likes', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  return (
    <main className="ov-music-soon" aria-label="Oldverse Music TV Launching Soon">
      <div className="ov-music-container">
        {/* Hero Stage */}
        <section className="ov-music-hero">
          <div>
            <div className="ov-music-pill">
              <span className="ov-pulse-dot" />
              <span>Oldverse Music TV &bull; Launching Soon</span>
            </div>

            <h1 className="ov-music-heading">
              The Sound of Oldverse{' '}
              <span className="ov-music-gradient-text">Is Almost Here.</span>
            </h1>

            <p className="ov-music-lead">
              We&apos;re crafting an all-new home for Oldverse Original Soundtracks, 4K music videos,
              unplugged indie sessions, and Dolby spatial scores — launching soon right inside TheOldverse TV.
            </p>

            <div className="ov-music-cta-row">
              <button
                type="button"
                className={`ov-music-btn-primary ${isPreviewPlaying ? 'playing' : ''}`}
                onClick={toggleSoundscapePreview}
              >
                {isPreviewPlaying ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                    <span>Pause Studio Teaser</span>
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>Play Studio Teaser</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className={`ov-music-btn-secondary ${isNotified ? 'notified' : ''}`}
                onClick={handleToggleNotify}
              >
                {isNotified ? '✓ On Early Access List' : 'Notify Me at Launch'}
              </button>
            </div>
          </div>

          {/* Spinning Vinyl + Live Equalizer */}
          <div className="ov-music-visual">
            <div className="ov-vinyl-stage">
              <div className="ov-vinyl-glow" />
              <div className={`ov-vinyl-disc ${isPreviewPlaying ? 'fast' : ''}`}>
                <div className="ov-vinyl-label">
                  <div className="ov-vinyl-spindle" />
                  <span>OLDVERSE</span>
                  <span style={{ opacity: 0.75, fontSize: '0.46rem' }}>MUSIC TV</span>
                </div>
              </div>
            </div>

            <div className={`ov-eq-bars ${isPreviewPlaying ? 'active' : ''}`} aria-hidden="true">
              {Array.from({ length: 9 }).map((_, idx) => (
                <span key={idx} className="ov-eq-bar" />
              ))}
            </div>
          </div>
        </section>

        {/* Upcoming Original Soundtracks */}
        <section>
          <div className="ov-music-section-head">
            <h2 className="ov-music-section-title">Dropping at Launch</h2>
            <p className="ov-music-section-sub">Tap ♥ to save your most anticipated soundtrack</p>
          </div>

          <div className="ov-ost-grid">
            {UPCOMING_RELEASES.map((item) => {
              const liked = likedIds.includes(item.id);
              return (
                <article key={item.id} className="ov-ost-card">
                  <div className="ov-ost-thumb-wrap">
                    <img src={item.image} alt={item.title} className="ov-ost-thumb" />
                    <span className="ov-ost-tag">{item.tag}</span>
                  </div>
                  <div className="ov-ost-body">
                    <h3 className="ov-ost-title">{item.title}</h3>
                    <p className="ov-ost-desc">{item.description}</p>
                    <div className="ov-ost-footer">
                      <span className="ov-ost-genre">{item.genre}</span>
                      <button
                        type="button"
                        className={`ov-ost-like-btn ${liked ? 'liked' : ''}`}
                        onClick={() => handleToggleLike(item.id)}
                      >
                        <span>{liked ? '♥' : '♡'}</span>
                        <span>{(item.baseCount + (liked ? 1 : 0)).toLocaleString()}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Feature Highlights */}
        <section>
          <div className="ov-music-section-head">
            <h2 className="ov-music-section-title">What&apos;s Coming to Music TV</h2>
          </div>

          <div className="ov-music-features-grid">
            {UPCOMING_FEATURES.map((feat) => (
              <div key={feat.title} className="ov-music-feature-card">
                <div className="ov-music-feature-icon">{feat.icon}</div>
                <h3 className="ov-music-feature-title">{feat.title}</h3>
                <p className="ov-music-feature-desc">{feat.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};
