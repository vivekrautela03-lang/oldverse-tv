import type { Metadata } from 'next';
import '../styles/globals.css';
import { StudioAuthProvider } from '../context/StudioAuthContext';

export const metadata: Metadata = {
  title: 'Oldverse Studio — OTT Platform Administration',
  description: 'Enterprise Administrative and Content Management System for TheOldverse Productions'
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
