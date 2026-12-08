'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';

export interface ShowHoverItem {
  id: string;
  title: string;
  backdrop: string;
  matchScore: number;
  maturity: string;
  durationOrSeasons: string;
  genres: string[];
  description: string;
  progress?: number;
  episodesCount?: number;
  isOriginal?: boolean;
  videoUrl?: string;
  badge?: string;
}

interface ShowHoverPreviewProps {
  show: ShowHoverItem | null;
  anchorRect: DOMRect | null;
  isOpen: boolean;
  onClose: () => void;
  onPlay: (show: ShowHoverItem) => void;
  onOpenDetails: (show: ShowHoverItem) => void;
  onToggleMyList: (id: string, e?: React.MouseEvent) => void;
  isInMyList: boolean;
  onMouseEnterPopup: () => void;
  onMouseLeavePopup: () => void;
}

export const ShowHoverPreview: React.FC<ShowHoverPreviewProps> = ({
  show,
  anchorRect,
  isOpen,
  onClose,
  onPlay,
  onOpenDetails,
  onToggleMyList,
  isInMyList,
  onMouseEnterPopup,
  onMouseLeavePopup
}) => {
  const [coords, setCoords] = useState<{ left: number; top: number; width: number } | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewCardRef = useRef<HTMLDivElement>(null);

  // Position calculation with viewport bounding
  useEffect(() => {
    if (!anchorRect || !isOpen) {
      setCoords(null);
      setIsVideoPlaying(false);
      return;
    }

    const popupWidth = Math.min(360, Math.max(320, window.innerWidth - 32));
    const cardCenterX = anchorRect.left + anchorRect.width / 2;
    let targetLeft = cardCenterX - popupWidth / 2;

    // Viewport clamping horizontally
    const minLeft = 16;
    const maxLeft = window.innerWidth - popupWidth - 16;
    targetLeft = Math.max(minLeft, Math.min(maxLeft, targetLeft));

    // Vertical positioning: slight upward lift to expand symmetrically
    let targetTop = anchorRect.top - 28;
    const estimatedHeight = 410;

    // Viewport clamping vertically
    if (targetTop < 75) {
      targetTop = 75;
    } else if (targetTop + estimatedHeight > window.innerHeight - 16) {
      targetTop = window.innerHeight - estimatedHeight - 16;
    }

    setCoords({
      left: targetLeft,
      top: targetTop,
      width: popupWidth
    });

    // Auto-play silent teaser video after brief delay if available
    let videoTimer: NodeJS.Timeout | null = null;
    if (show?.videoUrl) {
      videoTimer = setTimeout(() => {
        setIsVideoPlaying(true);
      }, 500);
    }

    return () => {
      if (videoTimer) clearTimeout(videoTimer);
      setIsVideoPlaying(false);
    };
  }, [anchorRect, isOpen, show]);

  if (!isOpen || !show || !coords) return null;

  // Derive dynamic rank or category based on match score / genre
  const genreName = show.genres && show.genres.length > 0 ? show.genres[0].toLowerCase() : 'drama';
  const rankNumber = show.matchScore >= 98 ? 1 : show.matchScore >= 95 ? 2 : show.matchScore >= 92 ? 4 : 5;

  // Determine top badge
  const topBadgeText = show.badge || (show.isOriginal ? 'NEW EPISODE' : show.matchScore >= 98 ? 'TRENDING' : 'NEW SEASON');

  return (
    <div
      ref={previewCardRef}
      className="prime-hover-popover-portal"
      style={{
        position: 'fixed',
        left: `${coords.left}px`,
        top: `${coords.top}px`,
        width: `${coords.width}px`,
        zIndex: 99999
      }}
      onMouseEnter={onMouseEnterPopup}
      onMouseLeave={onMouseLeavePopup}
      role="dialog"
      aria-label={`${show.title} preview`}
    >
      <div className="prime-hover-card-inner">
        {/* Banner Media Container (16:9) */}
        <div
          className="prime-hover-media-wrap"
          onClick={() => {
            onClose();
            onOpenDetails(show);
          }}
          style={{ cursor: 'pointer' }}
          title={`Open ${show.title}`}
        >
          {isVideoPlaying && show.videoUrl ? (
            <video
              ref={videoRef}
              src={show.videoUrl}
              autoPlay
              playsInline
              muted={isMuted}
              loop
              className="prime-hover-video-preview"
            />
          ) : (
            <Image
              src={show.backdrop}
              alt={show.title}
              width={360}
              height={202}
              className="prime-hover-backdrop-img"
              priority
            />
          )}

          {/* Top Badges */}
          <div className="prime-hover-top-row">
            <span className="prime-badge-status">{topBadgeText}</span>
          </div>

          {/* Sound Toggle (if video is active) */}
          {isVideoPlaying && show.videoUrl && (
            <button
              type="button"
              className="prime-hover-mute-btn"
              onClick={(e) => {
                e.stopPropagation();
                setIsMuted((prev) => !prev);
              }}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              title={isMuted ? 'Unmute Preview' : 'Mute Preview'}
            >
              {isMuted ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
              )}
            </button>
          )}

          {/* Bottom Right Brand Mark (MX / Oldverse emblem like the reference) */}
          <div className="prime-hover-brand-logo">
            <div className="brand-logo-text">OLDVERSE</div>
            <div className="brand-logo-curve" />
          </div>

          {/* Bottom Vignette */}
          <div className="prime-hover-media-vignette" />
        </div>

        {/* Card Body */}
        <div className="prime-hover-body">
          {/* Title */}
          <h3
            className="prime-hover-title"
            onClick={() => {
              onClose();
              onOpenDetails(show);
            }}
            style={{ cursor: 'pointer' }}
            title={`View ${show.title} episodes & details`}
          >
            {show.title}
          </h3>

          {/* Value Proposition Badge (Blue checkmark: Watch for free / Included) */}
          <div className="prime-hover-watch-free-tag">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#38BDF8" className="prime-check-icon">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
            <span>Watch for free</span>
          </div>

          {/* Action Buttons Row */}
          <div className="prime-hover-actions-row">
            {/* Primary Big Play Button */}
            <button
              type="button"
              className="prime-btn-play-episode"
              onClick={() => {
                onClose();
                onPlay(show);
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
              <span>Play Episode 1</span>
            </button>

            {/* Trailer / Clapperboard Button */}
            <button
              type="button"
              className="prime-btn-icon-secondary"
              onClick={() => {
                onClose();
                onOpenDetails(show);
              }}
              title="Trailers &amp; More Details"
              aria-label="More Information &amp; Episodes"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M7 4v16" />
                <path d="M17 4v16" />
                <path d="M2 12h20" />
                <path d="M2 8h5" />
                <path d="M2 16h5" />
                <path d="M17 8h5" />
                <path d="M17 16h5" />
              </svg>
            </button>

            {/* Watchlist Add (+) Button */}
            <button
              type="button"
              className={`prime-btn-icon-secondary ${isInMyList ? 'in-watchlist' : ''}`}
              onClick={(e) => onToggleMyList(show.id, e)}
              title={isInMyList ? 'Remove from My List' : 'Add to My List'}
              aria-label={isInMyList ? 'Remove from My List' : 'Add to My List'}
            >
              {isInMyList ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.6">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              )}
            </button>
          </div>

          {/* Ranking / Category Highlight (e.g. #4 in drama TV shows) */}
          <div className="prime-hover-ranking-row">
            <div className="prime-ranking-icon-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.6">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
            </div>
            <span className="prime-ranking-text">
              #{rankNumber} in {genreName} TV shows
            </span>
          </div>

          {/* Metadata Badges Row */}
          <div className="prime-hover-meta-chips">
            <span className="prime-chip-series-badge">
              {show.isOriginal ? 'ORIGINAL' : 'NEW SERIES'}
            </span>
            <span className="prime-chip-age-rating">{show.maturity || 'U/A 16+'}</span>
            <span className="prime-meta-year">2026</span>
            <span className="prime-meta-quality">4K UHD</span>
            <span className="prime-meta-quality">5.1</span>
          </div>

          {/* Synopsis Description */}
          <p className="prime-hover-synopsis-text">
            <span className="synopsis-bold-season">{show.durationOrSeasons || 'Season 1'}</span>
            <span className="synopsis-dot"> &bull; </span>
            {show.description}
          </p>
        </div>
      </div>
    </div>
  );
};
