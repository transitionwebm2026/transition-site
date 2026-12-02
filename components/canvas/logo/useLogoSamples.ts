import { suspend } from 'suspend-react';
import { ASSEMBLY } from '@/lib/logo';
import { sampleLogo, type LogoSamples } from '@/lib/logoSampler';

/** Suspends until the mark has been sampled. Cached: the particles and the meteors share one result. */
export function useLogoSamples(): LogoSamples {
  return suspend(() => sampleLogo(ASSEMBLY.particles.max), ['logo-samples', ASSEMBLY.particles.max]);
}
