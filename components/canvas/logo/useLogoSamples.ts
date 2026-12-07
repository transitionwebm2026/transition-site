import { suspend } from 'suspend-react';
import { ASSEMBLY } from '@/lib/logo';
import { sampleLogo, type LogoSamples } from '@/lib/logoSampler';
import { prepare } from '../utils/prepared';

const keys = ['logo-samples', ASSEMBLY.particles.max];
const sample = () => sampleLogo(ASSEMBLY.particles.max);

/** Suspends until the mark has been sampled. Cached: the particles and the meteors share one result. */
export function useLogoSamples(): LogoSamples {
  return suspend(sample, keys) as LogoSamples;
}

/** Samples the mark ahead of the particles mounting (see utils/prepared.ts). */
export const prepareLogoSamples = () => prepare(sample, keys);
