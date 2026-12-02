import type Lenis from 'lenis';
import { useStore } from './store';
import { JOURNEY_END } from './timeline';

/** Module-level handle to the single Lenis instance (created by <SmoothScroll />). */
let lenis: Lenis | null = null;
let track: HTMLElement | null = null;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

export function getLenis() {
  return lenis;
}

/** The tall element that defines the 0–1 journey on the home page. */
export function setTrack(el: HTMLElement | null) {
  track = el;
}

/** Scroll position (px) that corresponds to journey progress p (the track spans 0 … JOURNEY_END). */
export function progressToScroll(p: number): number {
  if (!track) return 0;
  const top = track.getBoundingClientRect().top + window.scrollY;
  const length = track.offsetHeight - window.innerHeight;
  return top + Math.min(Math.max(p / JOURNEY_END, 0), 1) * length;
}

/** Journey progress from the track's own 0…1 scroll progress. */
export const trackToProgress = (t: number) => t * JOURNEY_END;

/** Programmatic scroll along the journey. Always instant with reduced motion (no animated scroll-throughs). */
export function scrollToProgress(p: number, opts: { immediate?: boolean; duration?: number } = {}) {
  const y = progressToScroll(p);
  const immediate = opts.immediate || useStore.getState().reducedMotion;
  if (lenis) {
    // Lenis caches the page's scroll limit and refreshes it lazily. Right after a route change it may still hold
    // the previous page's (a short service page) and clamp this jump — the journey then says "ring" while the
    // page sits near the top, and the next scroll throws the visitor back to the logo. Re-measure first.
    lenis.resize();
    lenis.scrollTo(y, { immediate, duration: opts.duration ?? 1.6, force: true });
  } else window.scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' });
}
