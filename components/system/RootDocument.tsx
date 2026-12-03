import type { Metadata, Viewport } from 'next';
import 'lenis/dist/lenis.css';
import '@/app/globals.css';

import AppBoot from '@/components/system/AppBoot';
import SmoothScroll from '@/components/scroll/SmoothScroll';
import Experience from '@/components/canvas/Experience';
import DebugHud from '@/components/debug/DebugHud';
import Intro from '@/components/ui/Intro';
import ContactButtons from '@/components/ui/ContactButtons';
import BackToTop from '@/components/ui/BackToTop';
import RouterBridge from '@/components/system/RouterBridge';
import { getContent } from '@/lib/content';
import type { Locale } from '@/lib/i18n';
import { archivo, manrope, mono } from '@/lib/fonts';

export const siteMetadata = (locale: Locale): Metadata => {
  const { company } = getContent(locale);
  return {
    title: `${company.name} — ${company.descriptor}`,
    description: company.tagline,
    alternates: { languages: { en: '/', ar: '/ar' } },
  };
};

export const siteViewport: Viewport = {
  themeColor: '#07060D',
  colorScheme: 'dark',
};

export default function RootDocument({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${archivo.variable} ${manrope.variable} ${mono.variable}`}>
      <body className="bg-void font-sans text-ink antialiased">
        <AppBoot />
        <RouterBridge />
        <SmoothScroll />
        {/* One persistent canvas for every route. */}
        <Experience />
        <div className="relative z-10">{children}</div>
        <BackToTop />
        <ContactButtons />
        <Intro />
        <DebugHud />
      </body>
    </html>
  );
}
