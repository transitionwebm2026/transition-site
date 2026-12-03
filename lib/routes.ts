/** The pages under each service. */
import { SERVICES } from './content';
import { servicePath, type Locale } from './i18n';
import { BRANDS, CATEGORIES, PROFILES, VIDEOS, type Category } from './work';

export const isCategory = (value: string): value is Category => (CATEGORIES as readonly string[]).includes(value);

/** What follows /services/<slug>/ — a brand for branding, medical / others for the rest. */
export const sectionsOf = (slug: string): readonly string[] => (slug === 'branding' ? BRANDS.map((b) => b.id) : CATEGORIES);

/** What follows /services/<slug>/<section>/ — a profile or a video; nothing for the other services. */
export const itemsOf = (slug: string, section: string): readonly string[] => {
  if (!isCategory(section)) return [];
  if (slug === 'social-media') return PROFILES[section].map((p) => p.id);
  if (slug === 'media-production') return VIDEOS[section].map((v) => v.id);
  return [];
};

export const sectionParams = () => SERVICES.flatMap((s) => sectionsOf(s.slug).map((section) => ({ slug: s.slug, section })));
export const itemParams = () => sectionParams().flatMap(({ slug, section }) => itemsOf(slug, section).map((item) => ({ slug, section, item })));

export const sectionPath = (locale: Locale, slug: string, section: string) => `${servicePath(locale, slug)}/${section}`;
export const itemPath = (locale: Locale, slug: string, section: string, item: string) => `${sectionPath(locale, slug, section)}/${item}`;
