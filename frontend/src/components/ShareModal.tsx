'use client';

import React, { useState, useEffect } from 'react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  const [copiedType, setCopiedType] = useState<'lan' | 'local' | null>(null);
  const [originUrl, setOriginUrl] = useState('http://localhost:3000');
  const [lanIpUrl, setLanIpUrl] = useState('http://10.52.53.190:3000');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const port = window.location.port ? `:${window.location.port}` : '';
      const hostname = window.location.hostname;
      setOriginUrl(`${window.location.protocol}//${window.location.host}`);

      // If already connected via IP, use current host, otherwise default to 10.52.53.190
      if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
        setLanIpUrl(`${window.location.protocol}//${window.location.host}`);
      } else {
        setLanIpUrl(`http://10.52.53.190${port || ':3000'}`);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const copyToClipboard = async (text: string, type: 'lan' | 'local') => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 3000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="share-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="share-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="share-modal-header">
          <div className="share-modal-title-cluster">
            <div className="share-modal-icon-badge">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
            </div>
            <div>
              <h3 className="share-modal-title">Share TheOldverse OTT</h3>
              <p className="share-modal-subtitle">Stream together with friends on the same Wi-Fi or hotspot</p>
            </div>
          </div>

          <button
            type="button"
            className="share-modal-close-btn"
            onClick={onClose}
            aria-label="Close Share Dialog"
          >
            &times;
          </button>
        </div>

        {/* Supported Devices Banner */}
        <div className="share-devices-strip">
          <div className="device-tag">
            <span>📱</span> Mobile (iOS / Android)
          </div>
          <div className="device-tag">
            <span>📟</span> Tablet / iPad
          </div>
          <div className="device-tag">
            <span>💻</span> Laptop
          </div>
          <div className="device-tag">
            <span>📺</span> Smart TV
          </div>
        </div>

        {/* Share Section 1: Wi-Fi / LAN (For Friends) */}
        <div className="share-link-group primary-share-group">
          <div className="share-group-label-row">
            <span className="share-group-label">🌐 Share With Friend (Wi-Fi / LAN)</span>
            <span className="share-badge-recommended">Recommended</span>
          </div>
          <p className="share-group-desc">
            Send this URL to your friend. As long as they are on the same Wi-Fi or mobile hotspot, they can open it immediately on their phone, laptop, or TV browser.
          </p>

          <div className="share-input-row">
            <input
              type="text"
              readOnly
              value={lanIpUrl}
              className="share-url-input"
              onClick={(e) => (e.target as HTMLInputElement).select()}
            />
            <button
              type="button"
              className={`btn-copy-share ${copiedType === 'lan' ? 'copied' : ''}`}
              onClick={() => copyToClipboard(lanIpUrl, 'lan')}
            >
              {copiedType === 'lan' ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Share Section 2: Localhost (This Machine) */}
        <div className="share-link-group">
          <div className="share-group-label-row">
            <span className="share-group-label">💻 Local Host (For this PC only)</span>
          </div>
          <div className="share-input-row">
            <input
              type="text"
              readOnly
              value={originUrl}
              className="share-url-input secondary-input"
              onClick={(e) => (e.target as HTMLInputElement).select()}
            />
            <button
              type="button"
              className={`btn-copy-share secondary ${copiedType === 'local' ? 'copied' : ''}`}
              onClick={() => copyToClipboard(originUrl, 'local')}
            >
              {copiedType === 'local' ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Quick Instructions */}
        <div className="share-how-to-box">
          <div className="how-to-step">
            <span className="step-num">1</span>
            <span>Make sure your friend is connected to your Wi-Fi or mobile hotspot.</span>
          </div>
          <div className="how-to-step">
            <span className="step-num">2</span>
            <span>Paste the <strong>{lanIpUrl}</strong> link in their browser (Chrome, Safari, Firefox).</span>
          </div>
          <div className="how-to-step">
            <span className="step-num">3</span>
            <span>They will instantly see the Netflix-compatible Oldverse OTT UI and stream in sync!</span>
          </div>
        </div>
      </div>
    </div>
  );
};
