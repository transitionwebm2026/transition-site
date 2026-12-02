import type { NextConfig } from 'next';

const immutable = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The floating dev badge shows up in visual-verification screenshots.
  devIndicators: false,
  async headers() {
    return [
      { source: '/brand/:path*', headers: immutable },
      { source: '/gpu-benchmarks/:path*', headers: immutable },
    ];
  },
};

export default nextConfig;
