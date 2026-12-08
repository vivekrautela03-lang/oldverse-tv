'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';

export interface EpisodeItem {
  id: string;
  number: number;
  title: string;
  thumbnail: string;
  description: string;
  duration: string;
  releaseDate: string;
  maturity: string;
  videoUrl?: string;
  progress?: number;
}

export interface SeriesDetailShow {
  id: string;
  title: string;
  backdrop: string;
  matchScore: number;
  maturity: string;
  durationOrSeasons: string;
  genres: string[];
  description: string;
  progress?: number;
  isOriginal?: boolean;
  videoUrl?: string;
  imdbRating?: string;
  year?: string;
  cast?: string[];
  rankingText?: string;
}

interface SeriesDetailViewProps {
  show: SeriesDetailShow | null;
  isOpen: boolean;
  onClose: () => void;
  onPlayEpisode: (show: SeriesDetailShow, episode: EpisodeItem) => void;
  onToggleMyList: (id: string) => void;
  isInMyList: boolean;
  onShare: () => void;
  relatedShows: SeriesDetailShow[];
}

// Generate curated realistic episodes for any show
function getEpisodesForShow(show: SeriesDetailShow): EpisodeItem[] {
  if (show.title === 'AJNABEE') {
    return [
      {
        id: 'ajn-ep-1',
        number: 1,
        title: 'Ajnabee Mulakat',
        thumbnail: '/assets/ajnabee-hero-backdrop.jpg',
        description: 'Aarav and Meera share their first quiet conversation over cutting chai at the campus bus stop as rain begins to fall.',
        duration: '21min',
        releaseDate: 'Oct 7, 2026',
        maturity: 'U/A 13+',
        videoUrl: show.videoUrl,
        progress: 45
      },
      {
        id: 'ajn-ep-2',
        number: 2,
        title: 'Chai Aur Baatein',
        thumbnail: '/assets/ajnabee-vertical-poster.jpg',
        description: 'A sudden afternoon downpour forces Aarav and Meera to take shelter inside a quiet old bookstore cafe.',
        duration: '24min',
        releaseDate: 'Oct 8, 2026',
        maturity: 'U/A 13+',
        videoUrl: show.videoUrl
      },
      {
        id: 'ajn-ep-3',
        number: 3,
        title: 'Bus Stop Ki Khamoshi',
        thumbnail: '/assets/ajnabee-hero-backdrop.jpg',
        description: 'Words left unspoken linger between them as semester exams approach and college schedules begin to shift.',
        duration: '19min',
        releaseDate: 'Oct 9, 2026',
        maturity: 'U/A 13+',
        videoUrl: show.videoUrl
      },
      {
        id: 'ajn-ep-4',
        number: 4,
        title: 'Pehli Muskaan',
        thumbnail: '/assets/ajnabee-vertical-poster.jpg',
        description: 'A shared notebook and a forgotten umbrella bring unexpected smiles and butterflies across the library corridors.',
        duration: '26min',
        releaseDate: 'Oct 10, 2026',
        maturity: 'U/A 13+',
        videoUrl: show.videoUrl
      },
      {
        id: 'ajn-ep-5',
        number: 5,
        title: 'Dosti Ya Ishq',
        thumbnail: '/assets/ajnabee-hero-backdrop.jpg',
        description: 'Their close friends start noticing the unspoken chemistry, teasing them about the invisible bond pulling them together.',
        duration: '28min',
        releaseDate: 'Oct 11, 2026',
        maturity: 'U/A 13+',
        videoUrl: show.videoUrl
      },
      {
        id: 'ajn-ep-6',
        number: 6,
        title: 'Aakhri Mulakat',
        thumbnail: '/assets/ajnabee-vertical-poster.jpg',
        description: 'Before the winter break, Aarav prepares to confess what has been in his heart since the very first evening at the bus stand.',
        duration: '31min',
        releaseDate: 'Oct 12, 2026',
        maturity: 'U/A 13+',
        videoUrl: show.videoUrl
      }
    ];
  }

  if (show.title === 'KIRDAR AUR KHAT') {
    return [
      {
        id: 'krd-ep-1',
        number: 1,
        title: 'Band Lifafa',
        thumbnail: '/assets/kirdar-aur-katha-backdrop.jpg',
        description: 'The first unopened letter arrives at the empty theatrical auditorium, initiating a haunting revelation of past secrets.',
        duration: '25min',
        releaseDate: 'Oct 7, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl,
        progress: 20
      },
      {
        id: 'krd-ep-2',
        number: 2,
        title: 'Pardo Ke Peeche',
        thumbnail: '/assets/auth-backdrop.jpg',
        description: 'Stage rehearsals turn intensely psychological as ancient rivalries between lead actors spill into private green rooms.',
        duration: '28min',
        releaseDate: 'Oct 8, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl
      },
      {
        id: 'krd-ep-3',
        number: 3,
        title: 'Khooni Siyahi',
        thumbnail: '/assets/kirdar-aur-katha-backdrop.jpg',
        description: 'A reclusive director emerges with a dramatic script that uncannily mirrors real unsolved noir events.',
        duration: '30min',
        releaseDate: 'Oct 9, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl
      },
      {
        id: 'krd-ep-4',
        number: 4,
        title: 'Aakhri Dastaan',
        thumbnail: '/assets/auth-backdrop.jpg',
        description: 'The final act unfolds on opening night where the boundary between theatrical script and reality shatters completely.',
        duration: '34min',
        releaseDate: 'Oct 10, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl
      }
    ];
  }

  if (show.title === 'NISHAAN') {
    return [
      {
        id: 'nsh-ep-1',
        number: 1,
        title: 'Aadhi Raat Ka Nishaan',
        thumbnail: '/assets/nishaan-hero-backdrop.jpg',
        description: 'The first clue surfaces at midnight, leaving behind an indelible mark that puts the entire department on high alert.',
        duration: '29min',
        releaseDate: 'Oct 7, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl,
        progress: 15
      },
      {
        id: 'nsh-ep-2',
        number: 2,
        title: 'Talaash-e-Haqeeqat',
        thumbnail: '/assets/netflix_backdrop.jpg',
        description: 'Inspector Sugam traces the syndicate footprints deep into the congested labyrinth of forgotten railway tunnels.',
        duration: '32min',
        releaseDate: 'Oct 8, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl
      },
      {
        id: 'nsh-ep-3',
        number: 3,
        title: 'Khel Shuru',
        thumbnail: '/assets/nishaan-hero-backdrop.jpg',
        description: 'A high-speed cat-and-mouse chase erupts across crowded express trains, escalating the stakes to a breaking point.',
        duration: '27min',
        releaseDate: 'Oct 9, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl
      },
      {
        id: 'nsh-ep-4',
        number: 4,
        title: 'Antim Faisla',
        thumbnail: '/assets/netflix_backdrop.jpg',
        description: 'A breath-taking confrontation where investigator and mastermind face off to expose the truth behind the original scar.',
        duration: '35min',
        releaseDate: 'Oct 10, 2026',
        maturity: 'U/A 16+',
        videoUrl: show.videoUrl
      }
    ];
  }

  // Realistic default episode suite (like the user screenshot of Ishqa Ishqa)
  const defaultTitles = [
    'Dare Waala Pyaar',
    'Khel Khel Mein',
    'Pehla Dare Pehla Ishq',
    'Dare Accepted',
    'Raaz Aur Jazbaat',
    'Ek Naya Mod',
    'Dil Ki Baat',
    'Aakhri Faisla'
  ];

  const defaultDescriptions = [
    'A celebrated writer encounters their closest companion from the past, reopening chapters once thought closed forever.',
    'Struggling to write the defining sequel without the original muse, an unexpected encounter changes the entire narrative.',
    'Revisiting the fond dares and laughter that shaped their relationship from innocent school days to adult life.',
    'Cracks begin to show when old unspoken promises clash with the realities of modern commitments and career paths.',
    'A confidential confession under the twilight stars tests the trust built over years of unbroken loyalty.',
    'An unannounced arrival at the railway station forces everyone to confront their true feelings before time runs out.',
    'Between silence and spoken words, the truth about what happened on that fateful rainy night is finally revealed.',
    'A grand emotional climax where past bonds and future dreams intertwine to create an unforgettable conclusion.'
  ];

  return defaultTitles.map((title, idx) => ({
    id: `${show.id}-ep-${idx + 1}`,
    number: idx + 1,
    title: `${idx + 1}. ${title}`,
    thumbnail: show.backdrop || '/assets/netflix_backdrop.jpg',
    description: defaultDescriptions[idx % defaultDescriptions.length],
    duration: `${19 + (idx * 3) % 15}min`,
    releaseDate: 'Oct 7, 2026',
    maturity: show.maturity || 'U/A 16+',
    videoUrl: show.videoUrl
  }));
}

