'use client';

import { usePathname } from 'next/navigation';
import { getContent } from './content';
import { STRINGS, localeFromPath } from './i18n';

export function useLocale() {
  const locale = localeFromPath(usePathname());
  return { locale, t: STRINGS[locale], ...getContent(locale) };
}
