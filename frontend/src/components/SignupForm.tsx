'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { OtpVerificationPanel } from './OtpVerificationPanel';

interface SignupFormProps {
  onSwitchToSignIn: (prefillEmail?: string) => void;
  showToast: (title: string, message: string, type: 'success' | 'error' | 'info') => void;
  isHindi: boolean;
}

export const SignupForm: React.FC<SignupFormProps> = ({
  onSwitchToSignIn,
  showToast,
  isHindi
}) => {
  const router = useRouter();
  const { setUser } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verificationPending, setVerificationPending] = useState(false);
  const [otpLength, setOtpLength] = useState<number>(8);
  const [emailDeliveryWarning, setEmailDeliveryWarning] = useState<string | undefined>(undefined);

  // Exact criteria matching backend OWASP Argon2id password policy
  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password);

  // Real-time password strength calculation
  const calculateStrength = () => {
    if (!password) return 0;
    let score = 0;
    if (hasMinLen) score++;
    if (hasUpper && hasLower) score++;
    if (hasNumber) score++;
    if (hasSpecial) score++;
    if (password.length >= 12) score++;
    if (score <= 2) return 1; // weak
    if (score <= 4) return 2; // medium
    return 3; // strong
  };

  const strengthScore = calculateStrength();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim()) {
      setErrorMessage(isHindi ? 'कृपया अपना पूरा नाम दर्ज करें।' : 'Please enter your full name.');
      return;
    }

    if (!email.trim()) {
      setErrorMessage(isHindi ? 'कृपया एक मान्य ईमेल पता दर्ज करें।' : 'Please enter a valid email address.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(isHindi ? 'पासवर्ड मेल नहीं खाते।' : 'Passwords do not match.');
      return;
    }

    if (!hasMinLen) {
      setErrorMessage(
        isHindi
          ? 'पासवर्ड कम से कम 8 वर्णों का होना चाहिए।'
          : 'Password must be at least 8 characters long.'
      );
      return;
    }

    if (!hasUpper || !hasLower) {
      setErrorMessage(
        isHindi
          ? 'पासवर्ड में बड़े (A-Z) और छोटे (a-z) दोनों अक्षर होने चाहिए।'
          : 'Password must contain both uppercase and lowercase letters.'
      );
      return;
    }

    if (!hasNumber) {
      setErrorMessage(
        isHindi
          ? 'पासवर्ड में कम से कम 1 अंक (0-9) होना चाहिए।'
          : 'Password must contain at least one number (0-9).'
      );
      return;
    }

    if (!hasSpecial) {
      setErrorMessage(
        isHindi
          ? 'पासवर्ड में कम से कम 1 विशेष प्रतीक (!@#$%^&*...) होना चाहिए।'
          : 'Password must contain at least one special character (!@#$%^&*...).'
      );
      return;
    }

    setIsLoading(true);

    try {
      const res = await authApi.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password
      });

      // If instant auto-login is active (email verification not required)
      if (res.autoLogin) {
        setUser(res.user);
        showToast(
          isHindi ? 'खाता बनाया गया' : 'Account Created',
          isHindi
            ? `स्वागत है, ${res.user.fullName}! आपका खाता तुरंत सक्रिय हो गया है।`
            : `Welcome to TheOldverse OTT, ${res.user.fullName}!`,
          'success'
        );
        router.push('/home');
        return;
      }

      // Account is now created in Supabase DB & real OTP has been generated
      if (res.otpLength) {
        setOtpLength(res.otpLength);
      }
      setEmailDeliveryWarning(res.emailDeliveryWarning);
      setVerificationPending(true);

      showToast(
        isHindi ? 'खाता बनाया गया' : 'Account Created',
        res.emailSent
          ? isHindi
            ? `खाता डेटाबेस में बन गया है और ${email.trim()} पर OTP ईमेल भेजा गया है।`
            : `Account created in database! Check ${email.trim()} and enter your real-time OTP.`
          : res.message || `Account created in database! Enter your real-time OTP to verify ${email.trim()}.`,
        res.emailSent ? 'success' : 'info'
      );
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      const msg = apiErr.message || (isHindi ? 'पंजीकरण विफल रहा।' : 'Registration failed.');
      setErrorMessage(msg);
      showToast(isHindi ? 'पंजीकरण त्रुटि' : 'Registration Error', msg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (verificationPending) {
    return (
      <OtpVerificationPanel
        email={email.trim()}
        otpLength={otpLength}
        isHindi={isHindi}
        accountJustCreated={true}
        emailDeliveryWarning={emailDeliveryWarning}
        showToast={showToast}
        onBackToSignIn={(verifiedEmail) => onSwitchToSignIn(verifiedEmail)}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form" noValidate autoComplete="off">
      {errorMessage && (
        <div className="auth-error-banner" role="alert">
          <span className="error-icon" aria-hidden="true">!</span>
          <span className="error-text">{errorMessage}</span>
        </div>
      )}

      {/* Full Name Floating Input */}
      <div className={`form-group ${errorMessage ? 'has-error' : ''}`}>
        <div className="input-wrapper">
          <input
            type="text"
            id="signup-name"
            name="fullName"
            className={`floating-input ${fullName ? 'has-value' : ''}`}
            placeholder=" "
            required
            autoComplete="off"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
          />
          <label htmlFor="signup-name" className="floating-label">
            {isHindi ? 'पूरा नाम' : 'Full Name'}
          </label>
        </div>
      </div>

      {/* Email Floating Input */}
      <div className={`form-group ${errorMessage ? 'has-error' : ''}`}>
        <div className="input-wrapper">
          <input
            type="email"
            id="signup-email"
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
          <label htmlFor="signup-email" className="floating-label">
            {isHindi ? 'ईमेल पता' : 'Email address'}
          </label>
        </div>
      </div>

      {/* Password Floating Input */}
      <div className={`form-group ${errorMessage ? 'has-error' : ''}`}>
        <div className="input-wrapper">
          <input
            type={showPassword ? 'text' : 'password'}
            id="signup-password"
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
          <label htmlFor="signup-password" className="floating-label">
            {isHindi ? 'पासवर्ड बनाएं' : 'Create Password'}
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

        {/* Dynamic Password Strength & Syntax Requirement Checklist */}
        {password.length > 0 && (
          <div className="password-strength-container visible" style={{ display: 'block', marginTop: '10px' }}>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span
                className="strength-label"
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: strengthScore === 1 ? '#DC2626' : strengthScore === 2 ? '#D97706' : '#15803D'
                }}
              >
                {strengthScore === 1
                  ? isHindi ? 'कमजोर पासवर्ड' : 'Weak password'
                  : strengthScore === 2
                  ? isHindi ? 'मध्यम पासवर्ड' : 'Fair password'
                  : isHindi ? 'मजबूत पासवर्ड (सुरक्षित)' : 'Strong password (Secure)'}
              </span>
            </div>

            {/* Clear Syntax Requirements Checklist */}
            <div className="password-criteria-list">
              <span className="criteria-title">
                {isHindi ? 'पासवर्ड आवश्यकताएं:' : 'Password Requirements:'}
              </span>
              <div className={`criteria-item ${password.length >= 8 ? 'met' : 'unmet'}`}>
                <span className="criteria-icon">{password.length >= 8 ? '✓' : '•'}</span>
                <span>{isHindi ? 'कम से कम 8 वर्ण' : 'At least 8 characters'}</span>
              </div>
              <div className={`criteria-item ${/[A-Z]/.test(password) && /[a-z]/.test(password) ? 'met' : 'unmet'}`}>
                <span className="criteria-icon">{/[A-Z]/.test(password) && /[a-z]/.test(password) ? '✓' : '•'}</span>
                <span>{isHindi ? 'बड़े और छोटे दोनों अक्षर' : 'Uppercase & lowercase letters'}</span>
              </div>
              <div className={`criteria-item ${/\d/.test(password) ? 'met' : 'unmet'}`}>
                <span className="criteria-icon">{/\d/.test(password) ? '✓' : '•'}</span>
                <span>{isHindi ? 'कम से कम 1 अंक (0-9)' : 'At least 1 number (0-9)'}</span>
              </div>
              <div className={`criteria-item ${/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password) ? 'met' : 'unmet'}`}>
                <span className="criteria-icon">{/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password) ? '✓' : '•'}</span>
                <span>{isHindi ? 'कम से कम 1 विशेष प्रतीक (!@#$...)' : 'At least 1 special character (!@#$...)'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Password Floating Input */}
      <div className={`form-group ${errorMessage ? 'has-error' : ''}`}>
        <div className="input-wrapper">
          <input
            type={showPassword ? 'text' : 'password'}
            id="signup-confirm-password"
            name="confirmPassword"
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
          <label htmlFor="signup-confirm-password" className="floating-label">
            {isHindi ? 'पासवर्ड की पुष्टि करें' : 'Confirm Password'}
          </label>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        className={`btn-primary auth-submit-btn ${isLoading ? 'loading' : ''}`}
        disabled={isLoading}
      >
        <span className="btn-text">
          {isLoading
            ? isHindi ? 'खाता बनाया जा रहा है...' : 'Creating Account...'
            : isHindi ? 'खाता बनाएं >' : 'Create Account >'}
        </span>
        <span className="btn-spinner" aria-hidden="true" />
      </button>

      <p className="plan-terms-notice">
        {isHindi
          ? '"खाता बनाएं" पर क्लिक करके, आप हमारी उपयोग की शर्तें और गोपनीयता नीति से सहमत होते हैं।'
          : 'By clicking "Create Account", you agree to our Terms of Use and Privacy Statement.'}
      </p>

      {/* Switch to Sign In */}
      <div className="switch-mode-box">
        <span className="text-muted">
          {isHindi ? 'क्या आपका पहले से खाता है?' : 'Already have an account?'}
        </span>
        <button
          type="button"
          onClick={() => onSwitchToSignIn()}
          className="text-link"
        >
          {isHindi ? 'साइन इन करें।' : 'Sign in now.'}
        </button>
      </div>
    </form>
  );
};
