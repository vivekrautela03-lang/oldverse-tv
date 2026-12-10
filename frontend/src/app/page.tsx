'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { LoginForm } from '../components/LoginForm';
import { SignupForm } from '../components/SignupForm';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { Toast, ToastProps } from '../components/Toast';
import { AuthCardSkeleton } from '../components/OTVSkeleton';

export default function AuthPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState<'en' | 'hi'>('en');
  const [prefilledEmail, setPrefilledEmail] = useState('');

  // Seamlessly intercept Supabase email redirect callbacks if Site URL redirects to "/"
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
    const queryParams = new URLSearchParams(search);

    const hasAuthCallback =
      hashParams.has('access_token') ||
      hashParams.has('error') ||
      queryParams.has('token_hash') ||
      queryParams.has('code');

    if (!hasAuthCallback) return;

    const type = (hashParams.get('type') || queryParams.get('type') || '').toLowerCase();
    const targetPath = type === 'recovery' ? '/reset-password' : '/verify-email';
    window.location.replace(`${targetPath}${search}${hash}`);
  }, [router]);
  const [toastState, setToastState] = useState<ToastProps>({
    show: false,
    type: 'success',
    title: '',
    message: '',
    onClose: () => setToastState((prev) => ({ ...prev, show: false }))
  });

  const showToast = (title: string, message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastState({
      show: true,
      type,
      title,
      message,
      onClose: () => setToastState((prev) => ({ ...prev, show: false }))
    });
    setTimeout(() => {
      setToastState((prev) => ({ ...prev, show: false }));
    }, 4500);
  };

  const isHindi = currentLang === 'hi';

  return (
    <>
      {/* Login and Signup Cinematic Background Screen */}
      <div className="auth-backdrop-wrapper" aria-hidden="true">
        <Image
          src="/assets/auth-backdrop.jpg"
          alt="TheOldverse - I Think They Call This Love"
          fill
          priority
          quality={100}
          className="auth-backdrop-image"
        />
      </div>

      <Header currentLang={currentLang} onLanguageChange={setCurrentLang} />

      <main className="main-content">
        <div className="auth-card" id="auth-card">
          {/* Skeleton while checking existing session cookie on refresh */}
          {isLoading ? (
            <AuthCardSkeleton />
          ) : isAuthenticated && user ? (
            <div style={{ textAlign: 'center', padding: '30px 0', animation: 'fadeIn 0.3s ease' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: '#000000',
                  border: '1px solid #000000',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.75rem',
                  margin: '0 auto 20px',
                  boxShadow: '0 4px 14px rgba(0, 0, 0, 0.15)'
                }}
              >
                ✦
              </div>
              <h1 className="auth-title" style={{ fontSize: '1.6rem', marginBottom: '8px', color: '#000000' }}>
                {isHindi ? `स्वागत है, ${user.fullName}!` : `Welcome back, ${user.fullName}!`}
              </h1>
              <p style={{ color: '#71717A', fontSize: '0.9375rem', marginBottom: '28px' }}>
                {isHindi
                  ? 'आप वर्तमान में एक सुरक्षित सत्र के साथ लॉग इन हैं।'
                  : 'You are currently authenticated with an active secure session.'}
              </p>
              <Link
                href="/home"
                className="btn-primary"
                style={{ display: 'inline-flex', width: '100%', textDecoration: 'none' }}
              >
                {isHindi ? 'TheOldverse OTT होम पर जाएं >' : 'Enter TheOldverse OTT Home >'}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="btn-secondary"
                style={{ width: '100%', marginTop: '12px' }}
              >
                {isHindi ? 'साइन आउट करें' : 'Sign Out'}
              </button>
            </div>
          ) : (
            <>
              {/* Tabs Switcher */}
              <div className="auth-tabs" role="tablist" aria-label="Authentication Type">
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'signin' ? 'active' : ''}`}
                  onClick={() => setActiveTab('signin')}
                  role="tab"
                  aria-selected={activeTab === 'signin'}
                >
                  {isHindi ? 'साइन इन करें' : 'Sign In'}
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'signup' ? 'active' : ''}`}
                  onClick={() => setActiveTab('signup')}
                  role="tab"
                  aria-selected={activeTab === 'signup'}
                >
                  {isHindi ? 'साइन अप करें' : 'Sign Up'}
                </button>
                <div
                  className={`tab-indicator ${activeTab === 'signup' ? 'signup-active' : ''}`}
                  aria-hidden="true"
                />
              </div>

              {/* Sign In Panel */}
              {activeTab === 'signin' && (
                <section className="auth-panel active" aria-label="Sign In">
                  <h1 className="auth-title">
                    {isHindi ? 'साइन इन करें' : 'Sign In'}
                  </h1>
                  <LoginForm
                    onForgotPasswordClick={() => setIsForgotModalOpen(true)}
                    onSwitchToSignUp={() => setActiveTab('signup')}
                    showToast={showToast}
                    isHindi={isHindi}
                    initialEmail={prefilledEmail}
                  />
                </section>
              )}

              {/* Sign Up Panel */}
              {activeTab === 'signup' && (
                <section className="auth-panel active" aria-label="Sign Up">
                  <h1 className="auth-title">
                    {isHindi ? 'नया खाता बनाएं' : 'Create Account'}
                  </h1>
                  <p className="auth-subtitle">
                    {isHindi
                      ? 'अनलिमिटेड फिल्में, वेब सीरीज और ओरिजिनल्स। कभी भी रद्द करें।'
                      : 'Unlimited movies, original series and entertainment. Cancel anytime.'}
                  </p>
                  <SignupForm
                    onSwitchToSignIn={(email?: string) => {
                      if (email) setPrefilledEmail(email);
                      setActiveTab('signin');
                    }}
                    showToast={showToast}
                    isHindi={isHindi}
                  />
                </section>
              )}
            </>
          )}
        </div>
      </main>

      <Footer currentLang={currentLang} onLanguageChange={setCurrentLang} />

      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        showToast={showToast}
        isHindi={isHindi}
      />

      <Toast {...toastState} />
    </>
  );
}
