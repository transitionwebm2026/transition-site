'use client';

import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { homePath } from '@/lib/i18n';
import { getLenis } from '@/lib/scroll';
import { BACKDROP_FPS, useStore } from '@/lib/store';
import { RING } from '@/lib/timeline';
import { homeEntry } from '@/lib/transition';
import { useLocale } from '@/lib/useLocale';
import LangSwitch from '../ui/LangSwitch';
import SoundToggle from '../ui/SoundToggle';

/** Runs `fn` once the visitor is in (now, or when the entrance shutter starts to open). Returns the unsubscribe. */
export function whenStarted(fn: () => void): () => void {
  if (useStore.getState().started) {
    fn();
    return () => {};
  }
  const unsub = useStore.subscribe((s, prev) => {
    if (s.started && !prev.started) {
      unsub();
      fn();
    }
  });
  return unsub;
}

/** Where the header's back button leads. */
export type Back = { href: string; label: string };

/**
 * Frame of every page under a service: the header, and the 3D scene parked at that service's hologram behind it
 * (a fresh load, journey not in the ring yet, snaps there instead of flying).
 */
export default function ServiceShell({ index, back, children }: { index: number; back?: Back; children: ReactNode }) {
  const { locale, t, company, services } = useLocale();
  const ringHref = `${homePath(locale)}?ring=${services[index].slug}`;
  // One level up, always in view: the page this one was opened from (the service's own page goes back to the ring).
  const up = back ?? { href: ringHref, label: t.allServices };

  useEffect(() => {
    const st = useStore.getState();
    const fresh = st.progress < RING.start - 0.01;
    st.setProgress(RING.start);
    useStore.setState((s) => ({ mode: 'service', serviceIndex: index, hovered: -1, snapId: fresh ? s.snapId + 1 : s.snapId }));
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [index]);

  // Behind a service page the scene is a darkened backdrop (a 72–90 % overlay): it draws fewer frames, fewest behind
  // the pages deeper down (profiles, videos, logos, sites), so their scrolling, video and carousels get the GPU.
  const deep = Boolean(back);
  useEffect(() => {
    useStore.setState({ backdrop: deep ? BACKDROP_FPS.deep : BACKDROP_FPS.service });
    return () => useStore.setState({ backdrop: 0 });
  }, [deep]);

  return (
    <>
      <header className="header-scrim fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[clamp(1rem,5vw,5rem)] py-[clamp(1rem,3.5vh,2rem)]">
        <div className="flex min-w-0 items-center gap-[clamp(0.75rem,2.5vw,1.75rem)]">
          <Link href={homePath(locale)} onClick={() => (homeEntry.target = 'top')} className="-m-2 shrink-0 p-2" aria-label={`${company.name} — ${t.home}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark-256.webp" alt="" width={256} height={154} className="h-6 w-auto md:h-7" />
          </Link>
          <Link href={up.href} scroll={up.href === ringHref ? false : undefined} className="guide-pill min-w-0 !py-2 !whitespace-nowrap max-md:!px-3">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 rtl:-scale-x-100">
              <path d="M19 12H5m6.5-6.5L5 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="truncate">
              <span className="sr-only">
                {t.back}: {up.label}
              </span>
              {/* Small screens: a long name (a service title) becomes plain "Back". */}
              <span aria-hidden="true" className={up.label.length > 14 ? 'max-md:hidden' : ''}>
                {up.label}
              </span>
              {up.label.length > 14 && (
                <span aria-hidden="true" className="md:hidden">
                  {t.back}
                </span>
              )}
            </span>
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-[clamp(1.25rem,3vw,2.5rem)]">
          <SoundToggle />
          <LangSwitch />
          {back && (
            <Link
              href={ringHref}
              scroll={false}
              className="group -m-2 flex items-center gap-3 p-2 font-mono text-[11px] tracking-[0.35em] uppercase max-md:hidden"
            >
              <span className="h-px w-6 bg-ink/40 transition-all duration-300 group-hover:w-10 group-hover:bg-amber" />
              {t.allServices}
            </Link>
          )}
        </div>
      </header>

      {children}
    </>
  );
}
