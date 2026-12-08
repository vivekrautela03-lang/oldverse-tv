'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { authApi, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setUser } = useAuth();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState<string>('Confirming your email with Supabase Auth...');
  const [autoLoggedIn, setAutoLoggedIn] = useState(false);

  // Resend verification fallback when link is expired
  const [resendEmail, setResendEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function verify() {
      if (typeof window === 'undefined') return;

      const hash = window.location.hash || '';
      const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);

      // Check for Supabase error in hash or query (e.g. otp_expired)
      const hashError = hashParams.get('error_description') || hashParams.get('error');
      const queryError = searchParams.get('error_description') || searchParams.get('error');
      if (hashError || queryError) {
        if (isMounted) {
          setStatus('error');
          setMessage(
            decodeURIComponent((hashError || queryError || '').replace(/\+/g, ' ')) ||
              'Verification link has expired or is invalid. Please request a new one below.'
          );
        }
        return;
      }

      const accessToken = hashParams.get('access_token') || undefined;
      const refreshToken = hashParams.get('refresh_token') || undefined;
      const hashType = hashParams.get('type') || undefined;

      const tokenHash = searchParams.get('token_hash') || undefined;
      const queryType = searchParams.get('type') || undefined;
      const code = searchParams.get('code') || undefined;
      const legacyToken = searchParams.get('token') || undefined;
      const emailParam = searchParams.get('email') || undefined;

      // If this link is actually a password recovery link, forward to /reset-password
      const resolvedType = (hashType || queryType || '').toLowerCase();
      if (resolvedType === 'recovery') {
        window.location.replace(`/reset-password${window.location.search}${window.location.hash}`);
        return;
      }

      if (!accessToken && !tokenHash && !code && !legacyToken) {
        if (isMounted) {
          setStatus('error');
          setMessage('Missing verification link parameters. Please click the link directly from your confirmation email.');
        }
        return;
      }

      try {
        const res = await authApi.verifyEmail({
          accessToken,
          refreshToken,
          tokenHash,
          type: resolvedType || 'signup',
          code,
          token: legacyToken,
          email: emailParam
        });

        // Strip sensitive tokens from browser address bar
        try {
          window.history.replaceState({}, document.title, '/verify-email');
        } catch {
          // Ignore
        }

        if (isMounted) {
          if (res.user && res.autoLogin) {
            setUser(res.user);
            setAutoLoggedIn(true);
          }
          setStatus('success');
          setMessage(res.message || 'Your email has been verified successfully! Your Oldverse account is now active.');
        }
      } catch (err: unknown) {
        if (isMounted) {
          const apiErr = err as ApiError;
          setStatus('error');
          setMessage(apiErr.message || 'Verification link is invalid or has expired. Request a fresh link below.');
        }
      }
    }

    verify();

    return () => {
      isMounted = false;
    };
  }, [searchParams, setUser]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResendLoading(true);
    setResendStatus(null);
    try {
      const res = await authApi.resendVerification({ email: resendEmail.trim() });
      setResendStatus(res.message || 'A fresh verification email has been sent to your inbox.');
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setResendStatus(apiErr.message || 'Could not resend verification email right now.');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="auth-card" style={{ textAlign: 'center', padding: '48px 36px' }}>
      <div
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background:
            status === 'success'
              ? 'rgba(16, 185, 129, 0.15)'
              : status === 'error'
              ? 'rgba(244, 63, 94, 0.15)'
              : 'rgba(37, 99, 235, 0.15)',
          border: `2px solid ${
            status === 'success' ? '#10B981' : status === 'error' ? '#F43F5E' : '#2563EB'
          }`,
          color: status === 'success' ? '#10B981' : status === 'error' ? '#F43F5E' : '#2563EB',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2rem',
          margin: '0 auto 24px',
          boxShadow: `0 0 25px ${
            status === 'success'
              ? 'rgba(16, 185, 129, 0.35)'
              : status === 'error'
              ? 'rgba(244, 63, 94, 0.35)'
              : 'rgba(37, 99, 235, 0.35)'
          }`
        }}
      >
        {status === 'success' ? '✓' : status === 'error' ? '!' : '...'}
      </div>

      <h1 className="auth-title" style={{ fontSize: '1.75rem', marginBottom: '12px' }}>
        {status === 'success'
          ? 'Email Verified!'
          : status === 'error'
          ? 'Verification Link Issue'
          : 'Verifying Your Email...'}
      </h1>

      <p style={{ color: '#71717A', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '28px' }}>
        {message}
      </p>

      {status === 'success' ? (
        autoLoggedIn ? (
          <button
            type="button"
            onClick={() => router.push('/home')}
            className="btn-primary"
            style={{ width: '100%' }}
          >
            Enter TheOldverse OTT &gt;
          </button>
        ) : (
          <Link href="/" className="btn-primary" style={{ display: 'inline-flex', width: '100%', textDecoration: 'none' }}>
            Sign In Now &gt;
          </Link>
        )
      ) : status === 'error' ? (
        <>
          <form onSubmit={handleResend} style={{ marginBottom: '20px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, marginBottom: '6px', color: '#3F3F46' }}>
              Need a new verification link?
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="email"
                required
                placeholder="Enter your email address"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #D4D4D8',
                  fontSize: '0.875rem',
                  color: '#09090B',
                  background: '#FFFFFF'
                }}
              />
              <button
                type="submit"
                disabled={resendLoading}
                className="btn-primary"
                style={{ padding: '0 16px', whiteSpace: 'nowrap', width: 'auto' }}
              >
                {resendLoading ? 'Sending...' : 'Resend'}
              </button>
            </div>
            {resendStatus && (
              <p style={{ fontSize: '0.8125rem', marginTop: '8px', color: '#0369A1' }}>{resendStatus}</p>
            )}
          </form>

          <Link href="/" className="btn-secondary" style={{ display: 'inline-flex', width: '100%', textDecoration: 'none', justifyContent: 'center' }}>
            Return to Sign In
          </Link>
        </>
      ) : null}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <>
      <Header currentLang="en" onLanguageChange={() => {}} />
      <main className="main-content">
        <Suspense
          fallback={
            <div className="auth-card" style={{ textAlign: 'center', padding: '48px 36px' }}>
              <div className="btn-spinner" style={{ display: 'inline-block', width: '32px', height: '32px' }} />
              <p style={{ marginTop: '16px', color: '#71717A' }}>Loading verification service...</p>
            </div>
          }
        >
          <VerifyEmailContent />
        </Suspense>
      </main>
      <Footer currentLang="en" onLanguageChange={() => {}} />
    </>
  );
}
