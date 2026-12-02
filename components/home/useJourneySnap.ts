'use client';

import { useEffect } from 'react';
import { scrollToProgress } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { RING } from '@/lib/timeline';

/** Scrolling may not come to rest inside the flash: settle forward into the ring, or back to the open iris. */
const NO_REST: readonly [number, number] = [0.503, RING.start];
const NO_REST_BACK = 0.49;
const IDLE_MS = 170;

/**
 * When scrolling stops inside the flash, finish the transition (into the ring at the end of the page, or back to
 * the open iris). The ring itself turns on its own (useRingCarousel), not with the scroll. Works with Lenis because
 * Lenis drives the native scroll position (scroll events fire either way).
 */
export function useJourneySnap() {
  useEffect(() => {
    let timer = 0;
    let touching = false;
    let last = useStore.getState().progress;
    let dir = 1;

    const settle = () => {
      const s = useStore.getState();
      if (touching || s.mode !== 'journey') return;
      const p = s.progress;
      let target: number | null = null;
      if (p > NO_REST[0] && p < NO_REST[1] - 0.0015) target = dir < 0 ? NO_REST_BACK : RING.start;
      if (target === null || Math.abs(target - p) < 0.0015) return;
      scrollToProgress(target, { duration: Math.min(1.4, 0.55 + Math.abs(target - p) * 10) });
    };

    const onScroll = () => {
      const p = useStore.getState().progress;
      if (p !== last) dir = p > last ? 1 : -1;
      last = p;
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, IDLE_MS);
    };
    const onTouchStart = () => (touching = true);
    const onTouchEnd = () => {
      touching = false;
      onScroll();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);
}
