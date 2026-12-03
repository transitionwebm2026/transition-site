'use client';

import Link from 'next/link';
import { servicePath } from '@/lib/i18n';
import { useLocale } from '@/lib/useLocale';
import { BRANDS, PROFILES, SITES, VIDEOS, type Category } from '@/lib/work';
import BrandShowcase from './BrandShowcase';
import SiteShowcase from './SiteShowcase';
import ProfileList from './ProfileList';
import ServiceShell from './ServiceShell';
import VideoReel from './VideoReel';

/** Inside one of a service's two cards: social pages, videos, brands, websites — or (systems) work to come. */
export default function CategoryView({ index, category }: { index: number; category: Category }) {
  const { locale, t, services } = useLocale();
  const service = services[index];

  const heading = (
    <div className="relative z-[200] flex flex-col items-center px-4 text-center">
      <Link href={servicePath(locale, service.slug)} className="font-mono text-[11px] tracking-[0.3em] text-muted uppercase hover:text-ink">
        {t.backToCards}
      </Link>
      <p className="mt-3 font-mono text-[11px] tracking-[0.35em] text-amber uppercase">{service.title}</p>
      <h1 className="display-wide mt-1 text-[clamp(1.6rem,4vw,3rem)] font-bold uppercase">{t.categories[category]}</h1>
    </div>
  );

  return (
    <ServiceShell index={index}>
      <div aria-hidden="true" className={`pointer-events-none fixed inset-0 ${service.slug === 'branding' ? 'bg-void/90' : 'bg-void/75'}`} />
      <main className="relative">
        {service.slug === 'media-production' ? (
          <VideoReel videos={VIDEOS[category]} heading={heading} />
        ) : service.slug === 'branding' ? (
          <BrandShowcase brands={BRANDS[category]} heading={heading} />
        ) : (
          <div className="px-[clamp(1rem,5vw,5rem)] pt-28 pb-44">
            {heading}
            <div className="mt-10 md:mt-14">
              {service.slug === 'social-media' ? (
                <ProfileList profiles={PROFILES[category]} />
              ) : service.slug === 'web-development' ? (
                <SiteShowcase sites={SITES[category]} device={category === 'medical' ? 'phone' : 'desktop'} />
              ) : (
                <p className="holo-panel mx-auto max-w-xl p-10 text-center text-ink/80">{t.workSoon}</p>
              )}
            </div>
          </div>
        )}
      </main>
    </ServiceShell>
  );
}
