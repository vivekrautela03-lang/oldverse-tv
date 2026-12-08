'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';

interface RowSliderProps {
  title: string;
  badge?: string;
  exploreText?: string;
  onExplore?: () => void;
  children: React.ReactNode;
  itemCount?: number;
  rowId?: string;
}

export const RowSlider: React.FC<RowSliderProps> = ({
  title,
  badge,
  exploreText = 'Explore All',
  onExplore,
  children,
  itemCount,
  rowId
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  // Drag tracking refs
  const isMouseDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);

  // Calculate card stride and visible cards per page dynamically
  const getCardMetrics = useCallback(() => {
    const el = containerRef.current;
    if (!el) return { cardStep: 270, cardsPerPage: 4 };

    const track = el.querySelector('.row-cards-track') as HTMLElement | null;
    const firstCard = track?.firstElementChild as HTMLElement | null;

    if (firstCard) {
      const cardRect = firstCard.getBoundingClientRect();
      const cardWidth = cardRect.width;

      let gap = 16;
      if (firstCard.nextElementSibling) {
        const nextRect = (firstCard.nextElementSibling as HTMLElement).getBoundingClientRect();
        gap = Math.max(8, nextRect.left - cardRect.right);
      }

      const cardStep = cardWidth + gap;
      const visibleWidth = el.clientWidth;
      const cardsPerPage = Math.max(1, Math.floor(visibleWidth / cardStep));
      return { cardStep, cardsPerPage };
    }

    const fallbackStep = 270;
    return {
      cardStep: fallbackStep,
      cardsPerPage: Math.max(1, Math.floor(el.clientWidth / fallbackStep))
    };
  }, []);

  // Update scroll limits and active Netflix page indicators
  const updateScrollState = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);

    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < maxScroll - 10);

    const { cardStep, cardsPerPage } = getCardMetrics();
    const pageDistance = Math.max(cardStep, cardsPerPage * cardStep);

    if (maxScroll > 0) {
      const pages = Math.max(1, Math.ceil(maxScroll / pageDistance) + 1);
      const cur = Math.min(pages - 1, Math.round(scrollLeft / pageDistance));
      setTotalPages(pages);
      setCurrentPage(cur);
    } else {
      setTotalPages(1);
      setCurrentPage(0);
    }
  }, [getCardMetrics]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Initial measurement
    updateScrollState();

    const handleResize = () => updateScrollState();
    window.addEventListener('resize', handleResize);

    // Re-check after images/fonts finish loading
    const timer = setTimeout(updateScrollState, 400);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, [updateScrollState, children]);

  // True Netflix Page Slide: Moves by the exact visible batch of cards
  const slide = useCallback(
    (direction: 'left' | 'right') => {
      const el = containerRef.current;
      if (!el) return;

      const { cardStep, cardsPerPage } = getCardMetrics();
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if (maxScroll <= 0) return;

      const pageDistance = Math.max(cardStep, cardsPerPage * cardStep);
      let targetScroll = el.scrollLeft;

      if (direction === 'right') {
        // If already at or near the end, wrap around to start (authentic Netflix loop)
        if (el.scrollLeft >= maxScroll - 12) {
          targetScroll = 0;
        } else if (el.scrollLeft + pageDistance >= maxScroll - 20) {
          targetScroll = maxScroll;
        } else {
          // Align to next multiple of cardStep
          targetScroll = Math.min(maxScroll, Math.round((el.scrollLeft + pageDistance) / cardStep) * cardStep);
        }
      } else {
        // Direction Left
        if (el.scrollLeft <= 12) {
          // If at start and user hits left, loop around to end
          targetScroll = maxScroll;
        } else if (el.scrollLeft - pageDistance <= 20) {
          targetScroll = 0;
        } else {
          targetScroll = Math.max(0, Math.round((el.scrollLeft - pageDistance) / cardStep) * cardStep);
        }
      }

      el.scrollTo({
        left: targetScroll,
        behavior: 'smooth'
      });
    },
    [getCardMetrics]
  );

  // Jump directly to a page via the indicator dashes
  const goToPage = (pageIdx: number) => {
    const el = containerRef.current;
    if (!el) return;

    const { cardStep, cardsPerPage } = getCardMetrics();
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const pageDistance = Math.max(cardStep, cardsPerPage * cardStep);
    const target = Math.min(maxScroll, Math.max(0, pageIdx * pageDistance));

    el.scrollTo({
      left: target,
      behavior: 'smooth'
    });
  };

  // Wheel handling: Allow normal vertical page scrolling, only scroll row horizontally with Shift or trackpad deltaX
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;

    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const delta = e.deltaX !== 0 ? e.deltaX : e.deltaY;
      el.scrollLeft += delta;
      updateScrollState();
    }
  };

  // Keyboard navigation when row is focused
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      slide('right');
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      slide('left');
    }
  };

  // Responsive Drag-to-Scroll Mechanics
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el || e.button !== 0) return;

    isMouseDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftRef.current = el.scrollLeft;

    // Window level listeners to smoothly track drag even if cursor leaves container
    const handleGlobalMouseMove = (moveEvent: MouseEvent) => {
      if (!isMouseDownRef.current || !containerRef.current) return;

      const container = containerRef.current;
      const x = moveEvent.pageX - container.offsetLeft;
      const walk = (x - startXRef.current) * 1.25;

      if (Math.abs(x - startXRef.current) > 5) {
        hasDraggedRef.current = true;
        setIsDragging(true);
        // Instant response during drag
        container.style.scrollBehavior = 'auto';
      }

      container.scrollLeft = scrollLeftRef.current - walk;
      updateScrollState();
    };

    const handleGlobalMouseUp = () => {
      isMouseDownRef.current = false;
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);

      if (containerRef.current) {
        containerRef.current.style.scrollBehavior = 'smooth';

        // Snap to nearest card boundary if drag occurred
        if (hasDraggedRef.current) {
          const { cardStep } = getCardMetrics();
          const nearest = Math.round(containerRef.current.scrollLeft / cardStep) * cardStep;
          containerRef.current.scrollTo({ left: nearest, behavior: 'smooth' });
        }
      }

      setTimeout(() => {
        setIsDragging(false);
        hasDraggedRef.current = false;
      }, 80);
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
  };

  // Intercept click on child card if a drag was performed
  const handleCaptureClick = (e: React.MouseEvent) => {
    if (hasDraggedRef.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  return (
    <section
      className="netflix-category-row"
      id={rowId}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`${title} carousel`}
    >
      {/* Header: Title, Count, Netflix Segmented Indicators & Explore */}
      <div className="row-header-wrap">
        <div className="row-title-left-group">
          <h2 className="row-category-title otv-heading-section" onClick={onExplore} title="View all in this category">
            {title}
            {badge && <span className="row-title-badge otv-badge">{badge}</span>}
          </h2>
          {itemCount && (
            <span className="row-item-count-pill otv-meta-tag" title={`${itemCount} items in this row`}>
              {itemCount} Series
            </span>
          )}
        </div>

        <div className="row-header-right-group">
          {/* Netflix Segmented Page Indicator Dashes */}
          {totalPages > 1 && (
            <div
              className="netflix-indicators-track"
              role="tablist"
              aria-label={`Page ${currentPage + 1} of ${totalPages}`}
            >
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`netflix-indicator-dash ${idx === currentPage ? 'is-active' : ''}`}
                  onClick={() => goToPage(idx)}
                  aria-label={`Go to slide page ${idx + 1}`}
                  title={`Page ${idx + 1} of ${totalPages}`}
                />
              ))}
            </div>
          )}

          {/* Mini Nav Chevrons in Header */}
          <div className="row-header-nav-arrows">
            <button
              type="button"
              className={`row-mini-nav-btn ${!canScrollLeft ? 'is-disabled' : ''}`}
              onClick={() => slide('left')}
              aria-label={`Scroll ${title} left`}
              title="Previous (or Left Arrow key)"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              className="row-mini-nav-btn"
              onClick={() => slide('right')}
              aria-label={`Scroll ${title} right`}
              title="Next (or Right Arrow key)"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          {/* Explore All Button */}
          <button
            type="button"
            className="row-explore-more-btn"
            onClick={onExplore}
            aria-label={`Explore all in ${title}`}
            title="Open all series in this collection"
          >
            <span>{exploreText.replace(/[›>]/g, '').trim()}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Slider Viewport Container */}
      <div className={`row-slider-wrapper ${isDragging ? 'is-dragging-active' : ''}`}>
        {/* Full-Height Netflix Left Paddle Handle */}
        <button
          type="button"
          className={`slider-nav-btn btn-prev ${canScrollLeft ? 'is-visible' : 'is-hidden'}`}
          onClick={() => slide('left')}
          aria-label={`Scroll left in ${title}`}
          title="Scroll Left"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        {/* Scrollable Cards Track */}
        <div
          ref={containerRef}
          className="row-slider-container"
          onScroll={updateScrollState}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onClickCapture={handleCaptureClick}
        >
          <div className="row-cards-track">
            {children}
          </div>
        </div>

        {/* Full-Height Netflix Right Paddle Handle */}
        <button
          type="button"
          className="slider-nav-btn btn-next is-visible"
          onClick={() => slide('right')}
          aria-label={`Scroll right in ${title}`}
          title="Scroll Right"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </section>
  );
};

