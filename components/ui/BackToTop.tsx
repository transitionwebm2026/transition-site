'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getLenis, scrollToProgress } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { RING } from '@/lib/timeline';
import { homePath } from '@/lib/i18n';
import { useLocale } from '@/lib/useLocale';

/** Journey progress / page scroll (in viewport heights) after which the button shows. */
const SHOW_AFTER_PROGRESS = 0.04;
const SHOW_AFTER_VH = 0.6;

/**
 * Back to top, bottom right (client request). On the home journey it flies the journey back to its start — the
 * scenes play in reverse — and is the way out of the services carousel, where scrolling turns the ring instead of
 * the page. On other pages (service pages, the static site) it scrolls the page to the top.
 */
export default function BackToTop() {
  const pathname = usePathname();
  const { locale, t } = useLocale();
  const webgl = useStore((s) => s.webgl);
  const started = useStore((s) => s.started);
  const journey = pathname === homePath(locale) && webgl !== false;
  const [show, setShow] = useState(false);
  /** In the services ring the page no longer scrolls: there the button says where it goes. */
  const [ring, setRing] = useState(false);

  useEffect(() => {
    if (journey) {
      const check = () => {
        const p = useStore.getState().progress;
        setShow(p > SHOW_AFTER_PROGRESS);
        setRing(p >= RING.start - 0.004);
      };
      check();
      return useStore.subscribe(check);
    }
    setRing(false);
    const check = () => setShow(window.scrollY > window.innerHeight * SHOW_AFTER_VH);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [journey, pathname]);

  const toTop = () => {
    if (journey) {
      const p = useStore.getState().progress;
      scrollToProgress(0, { duration: 1.4 + p * 3.5 });
      return;
    }
    const lenis = getLenis();
    if (lenis && !useStore.getState().reducedMotion) lenis.scrollTo(0, { duration: 1.2, force: true });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const visible = show && started;
  return (
    <button
      type="button"
      onClick={toTop}
      aria-label={ring ? t.backToStart : t.backToTop}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={`group fixed right-[clamp(1rem,5vw,5rem)] bottom-[clamp(1.25rem,5vh,3rem)] z-40 flex h-11 min-w-11 items-center justify-center gap-2 rounded-full ${ring ? 'md:px-4' : ''} border border-line bg-void/60 text-ink/85 backdrop-blur-sm transition duration-500 hover:border-amber hover:text-amber ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5">
        <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {ring && <span className="font-mono text-[11px] tracking-[0.2em] uppercase max-md:hidden">{t.backToStart}</span>}
    </button>
  );
}
