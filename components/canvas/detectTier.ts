import { useStore, type Tier } from '@/lib/store';

const clampTier = (n: number) => Math.max(1, Math.min(3, Math.round(n))) as Tier;

let started = false;

/**
 * Initial tier from detect-gpu (benchmarks self-hosted in /public/gpu-benchmarks). Started as soon as the page knows
 * WebGL works — during the entrance, long before the scene mounts — so the scene never waits for it. Runs once.
 * `?tier=1|2|3` overrides detection (screenshots, QA).
 */
export function detectTier() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const override = new URLSearchParams(window.location.search).get('tier');
  if (override) {
    const t = clampTier(Number(override));
    useStore.setState({ detectedTier: t, gpu: `override (tier ${t})` });
    useStore.getState().setTier(t);
    useStore.setState({ tierReady: true });
    return;
  }
  const finish = (t: Tier, gpu?: string) => {
    window.clearTimeout(cap);
    if (useStore.getState().tierReady && gpu === undefined) return;
    t = Math.min(t, useStore.getState().tierCap) as Tier;
    useStore.setState({ detectedTier: t, ...(gpu ? { gpu } : {}), tierReady: true });
    useStore.getState().setTier(t);
  };
  // Never hold the scene back for long: build at the default tier if detection is slow.
  const cap = window.setTimeout(() => {
    const c = useStore.getState().tierCap;
    if (c < useStore.getState().tier) useStore.getState().setTier(c);
    useStore.setState({ tierReady: true });
  }, 1500);
  import('detect-gpu')
    .then(({ getGPUTier }) => getGPUTier({ benchmarksURL: '/gpu-benchmarks' }))
    .then((r) => {
      let t = clampTier(r.tier);
      // Phones and tablets cap at mid tier (UA detection can miss them; a coarse pointer cannot).
      const touch = window.matchMedia('(pointer: coarse)').matches;
      if (r.isMobile || touch) t = Math.min(t, 2) as Tier;
      // Integrated Intel graphics can rate high in the benchmark but share memory and power with the CPU: start
      // at mid tier, so the runtime monitor never has to step down mid-visit (each step rebuilds parts of the
      // scene — a visible hitch).
      if (/intel/i.test(r.gpu ?? '')) t = Math.min(t, 2) as Tier;
      finish(t, r.gpu ?? r.type);
    })
    .catch(() => finish(Math.min(2, useStore.getState().tierCap) as Tier, 'unknown'));
}

/** After a crash the scene is rebuilt lighter: detection already ran, so just release the gate at the capped tier. */
export function resetTierAfterCrash() {
  useStore.getState().setTier(1);
  useStore.setState({ tierReady: true });
}
