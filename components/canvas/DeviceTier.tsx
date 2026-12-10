'use client';

import { PerformanceMonitor } from '@react-three/drei';
import { useStore } from '@/lib/store';

/**
 * Runtime tier adjustment by drei's PerformanceMonitor (the initial tier comes from detectTier.ts).
 * Phones and tablets only ever step down: their frame rate swings with heat and battery saver, and stepping back up
 * would only invite the next step down — each one a change of pixel ratio in the middle of the flight.
 * Still too slow at the lowest tier: fewer pixels again (`lean`), once. Post-processing is never removed mid-visit:
 * every shader would recompile on the spot, freezing the scroll.
 */
export default function DeviceTier() {
  const stepTier = useStore((s) => s.stepTier);
  const locked = useStore((s) => s.shotMode);
  const touch = useStore((s) => s.isTouch);
  if (locked) return null;
  const decline = () => {
    const s = useStore.getState();
    if (s.tier > 1) stepTier(-1);
    else if (!s.lean) useStore.setState({ lean: true });
  };
  return (
    <PerformanceMonitor
      flipflops={3}
      onDecline={decline}
      onIncline={touch ? undefined : () => stepTier(1)}
      onFallback={() => useStore.getState().setTier(1)}
    />
  );
}
