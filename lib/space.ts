/**
 * Scene 1 (space) as data: light direction, nebula composition, layer counts per tier, meteor flow.
 * Tune here, not in components.
 */
import type { Tier } from './store';
import type { Vec3 } from './timeline';

/** Direction to the distant warm sun (upper right, slightly behind the logo; just off-frame). */
export const SUN_DIR: Vec3 = [0.72, 0.5, -0.48];

/**
 * The galactic band (our Milky Way) and its nebulae. With the camera looking down −z this band runs from the upper
 * left to the lower right, passing just above centre — away from the hero text in the lower left.
 * `offset` shifts it along the normal, `width` is its half-thickness (in dot-product units).
 */
export const NEBULA_BAND = { normal: [0.51, 0.86, 0] as Vec3, offset: 0.12, width: 0.12 } as const;

export const SKY = {
  radius: 400,
  octaves: { 0: 3, 1: 3, 2: 4, 3: 5 } as Record<Tier, number>,
  /** Cube face size of the one-off bake. */
  /** 384 is the floor: below it the dust lanes turn into visible blocks. */
  bakeSize: { 0: 384, 1: 384, 2: 512, 3: 768 } as Record<Tier, number>,
  /** Frequency of the fine star-cloud grain, matched to the bake resolution (finer grain would alias). */
  grain: { 0: 65, 1: 65, 2: 90, 3: 135 } as Record<Tier, number>,
  /** Unresolved starlight of the band (warm white) and the cool haze of young hot stars around the nebulae. */
  starlight: '#FFF0DE',
  haze: '#5B6FC2',
} as const;

export const CLOUD_BAKE_SIZE: [number, number] = [512, 288];

export type CloudLayer = {
  position: Vec3;
  size: [number, number];
  colors: [keyof typeof CLOUD_COLORS, keyof typeof CLOUD_COLORS];
  intensity: number;
  seed: number;
  /** Lowest tier that renders this layer. */
  minTier: Tier;
};

export const CLOUD_COLORS = { indigo: '#1B1642', rose: '#C9849A', orange: '#FF7A45', amber: '#FFB45C', gold: '#E9C46A' } as const;

/** Layered along the nebula band and toward the sun; nothing behind the hero text (lower left). */
export const CLOUDS: readonly CloudLayer[] = [
  { position: [20, 11, -85], size: [130, 74], colors: ['rose', 'orange'], intensity: 0.08, seed: 1.3, minTier: 2 },
  { position: [-4, 7, -155], size: [200, 84], colors: ['indigo', 'rose'], intensity: 0.07, seed: 4.7, minTier: 2 },
  { position: [32, -5, -52], size: [80, 44], colors: ['orange', 'gold'], intensity: 0.045, seed: 8.1, minTier: 3 },
];

export const STARS = {
  far: { count: { 1: 4000, 2: 9000, 3: 14000 } as Record<Tier, number>, radius: [300, 380] as const, size: [0.8, 2.3] as const },
  /** Extra far stars packed into the galactic band (Gaussian across it, `spread` × band width): the Milky Way. */
  band: { count: { 1: 2000, 2: 5000, 3: 9000 } as Record<Tier, number>, spread: 0.7 },
  mid: { count: { 1: 500, 2: 1000, 3: 1500 } as Record<Tier, number>, radius: [70, 200] as const, size: [1.2, 3.2] as const },
  /** Pixel-size scale for attenuated points: size_px = aSize * scale / depth. */
  scale: 140,
  /** Real stellar colours by temperature, blue-white → red-orange (weighted toward the warm end, like the brand). */
  colors: ['#C8D6FF', '#F4ECE1', '#FFF1DC', '#FFD8AA', '#FFB98C'] as const,
  colorWeights: [0.16, 0.3, 0.26, 0.18, 0.1] as const,
};

/**
 * A few bright stars with diffraction spikes — the cross that telescope photos give the brightest stars.
 * Placement in tan units around the opening view axis (x right, y up). Sizes are on-screen CSS px, tip to tip.
 */
export const BRIGHT_STARS = {
  count: { 0: 10, 1: 10, 2: 18, 3: 26 } as Record<Tier, number>,
  radius: 340,
  spread: [0.85, 0.55] as const,
  size: [22, 60] as const,
  brightness: [0.55, 1.2] as const,
  /** Composed heroes: upper left, upper centre (also in frame on phones), right. */
  heroes: [
    { at: [-0.44, 0.2], size: 150, brightness: 2.2 },
    { at: [0.12, 0.27], size: 120, brightness: 1.8 },
    { at: [0.5, 0.05], size: 95, brightness: 1.5 },
  ],
} as const;

/**
 * Shooting stars: a few independent emitters, each firing on its own period and skipping some cycles so the rhythm
 * never repeats. They share a heading (like a meteor shower from one radiant), ±`headingJitter`.
 * Measured against the frame, so they stay in view on any screen: `area.x` in fractions of the half-width,
 * `area.y`, `travel` and `tail` in fractions of the half-height. Durations in seconds.
 */
