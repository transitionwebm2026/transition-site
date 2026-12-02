/**
 * Load-time profiling: `timed` records a performance measure around a synchronous step (CPU builds, GPU bakes).
 * scripts/vitals.mjs prints them. With `?profile`, bakes also force a GPU sync so their measure includes the
 * shader compile and the GPU work (never in normal visits: the sync would stall the pipeline).
 */
export const profiling = typeof location !== 'undefined' && new URLSearchParams(location.search).has('profile');

export function timed<T>(name: string, fn: () => T): T {
  if (typeof performance === 'undefined') return fn();
  const start = performance.now();
  const result = fn();
  performance.measure(name, { start, end: performance.now() });
  return result;
}
