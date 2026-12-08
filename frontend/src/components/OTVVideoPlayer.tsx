'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';

export interface SubtitleTrack {
  label: string;
  src: string;
  srcLang: string;
  default?: boolean;
}

export interface QualityLevelItem {
  id: string;
  title: string;
  badge?: string;
  description: string;
  bitrateEstimate: string;
}

export const QUALITY_LEVELS: QualityLevelItem[] = [
  {
    id: 'auto',
    title: 'Auto (Recommended)',
    badge: 'SMART',
    description: 'Dynamic adaptation based on connection speed',
    bitrateEstimate: 'Adaptive'
  },
  {
    id: '1080p',
    title: '1080p Full HD',
    badge: '1080p',
    description: '1920x1080 • Crystal clear master render (6.0 Mbps)',
    bitrateEstimate: '6.0 Mbps'
  },
  {
    id: '720p',
    title: '720p HD',
    badge: '720p',
    description: '1280x720 • Balanced crisp video & data saving (2.5 Mbps)',
    bitrateEstimate: '2.5 Mbps'
  },
  {
    id: '480p',
    title: '480p SD',
    badge: '480p',
    description: '854x480 • Standard definition, smooth on slower networks',
    bitrateEstimate: '1.0 Mbps'
  },
  {
    id: '360p',
    title: '360p Data Saver',
    badge: '360p',
    description: '640x360 • Minimum mobile data consumption (500 Kbps)',
    bitrateEstimate: '500 Kbps'
  }
];

