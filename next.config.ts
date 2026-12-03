import type { NextConfig } from 'next';

const immutable = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The floating dev badge shows up in visual-verification screenshots.
  devIndicators: false,
  async redirects() {
    // Branding used to be split into medical / others like the rest.
    return ['', '/ar'].map((base) => ({
      source: `${base}/services/branding/:old(medical|others)`,
      destination: `${base}/services/branding`,
      permanent: false,
    }));
  },
  async headers() {
    return [
      { source: '/brand/:path*', headers: immutable },
      { source: '/gpu-benchmarks/:path*', headers: immutable },
      { source: '/work/sites/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] },
    ];
  },
};

export default nextConfig;
