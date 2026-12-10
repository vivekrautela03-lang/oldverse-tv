'use client';

import React, { useState, useMemo, useEffect } from 'react';
import './AllSeriesExplorer.css';

export interface SeriesShowItem {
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
  categoryTag?: string;
}

interface AllSeriesExplorerProps {
  isOpen: boolean;
  onClose: () => void;
  allSeries: SeriesShowItem[];
  initialCategory?: string;
  onSelectShow: (show: SeriesShowItem) => void;
  onPlayShow: (show: SeriesShowItem) => void;
  onToggleMyList: (id: string) => void;
  myListIds: string[];
}

function normalizeId(id: string): string {
  return id.replace(/^(cw-|top-|trend-)/, '');
}

export const AllSeriesExplorer: React.FC<AllSeriesExplorerProps> = ({
  isOpen,
  onClose,
  allSeries,
  initialCategory = 'All',
  onSelectShow,
  onPlayShow,
  onToggleMyList,
  myListIds
}) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'title'>('match');

  // Sync category whenever explorer opens with a new category
  useEffect(() => {
    if (isOpen) {
      setSelectedCategory(initialCategory || 'All');
      setSelectedGenre('All');
    }
  }, [isOpen, initialCategory]);

  // ESC closes explorer
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Deduplicate series cleanly (eliminates cw-* duplicates while preserving progress)
  const uniqueSeries = useMemo(() => {
    const map = new Map<string, SeriesShowItem>();
    for (const item of allSeries) {
      if (!item?.id) continue;
      const key = normalizeId(item.id);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...item, id: key });
      } else {
        map.set(key, {
          ...existing,
          progress: existing.progress || item.progress,
          isOriginal: existing.isOriginal || item.isOriginal
        });
      }
    }
    return Array.from(map.values());
  }, [allSeries]);

  const savedSet = useMemo(() => new Set(myListIds.map(normalizeId)), [myListIds]);

  const categories = ['All', 'Originals', 'Trending', 'Top 10', 'Romance', 'Thrillers', 'Continue Watching'];

  const genres = useMemo(() => {
    const set = new Set<string>(['All']);
    uniqueSeries.forEach((s) => s.genres?.forEach((g) => g && set.add(g)));
    return Array.from(set);
  }, [uniqueSeries]);

  const filteredSeries = useMemo(() => {
    return uniqueSeries
      .filter((item) => {
        if (selectedCategory === 'Originals' && !item.isOriginal) return false;
        if (
          selectedCategory === 'Thrillers' &&
          !item.genres.some((g) => /thriller|crime|mystery|noir|suspense/i.test(g))
        ) {
          return false;
        }
        if (
          selectedCategory === 'Romance' &&
          !item.genres.some((g) => /romance|college|slice/i.test(g))
        ) {
          return false;
        }
        if (selectedCategory === 'Continue Watching' && !item.progress) return false;

        if (selectedGenre !== 'All') {
          if (!item.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())) {
            return false;
          }
        }

        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchDesc = item.description.toLowerCase().includes(q);
          const matchGenres = item.genres.some((g) => g.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchGenres) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        return b.matchScore - a.matchScore;
      });
  }, [uniqueSeries, selectedCategory, selectedGenre, searchTerm, sortBy]);

  const spotlight = useMemo(() => {
    if (searchTerm.trim() || filteredSeries.length === 0) return null;
    return filteredSeries[0];
  }, [filteredSeries, searchTerm]);

  if (!isOpen) return null;

  return (
    <div className="ov-explorer-overlay" role="dialog" aria-modal="true" aria-label="Oldverse Catalog">
      {/* Prime-Style Sticky Top Header */}
      <header className="ov-explorer-header">
        <div className="ov-explorer-left">
          <button type="button" className="ov-explorer-back" onClick={onClose} aria-label="Go back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span>Back</span>
          </button>

          <div className="ov-explorer-title-wrap">
            <span className="ov-explorer-brand-dot" aria-hidden="true" />
            <h1 className="ov-explorer-heading">Oldverse Catalog</h1>
            <span className="ov-explorer-count">
              {filteredSeries.length} {filteredSeries.length === 1 ? 'Title' : 'Titles'}
            </span>
          </div>
        </div>

        <div className="ov-explorer-right">
          <div className="ov-explorer-search">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search titles, genres..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ov-explorer-search-input"
            />
            {searchTerm && (
              <button
                type="button"
                className="ov-explorer-clear"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
              >
                &times;
              </button>
            )}
          </div>

          {genres.length > 1 && (
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="ov-explorer-sort"
              aria-label="Filter by genre"
            >
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g === 'All' ? 'All Genres' : g}
                </option>
              ))}
            </select>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'match' | 'title')}
            className="ov-explorer-sort"
            aria-label="Sort catalog"
          >
            <option value="match">Top Rated</option>
            <option value="title">A – Z</option>
          </select>

          <button type="button" className="ov-explorer-close" onClick={onClose} aria-label="Close catalog">
            &times;
          </button>
        </div>
      </header>

      {/* Single Clean Prime-Style Category Filter Strip */}
      <div className="ov-explorer-filters">
        <div className="ov-explorer-pill-group" role="tablist" aria-label="Categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`ov-explorer-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Prime-Style Content Canvas */}
      <div className="ov-explorer-body">
        <div className="ov-explorer-inner">
          {/* Prime Video–Style Featured Spotlight Banner */}
          {spotlight && (
            <section
              className="ov-exp-spotlight"
              onClick={() => onSelectShow(spotlight)}
              aria-label={`Featured: ${spotlight.title}`}
            >
              <img src={spotlight.backdrop} alt={spotlight.title} className="ov-exp-spotlight-img" />
              <div className="ov-exp-spotlight-vignette" />
              <div className="ov-exp-spotlight-content">
                <div className="ov-exp-spotlight-badges">
                  <span className="ov-exp-badge-orig">
                    {spotlight.isOriginal ? 'OLDVERSE ORIGINAL' : 'FEATURED'}
                  </span>
                  <span className="ov-exp-spotlight-meta">
                    {spotlight.maturity} &bull; {spotlight.durationOrSeasons} &bull; 4K UHD
                  </span>
                </div>
                <h2 className="ov-exp-spotlight-title">{spotlight.title}</h2>
                <p className="ov-exp-spotlight-desc">{spotlight.description}</p>
                <div className="ov-exp-spotlight-actions">
                  <button
                    type="button"
                    className="ov-exp-spot-play"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayShow(spotlight);
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>Watch Now</span>
                  </button>

                  <button
                    type="button"
                    className={`ov-exp-spot-sec ${savedSet.has(normalizeId(spotlight.id)) ? 'in-list' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleMyList(spotlight.id);
                    }}
                  >
                    {savedSet.has(normalizeId(spotlight.id)) ? '✓ In My List' : '+ My List'}
                  </button>

                  <button
                    type="button"
                    className="ov-exp-spot-sec"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectShow(spotlight);
                    }}
                  >
                    Details
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Section Heading */}
          {filteredSeries.length > 0 && (
            <div className="ov-exp-section-head">
              <h2 className="ov-exp-section-title">
                {selectedCategory === 'All' ? 'All Titles on Oldverse TV' : `${selectedCategory} on Oldverse TV`}
              </h2>
              {selectedGenre !== 'All' && (
                <button
                  type="button"
                  className="ov-exp-reset-chip"
                  onClick={() => setSelectedGenre('All')}
                >
                  Genre: {selectedGenre} &times;
                </button>
              )}
            </div>
          )}

          {filteredSeries.length === 0 ? (
            <div className="ov-explorer-empty">
              <h2 className="ov-explorer-empty-title">No matching titles</h2>
              <p className="ov-explorer-empty-sub">
                Try choosing another category, genre, or clearing your search.
              </p>
              <button
                type="button"
                className="ov-exp-spot-play"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedGenre('All');
                  setSearchTerm('');
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="ov-explorer-grid">
              {filteredSeries.map((show) => {
                const isSaved = savedSet.has(normalizeId(show.id));
                return (
                  <article
                    key={show.id}
                    className="ov-explorer-card"
                    onClick={() => onSelectShow(show)}
                  >
                    <div className="ov-explorer-poster">
                      <img src={show.backdrop} alt={show.title} loading="lazy" />
                      <div className="ov-explorer-poster-vignette" />

                      <div className="ov-explorer-badges">
                        {show.isOriginal && <span className="ov-exp-badge-orig">ORIGINAL</span>}
                        <span className="ov-exp-badge-hd">4K UHD</span>
                      </div>

                      {/* Prime-style hover Play circle */}
                      <button
                        type="button"
                        className="ov-explorer-play-fab"
                        aria-label={`Play ${show.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayShow(show);
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                      </button>

                      {show.progress && (
                        <div className="ov-exp-progress">
                          <div className="ov-exp-progress-fill" style={{ width: `${show.progress}%` }} />
                        </div>
                      )}
                    </div>

                    <div className="ov-explorer-card-body">
                      <div className="ov-explorer-card-top">
                        <h3 className="ov-explorer-card-title">{show.title}</h3>
                        <span className="ov-explorer-match">{show.matchScore}%</span>
                      </div>

                      <div className="ov-explorer-meta">
                        <span className="ov-exp-rating-chip">{show.maturity}</span>
                        <span>{show.durationOrSeasons}</span>
                        <span>&bull;</span>
                        <span>Dolby 5.1</span>
                      </div>

                      <p className="ov-explorer-desc">{show.description}</p>

                      <div className="ov-explorer-genres">
                        {show.genres.slice(0, 3).map((g) => (
                          <span key={g} className="ov-explorer-genre-tag">
                            {g}
                          </span>
                        ))}
                      </div>

                      <div className="ov-explorer-actions">
                        <button
                          type="button"
                          className="ov-exp-btn-play"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayShow(show);
                          }}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                          <span>Watch</span>
                        </button>

                        <button
                          type="button"
                          className={`ov-exp-btn-icon ${isSaved ? 'in-list' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleMyList(show.id);
                          }}
                          title={isSaved ? 'Remove from My List' : 'Add to My List'}
                          aria-label={isSaved ? 'Remove from My List' : 'Add to My List'}
                        >
                          {isSaved ? (
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : (
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                              <line x1="12" y1="5" x2="12" y2="19" />
                              <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                          )}
                        </button>

                        <button
                          type="button"
                          className="ov-exp-btn-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectShow(show);
                          }}
                          title={`More details about ${show.title}`}
                          aria-label={`Details for ${show.title}`}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="16" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12.01" y2="8" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
