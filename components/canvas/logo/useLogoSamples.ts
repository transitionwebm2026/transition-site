import { suspend } from 'suspend-react';
import { ASSEMBLY } from '@/lib/logo';
import { sampleLogo, type LogoSamples } from '@/lib/logoSampler';
import { useStore } from '@/lib/store';
import { prepare } from '../utils/prepared';
import { slicer } from '../utils/slice';
import { drawTier, type DrawTier } from '../utils/useBuildTier';

/** As many samples as the tier draws: the first n of a bigger sample would be the same points. */
const countFor = (tier: DrawTier) => ASSEMBLY.particles.count[tier];
const keysFor = (count: number) => ['logo-samples', count];
/** A piece at a time: it may run while the entrance is still opening. */
const sample = (count: number) => () => sampleLogo(count, undefined, slicer(SAMPLE_BUDGET));
const SAMPLE_BUDGET = 6;

/** Suspends until the mark has been sampled for `tier` (prepared ahead, so normally it does not). */
export function useLogoSamples(tier: DrawTier): LogoSamples {
  const count = countFor(tier);
  return suspend(sample(count), keysFor(count)) as LogoSamples;
}

/** Samples the mark ahead of the particles mounting (see utils/prepared.ts), for the tier of the moment. */
export const prepareLogoSamples = () => {
  const count = countFor(drawTier(useStore.getState().tier));
  return prepare(sample(count), keysFor(count));
};
