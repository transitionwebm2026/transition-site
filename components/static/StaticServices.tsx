'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { serviceHref } from '@/lib/transition';
import { useLocale } from '@/lib/useLocale';
import CallToAction from '../service/CallToAction';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The home page below the first screen on devices that do not run the 3D (lib/capability.ts): the five services as
 * cards. Plain links, fully keyboard and screen-reader friendly. The first screen is the same Hero as the 3D journey.
 */
export default function StaticServices() {
  const { locale, t, company, services } = useLocale();
  // "All services" from a service page arrives as /?ring=slug — here that means the services section.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('ring')) return;
    window.history.replaceState(null, '', window.location.pathname);
    document.getElementById('services')?.scrollIntoView();
  }, []);

  return (
    <div className="pt-[100svh]">
      <section id="services" aria-labelledby="services-title" className="mx-auto max-w-6xl scroll-mt-24 px-[clamp(1rem,5vw,5rem)] py-[clamp(4rem,12vh,8rem)]">
        <h2 id="services-title" className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
          {t.whatWeDo}
        </h2>
        <ul className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <li key={s.slug} className="bg-void">
              <Link
                href={serviceHref(s.slug, locale)}
                className="group flex h-full flex-col p-[clamp(1.5rem,3vw,2.25rem)] transition-colors hover:bg-line/40"
              >
                <span className="font-mono text-[11px] tracking-[0.3em] text-amber">{pad(i + 1)}</span>
                <span className="display-wide mt-6 text-2xl font-semibold uppercase transition-colors group-hover:text-amber">
                  {s.title}
                </span>
                <span className="mt-3 leading-relaxed text-ink/75">{s.description}</span>
                <span className="mt-auto flex items-center gap-3 pt-8 font-mono text-[11px] tracking-[0.3em] uppercase">
                  {t.explore}
                  <span className="h-px w-6 bg-amber transition-all duration-300 group-hover:w-12" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
          {/* Five services leave one empty cell in the 2- and 3-column grids: fill it with the mark. */}
          <li aria-hidden="true" className="hidden items-center justify-center bg-void p-10 sm:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark-256.webp" alt="" width={256} height={154} loading="lazy" className="w-2/5 opacity-15" />
          </li>
        </ul>
      </section>

      <CallToAction />

      <footer className="mx-auto max-w-6xl border-t border-line px-[clamp(1rem,5vw,5rem)] pt-8 pb-44 font-mono text-[11px] tracking-[0.25em] text-muted uppercase">
        © {company.name} — {company.descriptor}
      </footer>
    </div>
  );
}
