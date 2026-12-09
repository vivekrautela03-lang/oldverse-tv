/** @type {import('next').NextConfig} */
const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com",
  "media-src 'self' blob: https://res.cloudinary.com https://test-streams.mux.dev https://*.supabase.co",
  "connect-src 'self' https://api.cloudinary.com https://res.cloudinary.com https://*.supabase.co",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests'
].join('; ');

const studioSecurityHeaders = [
  { key: 'Content-Security-Policy', value: cspDirectives },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()'
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
  { key: 'Pragma', value: 'no-cache' }
];

const nextConfig = {
  basePath: '/studio',
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' }
    ]
  },
  async headers() {
    return [
      {
        source: '/studio',
        basePath: false,
        headers: studioSecurityHeaders
      },
      {
        source: '/studio/:path*',
        basePath: false,
        headers: studioSecurityHeaders
      },
      {
        source: '/(.*)',
        headers: studioSecurityHeaders
      }
    ];
  },
  async rewrites() {
    // On Vercel Services, top-level vercel.json routes /api/(.*) directly to the backend service.
    if (process.env.VERCEL) {
      return [];
    }
    const apiOrigin = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiOrigin}/api/v1/:path*`,
        basePath: false
      }
    ];
  }
};

export default nextConfig;