export const SeriesDetailView: React.FC<SeriesDetailViewProps> = ({
  show,
  isOpen,
  onClose,
  onPlayEpisode,
  onToggleMyList,
  isInMyList,
  onShare,
  relatedShows
}) => {
  const [activeTab, setActiveTab] = useState<'episodes' | 'related' | 'details'>('episodes');
  const [selectedSeason, setSelectedSeason] = useState('Season 1');
  const [liked, setLiked] = useState<boolean | null>(null);

  // Lock body scroll when series page is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !show) return null;

  const episodes = getEpisodesForShow(show);
  const firstEpisode = episodes[0];

  const castNames = show.cast || (show.title === 'AJNABEE' ? ['Aarav', 'Meera', 'Kabir'] : show.title === 'KIRDAR AUR KHAT' ? ['Dev', 'Zoya', 'The Ensemble'] : ['Helly Shah', 'Satyajeet Dubey', 'Anushka Kaushik']);
  const genreList = show.genres && show.genres.length > 0 ? show.genres : ['Drama', 'Romance', 'Suspense'];
  const rankTag = show.rankingText || (show.matchScore >= 98 ? '#1 in Trending TV shows' : show.matchScore >= 95 ? '#3 in romance TV shows' : '#4 in drama TV shows');

  return (
    <div className="series-detail-fullscreen-overlay" role="dialog" aria-modal="true" aria-label={show.title}>
      {/* Top Fixed Header with Back & Brand */}
      <header className="series-detail-nav-bar">
        <div className="series-detail-nav-left">
          <button
            type="button"
            className="series-nav-back-btn"
            onClick={onClose}
            aria-label="Back to browse"
            title="Back to Browse (Esc)"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Browse</span>
          </button>
        </div>

        <div className="series-detail-nav-center">
          <span className="series-nav-brand-title">THEOLDVERSE TV</span>
        </div>

        <div className="series-detail-nav-right">
          <button
            type="button"
            className="series-nav-close-circle"
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            &times;
          </button>
        </div>
      </header>

      {/* Scrollable Content Container */}
      <div className="series-detail-scroll-container">
        {/* ===================================================================
            HERO THEATRICAL BILLBOARD SECTION (Matching Image 2: Ishqa Ishqa style)
            =================================================================== */}
        <section className="series-hero-theatrical-wrap">
          {/* Background Visual Image with left & bottom gradient fade */}
          <div className="series-hero-backdrop-holder">
            <Image
              src={show.backdrop}
              alt={show.title}
              fill
              priority
              className="series-hero-backdrop-img"
            />
            <div className="series-hero-gradient-overlay" />
          </div>

          {/* Foreground Hero Content Cluster */}
          <div className="series-hero-content-cluster">
            {/* Top Brand Logo Emblem (e.g. MX / OLDVERSE TV) */}
            <div className="series-hero-brand-emblem">
              <span className="emblem-brand-txt">OLDVERSE</span>
              <span className="emblem-brand-tv">TV</span>
            </div>

            {/* Huge Cinematic Title */}
            <h1 className="series-hero-title otv-cinematic-title otv-heading-hero">{show.title}</h1>

            {/* Action Buttons Row */}
            <div className="series-hero-action-buttons-row">
              {/* Trailer / Clapperboard Button */}
              <button
                type="button"
                className="series-icon-action-btn"
                onClick={() => onPlayEpisode(show, firstEpisode)}
                title="Watch Trailer"
                aria-label="Watch Trailer"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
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

              {/* Add to Watchlist (+) */}
              <button
                type="button"
                className={`series-icon-action-btn ${isInMyList ? 'active-list' : ''}`}
                onClick={() => onToggleMyList(show.id)}
                title={isInMyList ? 'Remove from Watchlist' : 'Add to Watchlist'}
                aria-label="Add to Watchlist"
              >
                {isInMyList ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.6">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                )}
              </button>

              {/* Thumbs Up (Like) */}
              <button
                type="button"
                className={`series-icon-action-btn ${liked === true ? 'active-like' : ''}`}
                onClick={() => setLiked(prev => (prev === true ? null : true))}
                title="I like this"
                aria-label="I like this"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill={liked === true ? '#38BDF8' : 'none'} stroke="currentColor" strokeWidth="2">
                  <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
                </svg>
              </button>

              {/* Thumbs Down (Dislike) */}
              <button
                type="button"
                className={`series-icon-action-btn ${liked === false ? 'active-like' : ''}`}
                onClick={() => setLiked(prev => (prev === false ? null : false))}
                title="Not for me"
                aria-label="Not for me"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill={liked === false ? '#EF4444' : 'none'} stroke="currentColor" strokeWidth="2">
                  <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3" />
                </svg>
              </button>

              {/* Share Button */}
              <button
                type="button"
                className="series-icon-action-btn"
                onClick={onShare}
                title="Share this series"
                aria-label="Share"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
              </button>
            </div>

            {/* Primary Action Button: Play Episode 1 */}
            <div className="series-play-primary-block">
              <button
                type="button"
                className="series-btn-play-primary"
                onClick={() => onPlayEpisode(show, firstEpisode)}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                <span>Play Episode 1</span>
              </button>
            </div>

            {/* Free Unlimited Streaming Banner */}
            <div className="series-subscribe-banner-box">
              <div className="subscribe-box-brand">
                <span className="sub-oldverse-logo">OLDVERSE</span>
                <span className="sub-premium-badge" style={{ background: 'rgba(255, 255, 255, 0.15)', color: '#FFFFFF', border: '1px solid rgba(255, 255, 255, 0.3)' }}>FREE</span>
              </div>
              <button
                type="button"
                className="sub-action-btn"
                onClick={() => alert(`100% Free Streaming: All episodes of "${show.title}" are completely free in Ultra HD 4K!`)}
              >
                100% Free Streaming
              </button>
            </div>

            {/* Watch for Free Tag */}
            <div className="series-watch-free-row">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#38BDF8">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
              <span>Watch for free</span>
            </div>

            {/* Badges & Trending Category Pill */}
            <div className="series-badges-ranking-row">
              <span className="series-pill-new-episode otv-badge">
                {show.isOriginal ? 'ORIGINAL' : 'NEW EPISODE'}
              </span>
              <div className="series-pill-trending otv-meta-tag">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.5">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                  <polyline points="17 6 23 6 23 12" />
                </svg>
                <span>{rankTag}</span>
              </div>
            </div>

            {/* Synopsis / Storyline */}
            <p className="series-hero-description otv-body-lead">
              {show.description}
            </p>

            {/* Meta Row (Genres, IMDb, Year, Age, Icons) */}
            <div className="series-meta-specs-row">
              <div className="series-genre-links-cluster">
                {genreList.map((g, idx) => (
                  <span key={g} className="genre-link-item otv-body-sm">
                    {g}
                    {idx < genreList.length - 1 && <span className="genre-dot"> &bull; </span>}
                  </span>
                ))}
              </div>

              <span className="series-imdb-badge otv-badge">
                IMDb {show.imdbRating || '8.1/10'}
              </span>

              <span className="series-meta-year otv-body-sm">{show.year || '2026'}</span>

              <span className="series-maturity-box otv-badge">{show.maturity || 'U/A 16+'}</span>

              <span className="series-feature-icon" title="Instant Ultra HD Playback">⚡</span>
              <span className="series-feature-icon" title="Subtitles &amp; Audio Descriptions">💬</span>
            </div>

            {/* Cast Listing */}
            <div className="series-cast-names-row">
              <span className="cast-prefix">Cast: </span>
              {castNames.map((name, idx) => (
                <span key={name} className="cast-actor-name">
                  {name}
                  {idx < castNames.length - 1 && ', '}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ===================================================================
            EPISODES & DETAILS SECTION (Matching Image 1: Season 1 & 20 episodes grid)
            =================================================================== */}
        <section className="series-episodes-shelf-section">
          {/* Season Selector Title */}
          <div className="series-season-heading-row">
            <h2 className="series-season-title">{selectedSeason}</h2>
          </div>

          {/* Navigation Sub-Tabs (Episodes | Related | Details) */}
          <div className="series-nav-subtabs-row">
            <button
              type="button"
              className={`series-subtab-btn ${activeTab === 'episodes' ? 'active' : ''}`}
              onClick={() => setActiveTab('episodes')}
            >
              Episodes
            </button>
            <button
              type="button"
              className={`series-subtab-btn ${activeTab === 'related' ? 'active' : ''}`}
              onClick={() => setActiveTab('related')}
            >
              Related
            </button>
            <button
              type="button"
              className={`series-subtab-btn ${activeTab === 'details' ? 'active' : ''}`}
              onClick={() => setActiveTab('details')}
            >
              Details
            </button>
          </div>

          {/* TAB 1: EPISODES GRID */}
          {activeTab === 'episodes' && (
            <div className="series-episodes-tab-content">
              <div className="series-episodes-count-label">
                {episodes.length} episodes
              </div>

              <div className="series-episodes-grid">
                {episodes.map((ep) => (
                  <div
                    key={ep.id}
                    className="episode-card-item"
                    onClick={() => onPlayEpisode(show, ep)}
                  >
                    {/* Episode Thumbnail with Play Overlay */}
                    <div className="episode-thumb-container">
                      <Image
                        src={ep.thumbnail}
                        alt={ep.title}
                        width={320}
                        height={180}
                        className="episode-thumb-img"
                      />
                      <div className="episode-play-hover-overlay">
                        <div className="episode-play-icon-circle">
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                            <polygon points="6 4 20 12 6 20 6 4" />
                          </svg>
                        </div>
                      </div>

                      {ep.progress && (
                        <div className="episode-progress-bar-bg">
                          <div
                            className="episode-progress-bar-fill"
                            style={{ width: `${ep.progress}%` }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Episode Title & Metadata */}
                    <div className="episode-info-pane">
                      <h3 className="episode-title-heading otv-heading-card">{ep.title}</h3>
                      <p className="episode-synopsis-text otv-body-sm">{ep.description}</p>

                      <div className="episode-bottom-meta-row">
                        <span className="episode-chip-maturity otv-badge">{ep.maturity}</span>
                        <span className="episode-chip-cc otv-badge" title="Closed Captions">CC</span>
                        <span className="episode-meta-duration otv-body-sm">{ep.duration}</span>
                        <span className="episode-meta-date otv-body-sm">{ep.releaseDate}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: RELATED SHOWS */}
          {activeTab === 'related' && (
            <div className="series-related-tab-content">
              <div className="series-episodes-count-label">
                Recommended titles for fans of {show.title}
              </div>

              <div className="series-related-grid">
                {relatedShows.map((related) => (
                  <div
                    key={related.id}
                    className="series-related-card"
                    onClick={() => onPlayEpisode(related, {
                      id: `${related.id}-ep1`,
                      number: 1,
                      title: '1. Pilot Episode',
                      thumbnail: related.backdrop,
                      description: related.description,
                      duration: '22min',
                      releaseDate: '2026',
                      maturity: related.maturity
                    })}
                  >
                    <div className="related-thumb-holder">
                      <Image
                        src={related.backdrop}
                        alt={related.title}
                        width={320}
                        height={180}
                        className="related-thumb-img"
                      />
                      <div className="related-play-badge">▶</div>
                    </div>
                    <div className="related-card-body">
                      <h4 className="related-card-title">{related.title}</h4>
                      <div className="related-meta-row">
                        <span className="related-match-score">{related.matchScore}% Match</span>
                        <span className="related-genres">{related.genres[0]}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: DETAILS */}
          {activeTab === 'details' && (
            <div className="series-details-tab-content">
              <div className="series-tech-specs-grid">
                <div className="tech-spec-box">
                  <h4>Audio &amp; Subtitles</h4>
                  <p>Audio: Hindi [5.1 Dolby Atmos], English [Original Audio Description], Bengali</p>
                  <p>Subtitles: English [CC], Hindi, Bengali, Tamil, Telugu</p>
                </div>

                <div className="tech-spec-box">
                  <h4>Studio &amp; Creators</h4>
                  <p>Production: The Oldverse Productions TV</p>
                  <p>Format: Ultra HD 4K, HDR10+, Dolby Vision Master</p>
                </div>

                <div className="tech-spec-box">
                  <h4>Content Advisory</h4>
                  <p>Age Rating: {show.maturity || 'U/A 16+'} (Violence, intense emotional drama, mature themes)</p>
                  <p>Streaming Rights: Worldwide Exclusive Streaming on TheOldverse</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
