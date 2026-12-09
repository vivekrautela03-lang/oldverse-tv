'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import './PrimeVideoPlayer.css';

export interface SubtitleTrack {
  label: string;
  src: string;
  srcLang: string;
  default?: boolean;
}

export interface PlayerEpisodeItem {
  id: string;
  episodeNumber: number;
  title: string;
  duration: string;
  thumbnail: string;
  videoUrl: string;
}

export interface QualityLevelItem {
  id: string;
  title: string;
  badge?: string;
  description: string;
  bitrateEstimate: string;
}

export const QUALITY_LEVELS: QualityLevelItem[] = [
  { id: 'auto', title: 'Auto', badge: 'AUTO', description: 'Adapts to your connection', bitrateEstimate: 'Adaptive' },
  { id: '1080p', title: '1080p HD', badge: '1080p', description: 'Full HD clarity', bitrateEstimate: '6 Mbps' },
  { id: '720p', title: '720p HD', badge: '720p', description: 'Balanced quality & data', bitrateEstimate: '2.5 Mbps' },
  { id: '480p', title: '480p SD', badge: '480p', description: 'Smooth on mobile data', bitrateEstimate: '1 Mbps' },
  { id: '360p', title: '360p Saver', badge: '360p', description: 'Low data usage', bitrateEstimate: '500 Kbps' }
];

function getQualityStreamUrl(originalSrc: string, qualityId: string): string {
  if (!originalSrc || qualityId === 'auto') return originalSrc;
  if (originalSrc.includes('res.cloudinary.com') && originalSrc.includes('/video/upload/')) {
    const parts = originalSrc.split('/video/upload/');
    if (parts.length === 2) {
      const cleaned = parts[1].replace(/^(?:[a-z0-9_:,]+\/)+(v\d+\/)/i, '$1');
      let transform = '';
      if (qualityId === '1080p') transform = 'w_1920,h_1080,c_limit,q_auto:best/';
      else if (qualityId === '720p') transform = 'w_1280,h_720,c_limit,q_auto:good/';
      else if (qualityId === '480p') transform = 'w_854,h_480,c_limit,q_auto:eco/';
      else if (qualityId === '360p') transform = 'w_640,h_360,c_limit,q_auto:low/';
      else return originalSrc;
      return `${parts[0]}/video/upload/${transform}${cleaned}`;
    }
  }
  return originalSrc;
}

