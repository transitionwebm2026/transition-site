/** Titles, descriptions, share cards and the address of each page in both languages. */
import type { Metadata } from 'next';
import { getContent } from './content';
import { STRINGS, type Locale } from './i18n';
import { BRANDS, PROFILES, VIDEOS } from './work';
import { isCategory } from './routes';

const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** The public address. Set NEXT_PUBLIC_SITE_URL when the site gets its own domain. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : 'https://transition-site-five.vercel.app');

/** The picture shown when a link is shared (scripts/og-image.mjs). */
export const SHARE_IMAGE = { url: '/og.png', width: 1200, height: 630 };

const AR = (path: string) => (path === '/' ? '/ar' : `/ar${path}`);

/** `path` is the English address of the page, e.g. '/services/branding'. */
export function pageMetadata(locale: Locale, path: string, page: { title: string; description: string; image?: string }): Metadata {
  const { company } = getContent(locale);
  const url = locale === 'ar' ? AR(path) : path;
  const images = [page.image ?? SHARE_IMAGE];
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url, languages: { en: path, ar: AR(path), 'x-default': path } },
    openGraph: {
      type: 'website',
      siteName: company.name,
      locale: locale === 'ar' ? 'ar_EG' : 'en_US',
      title: page.title,
      description: page.description,
      url,
      images,
    },
    twitter: { card: 'summary_large_image', title: page.title, description: page.description, images },
  };
}

/** What the agency does, in one sentence, from its own list of services. */
export function companyDescription(locale: Locale) {
  const { company, services } = getContent(locale);
  const names = services.map((s) => s.title);
  return locale === 'ar'
    ? `${company.name} ${company.descriptor}: ${names.join('، ')}.`
    : `${company.name} is an advertising agency: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}.`;
}

export function homeMetadata(locale: Locale) {
  const { company } = getContent(locale);
  return pageMetadata(locale, '/', { title: `${company.name} — ${company.descriptor}`, description: companyDescription(locale) });
}

export function serviceMetadata(locale: Locale, slug: string): Metadata {
  const { company, services } = getContent(locale);
  const service = services.find((s) => s.slug === slug);
  if (!service) return {};
  return pageMetadata(locale, `/services/${slug}`, { title: `${service.title} — ${company.name}`, description: service.description });
}

export function sectionMetadata(locale: Locale, slug: string, section: string): Metadata {
  const { company, services } = getContent(locale);
  const service = services.find((s) => s.slug === slug);
  if (!service) return {};
  const name = isCategory(section) ? STRINGS[locale].categories[section] : (BRANDS.find((b) => b.id === section)?.name[locale] ?? section);
  return pageMetadata(locale, `/services/${slug}/${section}`, {
    title: `${service.title} · ${name} — ${company.name}`,
    description: service.description,
  });
}

export function itemMetadata(locale: Locale, slug: string, section: string, item: string): Metadata {
  const { company, services } = getContent(locale);
  const service = services.find((s) => s.slug === slug);
  if (!service || !isCategory(section)) return {};
  const path = `/services/${slug}/${section}/${item}`;
  const profile = slug === 'social-media' ? PROFILES[section].find((p) => p.id === item) : undefined;
  if (profile)
    return pageMetadata(locale, path, { title: `${profile.name[locale]} — ${company.name}`, description: profile.about[locale], image: profile.photo });
  const video = VIDEOS[section].find((v) => v.id === item);
  if (!video) return {};
  return pageMetadata(locale, path, {
    title: `${video.title[locale]} · ${service.title} — ${company.name}`,
    description: service.description,
    image: video.poster,
  });
}
