'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { otherLocalePath } from '@/lib/i18n';
import { useLocale } from '@/lib/useLocale';

/**
 * English ⇄ Arabic toggle, in every header. A real link (the other language is a separate document); a plain click
 * lets the knob slide across first.
 */
export default function LangSwitch() {
  const { locale, t } = useLocale();
  const href = otherLocalePath(usePathname());
  const [flipped, setFlipped] = useState(false);
  const arabic = (locale === 'ar') !== flipped;

  return (
    <a
      href={href}
      hrefLang={t.switchLang}
      // Starts with the visible words, so voice control finds it by what it reads.
      aria-label={`EN | عربي — ${t.switchLabel}`}
      dir="ltr"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setFlipped(true);
        window.setTimeout(() => window.location.assign(href), 250);
      }}
      // Back from the browser's page cache: the knob returns to this page's language.
      ref={(el) => {
        if (!el) return;
        const reset = () => setFlipped(false);
        window.addEventListener('pageshow', reset);
        return () => window.removeEventListener('pageshow', reset);
      }}
      className="relative grid h-7 w-[5.25rem] shrink-0 grid-cols-2 items-center rounded-full border border-line bg-void/60 p-0.5 text-center font-mono text-[11px] backdrop-blur-sm transition-colors hover:border-amber"
    >
      <span
        aria-hidden="true"
        className={`absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-full bg-amber shadow-[0_0_12px_rgb(255_180_92/0.55)] transition-transform duration-300 ease-expo-out ${
          arabic ? 'translate-x-full' : ''
        }`}
      />
      <span aria-hidden="true" className={`relative transition-colors ${arabic ? 'text-ink/70' : 'text-void'}`}>
        EN
      </span>
      <span aria-hidden="true" lang="ar" className={`relative transition-colors ${arabic ? 'text-void' : 'text-ink/70'}`}>
        عربي
      </span>
    </a>
  );
}
