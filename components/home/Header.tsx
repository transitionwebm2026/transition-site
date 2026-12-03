'use client';

import { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import Link from 'next/link';
import { contactPath } from '@/lib/i18n';
import { useLocale } from '@/lib/useLocale';
import { RING } from '@/lib/timeline';
import { scrollToProgress } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import SoundToggle from '@/components/ui/SoundToggle';
import LangSwitch from '@/components/ui/LangSwitch';

gsap.registerPlugin(useGSAP);

/** Minimal fixed header: the mark (home), the contact page and a jump to the services ring. */
export default function Header() {
  const { locale, t, company } = useLocale();
  const root = useRef<HTMLElement>(null);
  const flat = useStore((s) => s.webgl === false);
  const toServices = () =>
    flat ? document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' }) : scrollToProgress(RING.start, { duration: 3 });
  const toStart = () => (flat ? window.scrollTo({ top: 0, behavior: 'smooth' }) : scrollToProgress(0, { duration: 2.2 }));

  useGSAP(
    (_, contextSafe) => {
      const show = contextSafe!(() => {
        if (useStore.getState().shotMode) return;
        gsap.from(root.current!.children, { autoAlpha: 0, y: -10, duration: 1.1, ease: 'power3.out', stagger: 0.1, delay: 0.9 });
      });
      if (useStore.getState().started) return;
      const unsub = useStore.subscribe((s, prev) => {
        if (s.started && !prev.started) {
          unsub();
          show();
        }
      });
      return unsub;
    },
    { scope: root },
  );

  return (
    <header
      ref={root}
      className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[clamp(1rem,5vw,5rem)] py-[clamp(1rem,3.5vh,2rem)] ${flat ? 'header-scrim' : ''}`}
    >
      <button
        type="button"
        onClick={toStart}
        className="-m-2 p-2"
        aria-label={`${company.name} — ${t.backToStart}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark-256.webp" alt="" width={256} height={154} className="h-6 w-auto md:h-7" />
      </button>
      <nav aria-label={t.primaryNav} className="flex items-center gap-[clamp(1.25rem,3vw,2.5rem)] max-md:gap-4">
        <SoundToggle />
        <LangSwitch />
        <Link
          href={contactPath(locale)}
          className="-m-2 p-2 font-mono text-[11px] tracking-[0.35em] uppercase transition-colors hover:text-amber max-md:tracking-[0.12em]"
        >
          {t.contact}
        </Link>
        <button
          type="button"
          onClick={toServices}
          className="group -m-2 flex items-center gap-3 p-2 font-mono text-[11px] tracking-[0.35em] uppercase max-md:tracking-[0.12em]"
        >
          <span className="h-px w-6 bg-ink/40 transition-all duration-300 group-hover:w-10 group-hover:bg-amber max-md:hidden" />
          {t.services}
        </button>
      </nav>
    </header>
  );
}
