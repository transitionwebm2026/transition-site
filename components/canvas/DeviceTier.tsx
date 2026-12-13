'use client';

import { useRef } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { useStore } from '@/lib/store';

/** Real changes of quality (each a change of pixel ratio, a visible hitch) a visit allows; then it stays as it is. */
const MAX_CHANGES = 3;

/**
 * Runtime tier adjustment by drei's PerformanceMonitor (the initial tier comes from detectTier.ts).
 * Phones and tablets only ever step down: their frame rate swings with heat and battery saver, and stepping back up
 * would only invite the next step down — each one a change of pixel ratio in the middle of the flight.
 * Still too slow at the lowest tier: fewer pixels again (`lean`), once. Post-processing is never removed mid-visit:
 * every shader would recompile on the spot, freezing the scroll.
 * Only real changes are counted. drei counts every incline, even one that changes nothing because the tier is already
 * the highest the GPU was rated for: a laptop running smoothly at its capped tier "flipped" every 2.5 s, and after four
 * of those its fallback dropped it to the lowest tier, ten seconds into the visit.
 */
export default function DeviceTier() {
  const stepTier = useStore((s) => s.stepTier);
  const locked = useStore((s) => s.shotMode);
  const touch = useStore((s) => s.isTouch);
  const changes = useRef(0);
  if (locked) return null;
  const decline = () => {
    if (changes.current >= MAX_CHANGES) return;
    const s = useStore.getState();
    if (s.tier > 1) stepTier(-1);
    else if (!s.lean) useStore.setState({ lean: true });
    else return;
    changes.current++;
  };
  const incline = () => {
    if (changes.current >= MAX_CHANGES) return;
    const before = useStore.getState().tier;
    stepTier(1);
    if (useStore.getState().tier !== before) changes.current++;
  };
  return <PerformanceMonitor onDecline={decline} onIncline={touch ? undefined : incline} />;
}
