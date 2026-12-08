'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';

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
  const [sortBy, setSortBy] = useState<'match' | 'title' | 'seasons'>('match');

  // Categories list
  const categories = [
    'All',
    'Originals',
    'Trending',
    'Top 10',
    'Sci-Fi',
    'Thrillers',
    'Romance',
    'Continue Watching'
  ];

  // Genres list
  const genres = ['All', 'Romance', 'Sci-Fi', 'Thriller', 'Crime', 'Drama', 'Mystery', 'Action'];

  // Filtered & Sorted series
  const filteredSeries = useMemo(() => {
    return allSeries
      .filter((item) => {
        // Category filter
        if (selectedCategory === 'Originals' && !item.isOriginal) return false;
        if (selectedCategory === 'Top 10' && !item.categoryTag?.includes('top10')) return false;
        if (selectedCategory === 'Trending' && !item.categoryTag?.includes('trending')) return false;
        if (selectedCategory === 'Sci-Fi' && !item.genres.some((g) => g.toLowerCase().includes('sci-fi') || g.toLowerCase().includes('cyber'))) return false;
        if (selectedCategory === 'Thrillers' && !item.genres.some((g) => g.toLowerCase().includes('thriller') || g.toLowerCase().includes('crime') || g.toLowerCase().includes('mystery'))) return false;
        if (selectedCategory === 'Romance' && !item.genres.some((g) => g.toLowerCase().includes('romance') || g.toLowerCase().includes('college'))) return false;
        if (selectedCategory === 'Continue Watching' && !item.progress) return false;

        // Genre filter
        if (selectedGenre !== 'All') {
          if (!item.genres.some((g) => g.toLowerCase().includes(selectedGenre.toLowerCase()))) {
            return false;
          }
        }

        // Search filter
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
        if (sortBy === 'match') return b.matchScore - a.matchScore;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        return (b.episodesCount || 8) - (a.episodesCount || 8);
      });
  }, [allSeries, selectedCategory, selectedGenre, searchTerm, sortBy]);

  if (!isOpen) return null;

  return (
    <div className="all-series-explorer-overlay">
      <div className="all-series-explorer-container">
        {/* Top Control Bar */}
        <div className="series-explorer-header">
          <div className="series-explorer-header-left">
            <button
              type="button"
              className="btn-back-to-browse"
              onClick={onClose}
              aria-label="Back to home browse"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>Back to Browse</span>
            </button>

            <div className="series-explorer-titles">
              <h1 className="series-explorer-heading">
                All TheOldverse Series Catalog
              </h1>
              <span className="series-explorer-count-badge">
                {filteredSeries.length} {filteredSeries.length === 1 ? 'Series' : 'Series Available'}
              </span>
            </div>
          </div>

          <div className="series-explorer-header-right">
            {/* Live Search */}
            <div className="series-search-box">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Search series by title or genre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="series-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="series-search-clear"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                >
                  &times;
                </button>
              )}
            </div>

            {/* Sort Selector */}
            <div className="series-sort-wrapper">
              <label htmlFor="series-sort-select">Sort by:</label>
              <select
                id="series-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="series-sort-select"
              >
                <option value="match">Highest Match</option>
                <option value="title">Alphabetical (A-Z)</option>
                <option value="seasons">Episodes / Seasons</option>
              </select>
            </div>

            {/* Close Button */}
            <button
              type="button"
              className="btn-series-explorer-close"
              onClick={onClose}
              title="Close Series Explorer"
              aria-label="Close"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="series-filter-tabs-row">
          <div className="series-category-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`series-tab-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="series-genre-pills">
            <span className="genre-filter-label">Genre:</span>
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                className={`genre-sub-pill ${selectedGenre === g ? 'active' : ''}`}
                onClick={() => setSelectedGenre(g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Series Content Grid */}
        <div className="series-cards-scroll-body">
          {filteredSeries.length === 0 ? (
            <div className="series-empty-state">
              <div className="series-empty-icon">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
                  <line x1="7" y1="2" x2="7" y2="22" />
                  <line x1="17" y1="2" x2="17" y2="22" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <line x1="2" y1="7" x2="7" y2="7" />
                  <line x1="2" y1="17" x2="7" y2="17" />
                  <line x1="17" y1="17" x2="22" y2="17" />
                  <line x1="17" y1="7" x2="22" y2="7" />
                </svg>
              </div>
              <h2>No series found</h2>
              <p>Try selecting a different category or clearing your search keywords.</p>
              <button
                type="button"
                className="btn-reset-filters"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedGenre('All');
                  setSearchTerm('');
                }}
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="all-series-grid">
              {filteredSeries.map((show) => {
                const isSaved = myListIds.includes(show.id);
                return (
                  <div
                    key={show.id}
                    className="series-grid-card"
                    onClick={() => onSelectShow(show)}
                  >
                    <div className="series-card-poster-wrap">
                      <Image
                        src={show.backdrop}
                        alt={show.title}
                        width={360}
                        height={202}
                        className="series-card-img"
                      />
                      <div className="series-card-badges">
                        {show.isOriginal && <span className="badge-series-orig">ORIGINAL</span>}
                        <span className="badge-series-res">4K HDR</span>
                      </div>

                      {/* Hover action overlay */}
                      <div className="series-card-hover-overlay">
                        <button
                          type="button"
                          className="btn-series-card-play"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayShow(show);
                          }}
                          title={`Stream ${show.title}`}
                          aria-label="Play Now"
                        >
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          className={`btn-series-card-list ${isSaved ? 'in-list' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleMyList(show.id);
                          }}
                          title={isSaved ? 'Remove from My List' : 'Add to My List'}
                          aria-label="Toggle My List"
                        >
                          {isSaved ? (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="12" y1="5" x2="12" y2="19" />
                              <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                          )}
                        </button>

                        <button
                          type="button"
                          className="btn-series-card-info"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectShow(show);
                          }}
                          title="View Episodes & Details"
                          aria-label="Details"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="16" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12.01" y2="8" />
                          </svg>
                        </button>
                      </div>

                      {show.progress && (
                        <div className="series-card-progress-bar">
                          <div
                            className="series-card-progress-fill"
                            style={{ width: `${show.progress}%` }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="series-card-info">
                      <div className="series-card-title-row">
                        <h3 className="series-card-title">{show.title}</h3>
                        <span className="series-card-match">{show.matchScore}%</span>
                      </div>

                      <div className="series-card-meta-line">
                        <span className="series-card-maturity">{show.maturity}</span>
                        <span className="series-card-seasons">{show.durationOrSeasons}</span>
                        <span className="series-card-audio">Dolby 5.1</span>
                      </div>

                      <p className="series-card-desc">{show.description}</p>

                      <div className="series-card-genre-tags">
                        {show.genres.slice(0, 3).map((g) => (
                          <span key={g} className="series-genre-tag">
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
