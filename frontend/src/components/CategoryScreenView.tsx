'use client';

import React, { useMemo, useState } from 'react';
import './CategoryScreenView.css';

export interface CategoryShowItem {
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
}

interface CategoryScreenViewProps {
  mode: 'movies' | 'series' | 'originals' | 'mylist';
  shows: CategoryShowItem[];
  myListIds: string[];
  onPlay: (show: CategoryShowItem) => void;
  onOpenDetails: (show: CategoryShowItem) => void;
  onToggleMyList: (id: string, e?: React.MouseEvent) => void;
  onNavigateTab: (tab: 'home' | 'movies' | 'series' | 'originals' | 'mylist') => void;
}

const UPCOMING_MOVIES = [
  {
    title: 'Midnight Dossier',
    meta: 'Crime Noir Feature Film • 4K HDR • In Production'
  },
  {
    title: 'The Last Unread Letter',
    meta: 'Theatrical Drama Film • Dolby Audio • Coming Soon'
  },
  {
    title: 'Parallel Timeline',
    meta: 'Sci-Fi Feature • Oldverse Studios • Coming Soon'
  }
];

const UPCOMING_ORIGINALS = [
  {
    title: 'AJNABEE — Season 2',
    meta: 'Original Romance Series • Confirmed'
  },
  {
    title: 'KIRDAR AUR KHAT — Chapter II',
    meta: 'Original Mystery Noir • In Post-Production'
  },
  {
    title: 'Shahar Ki Khamoshi',
    meta: 'New Original Crime Anthology • Coming Soon'
  }
];

function normalizeId(id: string): string {
  return id.replace(/^(cw-|top-|trend-)/, '');
}

