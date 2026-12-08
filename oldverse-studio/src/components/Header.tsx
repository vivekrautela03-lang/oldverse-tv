'use client';

import React from 'react';
import { StudioTab } from './Sidebar';

interface HeaderProps {
  activeTab: StudioTab;
  onQuickAction?: (action: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onQuickAction }) => {
  const getTabTitle = (tab: StudioTab): { title: string; subtitle: string } => {
    switch (tab) {
      case 'overview':
        return { title: 'Overview Dashboard', subtitle: 'Platform KPI metrics, active queue, and operational health' };
      case 'movies':
      case 'content':
        return { title: 'Movies & Content Management', subtitle: 'Catalogue management for films, original series, and documentaries' };
      case 'series':
        return { title: 'Series & Episode Manager', subtitle: 'Episodic structure, season hierarchy, and skip timestamps' };
      case 'music':
        return { title: 'Music & Songs Manager', subtitle: 'Singles, audio tracks, lyrics, Cloudinary audio hosting, and streaming' };
      case 'albums':
        return { title: 'Music Albums', subtitle: 'EPs, LPs, official soundtrack compilations, and discography' };
      case 'artists':
        return { title: 'Artists & Creators', subtitle: 'Musicians, vocalists, producers, and verified artist profiles' };
      case 'music_videos':
        return { title: 'Music Videos', subtitle: 'Official 4K music video premieres and visual companion tracks' };
      case 'playlists':
        return { title: 'Playlists & Curations', subtitle: 'Featured editorial playlists and theme collections' };
      case 'media':
      case 'media_upload':
        return { title: 'Cloudinary Upload Manager', subtitle: 'Direct high-speed video/audio/poster ingestion with real progress' };
      case 'artwork':
      case 'media_library':
        return { title: 'Cloudinary Media Library', subtitle: 'Centralized cloud assets browser, previews, and deletion' };
      case 'cloudinary_settings':
        return { title: 'Cloudinary Cloud Settings', subtitle: 'Cloud name, API keys, HLS adaptive streaming delivery configs' };
      case 'homepage':
        return { title: 'Homepage Curation', subtitle: 'Hero billboard slides, curated rows, and dynamic row sorting' };
      case 'genres':
        return { title: 'Genres & Collections', subtitle: 'Editorial taxonomy and categorical discovery bundles' };
      case 'viewers':
        return { title: 'Viewer Management', subtitle: 'Viewer accounts, authentication status, and security permissions' };
      case 'reviews':
        return { title: 'Ratings & Reviews Moderation', subtitle: 'Community ratings, editorial moderation, and spam protection' };
      case 'analytics':
        return { title: 'Analytics & Reporting', subtitle: 'Qualified watch sessions (>=30s), completion rate, and device share' };
      case 'notifications':
        return { title: 'Announcements & Alerts', subtitle: 'In-app notification broadcasts and premiere alerts' };
      case 'legal':
        return { title: 'Legal Policies CMS', subtitle: 'Regulatory compliance, terms, privacy, DMCA, and distribution agreements' };
      case 'telemetry':
        return { title: 'Telemetry & System Health', subtitle: 'Edge CDN nodes, server resources, and platform configurations' };
      default:
        return { title: 'Oldverse Studio', subtitle: 'TheOldverse Productions Management Suite' };
    }
  };

  const info = getTabTitle(activeTab);

  return (
    <header
      style={{
        height: '68px',
        borderBottom: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-app)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 28px',
        position: 'sticky',
        top: 0,
        zIndex: 40
      }}
    >
      <div>
        <h1 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.01em' }}>{info.title}</h1>
        <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{info.subtitle}</p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {/* System Health Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            padding: '4px 10px',
            borderRadius: '20px',
            fontSize: '11px',
            fontWeight: 600,
            color: '#34D399'
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block' }} />
          <span>Services Operational</span>
        </div>

        {/* View Public Site Link */}
        <a
          href={process.env.NEXT_PUBLIC_VIEWER_URL ? `${process.env.NEXT_PUBLIC_VIEWER_URL.replace(/\/+$/, '')}/home` : '/home'}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            padding: '6px 12px',
            borderRadius: '6px',
            backgroundColor: '#16161B',
            border: '1px solid var(--border-subtle)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#FFFFFF';
            e.currentTarget.style.borderColor = 'var(--border-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--text-secondary)';
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
          }}
        >
          <span>Open Oldverse TV</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
          </svg>
        </a>

        {/* Quick Action Button */}
        {(activeTab === 'content' || activeTab === 'movies') && (
          <button
            onClick={() => onQuickAction?.('new-content')}
            className="btn-primary"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
            </svg>
            <span>Add New Title</span>
          </button>
        )}

        {activeTab === 'notifications' && (
          <button
            onClick={() => onQuickAction?.('new-notification')}
            className="btn-primary"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
            </svg>
            <span>Broadcast Message</span>
          </button>
        )}
      </div>
    </header>
  );
};