function getQualityStreamUrl(originalSrc: string, qualityId: string): string {
  if (!originalSrc || qualityId === 'auto') return originalSrc;

  // Cloudinary URL transformation pattern: /video/upload/(transformation/)?(v\d+/)?(filename)
  if (originalSrc.includes('res.cloudinary.com') && originalSrc.includes('/video/upload/')) {
    const parts = originalSrc.split('/video/upload/');
    if (parts.length === 2) {
      const afterUpload = parts[1];
      const cleaned = afterUpload.replace(/^(?:[a-z0-9_:,]+\/)+(v\d+\/)/i, '$1');

      let transform = '';
      switch (qualityId) {
        case '1080p':
          transform = 'w_1920,h_1080,c_limit,q_auto:best/';
          break;
        case '720p':
          transform = 'w_1280,h_720,c_limit,q_auto:good/';
          break;
        case '480p':
          transform = 'w_854,h_480,c_limit,q_auto:eco/';
          break;
        case '360p':
          transform = 'w_640,h_360,c_limit,q_auto:low/';
          break;
        default:
          return originalSrc;
      }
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
  autoPlay?: boolean;
  onClose?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onProgressSave?: (currentTime: number, duration: number, percent: number) => void;
}

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const OTVVideoPlayer: React.FC<OTVVideoPlayerProps> = ({
  src,
  type,
  title,
  episodeTitle,
  poster,
  initialTime = 0,
  subtitles = [],
  autoPlay = true,
  onClose,
  onTimeUpdate,
  onProgressSave
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  // Store latest callbacks in refs so they never trigger re-renders or re-init
  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;

  const onProgressSaveRef = useRef(onProgressSave);
  onProgressSaveRef.current = onProgressSave;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const initialTimeAppliedRef = useRef(false);

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [bufferedPercent, setBufferedPercent] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Menus
  const [showSpeedMenu, setShowSpeedMenu] = useState<boolean>(false);
  const [showSubtitlesMenu, setShowSubtitlesMenu] = useState<boolean>(false);
  const [showQualityMenu, setShowQualityMenu] = useState<boolean>(false);

  // Subtitles & Quality options
  const [availableSubtitles, setAvailableSubtitles] = useState<string[]>(['Off']);
  const [activeSubtitle, setActiveSubtitle] = useState<string>('Off');
  const [availableQualities, setAvailableQualities] = useState<string[]>([]);
  const [activeQuality, setActiveQuality] = useState<string>('auto');
  const [qualityToast, setQualityToast] = useState<string | null>(null);
  const qualityToastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Controls visibility timer
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Scrubber hover state
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState<number>(0);

  // Determine media mime type
  const isHls = Boolean(type === 'application/x-mpegURL' || src.includes('.m3u8'));

  // Auto-hide controls after 3.5s of inactivity
  const showControlsTemporarily = useCallback(() => {
    setControlsVisible(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
        setShowSpeedMenu(false);
        setShowSubtitlesMenu(false);
        setShowQualityMenu(false);
      }
    }, 3500);
  }, []);

  // Format seconds to HH:MM:SS or MM:SS
  const formatTime = (seconds: number): string => {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Initialize Video element with Hls.js or direct HTML5
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setHasError(false);
    setIsLoading(true);
    initialTimeAppliedRef.current = false;

    // Reset previous Hls instance if any
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90
      });
      hlsRef.current = hls;

      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        setIsLoading(false);
        if (data.levels && data.levels.length > 1) {
          const qualities = ['Auto'];
          data.levels.forEach((lvl) => {
            const label = lvl.height ? `${lvl.height}p` : `${Math.round(lvl.bitrate / 1000)}k`;
            if (!qualities.includes(label)) qualities.push(label);
          });
          setAvailableQualities(qualities);
        }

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

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              setHasError(true);
              setErrorMessage('Adaptive HLS stream playback failed.');
              setIsLoading(false);
              hls.destroy();
              break;
          }
        }
      });
    } else {
      // Direct MP4 or Safari native HLS
      video.src = src;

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

    // Populate Subtitles
    const subs = ['Off'];
    if (subtitles.length > 0) {
      subtitles.forEach((s) => subs.push(s.label));
    }
    setAvailableSubtitles(subs);

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [src, isHls, autoPlay]);

  // Handle external initialTime changes (e.g. async resume progress fetch) without restarting player
  useEffect(() => {
    if (initialTime > 0 && !initialTimeAppliedRef.current && videoRef.current) {
      videoRef.current.currentTime = initialTime;
      initialTimeAppliedRef.current = true;
    }
  }, [initialTime]);

  // Attach Video Event Listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let lastSavedTime = 0;

    const handleTimeUpdate = () => {
      const cur = video.currentTime || 0;
      const dur = video.duration || 0;
      setCurrentTime(cur);
      setDuration(dur);

      if (onTimeUpdateRef.current) {
        onTimeUpdateRef.current(cur, dur);
      }

      // Buffer progress
      if (video.buffered && video.buffered.length > 0 && dur > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
        setBufferedPercent(Math.min(100, Math.round((bufferedEnd / dur) * 100)));
      }

      // Auto-save progress every 4s
      if (dur > 0 && Math.abs(cur - lastSavedTime) >= 4) {
        lastSavedTime = cur;
        const percent = Math.min(100, Math.round((cur / dur) * 100));
        if (onProgressSaveRef.current) {
          onProgressSaveRef.current(cur, dur, percent);
        }
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };

    const handlePause = () => {
      setIsPlaying(false);
      const cur = video.currentTime || 0;
      const dur = video.duration || 0;
      if (dur > 0 && onProgressSaveRef.current) {
        onProgressSaveRef.current(cur, dur, Math.min(100, Math.round((cur / dur) * 100)));
      }
    };

    const handleWaiting = () => setIsLoading(true);
    const handlePlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      const dur = video.duration || 0;
      if (onProgressSaveRef.current) {
        onProgressSaveRef.current(dur, dur, 100);
      }
    };

    const handleError = () => {
      setIsLoading(false);
      setHasError(true);
      const err = video.error;
      setErrorMessage(err ? err.message || 'Error code: ' + err.code : 'Video playback error.');
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    // Fullscreen change listener
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    // Keyboard shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      showControlsTemporarily();

      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        if (video.paused) video.play().catch(() => {});
        else video.pause();
      } else if (e.key === 'ArrowLeft' || e.key === 'j') {
        e.preventDefault();
        video.currentTime = Math.max(0, video.currentTime - 10);
      } else if (e.key === 'ArrowRight' || e.key === 'l') {
        e.preventDefault();
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
      } else if (e.key === 'm') {
        e.preventDefault();
        video.muted = !video.muted;
        setIsMuted(video.muted);
      } else if (e.key === 'f') {
        e.preventDefault();
        if (!containerRef.current) return;
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          containerRef.current.requestFullscreen().catch(() => {});
        }
      } else if (e.key === 'Escape') {
        if (!document.fullscreenElement && onCloseRef.current) {
          onCloseRef.current();
        }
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
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [showControlsTemporarily]);

  // Controls Handlers
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    showControlsTemporarily();
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const skipSeconds = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    showControlsTemporarily();
    const cur = video.currentTime || 0;
    const dur = video.duration || 0;
    video.currentTime = Math.max(0, Math.min(dur, cur + seconds));
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = pos * duration;
    video.currentTime = target;
    setCurrentTime(target);
  };

  const handleSeekMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPosition(pos * 100);
    setHoverTime(pos * duration);
  };

  const handleSeekMouseLeave = () => {
    setHoverTime(null);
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

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    video.muted = nextMuted;
    if (!nextMuted && volume === 0) {
      setVolume(0.5);
      video.volume = 0.5;
    }
  };

  const setSpeed = (rate: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
      setPlaybackRate(rate);
    }
    setShowSpeedMenu(false);
  };

  const selectSubtitle = (label: string) => {
    setActiveSubtitle(label);
    if (videoRef.current) {
      const tracks = videoRef.current.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        if (label === 'Off') {
          track.mode = 'disabled';
        } else {
          track.mode = (track.label === label || track.language === label) ? 'showing' : 'disabled';
        }
      }
    }
    setShowSubtitlesMenu(false);
  };

  const selectQuality = (qualityId: string) => {
    setActiveQuality(qualityId);
    try {
      localStorage.setItem('otv_stream_quality', qualityId);
    } catch {}

    const selectedOption = QUALITY_LEVELS.find((q) => q.id === qualityId);
    const label = selectedOption ? selectedOption.title : qualityId;
    setQualityToast(`Stream Quality: ${label}`);
    if (qualityToastTimeoutRef.current) clearTimeout(qualityToastTimeoutRef.current);
    qualityToastTimeoutRef.current = setTimeout(() => setQualityToast(null), 3000);

    const video = videoRef.current;
    if (!video) return;

    if (isHls && hlsRef.current && hlsRef.current.levels && hlsRef.current.levels.length > 0) {
      if (qualityId === 'auto') {
        hlsRef.current.currentLevel = -1; // Auto adaptive bitrate
      } else {
        const targetHeight = parseInt(qualityId.replace('p', ''), 10);
        const levelIdx = hlsRef.current.levels.findIndex((lvl) => lvl.height === targetHeight);
        if (levelIdx !== -1) {
          hlsRef.current.currentLevel = levelIdx;
        } else {
          // Closest level fallback
          let closestIdx = 0;
          let minDiff = Infinity;
          hlsRef.current.levels.forEach((lvl, idx) => {
            const diff = Math.abs((lvl.height || 0) - targetHeight);
            if (diff < minDiff) {
              minDiff = diff;
              closestIdx = idx;
            }
          });
          hlsRef.current.currentLevel = closestIdx;
        }
      }
    } else {
      // Direct MP4 or Cloudinary adaptive transformation
      const targetSrc = getQualityStreamUrl(src, qualityId);
      if (targetSrc && video.src !== targetSrc) {
        const curTime = video.currentTime;
        const wasPlaying = !video.paused;
        video.src = targetSrc;
        video.currentTime = curTime;
        if (wasPlaying) {
          video.play().catch(() => {});
        }
      }
    }
    setShowQualityMenu(false);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  };

  const retryPlayback = () => {
    setHasError(false);
    setIsLoading(true);
    const video = videoRef.current;
    if (!video) return;

    if (isHls && Hls.isSupported() && hlsRef.current) {
      hlsRef.current.loadSource(src);
      hlsRef.current.attachMedia(video);
    } else {
      video.src = src;
      video.load();
      video.play().catch(() => {});
    }
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className={`otv-player-container ${controlsVisible ? 'controls-visible' : 'controls-hidden'}`}
      onMouseMove={showControlsTemporarily}
      onClick={showControlsTemporarily}
    >
      {/* Native Video Element */}
      <div className="otv-video-wrap">
        <video
          ref={videoRef}
          className="otv-video-screen"
          poster={poster}
          playsInline
          crossOrigin="anonymous"
          style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#000000' }}
        >
          {subtitles.map((sub, i) => (
            <track
              key={i}
              kind="subtitles"
              label={sub.label}
              srcLang={sub.srcLang}
              src={sub.src}
              default={sub.default}
            />
          ))}
        </video>
      </div>

      {/* Screen Click Area for Play/Pause */}
      <div
        className="otv-screen-click-area"
        onClick={togglePlay}
        aria-label="Click video screen to Play or Pause"
      />

      {/* Big Center Play Button when Paused or awaiting gesture */}
      {!isPlaying && !isLoading && !hasError && (
        <button
          type="button"
          className="otv-center-play-button"
          onClick={togglePlay}
          aria-label="Play Video"
        >
          <div className="otv-center-play-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          </div>
        </button>
      )}

      {/* Buffering Indicator */}
      {isLoading && !hasError && (
        <div className="otv-player-loading-spinner" aria-label="Loading video stream">
          <div className="otv-spinner-circle" />
          <span className="otv-spinner-text">Buffering Stream...</span>
        </div>
      )}

      {/* Error State Banner */}
      {hasError && (
        <div className="otv-player-error-banner" role="alert">
          <div className="otv-error-icon">⚠️</div>
          <div className="otv-error-details">
            <h3 className="otv-error-title">Playback Temporarily Unavailable</h3>
            <p className="otv-error-desc">
              {errorMessage || 'The stream could not be loaded or network connectivity was lost.'}
            </p>
          </div>
          <div className="otv-error-actions">
            <button type="button" className="otv-btn-retry" onClick={retryPlayback}>
              Retry Playback
            </button>
            {onClose && (
              <button type="button" className="otv-btn-cancel" onClick={onClose}>
                Back to Browse
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quality Changed Toast Notification */}
      {qualityToast && (
        <div
          style={{
            position: 'absolute',
            top: '84px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(18, 18, 22, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(16px)',
            color: '#FFFFFF',
            padding: '8px 20px',
            borderRadius: '24px',
            fontSize: '12px',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.85)',
            zIndex: 60,
            pointerEvents: 'none'
          }}
        >
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FFFFFF' }} />
          {qualityToast}
        </div>
      )}

      {/* Overlay: Top Navigation Bar */}
      <div className="otv-player-top-bar" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="otv-btn-back"
          onClick={onClose}
          aria-label="Back to Browse"
          title="Back to Browse (Esc)"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span className="otv-back-label">Back</span>
        </button>

        <div className="otv-title-wrap">
          <h2 className="otv-player-title otv-cinematic-title">{title}</h2>
          {episodeTitle && <span className="otv-player-subtitle otv-body-sm">&bull; {episodeTitle}</span>}
        </div>

        <div className="otv-top-right-badges">
          <span
            className="otv-badge-quality otv-badge"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#FFFFFF',
              letterSpacing: '0.06em',
              fontWeight: 800
            }}
          >
            {activeQuality === 'auto' ? 'AUTO (1080p)' : activeQuality.toUpperCase()}
          </span>
          <button
            type="button"
            className="otv-btn-close-modal"
            onClick={onClose}
            aria-label="Close Player"
          >
            &times;
          </button>
        </div>
      </div>

      {/* Overlay: Bottom Controls Bar */}
      <div className="otv-player-bottom-bar" onClick={(e) => e.stopPropagation()}>
        {/* Interactive Scrubbing Timeline */}
        <div
          className="otv-scrubber-track"
          onClick={handleSeek}
          onMouseMove={handleSeekMouseMove}
          onMouseLeave={handleSeekMouseLeave}
        >
          {/* Hover Time Tooltip */}
          {hoverTime !== null && (
            <div
              className="otv-hover-tooltip"
              style={{ left: `${hoverPosition}%` }}
            >
              {formatTime(hoverTime)}
            </div>
          )}

          {/* Buffered Progress */}
          <div
            className="otv-scrubber-buffered"
            style={{ width: `${bufferedPercent}%` }}
          />

          {/* Played Progress */}
          <div
            className="otv-scrubber-played"
            style={{ width: `${progressPercent}%` }}
          >
            <div className="otv-scrubber-handle" />
          </div>
        </div>

        {/* Action Controls Row */}
        <div className="otv-controls-actions-row">
          {/* Left: Play/Pause, Skips, Volume, Timers */}
          <div className="otv-left-controls">
            <button
              type="button"
              className="otv-control-btn otv-play-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              )}
            </button>

            {/* Rewind 10s */}
            <button
              type="button"
              className="otv-control-btn"
              onClick={() => skipSeconds(-10)}
              title="Rewind 10 Seconds (Left Arrow)"
              aria-label="Rewind 10 Seconds"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="1 4 1 10 7 10" />
                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
              </svg>
              <span className="otv-btn-badge-text">10</span>
            </button>

            {/* Forward 10s */}
            <button
              type="button"
              className="otv-control-btn"
              onClick={() => skipSeconds(10)}
              title="Forward 10 Seconds (Right Arrow)"
              aria-label="Forward 10 Seconds"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
              <span className="otv-btn-badge-text">10</span>
            </button>

            {/* Volume Control */}
            <div className="otv-volume-cluster">
              <button
                type="button"
                className="otv-control-btn"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              >
                {isMuted || volume === 0 ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <line x1="1" y1="1" x2="23" y2="23" />
                    <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
                    <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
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
                className="otv-volume-slider"
                aria-label="Volume slider"
              />
            </div>

            {/* Current / Duration Timer */}
            <div className="otv-time-display otv-body-sm">
              <span className="otv-time-current">{formatTime(currentTime)}</span>
              <span className="otv-time-divider">/</span>
              <span className="otv-time-duration">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right: Subtitles, Speed, Quality, Fullscreen */}
          <div className="otv-right-controls">
            {/* Speed Selector */}
            <div className="otv-control-relative-wrap">
              <button
                type="button"
                className="otv-control-btn otv-text-btn"
                onClick={() => {
                  setShowSpeedMenu(!showSpeedMenu);
                  setShowSubtitlesMenu(false);
                  setShowQualityMenu(false);
                }}
                title="Playback Speed"
                aria-label="Playback Speed"
              >
                <span>{playbackRate}x</span>
              </button>

              {showSpeedMenu && (
                <div className="otv-dropdown-menu">
                  <div className="otv-dropdown-header">Speed</div>
                  {PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      className={`otv-dropdown-item ${playbackRate === rate ? 'active' : ''}`}
                      onClick={() => setSpeed(rate)}
                    >
                      {rate === 1 ? '1x (Normal)' : `${rate}x`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Subtitles / Audio Tracks */}
            <div className="otv-control-relative-wrap">
              <button
                type="button"
                className={`otv-control-btn ${activeSubtitle !== 'Off' ? 'is-active-feature' : ''}`}
                onClick={() => {
                  setShowSubtitlesMenu(!showSubtitlesMenu);
                  setShowSpeedMenu(false);
                  setShowQualityMenu(false);
                }}
                title="Subtitles & Audio"
                aria-label="Subtitles & Audio"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  <line x1="8" y1="9" x2="16" y2="9" />
                  <line x1="8" y1="13" x2="14" y2="13" />
                </svg>
              </button>

              {showSubtitlesMenu && (
                <div className="otv-dropdown-menu">
                  <div className="otv-dropdown-header">Subtitles</div>
                  {availableSubtitles.map((label) => (
                    <button
                      key={label}
                      type="button"
                      className={`otv-dropdown-item ${activeSubtitle === label ? 'active' : ''}`}
                      onClick={() => selectSubtitle(label)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Stream Quality Selector (Auto / 1080p / 720p / 480p / 360p) */}
            {true && (
              <div className="otv-control-relative-wrap">
                <button
                  type="button"
                  className={`otv-control-btn otv-text-btn ${showQualityMenu ? 'is-active-feature' : ''}`}
                  onClick={() => {
                    setShowQualityMenu(!showQualityMenu);
                    setShowSpeedMenu(false);
                    setShowSubtitlesMenu(false);
                  }}
                  title="Stream Quality"
                  aria-label="Stream Quality Settings"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '0 8px',
                    width: 'auto',
                    minWidth: '42px',
                    borderRadius: '16px',
                    backgroundColor: showQualityMenu ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                    border: showQualityMenu ? '1px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.15)'
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.4px' }}>
                    {activeQuality === 'auto' ? 'AUTO' : activeQuality.toUpperCase()}
                  </span>
                </button>

                {showQualityMenu && (
                  <div
                    className="otv-dropdown-menu"
                    style={{
                      position: 'absolute',
                      bottom: '52px',
                      right: '0',
                      width: '260px',
                      backgroundColor: '#101014',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      borderRadius: '10px',
                      padding: '6px 0',
                      boxShadow: '0 20px 45px rgba(0, 0, 0, 0.9)',
                      zIndex: 100
                    }}
                  >
                    <div
                      style={{
                        padding: '8px 16px',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '4px'
                      }}
                    >
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#A1A1AA', letterSpacing: '0.08em' }}>
                        STREAM QUALITY
                      </span>
                      <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 700, backgroundColor: 'rgba(16, 185, 129, 0.15)', padding: '2px 6px', borderRadius: '4px' }}>
                        HD READY
                      </span>
                    </div>

                    {QUALITY_LEVELS.map((qual) => {
                      const isSelected = activeQuality === qual.id;
                      return (
                        <button
                          key={qual.id}
                          type="button"
                          onClick={() => selectQuality(qual.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 16px',
                            width: '100%',
                            textAlign: 'left',
                            backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                            borderLeft: isSelected ? '3px solid #FFFFFF' : '3px solid transparent',
                            borderTop: 'none',
                            borderRight: 'none',
                            borderBottom: 'none',
                            cursor: 'pointer',
                            transition: 'background 0.15s ease'
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '13px', fontWeight: isSelected ? 700 : 500, color: isSelected ? '#FFFFFF' : '#E4E4E7' }}>
                                {qual.title}
                              </span>
                              {qual.badge && (
                                <span
                                  style={{
                                    fontSize: '9px',
                                    fontWeight: 800,
                                    padding: '1px 5px',
                                    borderRadius: '3px',
                                    backgroundColor: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.12)',
                                    color: isSelected ? '#000000' : '#FFFFFF'
                                  }}
                                >
                                  {qual.badge}
                                </span>
                              )}
                            </div>
                            <p style={{ fontSize: '10px', color: '#71717A', marginTop: '2px' }}>
                              {qual.description}
                            </p>
                          </div>
                          {isSelected && (
                            <span style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: '14px', marginLeft: '8px' }}>
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Spatial Audio Badge */}
            <span className="otv-audio-badge otv-badge" title="Dolby Atmos Spatial Audio Enabled">
              DOLBY 5.1
            </span>

            {/* Fullscreen Button */}
            <button
              type="button"
              className="otv-control-btn"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              title={isFullscreen ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)'}
            >
              {isFullscreen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
