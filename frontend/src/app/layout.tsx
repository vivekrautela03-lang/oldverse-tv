import type { Metadata } from 'next';
import React from 'react';
import '../styles/globals.css';
import 'video.js/dist/video-js.css';
import { AuthProvider } from '../context/AuthContext';
import { LuminousBackground } from '../components/LuminousBackground';
import { NetflixSplash } from '../components/NetflixSplash';

export const metadata: Metadata = {
  title: 'TheOldverse OTT - Stream Movies & Series',
  description: 'Production-ready streaming platform with custom authentication system, Argon2id encryption, and server-side sessions.'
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
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
