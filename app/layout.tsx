import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import 'lenis/dist/lenis.css';
import './globals.css';

import AppBoot from '@/components/system/AppBoot';
import SmoothScroll from '@/components/scroll/SmoothScroll';
import Experience from '@/components/canvas/Experience';
import DebugHud from '@/components/debug/DebugHud';
import Preloader from '@/components/ui/Preloader';
import BackToTop from '@/components/ui/BackToTop';
import RouterBridge from '@/components/system/RouterBridge';
import { COMPANY } from '@/lib/content';

// Self-hosted variable fonts (Fontsource files, bundled by next/font/local — no build-time network fetch).
const archivo = localFont({
  src: '../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
  weight: '100 900',
  // next/font/local has no font-stretch option; the range is declared via `declarations`.
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  variable: '--font-archivo',
  display: 'swap',
});
const manrope = localFont({
  src: '../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  weight: '200 800',
  variable: '--font-manrope',
  display: 'swap',
});
const mono = localFont({
  src: '../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2',
  weight: '100 800',
  variable: '--font-jetbrains',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: `${COMPANY.name} — ${COMPANY.descriptor}`,
  description: COMPANY.tagline,
};

export const viewport: Viewport = {
  themeColor: '#07060D',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${manrope.variable} ${mono.variable}`}>
      <body className="bg-void font-sans text-ink antialiased">
        <AppBoot />
        <RouterBridge />
        <SmoothScroll />
        {/* One persistent canvas for every route. */}
        <Experience />
        <div className="relative z-10">{children}</div>
        <BackToTop />
        <Preloader />
        <DebugHud />
      </body>
    </html>
  );
}
