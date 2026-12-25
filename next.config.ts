import type { NextConfig } from 'next';
const config: NextConfig = {
  experimental: { globalNotFound: true, serverActions: { bodySizeLimit: '4mb' } },
  env: {
    BUILD_SITE_URL: process.env.SITE_URL || 'http://localhost:3000',
    BUILD_SITE_INDEXABLE: process.env.SITE_INDEXABLE || 'false',
  },
  poweredByHeader: false,
  devIndicators: false,
  images: { formats: ['image/avif', 'image/webp'], qualities: [75, 80, 85] },
  async redirects() {
    return [
      { source: '/', destination: '/vi', permanent: false },
      { source: '/chi/:path*', destination: '/zh/:path*', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};
export default config;
