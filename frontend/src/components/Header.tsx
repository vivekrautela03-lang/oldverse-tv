'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '../context/AuthContext';
import { ShareModal } from './ShareModal';

interface HeaderProps {
  currentLang: 'en' | 'hi';
  onLanguageChange: (lang: 'en' | 'hi') => void;
}

export const Header: React.FC<HeaderProps> = ({ currentLang, onLanguageChange }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const [isShareOpen, setIsShareOpen] = useState(false);

  return (
    <>
      <header className="netflix-header">
        <div className="header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
            <Image
              src="/assets/theoldverse-logo-black.png"
              alt="TheOldverse"
              width={160}
              height={50}
              priority
              style={{ height: '42px', width: 'auto', objectFit: 'contain' }}
            />
          </Link>

          <div className="header-actions">
            {isAuthenticated && user && (
              <div className="user-nav-chip">
                <span className="user-name">
                  {user.fullName}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="btn-header-signout"
                >
                  Sign Out
                </button>
              </div>
            )}

            {/* Language Selector */}
            <div className="lang-selector-wrapper">
              <svg className="globe-icon" viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm6.5 8a6.47 6.47 0 0 1-.9 3.27l-1.42-.71a4.98 4.98 0 0 0 .15-1.56 5 5 0 0 0-.15-1.56l1.42-.71c.57.96.9 2.07.9 3.27zM8 14.5a6.47 6.47 0 0 1-3.27-.9l.71-1.42c.48.2 1 .32 1.56.32s1.08-.12 1.56-.32l.71 1.42A6.47 6.47 0 0 1 8 14.5zm0-2a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm-6.5-4.5c0-1.2.33-2.31.9-3.27l1.42.71c-.1.5-.15 1.02-.15 1.56s.05 1.06.15 1.56l-1.42.71A6.47 6.47 0 0 1 1.5 8zM8 1.5c1.2 0 2.31.33 3.27.9l-.71 1.42c-.48-.2-1-.32-1.56-.32s-1.08.12-1.56.32l-.71-1.42c.96-.57 2.07-.9 3.27-.9z" />
              </svg>
              <select
                value={currentLang}
                onChange={(e) => onLanguageChange(e.target.value as 'en' | 'hi')}
                className="lang-dropdown"
                aria-label="Select Language"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
              <svg className="caret-icon" viewBox="0 0 10 6" width="10" height="6" fill="currentColor">
                <path d="M0 0l5 5 5-5z" />
              </svg>
            </div>
          </div>
        </div>
      </header>

      <ShareModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
    </>
  );
};
