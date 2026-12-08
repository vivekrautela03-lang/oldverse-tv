'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { AccountModal } from '../../components/AccountModal';
import { CookiePreferencesModal } from '../../components/CookiePreferencesModal';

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
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#09090C', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid rgba(229, 9, 20, 0.2)', borderTopColor: '#E50914', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: '#A1A1AA', fontSize: '0.9rem' }}>Loading your Oldverse account...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#09090C', color: '#ECECEF', fontFamily: 'Inter, sans-serif' }}>
      {/* Top Header */}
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
        <Link href="/home" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <img src="/assets/theoldverse-brand-logo-white-hd.png" alt="TheOldverse" style={{ height: '36px', width: 'auto' }} />
        </Link>

        <Link
          href="/home"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#D4D4D8',
            fontSize: '0.85rem',
            textDecoration: 'none',
            padding: '8px 16px',
            borderRadius: '6px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)'
          }}
        >
          &larr; Back to Streaming Home
        </Link>
      </header>

      {/* Render Account View */}
      <div style={{ maxWidth: '900px', margin: '30px auto', padding: '0 20px' }}>
        <AccountModal
          isOpen={true}
          onClose={() => router.push('/home')}
          onOpenCookiePreferences={() => setIsCookieModalOpen(true)}
        />
      </div>

      <CookiePreferencesModal
        isOpen={isCookieModalOpen}
        onClose={() => setIsCookieModalOpen(false)}
      />
    </div>
  );
}
