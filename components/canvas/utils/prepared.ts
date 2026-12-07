import { preload } from 'suspend-react';

const jobs = new Map<string, Promise<void>>();

/**
 * Starts `fn` once for `keys` and puts its promise in suspend-react's cache, so the component's own
 * `suspend(fn, keys)` finds the result and renders at once instead of suspending. That matters: React 19 holds a
 * resolved Suspense boundary back for ~300 ms before it shows, so each part of the scene that suspended at load cost
 * that much however quick its work was. The returned promise settles once the result is in the cache (a failure is
 * stored there too, and thrown when the part renders, into the scene's error boundary).
 */
export function prepare(fn: () => Promise<unknown>, keys: unknown[]): Promise<void> {
  const id = JSON.stringify(keys);
  let job = jobs.get(id);
  if (!job) {
    const result = fn();
    // suspend-react attaches its handler first, so it has stored the result before `job` settles.
    preload(result, keys);
    job = result.then(
      () => undefined,
      () => undefined,
    );
    jobs.set(id, job);
  }
  return job;
}
