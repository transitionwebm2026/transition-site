/**
 * Scene 4 (hologram ring) as data: layout of a hologram, emphasis of the front one, and the service-page shot.
 */
import { RING } from './timeline';

export const STEP = (Math.PI * 2) / RING.count;

/** Local layout of one hologram (y up from the floor; it faces +z, toward the ring centre). */
export const HOLO = {
  discRadius: 0.85,
  beam: { height: 3.9, bottom: 0.32, top: 1.15 },
  symbolY: 2.45,
  symbolScale: 0.95,
  title: { y: 1.12, width: 2.7, height: 0.675 },
  /** Invisible hit area for hover/click. */
  hit: { width: 2.6, height: 3.6, y: 1.9 },
} as const;

/** How the front hologram is emphasised (others dim slightly). */
export const EMPHASIS = {
  scale: [0.86, 1.08] as const,
  intensity: [0.42, 1] as const,
  beam: [0.35, 1] as const,
  hoverBoost: 0.35,
  hoverScan: 1.6,
  /** Base chance of a micro-glitch, and how much hovering adds. */
  glitch: [0.18, 0.7] as const,
};

/**
 * Service page shot, relative to the front hologram's base. Landscape keeps the symbol on the right (content on
 * the left); portrait centres it in the upper half. Blended by aspect ratio.
 */
export const SERVICE_SHOT = {
  landscape: { pos: [-1.05, 2.65, 5.8], look: [-1.5, 2.55, 0], fov: 38 },
  portrait: { pos: [0, 3.1, 7.2], look: [0, 1.75, 0], fov: 46 },
  blend: [0.8, 1.3] as const,
} as const;

/** World position of the front hologram's base (the ring always rotates the active one to −z). */
export const FRONT_BASE: [number, number, number] = [RING.center[0], RING.center[1], RING.center[2] - RING.radius];

/** Signed shortest angle a − b in (−π, π]. */
export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}
