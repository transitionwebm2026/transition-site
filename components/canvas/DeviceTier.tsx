'use client';

import { useEffect } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { getGPUTier } from 'detect-gpu';
import { useStore, type Tier } from '@/lib/store';

const clampTier = (n: number) => Math.max(1, Math.min(3, Math.round(n))) as Tier;

/**
 * Initial tier from detect-gpu (benchmarks self-hosted in /public/gpu-benchmarks), then adjusted at runtime
 * by drei's PerformanceMonitor. `?tier=1|2|3` overrides detection and disables runtime changes (screenshots, QA).
 */
export default function DeviceTier() {
  const stepTier = useStore((s) => s.stepTier);
  const locked = useStore((s) => s.shotMode);

  useEffect(() => {
    const override = new URLSearchParams(window.location.search).get('tier');
    if (override) {
      const t = clampTier(Number(override));
      useStore.setState({ detectedTier: t, gpu: `override (tier ${t})` });
      useStore.getState().setTier(t);
      useStore.setState({ tierReady: true });
      return;
    }
    let cancelled = false;
    // Never hold the scene back for long: build at the default tier if detection is slow.
    const cap = window.setTimeout(() => {
      const c = useStore.getState().tierCap;
      if (c < useStore.getState().tier) useStore.getState().setTier(c);
      useStore.setState({ tierReady: true });
    }, 1500);
    getGPUTier({ benchmarksURL: '/gpu-benchmarks' })
      .then((r) => {
        if (cancelled) return;
        let t = clampTier(r.tier);
        // Phones and tablets cap at mid tier (UA detection can miss them; a coarse pointer cannot).
        const touch = window.matchMedia('(pointer: coarse)').matches;
        if (r.isMobile || touch) t = Math.min(t, 2) as Tier;
        // Integrated Intel graphics can rate high in the benchmark but share memory and power with the CPU: start
        // at mid tier, so the runtime monitor never has to step down mid-visit (each step rebuilds parts of the
        // scene — a visible hitch).
        if (/intel/i.test(r.gpu ?? '')) t = Math.min(t, 2) as Tier;
        t = Math.min(t, useStore.getState().tierCap) as Tier;
        useStore.setState({ detectedTier: t, gpu: r.gpu ?? r.type });
        useStore.getState().setTier(t);
        useStore.setState({ tierReady: true });
      })
      .catch(() => {
        /* keep the default mid tier, unless a crash already capped it */
        const cap = useStore.getState().tierCap;
        useStore.setState({ detectedTier: Math.min(2, cap) as Tier, tierReady: true });
        useStore.getState().setTier(Math.min(2, cap) as Tier);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(cap);
    };
  }, []);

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
