'use client';

import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { homePath } from '@/lib/i18n';
import { getLenis } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { RING } from '@/lib/timeline';
import { homeEntry } from '@/lib/transition';
import { useLocale } from '@/lib/useLocale';
import NebulaBackdrop from '../static/NebulaBackdrop';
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

/**
 * Frame of every page under a service: the header, and the 3D scene parked at that service's hologram behind it
 * (a fresh load, journey not in the ring yet, snaps there instead of flying).
 */
export default function ServiceShell({ index, children }: { index: number; children: ReactNode }) {
  const { locale, t, company, services } = useLocale();
  const webgl = useStore((s) => s.webgl);

  useEffect(() => {
    const st = useStore.getState();
    const fresh = st.progress < RING.start - 0.01;
    st.setProgress(RING.start);
    useStore.setState((s) => ({ mode: 'service', serviceIndex: index, hovered: -1, snapId: fresh ? s.snapId + 1 : s.snapId }));
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [index]);

  return (
    <>
      {/* No WebGL: a static glow stands in for the scene. */}
      {webgl === false && <NebulaBackdrop focus="right" />}

      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[clamp(1rem,5vw,5rem)] py-[clamp(1rem,3.5vh,2rem)]">
        <Link href={homePath(locale)} onClick={() => (homeEntry.target = 'top')} className="-m-2 p-2" aria-label={`${company.name} — ${t.home}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mark-1024.png" alt="" width={1024} height={614} className="h-6 w-auto md:h-7" />
        </Link>
        <div className="flex items-center gap-[clamp(1.25rem,3vw,2.5rem)]">
          <SoundToggle />
          <LangSwitch />
          <Link
            href={`${homePath(locale)}?ring=${services[index].slug}`}
            scroll={false}
            className="group -m-2 flex items-center gap-3 p-2 font-mono text-[11px] tracking-[0.35em] uppercase max-md:tracking-[0.15em]"
          >
            <span className="h-px w-6 bg-ink/40 transition-all duration-300 group-hover:w-10 group-hover:bg-amber max-md:hidden" />
            {t.allServices}
          </Link>
        </div>
      </header>

      {children}
    </>
  );
}
