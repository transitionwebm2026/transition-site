'use client';

import { PerformanceMonitor } from '@react-three/drei';
import { useStore } from '@/lib/store';

/** Runtime tier adjustment by drei's PerformanceMonitor (the initial tier comes from detectTier.ts). */
export default function DeviceTier() {
  const stepTier = useStore((s) => s.stepTier);
  const locked = useStore((s) => s.shotMode);
  if (locked) return null;
  return (
    <PerformanceMonitor
      flipflops={3}
      onDecline={() => stepTier(-1)}
      onIncline={() => stepTier(1)}
      onFallback={() => useStore.getState().setTier(1)}
    />
  );
}
