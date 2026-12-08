'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { OtpVerificationPanel } from './OtpVerificationPanel';

interface LoginFormProps {
  onForgotPasswordClick: () => void;
  onSwitchToSignUp: () => void;
  showToast: (title: string, message: string, type: 'success' | 'error' | 'info') => void;
  isHindi: boolean;
  initialEmail?: string;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onForgotPasswordClick,
  onSwitchToSignUp,
  showToast,
  isHindi,
  initialEmail = ''
}) => {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [showOtpVerify, setShowOtpVerify] = useState(false);
  const [resending, setResending] = useState(false);

  // Strictly ensure fields start blank upon logout or navigation unless user explicitly enabled Remember Me
  React.useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
      return;
    }
    try {
      const isRemembered = localStorage.getItem('oldverse_remember_me') === 'true';
      const savedEmail = localStorage.getItem('oldverse_saved_email');
      if (isRemembered && savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      } else {
        setEmail('');
        setRememberMe(false);
      }
      setPassword('');
    } catch {
      // Safe fallback
    }
  }, [initialEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Client-side quick check
    if (!email.trim() || !password) {
      setErrorMessage(isHindi ? 'कृपया ईमेल और पासवर्ड दोनों दर्ज करें।' : 'Please enter both email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const user = await login({ email: email.trim(), password });

      // Save or clear Remember Me email
      try {
        if (rememberMe) {
          localStorage.setItem('oldverse_remember_me', 'true');
          localStorage.setItem('oldverse_saved_email', email.trim());
        } else {
          localStorage.removeItem('oldverse_remember_me');
          localStorage.removeItem('oldverse_saved_email');
        }
      } catch {
        // Safe fallback
      }

      showToast(
        isHindi ? 'सफलता' : 'Success',
        isHindi ? `स्वागत है, ${user.fullName}!` : `Welcome back, ${user.fullName}!`,
        'success'
      );

      // Navigate to protected /home route
      router.push('/home');
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      const genericMsg = apiErr.message || (isHindi ? 'अमान्य ईमेल या पासवर्ड।' : 'Invalid email or password.');
      setErrorMessage(genericMsg);
      setNeedsVerification(apiErr.error === 'EMAIL_NOT_VERIFIED');
      showToast(isHindi ? 'लॉगिन विफल' : 'Login Failed', genericMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim() || resending) return;
    setResending(true);
    try {
      const res = await authApi.resendVerification({ email: email.trim() });
      showToast(
        isHindi ? 'ईमेल भेजा गया' : 'Verification Email Sent',
        res.message || (isHindi ? 'कृपया अपने इनबॉक्स की जांच करें।' : 'Check your inbox for a fresh verification link.'),
        'success'
      );
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      showToast(isHindi ? 'त्रुटि' : 'Resend Failed', apiErr.message || 'Could not resend email.', 'error');
    } finally {
      setResending(false);
    }
  };

  if (showOtpVerify && email.trim()) {
    return (
      <OtpVerificationPanel
        email={email.trim()}
        otpLength={8}
        isHindi={isHindi}
        accountJustCreated={false}
        showToast={showToast}
        onBackToSignIn={() => {
          setShowOtpVerify(false);
          setNeedsVerification(false);
          setErrorMessage(null);
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form" noValidate autoComplete="off">
      {errorMessage && (
        <div className="auth-error-banner" role="alert" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="error-icon" aria-hidden="true">!</span>
            <span className="error-text">{errorMessage}</span>
          </div>
          {needsVerification && email.trim() && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowOtpVerify(true)}
                style={{
                  background: '#09090B',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  cursor: 'pointer'
                }}
              >
                {isHindi ? 'OTP कोड दर्ज करें' : 'Enter OTP Code'}
              </button>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#0369A1',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  textDecoration: 'underline',
                  cursor: 'pointer'
                }}
              >
                {resending
                  ? isHindi ? 'सत्यापन ईमेल भेजा जा रहा है...' : 'Sending verification email...'
                  : isHindi ? 'सत्यापन ईमेल पुनः भेजें' : 'Resend OTP email'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Email / Mobile Floating Input */}
      <div className={`form-group ${errorMessage ? 'has-error' : ''}`}>
        <div className="input-wrapper">
          <input
            type="email"
            id="signin-identifier"
            name="email"
            className={`floating-input ${email ? 'has-value' : ''}`}
            placeholder=" "
            required
            autoComplete="off"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
          />
          <label htmlFor="signin-identifier" className="floating-label">
            {isHindi ? 'ईमेल पता' : 'Email address'}
          </label>
        </div>
      </div>

      {/* Password Floating Input */}
      <div className={`form-group ${errorMessage ? 'has-error' : ''}`}>
        <div className="input-wrapper">
          <input
            type={showPassword ? 'text' : 'password'}
            id="signin-password"
            name="password"
            className={`floating-input ${password ? 'has-value' : ''}`}
            placeholder=" "
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
          />
          <label htmlFor="signin-password" className="floating-label">
            {isHindi ? 'पासवर्ड' : 'Password'}
          </label>
          <button
            type="button"
            className="btn-toggle-password"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            <span className="pwd-toggle-text">
              {showPassword ? (isHindi ? 'छिपाएं' : 'HIDE') : isHindi ? 'दिखाएं' : 'SHOW'}
            </span>
          </button>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        className={`btn-primary auth-submit-btn ${isLoading ? 'loading' : ''}`}
        disabled={isLoading}
      >
        <span className="btn-text">
          {isLoading ? (isHindi ? 'प्रमाणीकरण हो रहा है...' : 'Signing in...') : isHindi ? 'साइन इन करें' : 'Sign In'}
        </span>
        <span className="btn-spinner" aria-hidden="true" />
      </button>

      {/* Remember Me & Forgot Password Helpers */}
      <div className="form-helpers">
        <label className="custom-checkbox-label">
          <input
            type="checkbox"
            className="custom-checkbox-input"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />
          <span className="checkbox-text">
            {isHindi ? 'मुझे याद रखें' : 'Remember me'}
          </span>
        </label>
        <button
          type="button"
          onClick={onForgotPasswordClick}
          className="helper-link"
        >
          {isHindi ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
        </button>
      </div>

      {/* Switch to Sign Up */}
      <div className="switch-mode-box">
        <span className="text-muted">
          {isHindi ? 'TheOldverse पर नए हैं?' : 'New to TheOldverse OTT?'}
        </span>
        <button
          type="button"
          onClick={onSwitchToSignUp}
          className="text-link"
        >
          {isHindi ? 'अभी साइन अप करें।' : 'Sign up now.'}
        </button>
      </div>
    </form>
  );
};
