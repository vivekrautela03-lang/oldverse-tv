'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CookiePreferencesModal } from './CookiePreferencesModal';

interface FooterProps {
  currentLang: 'en' | 'hi';
  onLanguageChange: (lang: 'en' | 'hi') => void;
}

export const Footer: React.FC<FooterProps> = ({ currentLang, onLanguageChange }) => {
  const isHindi = currentLang === 'hi';
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);

  return (
    <>
      <footer className="netflix-footer">
        <div className="footer-container">
          <p className="footer-contact">
            <span>{isHindi ? 'कोई सवाल है? संपर्क करें' : 'Questions? Contact'}</span>{' '}
            <a href="mailto:support@theoldverse.tv" className="footer-phone-link">
              support@theoldverse.tv
            </a>
          </p>

          <ul className="footer-links-grid">
            <li>
              <Link href="/legal/faq">{isHindi ? 'अक्सर पूछे जाने वाले सवाल' : 'FAQ'}</Link>
            </li>
            <li>
              <Link href="/legal/help">{isHindi ? 'सहायता केंद्र' : 'Help Centre'}</Link>
            </li>
            <li>
              <Link href="/legal/terms">{isHindi ? 'उपयोग की शर्तें' : 'Terms of Use'}</Link>
            </li>
            <li>
              <Link href="/legal/privacy">{isHindi ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setIsCookieModalOpen(true)}
                className="footer-btn-link"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'inherit',
                  font: 'inherit',
                  fontSize: '0.8125rem',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                {isHindi ? 'कुकी प्राथमिकताएं' : 'Cookie Preferences'}
              </button>
            </li>
            <li>
              <Link href="/legal/corporate">{isHindi ? 'कॉर्पोरेट जानकारी' : 'Corporate Information'}</Link>
            </li>
            <li>
              <Link href="/legal/content-policy">{isHindi ? 'कंटेंट नीति' : 'Content Policy'}</Link>
            </li>
            <li>
              <Link href="/legal/copyright">{isHindi ? 'कॉपीराइट एवं बौद्धिक संपदा' : 'Copyright & IP'}</Link>
            </li>
            <li>
              <Link href="/legal/grievance">{isHindi ? 'शिकायत निवारण अधिकारी' : 'Grievance Redressal'}</Link>
            </li>
            <li>
              <Link href="/legal/subscription">{isHindi ? 'सदस्यता शर्तें' : 'Subscription & Plans'}</Link>
            </li>
            <li>
              <Link href="/legal/refund">{isHindi ? 'धनवापसी नीति' : 'Refund Policy'}</Link>
            </li>
            <li>
              <Link href="/legal/accessibility">{isHindi ? 'पहुंच क्षमता' : 'Accessibility'}</Link>
            </li>
          </ul>

          {/* Footer Language Selector */}
          <div className="lang-selector-wrapper footer-lang">
            <svg className="globe-icon" viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
              <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm6.5 8a6.47 6.47 0 0 1-.9 3.27l-1.42-.71a4.98 4.98 0 0 0 .15-1.56 5 5 0 0 0-.15-1.56l1.42-.71c.57.96.9 2.07.9 3.27zM8 14.5a6.47 6.47 0 0 1-3.27-.9l.71-1.42c.48.2 1 .32 1.56.32s1.08-.12 1.56-.32l.71 1.42A6.47 6.47 0 0 1 8 14.5zm0-2a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm-6.5-4.5c0-1.2.33-2.31.9-3.27l1.42.71c-.1.5-.15 1.02-.15 1.56s.05 1.06.15 1.56l-1.42.71A6.47 6.47 0 0 1 1.5 8zM8 1.5c1.2 0 2.31.33 3.27.9l-.71 1.42c-.48-.2-1-.32-1.56-.32s-1.08.12-1.56.32l-.71-1.42c.96-.57 2.07-.9 3.27-.9z" />
            </svg>
            <select
              value={currentLang}
              onChange={(e) => onLanguageChange(e.target.value as 'en' | 'hi')}
              className="lang-dropdown"
              aria-label="Select Footer Language"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
            <svg className="caret-icon" viewBox="0 0 10 6" width="10" height="6" fill="currentColor">
              <path d="M0 0l5 5 5-5z" />
            </svg>
          </div>

          <p className="footer-country">&copy; 2026 The Oldverse. All rights reserved.</p>
        </div>
      </footer>

      {/* Global Interactive Cookie Preferences Modal */}
      <CookiePreferencesModal
        isOpen={isCookieModalOpen}
        onClose={() => setIsCookieModalOpen(false)}
        isHindi={isHindi}
      />
    </>
  );
};
