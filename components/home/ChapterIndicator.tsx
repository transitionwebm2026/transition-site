'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useStore } from '@/lib/store';
import { PHASES } from '@/lib/timeline';
import { useLocale } from '@/lib/useLocale';

const SHOW_AFTER = 0.035;

/** Fixed bottom-right chapter label ("02 / 04 — Icons assemble the logo"). Takes over from the hero's scroll cue. */
export default function ChapterIndicator() {
  const { t } = useLocale();
  const phase = useStore((s) => s.phase);
  const [visible, setVisible] = useState(false);
  const label = useRef<HTMLSpanElement>(null);
  const first = useRef(true);

  // Subscribe to progress without re-rendering on every scroll event.
  useEffect(
    () =>
      useStore.subscribe((s) => {
        const v = s.progress > SHOW_AFTER;
        setVisible((prev) => (prev === v ? prev : v));
      }),
    [],
  );

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (label.current) gsap.fromTo(label.current, { yPercent: 100 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' });
  }, [phase]);

  const index = PHASES.findIndex((p) => p.id === phase);

  return (
    <div
      aria-hidden="true"
      // On small screens the ring's service row takes this spot, so the indicator steps aside in the ring phase.
      // It sits left of the back-to-top button (bottom-right corner), vertically centred on it.
      className={`pointer-events-none fixed right-[calc(clamp(1rem,5vw,5rem)+3.75rem)] bottom-[calc(clamp(1.25rem,5vh,3rem)+0.95rem)] z-30 flex items-center gap-4 font-mono text-[11px] tracking-[0.3em] uppercase transition-opacity duration-700 ${
        visible ? 'opacity-100' : 'opacity-0'
      } ${phase === 'ring' ? 'max-md:opacity-0' : ''}`}
    >
      <span dir="ltr" className="text-amber tabular-nums">
        {String(index + 1).padStart(2, '0')}
        <span className="text-muted"> / {String(PHASES.length).padStart(2, '0')}</span>
      </span>
      <span className="h-px w-8 bg-line max-md:hidden" />
      <span className="overflow-hidden max-md:hidden">
        <span ref={label} className="block text-ink/80">
          {t.phases[phase]}
        </span>
      </span>
    </div>
  );
}