export const CategoryScreenView: React.FC<CategoryScreenViewProps> = ({
  mode,
  shows,
  myListIds,
  onPlay,
  onOpenDetails,
  onToggleMyList,
  onNavigateTab
}) => {
  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  // Deduplicate catalog shows cleanly by canonical ID
  const uniqueShows = useMemo(() => {
    const map = new Map<string, CategoryShowItem>();
    for (const s of shows) {
      if (!s?.id) continue;
      const key = normalizeId(s.id);
      if (!map.has(key)) {
        map.set(key, { ...s, id: key });
      }
    }
    return Array.from(map.values());
  }, [shows]);

  // Normalized saved IDs set so both canonical and legacy cw-* IDs match reliably
  const savedSet = useMemo(() => {
    return new Set(myListIds.map(normalizeId));
  }, [myListIds]);

  const savedShows = useMemo(() => {
    return uniqueShows.filter((s) => savedSet.has(normalizeId(s.id)));
  }, [uniqueShows, savedSet]);

  const recommendedToAdd = useMemo(() => {
    return uniqueShows.filter((s) => !savedSet.has(normalizeId(s.id)));
  }, [uniqueShows, savedSet]);

  const baseList = useMemo(() => {
    if (mode === 'mylist') return savedShows;
    if (mode === 'originals') {
      const orig = uniqueShows.filter((s) => s.isOriginal);
      return orig.length > 0 ? orig : uniqueShows;
    }
    return uniqueShows;
  }, [mode, uniqueShows, savedShows]);

  const genres = useMemo(() => {
    const set = new Set<string>(['All']);
    baseList.forEach((s) => {
      s.genres?.forEach((g) => {
        if (g) set.add(g);
      });
    });
    return Array.from(set);
  }, [baseList]);

  const filteredList = useMemo(() => {
    if (selectedGenre === 'All') return baseList;
    return baseList.filter((s) =>
      s.genres?.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
    );
  }, [baseList, selectedGenre]);

  const spotlight = useMemo(() => {
    if (mode === 'mylist') return null;
    if (mode === 'movies') return filteredList[1] || filteredList[0] || null;
    if (mode === 'originals') return filteredList[2] || filteredList[0] || null;
    return filteredList[0] || null;
  }, [mode, filteredList]);

  const headerConfig = {
    movies: {
      kicker: 'OLDVERSE CINEMA',
      title: 'Movies & Feature Cuts',
      subtitle: 'Watch Oldverse feature films, full theatrical cuts, and upcoming cinema premieres in 4K Ultra HD.'
    },
    series: {
      kicker: 'OLDVERSE TELEVISION',
      title: 'TV Series',
      subtitle: 'Binge every episode of our critically acclaimed Indian originals, dramas, romances, and crime thrillers.'
    },
    originals: {
      kicker: 'THEOLDVERSE ORIGINALS',
      title: 'Oldverse Originals',
      subtitle: 'Exclusive stories produced in-house by TheOldverse Studios — streaming 100% free in 4K UHD.'
    },
    mylist: {
      kicker: 'YOUR PERSONAL WATCHLIST',
      title: 'My List',
      subtitle: 'All the series and movies you saved to watch later, synced across all your devices.'
    }
  }[mode];

  const renderShowCard = (show: CategoryShowItem, badgeLabel: string) => {
    const isSaved = savedSet.has(normalizeId(show.id));
    return (
      <article
        key={show.id}
        className="ov-cat-card"
        onClick={() => onOpenDetails(show)}
      >
        <div className="ov-cat-card-media">
          <img src={show.backdrop} alt={show.title} className="ov-cat-card-img" />
          <div className="ov-cat-card-badges">
            {show.isOriginal && <span className="ov-cat-mini-badge accent">ORIGINAL</span>}
            <span className="ov-cat-mini-badge">{badgeLabel}</span>
            <span className="ov-cat-mini-badge">4K</span>
          </div>
        </div>

        <div className="ov-cat-card-body">
          <h3 className="ov-cat-card-title">{show.title}</h3>
          <div className="ov-cat-card-meta">
            <span style={{ color: '#34D399', fontWeight: 700 }}>{show.matchScore}% Match</span>
            <span>&bull;</span>
            <span>{show.maturity}</span>
            <span>&bull;</span>
            <span>{show.durationOrSeasons}</span>
          </div>
          <p className="ov-cat-card-desc">{show.description}</p>

          <div className="ov-cat-card-actions">
            <button
              type="button"
              className="ov-card-btn-play"
              onClick={(e) => {
                e.stopPropagation();
                onPlay(show);
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>Watch</span>
            </button>

            <button
              type="button"
              className={`ov-card-btn-icon ${isSaved ? 'in-list' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMyList(show.id, e);
              }}
              aria-label={isSaved ? 'Remove from My List' : 'Add to My List'}
            >
              {isSaved ? '✓ Saved' : '+ My List'}
            </button>

            <button
              type="button"
              className="ov-card-btn-icon"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetails(show);
              }}
              aria-label={`Details for ${show.title}`}
            >
              Info
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <main className="ov-cat-screen" aria-label={headerConfig.title}>
      <div className="ov-cat-inner">
        {/* Top Header */}
        <header className="ov-cat-header">
          <div>
            <div className={`ov-cat-kicker ${mode === 'originals' ? 'is-originals' : ''}`}>
              <span>●</span>
              <span>{headerConfig.kicker}</span>
            </div>
            <div className="ov-cat-title-row">
              <h1 className="ov-cat-title">{headerConfig.title}</h1>
              <span className="ov-cat-count">
                {filteredList.length} {filteredList.length === 1 ? 'Title' : 'Titles'}
              </span>
            </div>
            <p className="ov-cat-subtitle">{headerConfig.subtitle}</p>
          </div>
        </header>

        {/* Genre Filter Pills (Movies, Series, Originals) */}
        {mode !== 'mylist' && genres.length > 1 && (
          <div className="ov-cat-pills" role="tablist" aria-label="Filter by genre">
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={selectedGenre === g}
                className={`ov-cat-pill ${selectedGenre === g ? 'active' : ''}`}
                onClick={() => setSelectedGenre(g)}
              >
                {g}
              </button>
            ))}
          </div>
        )}

        {/* Featured Spotlight Banner */}
        {spotlight && (
          <section className="ov-cat-spotlight" onClick={() => onOpenDetails(spotlight)}>
            <img src={spotlight.backdrop} alt={spotlight.title} className="ov-cat-spotlight-img" />
            <div className="ov-cat-spotlight-vignette" />
            <div className="ov-cat-spotlight-content">
              <div className="ov-cat-badge-row">
                <span className="ov-cat-tag">
                  {mode === 'movies' ? 'FEATURED FILM' : mode === 'originals' ? 'OLDVERSE ORIGINAL' : 'FEATURED SERIES'}
                </span>
                <span className="ov-cat-tag-subtle">
                  {spotlight.maturity} &bull; {spotlight.durationOrSeasons} &bull; 4K UHD
                </span>
              </div>
              <h2 className="ov-cat-spotlight-title">{spotlight.title}</h2>
              <p className="ov-cat-spotlight-desc">{spotlight.description}</p>
              <div className="ov-cat-action-row">
                <button
                  type="button"
                  className="ov-cat-play-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlay(spotlight);
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>Watch Now</span>
                </button>

                <button
                  type="button"
                  className={`ov-cat-secondary-btn ${savedSet.has(normalizeId(spotlight.id)) ? 'in-list' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMyList(spotlight.id, e);
                  }}
                >
                  {savedSet.has(normalizeId(spotlight.id)) ? '✓ In My List' : '+ My List'}
                </button>

                <button
                  type="button"
                  className="ov-cat-secondary-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDetails(spotlight);
                  }}
                >
                  Details
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Primary Grid */}
        <section>
          <div className="ov-cat-section-head">
            <h2 className="ov-cat-section-title">
              {mode === 'movies'
                ? 'Now Streaming'
                : mode === 'series'
                ? 'All Oldverse Series'
                : mode === 'originals'
                ? 'Original Productions'
                : 'Saved to Your Watchlist'}
            </h2>
          </div>

          {filteredList.length === 0 ? (
            <div className="ov-cat-empty">
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#FFFFFF' }}>
                {mode === 'mylist' ? 'Your My List is empty' : 'No titles in this genre yet'}
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#9CA3AF', maxWidth: '420px' }}>
                {mode === 'mylist'
                  ? 'Tap "+ My List" on any movie or series across Oldverse TV to bookmark it here.'
                  : 'Try choosing another genre filter above.'}
              </p>
              {mode === 'mylist' ? (
                <button
                  type="button"
                  className="ov-cat-play-btn"
                  style={{ marginTop: '6px' }}
                  onClick={() => onNavigateTab('series')}
                >
                  Explore All Series
                </button>
              ) : (
                <button
                  type="button"
                  className="ov-cat-play-btn"
                  style={{ marginTop: '6px' }}
                  onClick={() => setSelectedGenre('All')}
                >
                  Show All Titles
                </button>
              )}
            </div>
          ) : (
            <div className="ov-cat-grid">
              {filteredList.map((show) =>
                renderShowCard(
                  show,
                  mode === 'movies' ? 'MOVIE CUT' : mode === 'originals' ? 'EXCLUSIVE' : 'SERIES'
                )
              )}
            </div>
          )}
        </section>

        {/* My List: Quick-Add Recommendations */}
        {mode === 'mylist' && recommendedToAdd.length > 0 && (
          <section>
            <div className="ov-cat-section-head">
              <h2 className="ov-cat-section-title">More Titles to Add to My List</h2>
            </div>
            <div className="ov-cat-grid">
              {recommendedToAdd.map((show) => renderShowCard(show, 'RECOMMENDED'))}
            </div>
          </section>
        )}

        {/* Upcoming Releases for Movies & Originals */}
        {mode === 'movies' && (
          <section>
            <div className="ov-cat-section-head">
              <h2 className="ov-cat-section-title">Upcoming Feature Films</h2>
            </div>
            <div className="ov-upcoming-grid">
              {UPCOMING_MOVIES.map((m) => (
                <div key={m.title} className="ov-upcoming-card">
                  <span className="ov-upcoming-pill">COMING SOON</span>
                  <h3 className="ov-upcoming-title">{m.title}</h3>
                  <span className="ov-upcoming-meta">{m.meta}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {mode === 'originals' && (
          <section>
            <div className="ov-cat-section-head">
              <h2 className="ov-cat-section-title">In Production at Oldverse Studios</h2>
            </div>
            <div className="ov-upcoming-grid">
              {UPCOMING_ORIGINALS.map((o) => (
                <div key={o.title} className="ov-upcoming-card">
                  <span className="ov-upcoming-pill">IN PRODUCTION</span>
                  <h3 className="ov-upcoming-title">{o.title}</h3>
                  <span className="ov-upcoming-meta">{o.meta}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
