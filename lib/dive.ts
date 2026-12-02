/**
 * Scene 3 (dive) visuals as data. Timing lives in DIVE (lib/timeline.ts).
 */
import type { Tier } from './store';
import { APERTURE, RING, type Vec3 } from './timeline';

/** The warp tunnel runs from the aperture to just past the ring eye. */
export const TUNNEL = {
  from: [APERTURE[0], APERTURE[1], 2] as Vec3,
  to: [RING.center[0], RING.center[1] + RING.eyeHeight, RING.center[2] - 6] as Vec3,
};

export const WARP = {
  count: { 0: 140, 1: 180, 2: 300, 3: 420 } as Record<Tier, number>,
  max: 420,
  /** Streaks sit on a cylinder around the camera path. */
  radius: [1.6, 7.5] as const,
  /** Streak length grows with warp intensity. */
  length: [0.6, 13] as const,
  width: [0.012, 0.04] as const,
  /** Streaks also flow toward the camera over time while the warp is on (keeps moving if scrolling pauses). */
  flowSpeed: 0.05,
  colors: ['#FFE9C7', '#FFB45C', '#FF7A45', '#C9849A', '#F4ECE1'] as const,
  colorWeights: [0.3, 0.3, 0.15, 0.1, 0.15] as const,
  brightness: [0.9, 2.6] as const,
};

export const FLASH = {
  color: '#FFCF94',
  /** Peak HDR intensity at the centre (bloom + AgX turn it into warm light). */
  intensity: 1.4,
  /** Noise on the expanding edge — the dissolve. */
  edgeNoise: 0.12,
};
