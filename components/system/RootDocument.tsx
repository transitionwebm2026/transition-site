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
import { CONTACT, getContent } from '@/lib/content';
import { SITE_URL, companyDescription } from '@/lib/seo';
import type { Locale } from '@/lib/i18n';
import { archivo, manrope, mono } from '@/lib/fonts';

/** Defaults for the whole language; each page adds its own address and share card (lib/seo.ts). */
export const siteMetadata = (locale: Locale): Metadata => {
  const { company } = getContent(locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: `${company.name} — ${company.descriptor}`,
    description: companyDescription(locale),
  };
};

/** Who the site belongs to, for search engines. Contact details only once they are real. */
const organization = (locale: Locale) => {
  const { company } = getContent(locale);
  const sameAs = Object.values(CONTACT.socials).filter(Boolean);
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: company.name,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.png`,
    description: companyDescription(locale),
    ...(CONTACT.email && { email: CONTACT.email }),
    ...(sameAs.length && { sameAs }),
  }).replace(/</g, '\\u003c');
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organization(locale) }} />
      </body>
    </html>
  );
}
