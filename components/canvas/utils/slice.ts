/** Gives the browser a turn: it paints and answers input before the next piece of work. */
export const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** How long a piece of loading work may hold the main thread before letting go (ms). */
const BUDGET = 12;

/** Call `await rest()` between small steps of a long job: it yields only once the budget (ms) is spent. */
export function slicer(budget = BUDGET) {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < budget) return;
    await nextTask();
    since = performance.now();
  };
}

/** Runs a generator to completion, yielding to the browser between its steps (once `budget` ms are spent). */
export async function runSliced<T>(steps: Generator<unknown, T>, budget?: number): Promise<T> {
  const rest = slicer(budget);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
    await rest();
  }
}

/** Runs a generator to completion at once. */
export function runNow<T>(steps: Generator<unknown, T>): T {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
