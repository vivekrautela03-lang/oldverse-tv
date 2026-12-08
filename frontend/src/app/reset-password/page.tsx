'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authApi, ApiError } from '../../lib/api';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';

function ResetPasswordContent() {
  const searchParams = useSearchParams();

  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = useState<string | undefined>(undefined);
  const [tokenHash, setTokenHash] = useState<string | undefined>(undefined);
  const [legacyToken, setLegacyToken] = useState<string | undefined>(undefined);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hash = window.location.hash || '';
    const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);

    const hashError = hashParams.get('error_description') || hashParams.get('error');
    const queryError = searchParams.get('error_description') || searchParams.get('error');
    if (hashError || queryError) {
      setTokenError(
        decodeURIComponent((hashError || queryError || '').replace(/\+/g, ' ')) ||
          'This password reset link has expired or is invalid. Please request a new reset email.'
      );
      return;
    }

    const hAccess = hashParams.get('access_token') || undefined;
    const hRefresh = hashParams.get('refresh_token') || undefined;
    const qTokenHash = searchParams.get('token_hash') || undefined;
    const qToken = searchParams.get('token') || undefined;

    setAccessToken(hAccess);
    setRefreshToken(hRefresh);
    setTokenHash(qTokenHash);
    setLegacyToken(qToken);

    if (!hAccess && !qTokenHash && !qToken) {
      setTokenError('Missing password reset token in URL. Please click the reset link from your email.');
      return;
    }

    // Clear sensitive hash fragment from address bar after extracting tokens
    if (hAccess) {
      try {
        window.history.replaceState({}, document.title, '/reset-password');
      } catch {
        // Ignore
      }
    }
  }, [searchParams]);

  const hasMinLen = newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(newPassword);

  const calculateStrength = () => {
    if (!newPassword) return 0;
    let score = 0;
    if (hasMinLen) score++;
    if (hasUpper && hasLower) score++;
    if (hasNumber) score++;
    if (hasSpecial) score++;
    if (newPassword.length >= 12) score++;
    if (score <= 2) return 1;
    if (score <= 4) return 2;
    return 3;
  };

  const strengthScore = calculateStrength();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!accessToken && !tokenHash && !legacyToken) {
      setErrorMessage('Missing password reset token. Please request a new password reset email.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (!hasMinLen || !hasUpper || !hasLower || !hasNumber || !hasSpecial) {
      setErrorMessage(
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.'
      );
      return;
    }

    setIsLoading(true);

    try {
      await authApi.resetPassword({
        accessToken,
        refreshToken,
        tokenHash,
        token: legacyToken,
        newPassword
      });
      setIsSuccess(true);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setErrorMessage(apiErr.message || 'Failed to reset password. Link may have expired.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-card" style={{ maxWidth: '460px' }}>
      {isSuccess ? (
        <div style={{ textAlign: 'center', padding: '36px 0' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '2px solid #10B981',
              color: '#10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2rem',
              margin: '0 auto 20px',
              boxShadow: '0 0 25px rgba(16, 185, 129, 0.35)'
            }}
          >
            ✓
          </div>
          <h1 className="auth-title" style={{ fontSize: '1.6rem', marginBottom: '12px' }}>
            Password Reset Successfully!
          </h1>
          <p style={{ color: '#71717A', fontSize: '0.9375rem', marginBottom: '28px', lineHeight: 1.5 }}>
            Your Supabase password has been updated and all previous sessions have been revoked. You can now sign in with your new password.
          </p>
          <Link href="/" className="btn-primary" style={{ display: 'inline-flex', width: '100%', textDecoration: 'none' }}>
            Sign In With New Password &gt;
          </Link>
        </div>
      ) : tokenError ? (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <h1 className="auth-title" style={{ fontSize: '1.5rem', marginBottom: '12px' }}>
            Reset Link Invalid or Expired
          </h1>
          <p style={{ color: '#71717A', fontSize: '0.9375rem', marginBottom: '24px', lineHeight: 1.5 }}>
            {tokenError}
          </p>
          <Link href="/" className="btn-primary" style={{ display: 'inline-flex', width: '100%', textDecoration: 'none' }}>
            Return to Sign In &amp; Request New Link
          </Link>
        </div>
      ) : (
        <>
          <h1 className="auth-title">Create New Password</h1>
          <p className="auth-subtitle">
            Enter your new secure password below to regain access to your account.
          </p>

          {errorMessage && (
            <div className="auth-error-banner" role="alert">
              <span className="error-icon" aria-hidden="true">!</span>
              <span className="error-text">{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {/* New Password Input */}
            <div className="form-group">
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="reset-password"
                  className={`floating-input ${newPassword ? 'has-value' : ''}`}
                  placeholder=" "
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
                <label htmlFor="reset-password" className="floating-label">
                  New Password
                </label>
                <button
                  type="button"
                  className="btn-toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span className="pwd-toggle-text">
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </span>
                </button>
              </div>

              {newPassword.length > 0 && (
                <div className="password-strength-container visible" style={{ display: 'block', marginTop: '8px' }}>
                  <div className="strength-bar-track">
                    <div
                      className="strength-bar-fill"
                      style={{
                        width: strengthScore === 1 ? '33%' : strengthScore === 2 ? '66%' : '100%',
                        backgroundColor:
                          strengthScore === 1 ? '#DC2626' : strengthScore === 2 ? '#D97706' : '#15803D'
                      }}
                    />
                  </div>
                  <div className="password-criteria-list" style={{ marginTop: '8px' }}>
                    <div className={`criteria-item ${hasMinLen ? 'met' : 'unmet'}`}>
                      <span className="criteria-icon">{hasMinLen ? '✓' : '•'}</span>
                      <span>At least 8 characters</span>
                    </div>
                    <div className={`criteria-item ${hasUpper && hasLower ? 'met' : 'unmet'}`}>
                      <span className="criteria-icon">{hasUpper && hasLower ? '✓' : '•'}</span>
                      <span>Uppercase &amp; lowercase letters</span>
                    </div>
                    <div className={`criteria-item ${hasNumber ? 'met' : 'unmet'}`}>
                      <span className="criteria-icon">{hasNumber ? '✓' : '•'}</span>
                      <span>At least 1 number (0-9)</span>
                    </div>
                    <div className={`criteria-item ${hasSpecial ? 'met' : 'unmet'}`}>
                      <span className="criteria-icon">{hasSpecial ? '✓' : '•'}</span>
                      <span>At least 1 special character (!@#$...)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password Input */}
            <div className="form-group">
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="reset-confirm-password"
                  className={`floating-input ${confirmPassword ? 'has-value' : ''}`}
                  placeholder=" "
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
                <label htmlFor="reset-confirm-password" className="floating-label">
                  Confirm New Password
                </label>
              </div>
            </div>

            <button
              type="submit"
              className={`btn-primary auth-submit-btn ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
            >
              <span className="btn-text">
                {isLoading ? 'Updating Password...' : 'Reset Password >'}
              </span>
              <span className="btn-spinner" aria-hidden="true" />
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <>
      <Header currentLang="en" onLanguageChange={() => {}} />
      <main className="main-content">
        <Suspense
          fallback={
            <div className="auth-card" style={{ textAlign: 'center', padding: '48px 36px', maxWidth: '460px' }}>
              <div className="btn-spinner" style={{ display: 'inline-block', width: '32px', height: '32px' }} />
              <p style={{ marginTop: '16px', color: '#71717A' }}>Loading reset form...</p>
            </div>
          }
        >
          <ResetPasswordContent />
        </Suspense>
      </main>
      <Footer currentLang="en" onLanguageChange={() => {}} />
    </>
  );
}
