import type { Metadata } from 'next';
import '../styles/globals.css';
import { StudioAuthProvider } from '../context/StudioAuthContext';

export const metadata: Metadata = {
  title: 'TheOldverse OTT',
  description: 'TheOldverse OTT Streaming Platform',
  robots: { index: false, follow: false }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <StudioAuthProvider>
          {children}
        </StudioAuthProvider>
      </body>
    </html>
  );
}
