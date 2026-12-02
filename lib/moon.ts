/**
 * Scene 4 setting: the hologram ring stands on the Moon. A cratered, curved lunar surface under a low, harsh,
 * near-Sun light; black sky; the Earth as a crescent. All procedural — no texture downloads.
 * Directions are world space; the ring camera looks down −z at the front hologram.
 */
import type { Tier } from './store';
import type { Vec3 } from './timeline';

/** Direction from angles in degrees: azimuth (negative = left of the ring view, which looks down −z), elevation. */
export function skyDir(azimuth: number, elevation: number): Vec3 {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
}

/**
 * Low sun in the upper-left of the desktop frame (off the left edge on portrait screens): it rakes across the
 * ground toward the camera, so crater rims catch the light and the slopes facing us fall into deep shadow.
 */
export const SUN = {
  dir: skyDir(-26, 11),
  /** Near the Sun: very intense, white with a little warmth. */
  color: '#FFF4E6',
  intensity: 2.0,
  /** Sky: disc size (cos of the angular radius, ~2.5× the real Sun), glow strength, short glare streak. */
  disc: 0.99993,
  glow: 1,
  streak: 0.6,
} as const;

export const TERRAIN = {
  size: 230,
  segments: { 0: 96, 1: 96, 2: 160, 3: 240 } as Record<Tier, number>,
  /** Planet curvature: the surface drops by d²/2R, so the horizon reads as the curved limb of the Moon. */
  radius: 420,
  /** Flat clearing for the ring (holograms stand on level ground), blended out to the cratered plain. */
  clearing: [9.5, 17] as const,
  craters: { count: 70, radius: [1.5, 16] as const, depth: 0.32 },
  undulation: { amp: 0.9, scale: 0.035 },
  /** Regolith albedo (neutral grey) and its variation (darker "mare" patches). */
  albedo: '#86847f',
  mare: 0.35,
  /** Faint bluish earthshine in the shadows. */
  ambient: '#161c28',
  /**
   * Small-crater detail map (normal map, tiled at two scales: A = fine grain near the camera, B = small craters).
   * Built on the CPU at load, so phones get a 256 px map (4× less work, same look).
   */
  detail: {
    size: { 0: 256, 1: 256, 2: 256, 3: 512 } as Record<Tier, number>,
    craters: 260,
    scaleA: 0.21,
    scaleB: 0.06,
    strength: 0.8,
    weightA: 0.35,
    weightB: 0.65,
  },
} as const;

/**
 * Earth hanging in the black sky, lit by the same sun → a crescent. It is placed by where it should sit on screen
 * in the ring shot (NDC, per orientation), so it is in frame on both desktop and phones.
 */
export const EARTH = {
  screen: { landscape: [0.6, 0.64], portrait: [0.36, 0.64] } as Record<'landscape' | 'portrait', readonly [number, number]>,
  distance: 420,
  radius: 28,
  /**
   * Its light is nudged toward the viewer (0 = true sun direction): a slightly fuller crescent than the real
   * geometry gives, closer to the classic Earthrise look.
   */
  phaseNudge: 0.25,
  texture: { width: 1024, height: 512 },
  atmosphere: '#7fb4ff',
} as const;

/** The hologram emitters light the ground under them (warm pools). */
export const DISC_LIGHT = { color: '#FFB45C', radius: 2.4, intensity: 0.5 } as const;
