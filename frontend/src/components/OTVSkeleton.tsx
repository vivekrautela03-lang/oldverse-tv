'use client';

import React from 'react';
import './OTVSkeleton.css';

/**
 * Prime Video / Netflix-grade OTT Home Skeleton Screen
 * Shown instantly on page refresh and route transitions while session & catalog hydrate.
 */
export const HomeSkeleton: React.FC = () => {
  return (
    <div className="ov-skel-home" role="status" aria-busy="true" aria-label="Loading Oldverse TV">
      {/* Top Navbar Skeleton */}
      <header className="ov-skel-navbar">
        <div className="ov-skel-nav-left">
          <div className="ov-skel ov-skel-logo" />
          <div className="ov-skel-nav-links">
            <div className="ov-skel ov-skel-pill ov-skel-nav-item" />
            <div className="ov-skel ov-skel-pill ov-skel-nav-item" />
            <div className="ov-skel ov-skel-pill ov-skel-nav-item" />
            <div className="ov-skel ov-skel-pill ov-skel-nav-item" />
            <div className="ov-skel ov-skel-pill ov-skel-nav-item" />
          </div>
        </div>
        <div className="ov-skel-nav-right">
          <div className="ov-skel ov-skel-pill ov-skel-search" />
          <div className="ov-skel ov-skel-circle ov-skel-avatar" />
        </div>
      </header>

      {/* Hero Billboard Skeleton */}
      <section className="ov-skel-hero">
        <div className="ov-skel-hero-content">
          <div className="ov-skel ov-skel-pill ov-skel-kicker" />
          <div className="ov-skel ov-skel-hero-title" />
          <div className="ov-skel-hero-meta">
            <div className="ov-skel ov-skel-pill ov-skel-meta-chip" />
            <div className="ov-skel ov-skel-pill ov-skel-meta-chip" />
            <div className="ov-skel ov-skel-pill ov-skel-meta-chip" />
          </div>
          <div className="ov-skel ov-skel-desc-1" />
          <div className="ov-skel ov-skel-desc-2" />
          <div className="ov-skel-hero-actions">
            <div className="ov-skel ov-skel-btn-primary" />
            <div className="ov-skel ov-skel-btn-secondary" />
            <div className="ov-skel ov-skel-circle ov-skel-btn-circle" />
          </div>
        </div>

        <div className="ov-skel-dots">
          <div className="ov-skel ov-skel-pill ov-skel-dot wide" />
          <div className="ov-skel ov-skel-circle ov-skel-dot" />
          <div className="ov-skel ov-skel-circle ov-skel-dot" />
        </div>
      </section>

      {/* Content Rows Skeleton */}
      <div className="ov-skel-rows">
        {[0, 1, 2].map((rowIdx) => (
          <section key={rowIdx} className="ov-skel-row">
            <div className="ov-skel-row-head">
              <div className="ov-skel ov-skel-row-title" />
              <div className="ov-skel ov-skel-pill ov-skel-row-more" />
            </div>
            <div className="ov-skel-cards">
              {[0, 1, 2, 3].map((cardIdx) => (
                <div key={cardIdx} className="ov-skel-card">
                  <div className="ov-skel ov-skel-poster" />
                  <div className="ov-skel ov-skel-card-title" />
                  <div className="ov-skel ov-skel-card-sub" />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Mobile Bottom Nav Skeleton */}
      <nav className="ov-skel-mobile-nav" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div key={idx} className="ov-skel-mob-tab">
            <div className="ov-skel ov-skel-circle" style={{ width: 22, height: 22 }} />
            <div className="ov-skel ov-skel-pill" style={{ width: 38, height: 8 }} />
          </div>
        ))}
      </nav>
    </div>
  );
};

/**
 * Account & Profile Center Skeleton Screen
 */
export const AccountSkeleton: React.FC = () => {
  return (
    <div className="ov-skel-account" role="status" aria-busy="true" aria-label="Loading Account Center">
      <header className="ov-skel-account-header">
        <div className="ov-skel" style={{ width: 120, height: 28 }} />
        <div className="ov-skel ov-skel-pill" style={{ width: 112, height: 34 }} />
      </header>

      <div className="ov-skel-account-inner">
        <div className="ov-skel-profile-banner">
          <div className="ov-skel ov-skel-circle ov-skel-profile-avatar" />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="ov-skel" style={{ width: 190, height: 22 }} />
            <div className="ov-skel" style={{ width: 240, height: 14 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <div className="ov-skel ov-skel-pill" style={{ width: 92, height: 22 }} />
              <div className="ov-skel ov-skel-pill" style={{ width: 84, height: 22 }} />
            </div>
          </div>
        </div>

        <div className="ov-skel-account-tabs">
          <div className="ov-skel ov-skel-pill ov-skel-tab-pill" />
          <div className="ov-skel ov-skel-pill ov-skel-tab-pill" />
          <div className="ov-skel ov-skel-pill ov-skel-tab-pill" />
          <div className="ov-skel ov-skel-pill ov-skel-tab-pill" />
        </div>

        <div className="ov-skel-account-grid">
          {[0, 1].map((idx) => (
            <div key={idx} className="ov-skel-panel">
              <div className="ov-skel" style={{ width: 165, height: 18 }} />
              <div className="ov-skel" style={{ width: '100%', height: 42 }} />
              <div className="ov-skel" style={{ width: '100%', height: 42 }} />
              <div className="ov-skel" style={{ width: '65%', height: 38 }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Auth Card Skeleton (prevents form flicker while verifying session on "/")
 */
export const AuthCardSkeleton: React.FC = () => {
  return (
    <div className="ov-skel-auth-wrap" role="status" aria-busy="true" aria-label="Checking session">
      <div className="ov-skel-light" style={{ width: '100%', height: 42 }} />
      <div className="ov-skel-light" style={{ width: '48%', height: 26, marginTop: 6 }} />
      <div className="ov-skel-light" style={{ width: '100%', height: 48 }} />
      <div className="ov-skel-light" style={{ width: '100%', height: 48 }} />
      <div className="ov-skel-light" style={{ width: '100%', height: 46, marginTop: 6 }} />
      <div className="ov-skel-light" style={{ width: '60%', height: 14, margin: '6px auto 0' }} />
    </div>
  );
};
