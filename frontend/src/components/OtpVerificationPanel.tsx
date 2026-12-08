'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface OtpVerificationPanelProps {
  email: string;
  otpLength?: number;
  isHindi: boolean;
  accountJustCreated?: boolean;
  emailDeliveryWarning?: string;
  showToast: (title: string, message: string, type: 'success' | 'error' | 'info') => void;
  onBackToSignIn: (email: string) => void;
}

export const OtpVerificationPanel: React.FC<OtpVerificationPanelProps> = ({
  email,
  otpLength = 8,
  isHindi,
  accountJustCreated = true,
  emailDeliveryWarning: initialDeliveryWarning,
  showToast,
  onBackToSignIn
}) => {
  const router = useRouter();
  const { setUser } = useAuth();

  const [digits, setDigits] = useState<string[]>(() => Array(otpLength).fill(''));
  const [verifying, setVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deliveryWarning, setDeliveryWarning] = useState<string | undefined>(initialDeliveryWarning);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(accountJustCreated ? 30 : 0);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const combinedOtp = digits.join('');

  const handleDigitChange = (index: number, rawValue: string) => {
    setErrorMessage(null);
    const cleaned = rawValue.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Handle paste or autofill into a single box
    if (cleaned.length > 1) {
      const next = Array(otpLength).fill('');
      for (let i = 0; i < Math.min(cleaned.length, otpLength); i++) {
        next[i] = cleaned[i];
      }
      setDigits(next);
      const focusIdx = Math.min(cleaned.length, otpLength - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (index < otpLength - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < otpLength - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    setErrorMessage(null);
    const next = Array(otpLength).fill('');
    for (let i = 0; i < Math.min(pasted.length, otpLength); i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const focusIdx = Math.min(pasted.length, otpLength - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (combinedOtp.length < 6) {
      setErrorMessage(
        isHindi
          ? 'कृपया अपने ईमेल में प्राप्त पूरा OTP कोड दर्ज करें।'
          : 'Please enter the verification OTP code sent to your email.'
      );
      return;
    }

    setVerifying(true);
    try {
      const res = await authApi.verifyOtp({
        email: email.trim(),
        otp: combinedOtp
      });

      if (res.user) {
        setUser(res.user);
      }

      showToast(
        isHindi ? 'ईमेल सत्यापित!' : 'Email Verified!',
        isHindi
          ? `स्वागत है, ${res.user.fullName}! आपका खाता सक्रिय हो गया है।`
          : `Welcome to TheOldverse OTT, ${res.user.fullName}! Your account is verified.`,
        'success'
      );

      if (res.autoLogin) {
        router.push('/home');
      } else {
        onBackToSignIn(email);
      }
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      const msg =
        apiErr.message ||
        (isHindi
          ? 'अमान्य या समाप्त OTP कोड। कृपया पुनः प्रयास करें।'
          : 'Invalid or expired OTP code. Please double-check your email or resend a new code.');
      setErrorMessage(msg);
      showToast(isHindi ? 'सत्यापन विफल' : 'Verification Failed', msg, 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim() || resendLoading || resendCooldown > 0) return;
    setResendLoading(true);
    setErrorMessage(null);
    try {
      const res = await authApi.resendVerification({ email: email.trim() });
      setDeliveryWarning(res.emailDeliveryWarning);
      setResendCooldown(30);
      setDigits(Array(otpLength).fill(''));
      inputRefs.current[0]?.focus();
      showToast(
        isHindi ? 'नया OTP भेजा गया' : 'New OTP Sent',
        res.message ||
          (isHindi
            ? 'कृपया अपने इनबॉक्स और स्पैम फ़ोल्डर की जांच करें।'
            : 'A fresh verification email & OTP has been sent to your inbox.'),
        res.emailSent === false ? 'info' : 'success'
      );
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      showToast(
        isHindi ? 'त्रुटि' : 'Resend Failed',
        apiErr.message || 'Could not resend OTP email right now.',
        'error'
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div
      className="verification-pending-box"
      style={{
        textAlign: 'center',
        padding: '12px 0 4px',
        animation: 'fadeIn 0.3s ease'
      }}
    >
      {/* Status Confirmation Pill */}
      <div
        style={{
          background: 'rgba(16, 185, 129, 0.1)',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          borderRadius: '10px',
          padding: '12px 14px',
          marginBottom: '20px',
          textAlign: 'left',
          fontSize: '0.8125rem',
          color: '#065F46',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}
      >
        {accountJustCreated && (
          <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>✓</span>
            <span>
              {isHindi ? 'खाता डेटाबेस में बन गया है' : 'Account created & saved in database'}
            </span>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#047857' }}>
          <span>✉</span>
          <span>
            {deliveryWarning
              ? isHindi
                ? `खाता सक्रिय करने के लिए रियल-टाइम OTP तैयार है (${email})`
                : `Real-time Supabase OTP generated for ${email}`
              : isHindi
              ? `सत्यापन ईमेल और OTP भेजा गया: ${email}`
              : `Verification email & OTP sent to ${email}`}
          </span>
        </div>
      </div>

      {deliveryWarning && (
        <div
          style={{
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(217, 119, 6, 0.45)',
            borderRadius: '8px',
            padding: '10px 12px',
            marginBottom: '16px',
            textAlign: 'left',
            fontSize: '0.78rem',
            lineHeight: 1.45,
            color: '#92400E'
          }}
        >
          <strong>SMTP Delivery Notice:</strong> {deliveryWarning}
        </div>
      )}

      <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '6px', color: '#09090B' }}>
        {isHindi ? 'ईमेल OTP दर्ज करें' : 'Enter Email Verification OTP'}
      </h2>
      <p style={{ color: '#52525B', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: '18px' }}>
        {isHindi
          ? 'अपने ईमेल इनबॉक्स (या स्पैम फ़ोल्डर) की जांच करें और नीचे रियल-टाइम OTP दर्ज करें।'
          : 'Check your email inbox (or spam folder) and enter the real-time OTP code below to activate your account.'}
      </p>

      {errorMessage && (
        <div className="auth-error-banner" role="alert" style={{ textAlign: 'left', marginBottom: '16px' }}>
          <span className="error-icon" aria-hidden="true">!</span>
          <span className="error-text">{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleVerifyOtp} noValidate>
        {/* Interactive OTP Digit Boxes */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${otpLength}, minmax(0, 1fr))`,
            gap: '6px',
            marginBottom: '18px'
          }}
        >
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              maxLength={otpLength}
              aria-label={`OTP digit ${idx + 1}`}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              style={{
                width: '100%',
                height: '46px',
                textAlign: 'center',
                fontSize: '1.15rem',
                fontWeight: 700,
                color: '#09090B',
                background: '#FFFFFF',
                border: `1.5px solid ${digit ? '#09090B' : '#D4D4D8'}`,
                borderRadius: '8px',
                outline: 'none',
                transition: 'border-color 0.15s ease, box-shadow 0.15s ease'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#000000';
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(0, 0, 0, 0.12)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = digit ? '#09090B' : '#D4D4D8';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          ))}
        </div>

        <button
          type="submit"
          className={`btn-primary auth-submit-btn ${verifying ? 'loading' : ''}`}
          disabled={verifying || combinedOtp.length < 6}
          style={{ width: '100%', marginBottom: '10px' }}
        >
          <span className="btn-text">
            {verifying
              ? isHindi ? 'OTP सत्यापित हो रहा है...' : 'Verifying OTP...'
              : isHindi ? 'OTP सत्यापित करें और प्रवेश करें >' : 'Verify OTP & Activate Account >'}
          </span>
          <span className="btn-spinner" aria-hidden="true" />
        </button>
      </form>

      <button
        type="button"
        onClick={handleResend}
        disabled={resendLoading || resendCooldown > 0}
        className="btn-secondary"
        style={{ width: '100%', marginBottom: '12px' }}
      >
        {resendLoading
          ? isHindi ? 'पुनः भेजा जा रहा है...' : 'Resending OTP Email...'
          : resendCooldown > 0
          ? isHindi ? `${resendCooldown} सेकंड में OTP पुनः भेजें` : `Resend OTP Email (${resendCooldown}s)`
          : isHindi ? 'OTP ईमेल पुनः भेजें' : 'Resend OTP Email'}
      </button>

      <p style={{ fontSize: '0.75rem', color: '#71717A', lineHeight: 1.45, marginBottom: '12px' }}>
        {isHindi
          ? 'आप ईमेल में दिए गए सत्यापन लिंक पर क्लिक करके भी खाता सक्रिय कर सकते हैं।'
          : 'You can also click the confirmation link inside the email if you prefer.'}
      </p>

      <button
        type="button"
        onClick={() => onBackToSignIn(email)}
        className="text-link"
        style={{ fontSize: '0.85rem' }}
      >
        {isHindi ? '← साइन इन पर वापस जाएं' : '← Back to Sign In'}
      </button>
    </div>
  );
};
