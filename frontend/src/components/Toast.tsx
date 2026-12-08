'use client';

import React from 'react';

export interface ToastProps {
  show: boolean;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ show, type, title, message, onClose }) => {
  return (
    <div
      className={`toast-notification ${show ? 'show' : ''} ${type === 'success' ? 'success' : ''}`}
      role="status"
      aria-live="assertive"
      style={{
        borderLeftColor:
          type === 'error' ? '#F43F5E' : type === 'success' ? '#38BDF8' : '#2563EB'
      }}
    >
      <div
        className="toast-icon"
        style={{
          background:
            type === 'error' ? '#F43F5E' : type === 'success' ? '#38BDF8' : '#2563EB',
          color: type === 'success' ? '#02040A' : '#FFFFFF'
        }}
      >
        {type === 'success' ? '✓' : type === 'error' ? '!' : 'i'}
      </div>
      <div className="toast-content">
        <h4 className="toast-title">{title}</h4>
        <p className="toast-message">{message}</p>
      </div>
      <button
        type="button"
        className="toast-close"
        onClick={onClose}
        aria-label="Close notification"
      >
        &times;
      </button>
    </div>
  );
};