export interface OTVVideoPlayerProps {
  src: string;
  type?: 'video/mp4' | 'application/x-mpegURL';
  title: string;
  episodeTitle?: string;
  poster?: string;
  initialTime?: number;
  subtitles?: SubtitleTrack[];
  episodes?: PlayerEpisodeItem[];
  onSelectEpisode?: (episode: PlayerEpisodeItem) => void;
  autoPlay?: boolean;
  onClose?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onProgressSave?: (currentTime: number, duration: number, percent: number) => void;
}

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const OTVVideoPlayer: React.FC<OTVVideoPlayerProps> = ({
  src,
  type,
  title,
  episodeTitle,
  poster,
  initialTime = 0,
  subtitles = [],
  episodes = [],
  onSelectEpisode,
  autoPlay = true,
  onClose,
  onTimeUpdate,
  onProgressSave
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;
  const onProgressSaveRef = useRef(onProgressSave);
  onProgressSaveRef.current = onProgressSave;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const initialTimeAppliedRef = useRef(false);
  const lastTapLeftRef = useRef<number>(0);
  const lastTapRightRef = useRef<number>(0);
  const enteredNativeFsRef = useRef<boolean>(false);
  const exitingViaButtonRef = useRef<boolean>(false);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Prime Video OTT Features
  const [isLocked, setIsLocked] = useState(false);
  const [showUnlockHint, setShowUnlockHint] = useState(false);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'settings' | 'episodes'>('none');
  const [activeQuality, setActiveQuality] = useState('auto');
  const [activeSubtitle, setActiveSubtitle] = useState('Off');
  const [activeAudio, setActiveAudio] = useState('Original');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [seekRipple, setSeekRipple] = useState<{ side: 'left' | 'right'; key: number } | null>(null);
  const [skipIntroDismissed, setSkipIntroDismissed] = useState(false);
  const [upNextDismissed, setUpNextDismissed] = useState(false);

  // Controls visibility
  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Scrubber hover
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState(0);

  const isHls = Boolean(type === 'application/x-mpegURL' || src.includes('.m3u8'));

  // Determine next episode if available
  const currentEpisodeIndex = episodes.findIndex(
    (ep) => ep.title === episodeTitle || ep.videoUrl === src
  );
  const nextEpisode =
    episodes.length > 1 && currentEpisodeIndex >= 0 && currentEpisodeIndex < episodes.length - 1
      ? episodes[currentEpisodeIndex + 1]
      : null;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const revealControls = useCallback(() => {
    if (isLocked) {
      setShowUnlockHint(true);
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = setTimeout(() => setShowUnlockHint(false), 2600);
      return;
    }
    setControlsVisible(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
      }
    }, 3200);
  }, [isLocked]);

  // Helper: request native fullscreen + automatic landscape orientation on mobile
  const requestFullscreenAndRotate = useCallback(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 960 || window.matchMedia?.('(pointer: coarse)').matches);

    const lockLandscape = () => {
      if (!isMobile) return;
      try {
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        if (orientation?.lock) {
          orientation.lock('landscape').catch(() => {});
        }
      } catch {
        // Unsupported on some browsers (e.g. iOS Safari)
      }
    };

    const target = (document.fullscreenElement ? null : containerRef.current || document.documentElement) as
      | (HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void>;
          msRequestFullscreen?: () => Promise<void>;
        })
      | null;

    if (document.fullscreenElement) {
      enteredNativeFsRef.current = true;
      setIsFullscreen(true);
      lockLandscape();
      return;
    }

    if (target) {
      const req = target.requestFullscreen || target.webkitRequestFullscreen || target.msRequestFullscreen;
      if (req) {
        Promise.resolve(req.call(target))
          .then(() => {
            enteredNativeFsRef.current = true;
            setIsFullscreen(true);
            lockLandscape();
          })
          .catch(() => {
            // Fallback for iOS Safari native video fullscreen
            const vid = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
            if (isMobile && vid?.webkitEnterFullscreen) {
              try {
                vid.webkitEnterFullscreen();
              } catch {
                // Keep 100vw x 100dvh cinema overlay
              }
            }
          });
      }
    }
  }, []);

  // Lock background page scroll + ensure fullscreen & landscape on mount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    requestFullscreenAndRotate();

    return () => {
      document.body.style.overflow = prevOverflow;
      try {
        const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
        orientation?.unlock?.();
      } catch {
        // Safe fallback
      }
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [requestFullscreenAndRotate]);

  // Initialize video / HLS source
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setHasError(false);
    setIsLoading(true);
    setSkipIntroDismissed(false);
    setUpNextDismissed(false);
    initialTimeAppliedRef.current = false;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Read saved playback preference if set in Account
    const savedQuality =
      typeof window !== 'undefined' ? localStorage.getItem('oldverse_playback_quality') : null;
    const initialSrc =
      savedQuality && ['1080p', '720p', '480p', '360p'].includes(savedQuality)
        ? getQualityStreamUrl(src, savedQuality)
        : src;
    if (savedQuality && ['auto', '1080p', '720p', '480p', '360p'].includes(savedQuality)) {
      setActiveQuality(savedQuality);
    }

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true, backBufferLength: 90 });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        if (initialTime > 0 && !initialTimeAppliedRef.current) {
          video.currentTime = initialTime;
          initialTimeAppliedRef.current = true;
        }
        if (autoPlay) {
          video.play().catch(() => {
            video.muted = true;
            setIsMuted(true);
            video.play().catch(() => setIsPlaying(false));
          });
        }
      });

      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad();
          else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
          else {
            setHasError(true);
            setErrorMessage('Could not load video stream.');
            setIsLoading(false);
          }
        }
      });
    } else {
      video.src = initialSrc;
      const onCanPlay = () => {
        setIsLoading(false);
        if (initialTime > 0 && !initialTimeAppliedRef.current) {
          video.currentTime = initialTime;
          initialTimeAppliedRef.current = true;
        }
        if (autoPlay) {
          video.play().catch(() => {
            video.muted = true;
            setIsMuted(true);
            video.play().catch(() => setIsPlaying(false));
          });
        }
      };
      video.addEventListener('canplay', onCanPlay, { once: true });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [src, isHls, autoPlay]);

  // Apply async resume timestamp if fetched after mount
  useEffect(() => {
    if (initialTime > 0 && !initialTimeAppliedRef.current && videoRef.current) {
      videoRef.current.currentTime = initialTime;
      initialTimeAppliedRef.current = true;
    }
  }, [initialTime]);

  // Video & keyboard listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let lastSaved = 0;

    const handleTimeUpdate = () => {
      const cur = video.currentTime || 0;
      const dur = video.duration || 0;
      setCurrentTime(cur);
      setDuration(dur);
      onTimeUpdateRef.current?.(cur, dur);

      if (video.buffered?.length > 0 && dur > 0) {
        setBufferedPercent(Math.min(100, Math.round((video.buffered.end(video.buffered.length - 1) / dur) * 100)));
      }

      if (dur > 0 && Math.abs(cur - lastSaved) >= 4) {
        lastSaved = cur;
        onProgressSaveRef.current?.(cur, dur, Math.min(100, Math.round((cur / dur) * 100)));
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };
    const handlePause = () => {
      setIsPlaying(false);
      setControlsVisible(true);
      const dur = video.duration || 0;
      if (dur > 0) {
        onProgressSaveRef.current?.(video.currentTime || 0, dur, Math.min(100, Math.round(((video.currentTime || 0) / dur) * 100)));
      }
    };
    const handleWaiting = () => setIsLoading(true);
    const handlePlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setControlsVisible(true);
      const dur = video.duration || 0;
      if (dur > 0) onProgressSaveRef.current?.(dur, dur, 100);
    };
    const handleError = () => {
      setIsLoading(false);
      setHasError(true);
      setErrorMessage(video.error?.message || 'Unable to load video stream.');
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    const handleFsChange = () => {
      const activeFs = Boolean(document.fullscreenElement);
      setIsFullscreen(activeFs);
      const isMobile =
        window.innerWidth <= 960 || window.matchMedia?.('(pointer: coarse)').matches;

      if (activeFs) {
        enteredNativeFsRef.current = true;
        if (isMobile) {
          try {
            const orientation = screen.orientation as ScreenOrientation & {
              lock?: (mode: string) => Promise<void>;
            };
            orientation?.lock?.('landscape').catch(() => {});
          } catch {
            // Ignore
          }
        }
      } else {
        try {
          const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
          orientation?.unlock?.();
        } catch {
          // Ignore
        }
        // On mobile: exiting fullscreen (via Back swipe/button) closes the player cleanly one step back
        if (isMobile && enteredNativeFsRef.current && !exitingViaButtonRef.current) {
          enteredNativeFsRef.current = false;
          onCloseRef.current?.();
        }
        exitingViaButtonRef.current = false;
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange as EventListener);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;
      revealControls();
      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        if (video.paused) video.play().catch(() => {});
        else video.pause();
      } else if (e.key === 'ArrowLeft' || e.key === 'j') {
        e.preventDefault();
        video.currentTime = Math.max(0, video.currentTime - 10);
        setSeekRipple({ side: 'left', key: Date.now() });
      } else if (e.key === 'ArrowRight' || e.key === 'l') {
        e.preventDefault();
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
        setSeekRipple({ side: 'right', key: Date.now() });
      } else if (e.key === 'm') {
        e.preventDefault();
        video.muted = !video.muted;
        setIsMuted(video.muted);
      } else if (e.key === 'f') {
        e.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else containerRef.current?.requestFullscreen().catch(() => {});
      } else if (e.key === 'Escape') {
        if (activeDrawer !== 'none') setActiveDrawer('none');
        else if (!document.fullscreenElement) onCloseRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange as EventListener);
      window.removeEventListener('keydown', handleKeyDown);
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
    };
  }, [isLocked, activeDrawer, revealControls]);

  // Actions
  const handleExitPlayer = () => {
    exitingViaButtonRef.current = true;
    try {
      const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orientation?.unlock?.();
    } catch {
      // Ignore
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose?.();
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    revealControls();
    if (video.paused) {
      requestFullscreenAndRotate();
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const skipBy = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    revealControls();
    video.currentTime = Math.max(0, Math.min(video.duration || 0, (video.currentTime || 0) + delta));
    setSeekRipple({ side: delta < 0 ? 'left' : 'right', key: Date.now() });
  };

  const handleZoneClick = (zone: 'left' | 'center' | 'right') => {
    if (isLocked) {
      revealControls();
      return;
    }

    const now = Date.now();
    if (zone === 'left') {
      if (now - lastTapLeftRef.current < 320) {
        skipBy(-10);
        lastTapLeftRef.current = 0;
        return;
      }
      lastTapLeftRef.current = now;
    } else if (zone === 'right') {
      if (now - lastTapRightRef.current < 320) {
        skipBy(10);
        lastTapRightRef.current = 0;
        return;
      }
      lastTapRightRef.current = now;
    }

    // Toggle HUD visibility cleanly (Prime Video style)
    if (controlsVisible) {
      if (isPlaying) setControlsVisible(false);
    } else {
      revealControls();
    }
  };

  const seekFromClientX = (clientX: number, rect: DOMRect) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const target = ratio * duration;
    video.currentTime = target;
    setCurrentTime(target);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const next = !isMuted;
    video.muted = next;
    setIsMuted(next);
    if (!next && volume === 0) {
      setVolume(0.7);
      video.volume = 0.7;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      exitingViaButtonRef.current = true;
      document.exitFullscreen().catch(() => {});
    } else {
      requestFullscreenAndRotate();
    }
  };

  const togglePiP = async () => {
    const video = videoRef.current as (HTMLVideoElement & {
      requestPictureInPicture?: () => Promise<void>;
    }) | null;
    if (!video?.requestPictureInPicture) {
      showToast('Picture-in-Picture not supported on this browser');
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      showToast('Could not start Picture-in-Picture');
    }
  };

  const handleSelectQuality = (qualityId: string) => {
    setActiveQuality(qualityId);
    const opt = QUALITY_LEVELS.find((q) => q.id === qualityId);
    showToast(`Quality: ${opt?.title || qualityId}`);

    const video = videoRef.current;
    if (!video) return;

    if (isHls && hlsRef.current?.levels?.length) {
      if (qualityId === 'auto') {
        hlsRef.current.currentLevel = -1;
      } else {
        const targetH = parseInt(qualityId.replace('p', ''), 10);
        const idx = hlsRef.current.levels.findIndex((l) => l.height === targetH);
        hlsRef.current.currentLevel = idx !== -1 ? idx : -1;
      }
    } else {
      const nextUrl = getQualityStreamUrl(src, qualityId);
      if (nextUrl && video.src !== nextUrl) {
        const savedTime = video.currentTime;
        const wasPlaying = !video.paused;
        video.src = nextUrl;
        video.currentTime = savedTime;
        if (wasPlaying) video.play().catch(() => {});
      }
    }
  };

  const handleSelectSpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
    showToast(`Speed: ${rate}x`);
  };

  const handleSelectSubtitle = (label: string) => {
    setActiveSubtitle(label);
    if (videoRef.current) {
      const tracks = videoRef.current.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].mode = label !== 'Off' && tracks[i].label === label ? 'showing' : 'disabled';
      }
    }
    showToast(`Subtitles: ${label}`);
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const remainingTime = Math.max(0, duration - currentTime);
  const showSkipIntro = !isLocked && !skipIntroDismissed && duration > 45 && currentTime >= 5 && currentTime <= 32;
  const showUpNext = !isLocked && !upNextDismissed && nextEpisode && duration > 30 && remainingTime <= 14;

  const subtitleOptions = ['Off', ...(subtitles.length > 0 ? subtitles.map((s) => s.label) : ['English', 'Hindi'])];

  return (
    <div
      ref={containerRef}
      className={`pv-player-root ${!controlsVisible || isLocked ? 'hud-hidden' : ''} ${
        !controlsVisible && isPlaying && !isLocked ? 'hide-cursor' : ''
      }`}
      onMouseMove={revealControls}
    >
      {/* Fullscreen Video Stage */}
      <div className="pv-video-stage">
        <video
          ref={videoRef}
          className="pv-video-el"
          poster={poster}
          playsInline
          crossOrigin="anonymous"
          style={{ objectFit: fitMode }}
        >
          {subtitles.map((sub, idx) => (
            <track
              key={idx}
              kind="subtitles"
              label={sub.label}
              srcLang={sub.srcLang}
              src={sub.src}
              default={sub.default}
            />
          ))}
        </video>
      </div>

      {/* Interactive Gesture Zones (Double-Tap Left/Right to Seek ±10s, Tap to Toggle Controls) */}
      <div className="pv-gesture-layer">
        <div className="pv-gesture-zone" onClick={() => handleZoneClick('left')} />
        <div
          className="pv-gesture-zone"
          onClick={() => handleZoneClick('center')}
          onDoubleClick={() => !isLocked && toggleFullscreen()}
        />
        <div className="pv-gesture-zone" onClick={() => handleZoneClick('right')} />
      </div>

      {/* Double-tap Seek Ripple */}
      {seekRipple && (
        <div key={seekRipple.key} className={`pv-seek-ripple ${seekRipple.side}`}>
          {seekRipple.side === 'left' ? '« 10s' : '10s »'}
        </div>
      )}

      {/* Top & Bottom Scrims */}
      <div className="pv-hud-scrim-top" />
      <div className="pv-hud-scrim-bottom" />

      {/* Toast Feedback */}
      {toastMsg && <div className="pv-toast">{toastMsg}</div>}

      {/* Buffering Spinner */}
      {isLoading && !hasError && (
        <div className="pv-buffering" aria-label="Buffering">
          <div className="pv-spinner" />
        </div>
      )}

      {/* Locked Screen Unlock Pill */}
      {isLocked && showUnlockHint && (
        <button
          type="button"
          className="pv-unlock-pill"
          onClick={(e) => {
            e.stopPropagation();
            setIsLocked(false);
            setShowUnlockHint(false);
            setControlsVisible(true);
            showToast('Controls Unlocked');
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 9.9-1" />
          </svg>
          <span>Tap to Unlock Controls</span>
        </button>
      )}

      {/* Top Prime Video Navigation Bar */}
      <header className="pv-top-bar" onClick={(e) => e.stopPropagation()}>
        <div className="pv-top-left">
          <button
            type="button"
            className="pv-icon-circle"
            onClick={handleExitPlayer}
            aria-label="Exit Player"
            title="Back (Esc)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="pv-title-stack">
            <h2 className="pv-title-main">{title}</h2>
            {episodeTitle && <p className="pv-title-sub">{episodeTitle}</p>}
          </div>
        </div>

        <div className="pv-top-right">
          {/* Lock Screen Button */}
          <button
            type="button"
            className="pv-pill-btn"
            onClick={() => {
              setIsLocked(true);
              setControlsVisible(false);
              setActiveDrawer('none');
              setShowUnlockHint(true);
              if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
              unlockTimerRef.current = setTimeout(() => setShowUnlockHint(false), 2200);
            }}
            title="Lock Screen"
            aria-label="Lock Screen"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span className="pv-hide-sm">Lock</span>
          </button>

          {/* Zoom Fill / Fit Toggle */}
          <button
            type="button"
            className={`pv-pill-btn ${fitMode === 'cover' ? 'active' : ''}`}
            onClick={() => {
              const next = fitMode === 'contain' ? 'cover' : 'contain';
              setFitMode(next);
              showToast(next === 'cover' ? 'Zoomed to Fill Screen' : 'Original Aspect Ratio');
            }}
            title="Toggle Zoom Fill"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
            <span className="pv-hide-sm">{fitMode === 'cover' ? 'Fill' : 'Fit'}</span>
          </button>

          {/* Episodes Drawer Button */}
          {episodes.length > 0 && (
            <button
              type="button"
              className={`pv-pill-btn ${activeDrawer === 'episodes' ? 'active' : ''}`}
              onClick={() => setActiveDrawer(activeDrawer === 'episodes' ? 'none' : 'episodes')}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              <span className="pv-hide-sm">Episodes</span>
            </button>
          )}

          {/* Audio, Subtitles, Quality & Speed Unified Settings */}
          <button
            type="button"
            className={`pv-pill-btn ${activeDrawer === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveDrawer(activeDrawer === 'settings' ? 'none' : 'settings')}
            aria-label="Player Settings"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
            </svg>
            <span className="pv-hide-sm">Settings</span>
          </button>
        </div>
      </header>

      {/* Prime Video Center Controls (Rewind 10s | Play/Pause | Forward 10s) */}
      {!hasError && (
        <div className="pv-center-controls" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="pv-skip-btn"
            onClick={() => skipBy(-10)}
            aria-label="Rewind 10 seconds"
            title="Rewind 10s"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <polyline points="3 3 3 8 8 8" />
            </svg>
            <span className="pv-skip-num">10</span>
          </button>

          <button
            type="button"
            className="pv-play-btn-lg"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4.2" height="16" rx="1" />
                <rect x="13.8" y="4" width="4.2" height="16" rx="1" />
              </svg>
            ) : (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '3px' }}>
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="pv-skip-btn"
            onClick={() => skipBy(10)}
            aria-label="Forward 10 seconds"
            title="Forward 10s"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
              <polyline points="21 3 21 8 16 8" />
            </svg>
            <span className="pv-skip-num">10</span>
          </button>
        </div>
      )}

      {/* Floating Skip Intro Pill */}
      {showSkipIntro && (
        <button
          type="button"
          className="pv-skip-intro-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (videoRef.current) videoRef.current.currentTime = Math.min(duration - 2, 35);
            setSkipIntroDismissed(true);
            showToast('Skipped Intro');
          }}
        >
          <span>Skip Intro</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="13 17 18 12 13 7" />
            <polyline points="6 17 11 12 6 7" />
          </svg>
        </button>
      )}

      {/* Up Next Episode Card */}
      {showUpNext && nextEpisode && (
        <div className="pv-upnext-card" onClick={(e) => e.stopPropagation()}>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#38BDF8', letterSpacing: '0.08em' }}>
            UP NEXT
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <img src={nextEpisode.thumbnail} alt={nextEpisode.title} className="pv-episode-thumb" />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {nextEpisode.title}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#9CA3AF', marginTop: '2px' }}>{nextEpisode.duration}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '8px',
                border: 'none',
                background: '#FFFFFF',
                color: '#00050D',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
              onClick={() => onSelectEpisode?.(nextEpisode)}
            >
              ▶ Play Next
            </button>
            <button
              type="button"
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'transparent',
                color: '#E4E4E7',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
              onClick={() => setUpNextDismissed(true)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Bottom Scrubber & Controls */}
      <footer className="pv-bottom-bar" onClick={(e) => e.stopPropagation()}>
        {/* Interactive Timeline */}
        <div
          className="pv-scrubber-wrap"
          onClick={(e) => seekFromClientX(e.clientX, e.currentTarget.getBoundingClientRect())}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            setHoverPercent(ratio * 100);
            setHoverTime(ratio * duration);
          }}
          onMouseLeave={() => setHoverTime(null)}
          onTouchMove={(e) => {
            const touch = e.touches[0];
            if (touch) seekFromClientX(touch.clientX, e.currentTarget.getBoundingClientRect());
          }}
        >
          {hoverTime !== null && (
            <div className="pv-hover-time" style={{ left: `${hoverPercent}%` }}>
              {formatTime(hoverTime)}
            </div>
          )}
          <div className="pv-scrubber-rail">
            <div className="pv-scrubber-buffered" style={{ width: `${bufferedPercent}%` }} />
            <div className="pv-scrubber-played" style={{ width: `${progressPercent}%` }} />
            <div className="pv-scrubber-thumb" style={{ left: `${progressPercent}%` }} />
          </div>
        </div>

        {/* Bottom Action Row */}
        <div className="pv-bottom-row">
          <div className="pv-bottom-left">
            <button type="button" className="pv-ctrl-btn" onClick={toggleMute} aria-label={isMuted ? 'Unmute' : 'Mute'}>
              {isMuted || volume === 0 ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
              )}
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="pv-volume-slider"
              aria-label="Volume"
            />

            <span className="pv-time-readout">
              {formatTime(currentTime)}{' '}
              <span className="pv-time-muted">/ -{formatTime(remainingTime)}</span>
            </span>
          </div>

          <div className="pv-bottom-right">
            {nextEpisode && onSelectEpisode && (
              <button
                type="button"
                className="pv-ctrl-btn"
                onClick={() => onSelectEpisode(nextEpisode)}
                title={`Next: ${nextEpisode.title}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 4 15 12 5 20 5 4" />
                  <rect x="17" y="5" width="2.5" height="14" />
                </svg>
                <span className="pv-hide-sm">Next Ep</span>
              </button>
            )}

            <button type="button" className="pv-ctrl-btn" onClick={togglePiP} title="Picture-in-Picture">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <rect x="11" y="11" width="8" height="6" rx="1" fill="currentColor" />
              </svg>
            </button>

            <button
              type="button"
              className="pv-ctrl-btn"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polyline points="4 14 10 14 10 20" />
                  <polyline points="20 10 14 10 14 4" />
                  <line x1="14" y1="10" x2="21" y2="3" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polyline points="15 3 21 3 21 9" />
                  <polyline points="9 21 3 21 3 15" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Side Drawer: Settings (Quality, Speed, Subtitles, Audio) */}
      {activeDrawer === 'settings' && (
        <div className="pv-drawer-backdrop" onClick={() => setActiveDrawer('none')}>
          <div className="pv-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="pv-drawer-header">
              <h3 className="pv-drawer-title">Playback Settings</h3>
              <button
                type="button"
                className="pv-icon-circle"
                style={{ width: '32px', height: '32px' }}
                onClick={() => setActiveDrawer('none')}
                aria-label="Close Settings"
              >
                &times;
              </button>
            </div>

            <div className="pv-setting-group">
              <span className="pv-setting-label">Video Quality</span>
              <div className="pv-option-grid">
                {QUALITY_LEVELS.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    className={`pv-option-chip ${activeQuality === q.id ? 'active' : ''}`}
                    onClick={() => handleSelectQuality(q.id)}
                  >
                    {q.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="pv-setting-group">
              <span className="pv-setting-label">Playback Speed</span>
              <div className="pv-option-grid">
                {PLAYBACK_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    className={`pv-option-chip ${playbackRate === rate ? 'active' : ''}`}
                    onClick={() => handleSelectSpeed(rate)}
                  >
                    {rate === 1 ? 'Normal (1x)' : `${rate}x`}
                  </button>
                ))}
              </div>
            </div>

            <div className="pv-setting-group">
              <span className="pv-setting-label">Audio Track</span>
              <div className="pv-option-grid">
                {['Original', 'Hindi', 'English'].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    className={`pv-option-chip ${activeAudio === lang ? 'active' : ''}`}
                    onClick={() => {
                      setActiveAudio(lang);
                      showToast(`Audio: ${lang}`);
                    }}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="pv-setting-group">
              <span className="pv-setting-label">Subtitles</span>
              <div className="pv-option-grid">
                {subtitleOptions.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    className={`pv-option-chip ${activeSubtitle === sub ? 'active' : ''}`}
                    onClick={() => handleSelectSubtitle(sub)}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Side Drawer: Episodes */}
      {activeDrawer === 'episodes' && episodes.length > 0 && (
        <div className="pv-drawer-backdrop" onClick={() => setActiveDrawer('none')}>
          <div className="pv-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="pv-drawer-header">
              <h3 className="pv-drawer-title">Episodes ({episodes.length})</h3>
              <button
                type="button"
                className="pv-icon-circle"
                style={{ width: '32px', height: '32px' }}
                onClick={() => setActiveDrawer('none')}
                aria-label="Close Episodes"
              >
                &times;
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {episodes.map((ep) => {
                const isCurrent = ep.title === episodeTitle;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    className={`pv-episode-row ${isCurrent ? 'active' : ''}`}
                    onClick={() => {
                      onSelectEpisode?.(ep);
                      setActiveDrawer('none');
                    }}
                  >
                    <img src={ep.thumbnail} alt={ep.title} className="pv-episode-thumb" />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{ep.title}</div>
                      <div style={{ fontSize: '0.73rem', color: '#9CA3AF', marginTop: '3px' }}>
                        Episode {ep.episodeNumber} &bull; {ep.duration}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Error Recovery Overlay */}
      {hasError && (
        <div className="pv-error-box" onClick={(e) => e.stopPropagation()}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Playback Interrupted</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#9CA3AF' }}>
            {errorMessage || 'Could not load video right now. Check your connection and retry.'}
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '6px' }}>
            <button
              type="button"
              style={{
                padding: '9px 18px',
                borderRadius: '9px',
                border: 'none',
                background: '#FFFFFF',
                color: '#00050D',
                fontWeight: 800,
                cursor: 'pointer'
              }}
              onClick={() => {
                setHasError(false);
                setIsLoading(true);
                videoRef.current?.load();
                videoRef.current?.play().catch(() => {});
              }}
            >
              Retry
            </button>
            <button
              type="button"
              style={{
                padding: '9px 18px',
                borderRadius: '9px',
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'transparent',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer'
              }}
              onClick={handleExitPlayer}
            >
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
