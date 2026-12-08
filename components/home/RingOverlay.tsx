'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { contactPath } from '@/lib/i18n';
import { useLocale } from '@/lib/useLocale';
import { useStore } from '@/lib/store';
import { RING } from '@/lib/timeline';
import { goToService, serviceHref } from '@/lib/transition';

const SHOW_FROM = RING.start - 0.004;
const pad = (n: number) => String(n).padStart(2, '0');

/** The ring turns on its own (endless carousel), never by scrolling the page. */
const rotateTo = (i: number) => useStore.getState().ringTo(i);
const turn = (n: number) => useStore.getState().turnRing(n);

/**
 * HTML layer of the hologram ring: the active service (description + explore), previous/next buttons and an
 * accessible list of all five services. Keyboard focus on a list item rotates the ring to that hologram
 * (focus only — rotating on mouse hover would scroll the page under the pointer).
 */
export default function RingOverlay() {
  const { locale, t, services } = useLocale();
  const index = useStore((s) => s.ringIndex);
  const [active, setActive] = useState(false);

  useEffect(
    () =>
      useStore.subscribe((s) => {
        const v = s.progress >= SHOW_FROM && s.mode === 'journey';
        setActive((prev) => (prev === v ? prev : v));
      }),
    [],
  );

  const service = services[index];
  const explore = (slug: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    goToService(slug);
  };

  const fade = `transition-opacity duration-700 ${active ? 'opacity-100' : 'opacity-0'}`;

  return (
    <section aria-label={t.services} className="pointer-events-none fixed inset-0 z-20">
      {/*
        Scrims: the lunar ground is bright, so the copy and the service list get soft dark falloffs behind them
        (low on the frame and toward the right edge, clear of the hologram and the Earth).
      */}
      <div aria-hidden="true" className={fade}>
        <div className="absolute inset-x-0 bottom-0 h-[58vh] bg-[linear-gradient(to_top,rgb(7_6_13/0.78),rgb(7_6_13/0.42)_45%,transparent)] md:h-[50vh] md:bg-[radial-gradient(ellipse_70%_100%_at_0%_100%,rgb(7_6_13/0.72),rgb(7_6_13/0.3)_55%,transparent)]" />
        <div className="absolute top-1/2 right-0 h-[60vh] w-[42vw] -translate-y-1/2 bg-[radial-gradient(ellipse_100%_60%_at_100%_50%,rgb(7_6_13/0.62),transparent_75%)] max-md:hidden" />
      </div>

      {/* Active service — only meaningful (and focusable) inside the ring. */}
      <div
        inert={!active}
        aria-hidden={!active}
        className={`${fade} ${active ? 'pointer-events-auto' : ''} absolute bottom-[calc(clamp(5.5rem,13vh,7.5rem)+4rem)] left-[clamp(1rem,5vw,5rem)] max-w-[26rem] pr-4 md:bottom-[calc(clamp(1.25rem,5vh,3rem)+7.5rem)]`}
      >
        {/* Phones: the hologram's name as real text, sharp at the screen's own resolution (the 3D one is hidden). */}
        <p key={`${service.slug}-name`} aria-hidden="true" className="ring-name rise-in display-wide md:hidden">
          {service.title}
        </p>
        <p className="font-mono text-[11px] tracking-[0.35em] text-amber uppercase">
          <bdi dir="ltr">
            {pad(index + 1)} <span className="text-muted">/ {pad(services.length)}</span>
          </bdi>
        </p>
        <p key={service.slug} className="rise-in mt-3 text-[clamp(1rem,1.3vw,1.15rem)] leading-relaxed text-ink/85">
          {service.description}
        </p>
        <div className="mt-6 flex items-center gap-2">
          {/* The ring goes round endlessly: no first/last, both buttons always work. */}
          <button
            type="button"
            onClick={() => turn(-1)}
            aria-label={t.prevService}
            className="grid size-10 place-items-center rounded-full border border-line text-ink/80 transition hover:border-amber hover:text-amber"
          >
            <span aria-hidden="true" className="rtl:-scale-x-100">←</span>
          </button>
          <button
            type="button"
            onClick={() => turn(1)}
            aria-label={t.nextService}
            className="grid size-10 place-items-center rounded-full border border-line text-ink/80 transition hover:border-amber hover:text-amber"
          >
            <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
          </button>
          <Link
            href={serviceHref(service.slug, locale)}
            onClick={explore(service.slug)}
            className="group ms-3 flex items-center gap-3 font-mono text-[11px] tracking-[0.3em] uppercase"
          >
            <span>
              {t.explore}
              <span className="sr-only"> {service.title}</span>
            </span>
            <span className="h-px w-8 bg-amber transition-all duration-300 group-hover:w-14" aria-hidden="true" />
          </Link>
          {/* The journey ends here: the way to get in touch. */}
          <Link href={contactPath(locale)} className="button button--solid button--small ms-3 whitespace-nowrap">
            {t.contactUs}
          </Link>
        </div>
      </div>

      {/*
        All services: titles on desktop, numbers on mobile (titles kept for screen readers).
        Never inert: keyboard and screen-reader users can reach it from anywhere on the page — it is only
        visually hidden outside the ring, and focusing an item takes the journey there.
      */}
      <nav
        aria-label={t.allServices}
        className={`${fade} focus-within:opacity-100 ${active ? 'pointer-events-auto' : ''} absolute max-md:bottom-[calc(clamp(1.25rem,5vh,3rem)+0.9rem)] max-md:right-[4.5rem] max-md:left-[7.5rem] md:top-1/2 md:right-[clamp(1rem,5vw,5rem)] md:-translate-y-1/2`}
      >
        <ol className="flex gap-4 max-md:justify-center md:flex-col md:items-end md:gap-3 md:rtl:items-start">
          {services.map((s, i) => (
            <li key={s.slug}>
              <Link
                href={serviceHref(s.slug, locale)}
                onClick={explore(s.slug)}
                onFocus={() => rotateTo(i)}
                aria-current={i === index ? 'true' : undefined}
                className={`flex items-center gap-3 font-mono text-[11px] tracking-[0.25em] uppercase transition-colors duration-300 ${
                  i === index ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <span className="max-md:sr-only">{s.title}</span>
                <span className={i === index ? 'text-amber' : ''}>{pad(i + 1)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </section>
  );
}
