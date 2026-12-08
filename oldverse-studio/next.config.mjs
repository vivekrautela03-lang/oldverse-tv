/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/studio',
  reactStrictMode: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' }
    ]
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
