/**
 * Heavy one-off builds must survive Suspense retries. While any component in the scene's Suspense boundary
 * suspends (a JSON, an image, fonts), React discards the memos of everything not yet committed and re-runs them on
 * the retry — so a 200 ms build could run several times during load. Results are cached by key instead.
 * Call `releaseBuild` where the result is disposed.
 */
import { runSliced } from './slice';

const cache = new Map<string, unknown>();

export function cachedBuild<T>(key: string, build: () => T): T {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key) as T;
}

/** The same cache, filled a piece at a time (loading), `budget` ms at most per task. */
export async function prebuild<T>(key: string, steps: () => Generator<unknown, T>, budget?: number): Promise<void> {
  if (cache.has(key)) return;
  const result = await runSliced(steps(), budget);
  if (!cache.has(key)) cache.set(key, result);
}

/** The same cache, filled with a result built elsewhere (a worker). */
export function store<T>(key: string, value: T) {
  if (!cache.has(key)) cache.set(key, value);
}

export function releaseBuild(key: string) {
  cache.delete(key);
}

/** A new renderer (scene retry after a crash): nothing built for the old one may be reused. */
export function clearBuilds() {
  cache.clear();
}
