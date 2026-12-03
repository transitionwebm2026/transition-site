'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/lib/useLocale';

/** Sends a page's link: the phone's share sheet where there is one, otherwise it is copied. */
export default function ShareButton({ path, title, className = '' }: { path: string; title: string; className?: string }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    const url = new URL(path, window.location.origin).href;
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      // Closing the share sheet rejects: nothing to do.
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(t.share, url);
    }
  };

  return (
    <button type="button" onClick={share} className={`chip ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </svg>
      <span aria-live="polite">{copied ? t.linkCopied : t.share}</span>
    </button>
  );
}
