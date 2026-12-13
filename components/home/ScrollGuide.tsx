'use client';

import { useEffect, useState } from 'react';
import { scrollToProgress } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { PHASES, RING } from '@/lib/timeline';
import { useLocale } from '@/lib/useLocale';

/** The hero has its own "Scroll down" cue; this one takes over once that has faded. */
const FROM = 0.035;
const IN_RING = RING.start - 0.004;
/** A visitor who stops for this long gets the hint back. */
const IDLE_MS = 1800;
/** In the ring: the hint shows on arrival for this long, then again after this much quiet. */
const RING_ARRIVAL_MS = 6000;
const RING_IDLE_MS = 9000;

type Mode = 'none' | 'journey' | 'ring';

/** Where "keep going" takes a visitor: a step forward, never past the next chapter. */
function nextStop(p: number) {
  const next = PHASES.find((ph) => ph.start > p + 0.005);
  return Math.min(next ? next.start : RING.start, p + 0.12);
}

const Mouse = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <rect x="6.5" y="3" width="11" height="18" rx="5.5" />
    <path className="guide-wheel" d="M12 7v3" />
  </svg>
);

const Finger = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="guide-swipe size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v3.5a6 6 0 0 1-6 6h-.5a6 6 0 0 1-4.7-2.3L5 15.5a1.5 1.5 0 0 1 2.3-1.9L9 15.5" />
  </svg>
);

/** The bouncing amber arrow; `up` turns it (the wrapper turns, the arrow itself bounces). */
const Arrow = ({ up = false, size = 'size-4' }: { up?: boolean; size?: string }) => (
  <span aria-hidden="true" className={up ? 'rotate-180' : ''}>
    <svg viewBox="0 0 24 24" className={`scroll-arrow ${size} text-amber`}>
      <path d="M12 4v15M6 13.5l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

/**
 * Tells the visitor what to do next, at every point of the journey:
 * - on the way (space → logo → dive): "Keep scrolling", whenever they stop for a moment; it is also a button;
 * - in the services ring, where the page no longer scrolls: how to turn it, how to open a service, and the way
 *   back to the start (scrolling up only turns the ring back).
 */
export default function ScrollGuide() {
  const { t } = useLocale();
  const touch = useStore((s) => s.isTouch);
  const started = useStore((s) => s.started);
  const [mode, setMode] = useState<Mode>('none');
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let lastMove = performance.now();
    let arrivedAt = 0;
    let last = useStore.getState();
    const modeOf = (s: typeof last): Mode =>
      s.mode !== 'journey' || !s.started ? 'none' : s.progress >= IN_RING ? 'ring' : s.progress > FROM ? 'journey' : 'none';

    const unsub = useStore.subscribe((s) => {
      if (s.progress !== last.progress || s.ringTurn !== last.ringTurn) {
        lastMove = performance.now();
        setIdle(false);
      }
      const m = modeOf(s);
      if (m !== modeOf(last) && m === 'ring') arrivedAt = performance.now();
      last = s;
      setMode((prev) => (prev === m ? prev : m));
    });
    setMode(modeOf(last));
    const markActive = () => {
      lastMove = performance.now();
      setIdle(false);
    };
    window.addEventListener('wheel', markActive, { passive: true });
    window.addEventListener('touchstart', markActive, { passive: true });
    window.addEventListener('keydown', markActive);

    const timer = window.setInterval(() => {
      const now = performance.now();
      const m = modeOf(useStore.getState());
      if (m === 'ring') setIdle(now - arrivedAt < RING_ARRIVAL_MS || now - lastMove > RING_IDLE_MS);
      else setIdle(now - lastMove > IDLE_MS);
    }, 400);

    return () => {
      unsub();
      window.clearInterval(timer);
      window.removeEventListener('wheel', markActive);
      window.removeEventListener('touchstart', markActive);
      window.removeEventListener('keydown', markActive);
    };
  }, []);

  const showJourney = started && mode === 'journey' && idle;
  const inRing = started && mode === 'ring';

  return (
    <>
      {/* On the way: keep scrolling. */}
      <button
        type="button"
        onClick={() => scrollToProgress(nextStop(useStore.getState().progress))}
        tabIndex={showJourney ? 0 : -1}
        aria-hidden={!showJourney}
        className={`fixed bottom-[clamp(1.25rem,5vh,3rem)] max-md:bottom-[calc(clamp(1.25rem,5vh,3rem)+3.5rem)] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5 transition duration-500 ${
          showJourney ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
        }`}
      >
        <span className="guide-pill">
          {touch ? <Finger /> : <Mouse />}
          <span>{touch ? t.swipeUp : t.keepScrolling}</span>
          {/* A finger swipes up: the arrow points up, beside the words. */}
          {touch && <Arrow up />}
        </span>
        {/* The wheel scrolls down: the arrow points down, under the pill (like every "scroll down" on the site). */}
        {!touch && <Arrow size="size-5" />}
      </button>

      {/* In the ring: how it works, and the way out. */}
      <div
        className={`fixed inset-x-0 top-[clamp(4.5rem,11vh,6.5rem)] z-30 flex justify-center px-4 transition duration-700 ${
          inRing ? 'opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
        aria-hidden={!inRing}
        inert={!inRing}
      >
        <div className="flex flex-col items-center gap-2">
          <p className={`guide-pill guide-pill--hint transition-opacity duration-700 ${idle ? 'opacity-100' : 'opacity-0'}`} role="status">
            {touch ? <Finger /> : <Mouse />}
            <span>{touch ? t.ringHintTouch : t.ringHintWheel}</span>
            <span aria-hidden="true" className="text-muted max-md:hidden">·</span>
            <span className="text-amber">{touch ? t.ringHintOpenTouch : t.ringHintOpen}</span>
          </p>
          {/* Small screens only (wide ones get the labelled button bottom right). A wrapper, because .guide-pill sets
              its own display. */}
          <div className="md:hidden">
          <button
            type="button"
            onClick={() => scrollToProgress(0, { duration: 1.4 + useStore.getState().progress * 3.5 })}
            className="guide-pill guide-pill--quiet"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
              <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{t.backToStart}</span>
          </button>
          </div>
        </div>
      </div>
    </>
  );
}
