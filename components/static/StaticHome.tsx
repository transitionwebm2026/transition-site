'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { homePath } from '@/lib/i18n';
import { WORDMARK } from '@/lib/logo';
import { useLocale } from '@/lib/useLocale';
import LangSwitch from '../ui/LangSwitch';
import { serviceHref } from '@/lib/transition';
import NebulaBackdrop from './NebulaBackdrop';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * No-WebGL home: the same story told statically — the glowing mark, name and tagline over a CSS nebula,
 * then the five services as cards. Plain links, fully keyboard and screen-reader friendly.
 */
export default function StaticHome() {
  const { locale, t, company, services } = useLocale();
  // "All services" from a service page arrives as /?ring=slug — here that means the services section.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('ring')) return;
    window.history.replaceState(null, '', window.location.pathname);
    document.getElementById('services')?.scrollIntoView();
  }, []);

  return (
    <>
      <NebulaBackdrop />
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[clamp(1rem,5vw,5rem)] py-[clamp(1rem,3.5vh,2rem)]">
        <Link href={homePath(locale)} className="-m-2 p-2" aria-label={`${company.name} — ${t.home}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mark-1024.png" alt="" width={1024} height={614} className="h-6 w-auto md:h-7" />
        </Link>
        <nav aria-label={t.primaryNav} className="flex items-center gap-[clamp(1.25rem,3vw,2.5rem)]">
          <LangSwitch />
          <a href="#services" className="group -m-2 flex items-center gap-3 p-2 font-mono text-[11px] tracking-[0.35em] uppercase">
            <span className="h-px w-6 bg-ink/40 transition-all duration-300 group-hover:w-10 group-hover:bg-amber" />
            {t.services}
          </a>
        </nav>
      </header>

      <main className="relative z-10">
        <section className="rise-in flex min-h-svh flex-col items-center justify-center px-[clamp(1rem,5vw,5rem)] pt-24 pb-16 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/mark-1024.png"
            alt=""
            width={1024}
            height={614}
            className="w-[min(72vw,30rem)] drop-shadow-[0_0_28px_rgba(255,180,92,0.35)]"
          />
          <h1 className="mt-[clamp(2rem,6vh,3.5rem)] w-[min(80vw,36rem)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={WORDMARK.title.src} alt={company.name} width={1000} height={135} className="h-auto w-full" />
          </h1>
          <p className="mt-4 font-mono text-[11px] tracking-[0.5em] text-muted uppercase">{company.descriptor}</p>
          <p className="mt-8 max-w-[30ch] text-[clamp(1.05rem,1.6vw,1.35rem)] text-ink/85">{company.tagline}</p>
          <a
            href="#services"
            className="group mt-12 flex items-center gap-3 font-mono text-[11px] tracking-[0.35em] uppercase"
          >
            {t.whatWeDo}
            <span className="h-px w-8 bg-amber transition-all duration-300 group-hover:w-14" aria-hidden="true" />
          </a>
        </section>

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
              <img src="/brand/mark-1024.png" alt="" width={1024} height={614} className="w-2/5 opacity-15" />
            </li>
          </ul>
        </section>

        <footer className="mx-auto max-w-6xl border-t border-line px-[clamp(1rem,5vw,5rem)] pt-8 pb-44 font-mono text-[11px] tracking-[0.25em] text-muted uppercase">
          © {company.name} — {company.descriptor}
        </footer>
      </main>
    </>
  );
}
