/**
 * Geometry of the Transition mark, measured from /public/brand/mark-1024.webp (1024×614, white on transparent).
 * u runs left → right, v top → bottom (image space). World: the mark is centred at the origin facing +z.
 */
import { LOGO } from './timeline';
import type { Tier } from './store';

/**
 * Assembly tuning (A = assembleProgress, 0…1): the icons crumble into dust that fills the screen; most of it
 * gathers into the mark, then the original logo (3D) materialises over it and replaces it.
 */
export const ASSEMBLY = {
  particles: { count: { 0: 4000, 1: 14000, 2: 30000, 3: 48000 } as Record<Tier, number>, max: 48000 },
  /** Random delays: dust starts gathering almost as soon as it blows out. */
  particleDelay: { min: 0, max: 0.35 },
  particleDur: 0.5,
  particleSize: [0.85, 1.7] as const,
  particleScale: 34,
  /** How far dust blows out of its icon (world units): far enough, from every icon, to fill the screen. */
  burst: { distance: [3, 15] as const, skew: 1.3 },
  /** Share of the dust that never joins the mark: it blows on toward the camera and fills the screen, thinning out as the logo forms. */
  freeDust: 0.6,
  /** How hard airborne grains shake (world units) before they settle on the mark: the noise before the logo. */
  turbulence: 0.75,
  /** Bezier control offsets: a gentle swirl on the way in. */
  curve: { x: 2.5, y: 3, z: [-5, 6] as const },
} as const;

/** The extruded 3D logo (shapes traced from the PNG by scripts/trace-logo.mjs). */
export const LOGO3D = {
  shapes: '/brand/mark-shapes.json',
  depth: 0.32,
  bevel: { thickness: 0.03, size: 0.016, segments: 2 },
  /**
   * Journey progress: grows out of the lens as the dust locks in, then stays the original, solid logo — through
   * the dive too (client: entering the logo must not turn it to dust): its own aperture blades open (DIVE.iris) and
   * the camera flies through.
   */
  reveal: [0.16, 0.235] as const,
  /** The dust fades out under the solid logo over this window (the logo replaces it completely). */
  particlesUnder: [0.19, 0.25] as const,
  /**
   * Iris: indices (in mark-shapes.json) of the eight aperture blades, the aperture ring's inner radius (blades are
   * clipped there, so they slide under the ring as they open), and how far they twist (rad) and slide out (world).
   */
  iris: { blades: [3, 4, 5, 6, 8, 9, 10, 11], clip: 1.3, twist: 0.55, slide: 1.8 },
  /** Turns from formRotY to face the camera over `form`, then sways gently with the pointer. */
  form: [0.1, 0.24] as const,
  formRotY: -0.6,
  sway: { x: 0.07, y: 0.16 },
  /** Light sweep period (seconds). */
  sweepPeriod: 7,
} as const;

export const MARK_IMAGE = { src: '/brand/mark-1024.webp', width: 1024, height: 614 } as const;

/**
 * The wordmark under the formed logo, in the logo's own lettering (traced from the client's artwork by
 * scripts/trace-wordmark.mjs) and laid out like the original lockup (measured from logo-1024.webp):
 * "TRANSITION" spans the mark's full width, centred, `markGap` × that width below it; "ADVERTISING AGENCY" is
 * `subWidth` as wide, centred, `subGap` below. All ratios are of the mark's on-screen width.
 */
export const WORDMARK = {
  title: { src: '/brand/wordmark-title.svg', aspect: 7.3958 },
  sub: { src: '/brand/wordmark-sub.svg', aspect: 8.5198 },
  markGap: 0.0287,
  subWidth: 0.5514,
  subGap: 0.0196,
} as const;

export function uvToWorld(u: number, v: number): [number, number] {
  return [(u - 0.5) * LOGO.width, (0.5 - v) * LOGO.height];
}

export const APERTURE_WORLD = (() => {
  const [x, y] = uvToWorld(LOGO.aperture.u, LOGO.aperture.v);
  return { x, y, r: LOGO.aperture.r * LOGO.width };
})();
