'use client';

import { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLocale } from '@/lib/useLocale';
import { RING } from '@/lib/timeline';
import { scrollToProgress } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import SoundToggle from '@/components/ui/SoundToggle';
import LangSwitch from '@/components/ui/LangSwitch';

gsap.registerPlugin(useGSAP);

/** Minimal fixed header: the mark (home) and a jump to the services ring. */
export default function Header() {
  const { t, company } = useLocale();
  const root = useRef<HTMLElement>(null);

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
      className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[clamp(1rem,5vw,5rem)] py-[clamp(1rem,3.5vh,2rem)]"
    >
      <button
        type="button"
        onClick={() => scrollToProgress(0, { duration: 2.2 })}
        className="-m-2 p-2"
        aria-label={`${company.name} — ${t.backToStart}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark-1024.png" alt="" width={1024} height={614} className="h-6 w-auto md:h-7" />
      </button>
      <nav aria-label={t.primaryNav} className="flex items-center gap-[clamp(1.25rem,3vw,2.5rem)]">
        <SoundToggle />
        <LangSwitch />
        <button
          type="button"
          onClick={() => scrollToProgress(RING.start, { duration: 3 })}
          className="group -m-2 flex items-center gap-3 p-2 font-mono text-[11px] tracking-[0.35em] uppercase"
        >
          <span className="h-px w-6 bg-ink/40 transition-all duration-300 group-hover:w-10 group-hover:bg-amber" />
          {t.services}
        </button>
      </nav>
    </header>
  );
}
