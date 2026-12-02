import { MathUtils } from 'three';
import { useStore } from '@/lib/store';
import { assembleProgress } from '@/lib/timeline';

/** Damped assembly progress A (0…1). Each consumer owns a tracker; snaps when the store's snapId changes. */
export type AssembleTracker = { value: number; snap: number };

export const createAssembleTracker = (): AssembleTracker => ({ value: 0, snap: -1 });

export function stepAssemble(tracker: AssembleTracker, delta: number): number {
  const s = useStore.getState();
  const target = assembleProgress(s.progress);
  if (tracker.snap !== s.snapId) {
    tracker.snap = s.snapId;
    tracker.value = target;
  } else {
    tracker.value = MathUtils.damp(tracker.value, target, 9, delta);
  }
  return tracker.value;
}