export const SHOOTING_STARS = {
  count: { 0: 2, 1: 2, 2: 3, 3: 4 } as Record<Tier, number>,
  radius: 300,
  /** ≈ one shot every 2.3 s on desktop (4 emitters), every 3 s on phones (3). */
  period: [5, 9] as const,
  fireChance: 0.75,
  duration: [0.5, 1.05] as const,
  area: { x: [-0.8, 0.85] as const, y: [-0.15, 0.85] as const },
  /** Travel direction on screen (radians): from the upper right toward the lower left. */
  heading: -2.55,
  headingJitter: 0.45,
  travel: [0.4, 0.95] as const,
  tail: [0.16, 0.38] as const,
  /** Line width in CSS px; a rare brighter "fireball". */
  width: [1.3, 2.4] as const,
  fireball: { chance: 0.15, boost: 2.2 },
} as const;

/**
 * Distant galaxies on the far sphere. `at` in tan units around the opening view axis, `size` = half-size of the quad
 * in world units at `radius`, `rot` on screen, `incl` = disk inclination (0 face-on, ~1.4 edge-on), type 0 spiral /
 * 1 elliptical.
 */
export const GALAXIES = {
  radius: 330,
  list: [
    // Hero spiral, upper right on desktop.
    { at: [0.36, 0.17], size: 24, rot: 0.55, incl: 0.95, type: 0, brightness: 1, minTier: 1 },
    // Smaller spiral that is also in frame on phones.
    { at: [-0.08, 0.25], size: 10, rot: 2.1, incl: 0.45, type: 0, brightness: 0.9, minTier: 1 },
    { at: [-0.56, 0.36], size: 8, rot: 0.25, incl: 1.38, type: 0, brightness: 0.85, minTier: 2 },
    { at: [-0.28, -0.02], size: 4.5, rot: 1.0, incl: 0.7, type: 1, brightness: 0.8, minTier: 2 },
    { at: [0.66, -0.2], size: 6, rot: 2.6, incl: 1.15, type: 0, brightness: 0.75, minTier: 3 },
    { at: [-0.1, 0.46], size: 4, rot: 0, incl: 0.5, type: 1, brightness: 0.7, minTier: 3 },
    { at: [0.52, 0.42], size: 5, rot: 1.7, incl: 0.8, type: 0, brightness: 0.7, minTier: 3 },
  ],
} as const;

export const DUST = {
  count: { 1: 120, 2: 260, 3: 420 } as Record<Tier, number>,
  box: { min: [-30, -16, -14] as Vec3, max: [30, 16, 46] as Vec3 },
  size: [2.5, 7] as const,
  scale: 24,
};

/**
 * Social and craft icons (camera, video, mic…) flying out of the depth toward the camera; on the first scroll they
 * all crumble into dust. Each icon loops along +z (from far behind the logo to just past the camera) on a lane around
 * the view axis.
 */
export const METEORS = {
  /** Instances per tier (FLYING_ICONS in turn, from the first again: 9 icons, most of them three times at tier 2). */
  count: { 1: 14, 2: 24, 3: 32 } as Record<Tier, number>,
  /** Lane distance from the view axis; lanes diverge so icons stream outward past the frame edges as they near. */
  radius: [3, 12] as const,
  diverge: 0.07,
  /**
   * Loop length along z and its centre: icons travel from about −90 to +34 (the camera sits near +36). A shorter
   * run keeps most of them at mid distance, where they read as icons rather than specks at the vanishing point.
   */
  loop: 124,
  zCenter: -28,
  speed: [5, 8] as const,
  size: [1.05, 1.75] as const,
  /** Trails point back into the depth. */
  trail: [4, 9] as const,
  /** Fewer lanes cross the lower-left, where the hero text sits (probability a lane there is kept). */
  heroQuadrantKeep: 0.35,
  /** How much each icon colour is pulled toward the warm palette. */
  warmMix: 0.32,
  /**
   * All icons explode together (client: not one after another) — a hair of stagger only so it isn't mechanical —
   * and how long one explosion takes (e = 0 → 1), in E (the explosion clock below).
   */
  burst: { delay: [0, 0.04] as const, dur: 0.95 },
  /**
   * The explosion plays in real time once the first scroll passes EXPLODE.start (client: a proper explosion, not a
   * slow scrubbed fade): `duration` seconds forward; scrolling back above the trigger reassembles in `back` seconds.
   */
  clock: { duration: 1.7, back: 0.6 },
  /**
   * Each icon crumbles into dust (client: no white, no flash — it breaks up into dust). Its glyph breaks off bit by
   * bit between e = `crumble[0]` and `crumble[1]`; each bit leaves as one of `count` grains that start on the icon's
   * own ink, are thrown out from its heart (up to ~1.4 × `blast` × icon size, fast then dragging) and fade over
   * `life` (in e). Grains keep the icon's colour.
   */
  debris: { count: 300, blast: 3.2, life: 0.55, crumble: [0.02, 0.42] as const },
};
