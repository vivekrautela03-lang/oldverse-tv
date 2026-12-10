import type { Metadata, Viewport } from 'next';
import React from 'react';
import '../styles/globals.css';
import 'video.js/dist/video-js.css';
import { AuthProvider } from '../context/AuthContext';
import { LuminousBackground } from '../components/LuminousBackground';
import { NetflixSplash } from '../components/NetflixSplash';
import { InstallAppPopup } from '../components/InstallAppPopup';
import { NativeMobileBridge } from '../components/NativeMobileBridge';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#08080A'
};

export const metadata: Metadata = {
  title: 'TheOldverse OTT - Stream Movies & Series',
  description: 'Stream Oldverse Originals, web series, movies, and cinema in 4K UHD — by TheOldverse Productions.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Oldverse TV'
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }]
  }
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;900&family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,900;1,600;1,700&family=Roboto:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>
          <NetflixSplash />
          <LuminousBackground />
          <NativeMobileBridge />
          <InstallAppPopup />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
