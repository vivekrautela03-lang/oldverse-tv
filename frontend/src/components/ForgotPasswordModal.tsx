'use client';

import React, { useState } from 'react';
import { authApi, ApiError } from '../lib/api';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast: (title: string, message: string, type: 'success' | 'error' | 'info') => void;
  isHindi: boolean;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  showToast,
  isHindi
}) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);

    try {
      const res = await authApi.forgotPassword({ email });
      setSuccessMessage(
        res.message ||
          (isHindi
            ? 'यदि इस ईमेल के साथ कोई खाता मौजूद है, तो पासवर्ड रीसेट निर्देश भेज दिए गए हैं।'
            : 'If an account exists with this email, a real password reset link has been sent to your inbox.')
      );
      showToast(
        isHindi ? 'निर्देश भेजे गए' : 'Instructions Sent',
        isHindi ? 'कृपया अपने इनबॉक्स की जांच करें।' : 'Please check your inbox.',
        'success'
      );
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      showToast(isHindi ? 'त्रुटि' : 'Error', apiErr.message || 'Request failed.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setEmail('');
    setSuccessMessage(null);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={handleClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={handleClose}
          aria-label="Close dialog"
        >
          &times;
        </button>

        <h2 className="modal-heading">
          {isHindi ? 'पासवर्ड भूल गए?' : 'Forgot Password?'}
        </h2>
        <p className="modal-desc">
          {isHindi
            ? 'अपना ईमेल पता दर्ज करें और हम आपको पासवर्ड रीसेट करने का लिंक भेजेंगे।'
            : 'Enter your email address and we will send you instructions to reset your password.'}
        </p>

        {successMessage ? (
          <div>
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid #10B981',
                borderRadius: '8px',
                padding: '16px',
                color: '#065F46',
                fontSize: '0.9375rem',
                lineHeight: 1.5,
                marginBottom: '20px'
              }}
            >
              ✓ {successMessage}
            </div>

            <button type="button" onClick={handleClose} className="btn-primary" style={{ width: '100%' }}>
              {isHindi ? 'बंद करें' : 'Close'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="modal-input-field">
              <input
                type="email"
                required
                className="modal-text-input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className={`btn-primary modal-action-btn ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
              style={{ width: '100%' }}
            >
              <span className="btn-text">
                {isLoading
                  ? isHindi ? 'भेजा जा रहा है...' : 'Sending Link...'
                  : isHindi ? 'रीसेट लिंक भेजें' : 'Send Reset Link'}
              </span>
              <span className="btn-spinner" aria-hidden="true" />
            </button>

            <button type="button" onClick={handleClose} className="modal-cancel-btn">
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
