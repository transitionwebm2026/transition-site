import type { MetadataRoute } from 'next';
import { SERVICES } from '@/lib/content';
import { itemParams, sectionParams } from '@/lib/routes';
import { SITE_URL } from '@/lib/seo';

/** Every page, in both languages, each naming the other. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '',
    '/contact',
    ...SERVICES.map((s) => `/services/${s.slug}`),
    ...sectionParams().map((p) => `/services/${p.slug}/${p.section}`),
    ...itemParams().map((p) => `/services/${p.slug}/${p.section}/${p.item}`),
  ];
  return paths.flatMap((path) => {
    const languages = { en: `${SITE_URL}${path || '/'}`, ar: `${SITE_URL}/ar${path}` };
    return [languages.en, languages.ar].map((url) => ({ url, alternates: { languages } }));
  });
}
