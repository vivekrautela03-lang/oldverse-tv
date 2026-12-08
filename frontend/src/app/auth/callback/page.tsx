'use client';

import React, { useEffect } from 'react';

export default function AuthCallbackPage() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
    const queryParams = new URLSearchParams(search);
    const type = (hashParams.get('type') || queryParams.get('type') || '').toLowerCase();

    if (type === 'recovery') {
      window.location.replace(`/reset-password${search}${hash}`);
    } else {
      window.location.replace(`/verify-email${search}${hash}`);
    }
  }, []);

  return (
    <main className="main-content" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="auth-card" style={{ textAlign: 'center', padding: '48px 36px' }}>
        <div className="btn-spinner" style={{ display: 'inline-block', width: '32px', height: '32px' }} />
        <p style={{ marginTop: '16px', color: '#94A3B8' }}>Completing Supabase authentication...</p>
      </div>
    </main>
  );
}
