'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { useStore } from '@/lib/store';
import { scrollToProgress } from '@/lib/scroll';
import { JOURNEY_END, ringPosition } from '@/lib/timeline';
import { explosionOrigins } from '@/components/canvas/space/explosionOrigins';

/** Reads environment flags once (URL params, media queries) and installs the test hook. */
export default function AppBoot() {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const debug = q.has('debug');
    const shotMode = q.has('shot');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = window.matchMedia('(pointer: coarse)');

    const off = new Set((q.get('off') ?? '').split(',').filter(Boolean));
    useStore.setState({ debug, shotMode, reducedMotion: reduced.matches, isTouch: coarse.matches, off });
    const onReduced = () => useStore.setState({ reducedMotion: reduced.matches });
    reduced.addEventListener('change', onReduced);

    if (debug || shotMode) {
      // QA: `?slowmo=8` plays every GSAP animation (preloader iris, hero reveal…) 8× slower, to inspect it frame by frame.
      const slowmo = Number(q.get('slowmo'));
      if (slowmo > 0) gsap.globalTimeline.timeScale(1 / slowmo);
      window.__transition = {
        ready: () => useStore.getState().started,
        scrollToProgress: (target, immediate = true) => {
          // The page ends at the ring; QA tools still pass the old ring positions (0.55…1) for each hologram.
          const p = Math.min(target, JOURNEY_END);
          if (target > JOURNEY_END + 1e-4) useStore.getState().ringTo(Math.round(ringPosition(target)));
          scrollToProgress(p, { immediate });
          if (immediate) {
            // Write progress synchronously so the camera snap uses the new value, not the previous frame's.
            useStore.getState().setProgress(p);
            useStore.setState((s) => ({ snapId: s.snapId + 1 }));
          }
        },
        ring: (i) => useStore.getState().ringTo(i),
        explode: (E) => {
          explosionOrigins.hold = E;
        },
        state: () => {
          const s = useStore.getState();
          const { progress, phase, ringIndex, ringTurn, tier, detectedTier, gpu, dpr, perf, mode, serviceIndex } = s;
          // Load flags too, for the load-timing scripts.
          const { webgl, mounting, started, entered, tierReady, sceneLive, assetsLoaded, stage } = s;
          return {
            ...{ progress, phase, ringIndex, ringTurn, tier, detectedTier, gpu, dpr, perf, mode, serviceIndex },
            ...{ webgl, mounting, started, entered, tierReady, sceneLive, assetsLoaded, stage },
          };
        },
      };
    }
    return () => reduced.removeEventListener('change', onReduced);
  }, []);

  return null;
}
