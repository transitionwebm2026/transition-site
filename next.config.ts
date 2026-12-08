import type { NextConfig } from 'next';

const immutable = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The floating dev badge shows up in visual-verification screenshots.
  devIndicators: false,
  experimental: {
    // The stylesheet (~16 KB) goes inside the HTML, so the first paint does not wait on a second request.
    inlineCss: true,
    // Keep the English @font-face rules in their own piece (free once inlined): merged into the shared stylesheet they
    // made Arabic pages preload fonts they never use.
    cssChunking: { type: 'graph', requestCost: 0 },
  },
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
      // Pictures are linked with their version (?v=, lib/img.ts): a new picture gets a new URL, so the old one can be
      // kept for good. Videos and anything linked without it keep the default (checked on every visit).
      { source: '/work/:path*', has: [{ type: 'query', key: 'v' }], headers: immutable },
    ];
  },
};

export default nextConfig;
