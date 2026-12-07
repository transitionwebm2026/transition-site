import { useRef } from 'react';
import { useStore, type Tier } from '@/lib/store';

export type DrawTier = Exclude<Tier, 0>;

/** 0 (no WebGL) never reaches the scene; read it as the lowest tier that draws. */
export const drawTier = (tier: Tier) => (tier === 0 ? 1 : tier) as DrawTier;

/**
 * The tier a part builds for: the highest seen so far. When the runtime monitor steps the tier down, the part only
 * draws less of what it built: rebuilding it mid-visit would freeze a frame for a third of a second on a phone,
 * which is exactly when the device was already struggling. Rebuilt only if the tier goes up (late GPU detection).
 */
export function useBuildTier() {
  const tier = useStore((s) => s.tier);
  const built = useRef(drawTier(tier));
  if (drawTier(tier) > built.current) built.current = drawTier(tier);
  return { tier: drawTier(tier), built: built.current };
}
