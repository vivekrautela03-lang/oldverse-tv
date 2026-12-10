'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { AccountModal } from '../../components/AccountModal';
import { CookiePreferencesModal } from '../../components/CookiePreferencesModal';
import { AccountSkeleton } from '../../components/OTVSkeleton';

export default function AccountPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <AccountSkeleton />;
  }

  if (!user) {
    return null;
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at top center, rgba(229, 9, 20, 0.08) 0%, #09090C 42%)',
        color: '#ECECEF',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* Top Header */}
      <header
        style={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          backgroundColor: 'rgba(11, 11, 15, 0.9)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          padding: '14px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}
      >
        <Link href="/home" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <img
            src="/assets/theoldverse-brand-logo-white-hd.png"
            alt="TheOldverse"
            style={{ height: '34px', width: 'auto' }}
          />
        </Link>

        <Link
          href="/home"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            color: '#F4F4F5',
            fontSize: '0.84rem',
            fontWeight: 600,
            textDecoration: 'none',
            padding: '8px 16px',
            borderRadius: '9px',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            backgroundColor: 'rgba(255, 255, 255, 0.06)'
          }}
        >
          &larr; Back to Streaming Home
        </Link>
      </header>

      {/* Full-Page Account & Profile Center */}
      <main style={{ maxWidth: '1180px', margin: '26px auto 44px', padding: '0 20px' }}>
        <AccountModal
          mode="page"
          isOpen={true}
          onClose={() => router.push('/home')}
          onOpenCookiePreferences={() => setIsCookieModalOpen(true)}
        />
      </main>

      <CookiePreferencesModal
        isOpen={isCookieModalOpen}
        onClose={() => setIsCookieModalOpen(false)}
      />
    </div>
  );
}
