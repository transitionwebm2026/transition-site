'use client';

import Link from 'next/link';
import { servicePath } from '@/lib/i18n';
import { isCategory } from '@/lib/routes';
import { useLocale } from '@/lib/useLocale';
import { BRANDS, PROFILES, SITES, VIDEOS } from '@/lib/work';
import BrandShowcase from './BrandShowcase';
import CallToAction from './CallToAction';
import ProfileGrid from './ProfileGrid';
import ServiceShell from './ServiceShell';
import SiteShowcase from './SiteShowcase';
import VideoReel from './VideoReel';

/**
 * Inside a service: one brand taken apart (branding), or one of its two cards — social profiles, videos,
 * websites, or (systems) work to come.
 */
export default function SectionView({ index, section }: { index: number; section: string }) {
  const { locale, t, services } = useLocale();
  const service = services[index];
  const brand = BRANDS.find((b) => b.id === section);
  const category = isCategory(section) ? section : 'others';
  const social = service.slug === 'social-media';

  const heading = (
    <div className="relative z-[200] flex flex-col items-center px-4 text-center">
      <Link href={servicePath(locale, service.slug)} className="font-mono text-[11px] tracking-[0.3em] text-muted uppercase hover:text-ink">
        {brand ? t.logosBack : t.backToCards}
      </Link>
      <p className="mt-2 font-mono text-[11px] tracking-[0.35em] text-amber uppercase">{service.title}</p>
      <h1 className="display-wide mt-1 text-[clamp(1.4rem,min(4vw,6vh),3rem)] font-bold uppercase">
        {brand ? brand.name[locale] : t.categories[category]}
      </h1>
    </div>
  );

  return (
    <ServiceShell index={index}>
      <div aria-hidden="true" className={`pointer-events-none fixed inset-0 ${brand ? 'bg-void/90' : 'bg-void/75'}`} />
      <main className="relative">
        {service.slug === 'media-production' ? (
          <VideoReel videos={VIDEOS[category]} category={category} heading={heading} />
        ) : brand ? (
          <BrandShowcase brand={brand} heading={heading} />
        ) : (
          <div className={social ? 'badges-page' : 'px-[clamp(1rem,5vw,5rem)] pt-28 pb-10'}>
            {heading}
            {social ? (
              <ProfileGrid profiles={PROFILES[category]} category={category} />
            ) : (
              <div className="mt-10 md:mt-14">
                {service.slug === 'web-development' ? (
                  <SiteShowcase sites={SITES[category]} device={category === 'medical' ? 'phone' : 'desktop'} />
                ) : (
                  <p className="holo-panel mx-auto max-w-xl p-10 text-center text-ink/80">{t.workSoon}</p>
                )}
              </div>
            )}
          </div>
        )}
        <CallToAction subject={service.title} />
      </main>
    </ServiceShell>
  );
}
