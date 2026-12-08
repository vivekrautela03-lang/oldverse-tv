'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { LEGAL_DOCUMENTS, LegalDocument } from '../../../lib/legalData';
import { CookiePreferencesModal } from '../../../components/CookiePreferencesModal';

export default function LegalPage() {
  const params = useParams();
  const router = useRouter();

  // Selected policy slug from URL params or default to 'privacy'
  const slugParam = params?.slug;
  const currentSlug = Array.isArray(slugParam) ? slugParam[0] : slugParam || 'privacy';

  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);

  // Active document lookup with fallback to privacy
  const activeDoc: LegalDocument = useMemo(() => {
    return LEGAL_DOCUMENTS[currentSlug] || LEGAL_DOCUMENTS.privacy;
  }, [currentSlug]);

  const documentKeys = Object.keys(LEGAL_DOCUMENTS);

  // Filtered documents for sidebar search
  const filteredKeys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documentKeys;
    return documentKeys.filter((k) => {
      const doc = LEGAL_DOCUMENTS[k];
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.shortDescription.toLowerCase().includes(q) ||
        doc.sections.some((s) => s.heading.toLowerCase().includes(q) || s.body.some((b) => b.toLowerCase().includes(q)))
      );
    });
  }, [searchQuery, documentKeys]);

  // Previous and Next document navigation
  const currentIndex = documentKeys.indexOf(activeDoc.slug);
  const prevDoc = currentIndex > 0 ? LEGAL_DOCUMENTS[documentKeys[currentIndex - 1]] : null;
  const nextDoc = currentIndex < documentKeys.length - 1 ? LEGAL_DOCUMENTS[documentKeys[currentIndex + 1]] : null;

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#09090C', color: '#ECECEF', fontFamily: 'Inter, sans-serif' }}>
      {/* Top Navigation Bar */}
      <header
        style={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          backgroundColor: '#0E0E12',
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link href="/home" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
            <img src="/assets/theoldverse-brand-logo-white-hd.png" alt="TheOldverse" style={{ height: '34px', width: 'auto' }} />
          </Link>
          <span style={{ color: 'rgba(255, 255, 255, 0.2)' }}>|</span>
          <span style={{ fontSize: '13px', color: '#A1A1AA', fontWeight: 500 }}>Legal &amp; Policy Centre</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => setIsCookieModalOpen(true)}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '6px',
              color: '#FFFFFF',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            🍪 Cookie Preferences
          </button>
          <Link
            href="/home"
            style={{
              textDecoration: 'none',
              background: '#E50914',
              color: '#FFFFFF',
              borderRadius: '6px',
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 700
            }}
          >
            Back to App ➜
          </Link>
        </div>
      </header>

      {/* Main Grid: Sidebar + Content */}
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(260px, 300px) 1fr',
          minHeight: 'calc(100vh - 65px)',
          gap: '32px',
          padding: '32px 24px'
        }}
      >
        {/* Left Sidebar */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Search box */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search policies &amp; terms..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 34px',
                backgroundColor: '#141418',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '8px',
                color: '#FFFFFF',
                fontSize: '12.5px',
                outline: 'none'
              }}
            />
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#71717A"
              strokeWidth="2.5"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>

          {/* Grouped Policy Navigation */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#71717A', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '8px 4px 4px' }}>
              Legal Documents
            </div>
            {filteredKeys.map((key) => {
              const doc = LEGAL_DOCUMENTS[key];
              const isActive = doc.slug === activeDoc.slug;
              return (
                <button
                  key={doc.slug}
                  type="button"
                  onClick={() => router.push(`/legal/${doc.slug}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '6px',
                    backgroundColor: isActive ? 'rgba(229, 9, 20, 0.12)' : 'transparent',
                    border: isActive ? '1px solid rgba(229, 9, 20, 0.35)' : '1px solid transparent',
                    color: isActive ? '#FFFFFF' : '#A1A1AA',
                    fontSize: '13px',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{doc.title}</span>
                  <span
                    style={{
                      fontSize: '10px',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      backgroundColor: doc.category === 'Legal' ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.06)',
                      color: doc.category === 'Legal' ? '#38BDF8' : '#71717A'
                    }}
                  >
                    {doc.version}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Direct Support Card in Sidebar */}
          <div
            style={{
              marginTop: 'auto',
              padding: '16px',
              backgroundColor: '#121216',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', marginBottom: '4px' }}>
              Questions or Grievances?
            </div>
            <p style={{ fontSize: '11.5px', color: '#A1A1AA', margin: '0 0 10px 0', lineHeight: '1.4' }}>
              Direct official inquiries to our compliance desk:
            </p>
            <a
              href="mailto:support@theoldverse.tv"
              style={{
                color: '#E50914',
                fontSize: '12px',
                fontWeight: 600,
                textDecoration: 'none',
                wordBreak: 'break-all'
              }}
            >
              support@theoldverse.tv
            </a>
          </div>
        </aside>

        {/* Right Content Area */}
        <main
          style={{
            backgroundColor: '#111115',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '36px',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)'
          }}
        >
          {/* Header Metadata */}
          <div style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '24px', marginBottom: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: '#E50914',
                      backgroundColor: 'rgba(229, 9, 20, 0.12)',
                      padding: '2px 8px',
                      borderRadius: '4px'
                    }}
                  >
                    {activeDoc.category}
                  </span>
                  <span style={{ fontSize: '12px', color: '#71717A' }}>Version {activeDoc.version}</span>
                </div>
                <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#FFFFFF', margin: '0 0 8px 0', letterSpacing: '-0.01em' }}>
                  {activeDoc.title}
                </h1>
                <p style={{ fontSize: '14px', color: '#A1A1AA', margin: 0, maxWidth: '640px', lineHeight: '1.5' }}>
                  {activeDoc.shortDescription}
                </p>
              </div>

              {/* Utility Action Buttons */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  style={{
                    background: '#1A1A22',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '6px',
                    color: '#FFFFFF',
                    padding: '7px 12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  title="Copy permanent link to this policy"
                >
                  <span>🔗</span>
                  <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  style={{
                    background: '#1A1A22',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '6px',
                    color: '#FFFFFF',
                    padding: '7px 12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  title="Print policy document"
                >
                  <span>🖨️</span>
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Dates Bar */}
            <div style={{ display: 'flex', gap: '20px', marginTop: '16px', fontSize: '12px', color: '#71717A' }}>
              <span>Effective Date: <strong style={{ color: '#A1A1AA' }}>{activeDoc.effectiveDate}</strong></span>
              <span>•</span>
              <span>Last Updated: <strong style={{ color: '#A1A1AA' }}>{activeDoc.lastUpdated}</strong></span>
            </div>
          </div>

          {/* Quick Table of Contents */}
          {activeDoc.sections.length > 2 && (
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: '8px',
                padding: '16px 20px',
                marginBottom: '32px'
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#A1A1AA', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                Contents Outline
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: '#38BDF8' }}>
                {activeDoc.sections.map((sec, idx) => (
                  <li key={idx}>
                    <a href={`#section-${idx}`} style={{ color: '#38BDF8', textDecoration: 'none' }}>
                      {sec.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Policy Structured Sections */}
          <article style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            {activeDoc.sections.map((section, sIdx) => (
              <section key={sIdx} id={`section-${sIdx}`}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', margin: '0 0 12px 0', borderBottom: '1px solid rgba(255, 255, 255, 0.06)', paddingBottom: '6px' }}>
                  {section.heading}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {section.body.map((paragraph, pIdx) => (
                    <p key={pIdx} style={{ fontSize: '14px', lineHeight: '1.65', color: '#D4D4D8', margin: 0 }}>
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </article>

          {/* Official Contact Box */}
          {activeDoc.contactInfo && (
            <div
              style={{
                marginTop: '36px',
                padding: '20px',
                borderRadius: '8px',
                backgroundColor: 'rgba(229, 9, 20, 0.04)',
                border: '1px solid rgba(229, 9, 20, 0.2)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', marginBottom: '2px' }}>
                  Official Desk: {activeDoc.contactInfo.department || 'Legal Operations'}
                </div>
                <div style={{ fontSize: '12px', color: '#A1A1AA' }}>
                  Questions concerning this policy may be addressed directly via email.
                </div>
              </div>
              <a
                href={`mailto:${activeDoc.contactInfo.email}`}
                style={{
                  background: '#E50914',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none'
                }}
              >
                Contact {activeDoc.contactInfo.email}
              </a>
            </div>
          )}

          {/* Previous / Next Navigation */}
          <div
            style={{
              marginTop: '40px',
              paddingTop: '24px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '16px'
            }}
          >
            {prevDoc ? (
              <button
                type="button"
                onClick={() => router.push(`/legal/${prevDoc.slug}`)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '6px',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                ← {prevDoc.title}
              </button>
            ) : (
              <div />
            )}

            {nextDoc && (
              <button
                type="button"
                onClick={() => router.push(`/legal/${nextDoc.slug}`)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '6px',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {nextDoc.title} →
              </button>
            )}
          </div>
        </main>
      </div>

      {/* Global Interactive Cookie Preferences Modal */}
      <CookiePreferencesModal
        isOpen={isCookieModalOpen}
        onClose={() => setIsCookieModalOpen(false)}
      />
    </div>
  );
}
