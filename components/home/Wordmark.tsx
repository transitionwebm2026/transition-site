'use client';

import { useEffect, useRef } from 'react';
import { WORDMARK } from '@/lib/logo';
import { useStore } from '@/lib/store';
import { VISIBILITY, clamp01, windowAlpha } from '@/lib/timeline';
import { wordmarkAnchor } from '@/lib/wordmarkAnchor';

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * The wordmark under the formed logo — the logo's own lettering (traced SVGs), laid out like the original lockup:
 * "TRANSITION" exactly as wide as the mark and centred under it, "ADVERTISING AGENCY" below. <Logo3D /> positions
 * and sizes this element every frame from the mark's projected bounds (see lib/wordmarkAnchor.ts); margins are in
 * % of that width, so the proportions hold at any size.
 * Scrubbed by scroll with a rack-focus: blurred and slightly large → sharp, like a lens finding focus.
 * Decorative duplicate of the page h1, so aria-hidden.
 */
export default function Wordmark() {
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLImageElement>(null);
  const sub = useRef<HTMLDivElement>(null);

  useEffect(() => {
    wordmarkAnchor.el = root.current;
    wordmarkAnchor.last = { x: NaN, y: NaN, w: NaN };
    const w = VISIBILITY.wordmark;
    const apply = (p: number, reduced: boolean) => {
      const el = root.current;
      if (!el || !title.current || !sub.current) return;
      const a = windowAlpha(p, w);
      el.style.opacity = String(a);
      el.style.visibility = a < 0.001 ? 'hidden' : 'visible';
      const focus = reduced ? 1 : easeOutCubic(clamp01((p - w[0]) / (w[1] - w[0])));
      title.current.style.transform = `scale(${1 + 0.06 * (1 - focus)})`;
      title.current.style.filter = focus < 0.999 ? `blur(${(1 - focus) * 10}px)` : 'none';
      sub.current.style.opacity = String(clamp01((focus - 0.55) / 0.45));
    };
    const s = useStore.getState();
    apply(s.progress, s.reducedMotion);
    const unsub = useStore.subscribe((st) => apply(st.progress, st.reducedMotion));
    return () => {
      unsub();
      if (wordmarkAnchor.el === root.current) wordmarkAnchor.el = null;
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-20 opacity-0 will-change-transform"
      style={{ visibility: 'hidden', width: 0 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={title}
        src={WORDMARK.title.src}
        alt=""
        width={1000}
        height={Math.round(1000 / WORDMARK.title.aspect)}
        className="block h-auto w-full origin-center"
      />
      <div ref={sub} style={{ width: `${WORDMARK.subWidth * 100}%`, margin: `${WORDMARK.subGap * 100}% auto 0` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={WORDMARK.sub.src}
          alt=""
          width={1000}
          height={Math.round(1000 / WORDMARK.sub.aspect)}
          className="block h-auto w-full"
        />
      </div>
    </div>
  );
}
