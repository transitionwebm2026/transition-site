'use client';

import { useEffect } from 'react';
import { useStore } from '@/lib/store';
import { RING } from '@/lib/timeline';

/** Accumulated wheel distance (px) per step. */
const WHEEL_STEP = 50;
/**
 * One scroll gesture = one step. After a step the wheel is locked until it has been silent this long: trackpads and
 * smooth-scroll mice keep firing inertia events for a second or more, which used to turn the ring again and again.
 */
const WHEEL_QUIET_MS = 160;
/** Safety: never stay locked longer than this, even if the events never stop. */
const WHEEL_MAX_LOCK_MS = 1600;
/** After arriving in the ring, the scroll that brought the visitor here is left to die out. */
const ARRIVE_GRACE_MS = 700;
/** Finger travel (px) that makes a step. One touch = at most one step. */
const SWIPE_STEP = 45;

const NEXT_KEYS = ['ArrowDown', 'ArrowRight', 'PageDown', ' '];
const PREV_KEYS = ['ArrowUp', 'ArrowLeft', 'PageUp'];

/**
 * The services carousel (client: in the services, scrolling turns the ring while the scrollbar stays put, so the
 * visitor can keep turning). The page ends at the ring; once there, the wheel, a swipe (up/left = next) and the
 * arrow keys turn it — endlessly, both ways — and the page does not move. Leaving: the back-to-top button, the logo.
 * Listeners run in the capture phase so Lenis never sees the wheel while the ring has it.
 */
export function useRingCarousel() {
  useEffect(() => {
    const inRing = () => {
      const s = useStore.getState();
      return s.mode === 'journey' && s.started && s.progress >= RING.start - 0.003;
    };

    let was = inRing();
    let arrivedAt = was ? 0 : Infinity;
    let lockedAt = 0; // 0 = free
    let lastWheelEvent = 0;
    let wheelAcc = 0;
    const unsub = useStore.subscribe(() => {
      const now = inRing();
      if (now && !was) {
        arrivedAt = performance.now();
        wheelAcc = 0;
      }
      was = now;
    });

    const onWheel = (e: WheelEvent) => {
      if (!inRing() || e.ctrlKey) return; // ctrl+wheel = browser zoom
      e.preventDefault();
      e.stopPropagation();
      const t = performance.now();
      if (t - arrivedAt < ARRIVE_GRACE_MS) return;
      if (lockedAt && (t - lastWheelEvent > WHEEL_QUIET_MS || t - lockedAt > WHEEL_MAX_LOCK_MS)) {
        lockedAt = 0;
        wheelAcc = 0;
      }
      lastWheelEvent = t;
      if (lockedAt) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
      if (Math.sign(d) !== Math.sign(wheelAcc)) wheelAcc = 0;
      wheelAcc += d;
      if (Math.abs(wheelAcc) >= WHEEL_STEP) {
        useStore.getState().turnRing(wheelAcc > 0 ? 1 : -1);
        lockedAt = t;
        wheelAcc = 0;
      }
    };

    let touching = false;
    let tx = 0;
    let ty = 0;
    let swipeAcc = 0;
    let swiped = false;
    const onTouchStart = (e: TouchEvent) => {
      touching = inRing() && e.touches.length === 1;
      if (!touching) return;
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
      swipeAcc = 0;
      swiped = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touching || !inRing()) return;
      e.preventDefault(); // the page stays put
      const t = e.touches[0];
      const dx = tx - t.clientX;
      const dy = ty - t.clientY;
      tx = t.clientX;
      ty = t.clientY;
      const d = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
      if (Math.sign(d) !== Math.sign(swipeAcc)) swipeAcc = 0;
      swipeAcc += d;
      if (!swiped && Math.abs(swipeAcc) >= SWIPE_STEP) {
        useStore.getState().turnRing(swipeAcc > 0 ? 1 : -1);
        swiped = true;
        swipeAcc = 0;
      }
    };
    const onTouchEnd = () => (touching = false);

    const onKey = (e: KeyboardEvent) => {
      if (!inRing() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const next = NEXT_KEYS.includes(e.key);
      if (!next && !PREV_KEYS.includes(e.key)) return;
      // Space on a focused control activates it.
      if (e.key === ' ' && el?.closest?.('button, a')) return;
      e.preventDefault();
      e.stopPropagation();
      useStore.getState().turnRing(next ? 1 : -1);
    };

    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    window.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
    window.addEventListener('touchend', onTouchEnd, { capture: true, passive: true });
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      unsub();
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart, { capture: true });
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('touchend', onTouchEnd, { capture: true });
      window.removeEventListener('keydown', onKey, { capture: true });
    };
  }, []);
}
