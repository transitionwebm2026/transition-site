/**
 * The whole scroll journey as data: phases, camera shots, visibility windows and the ring.
 * Tune numbers here, never inside components.
 */

export type Vec3 = readonly [number, number, number];
export type PhaseId = 'space' | 'assemble' | 'dive' | 'ring';

/** `label` is visitor-facing (chapter indicator). */
export const PHASES: readonly { id: PhaseId; start: number; end: number; label: string }[] = [
  { id: 'space', start: 0, end: 0.06, label: 'Entering space' },
  { id: 'assemble', start: 0.06, end: 0.4, label: 'Signals align' },
  { id: 'dive', start: 0.4, end: 0.55, label: 'Into the lens' },
  { id: 'ring', start: 0.55, end: 1, label: 'What we do' },
];

export function phaseAt(p: number): PhaseId {
  // The page scroll ends at the ring's start, and can come to rest a hair short of it.
  if (p >= RING.start - 0.004) return 'ring';
  for (const ph of PHASES) if (p < ph.end) return ph.id;
  return 'ring';
}

/** Local 0–1 progress inside a phase. */
export function phaseProgress(p: number, id: PhaseId): number {
  const ph = PHASES.find((x) => x.id === id)!;
  return clamp01((p - ph.start) / (ph.end - ph.start));
}

/* ------------------------------------------------------------------ */
/* Logo (world units). The mark image is 1024x614; it sits at the origin, facing +z. */

const MARK_ASPECT = 1024 / 614;
export const LOGO = {
  width: 10,
  height: 10 / MARK_ASPECT,
  /** Aperture centre in normalised image coords (u right, v down); r = outer ring radius as a fraction of image width. Measured from the PNG. */
  aperture: { u: 0.728, v: 0.339, r: 0.1406 },
} as const;

/**
 * The first scroll makes the icons explode (E = 0 → 1); their sparks fly out and swirl straight into the mark
 * (A = 0 → 1, overlapping the explosion) and the 3D logo grows out of the lens (LOGO3D.reveal).
 * Everything is scrubbed, so scrolling back reverses it.
 */
export const EXPLODE = { start: 0.02, end: 0.09 } as const;
export const ASSEMBLE = { start: 0.035, end: 0.21 } as const;

export function explodeProgress(p: number): number {
  return clamp01((p - EXPLODE.start) / (EXPLODE.end - EXPLODE.start));
}

export function assembleProgress(p: number): number {
  return clamp01((p - ASSEMBLE.start) / (ASSEMBLE.end - ASSEMBLE.start));
}

export const APERTURE: Vec3 = [
  (LOGO.aperture.u - 0.5) * LOGO.width,
  (0.5 - LOGO.aperture.v) * LOGO.height,
  0,
];

/* ------------------------------------------------------------------ */
/* Inner world: the hologram ring. */

export const RING = {
  count: 5,
  start: 0.55,
  end: 1,
  radius: 6.5,
  center: [0, 0, -140] as Vec3,
  eyeHeight: 1.6,
  /** Camera sits behind the centre so the neighbours peek in, dimmed, at the edges of the frame. */
  eyeBack: 5,
} as const;

/**
 * The page scroll ends where the journey arrives in the ring (client: in the services, scrolling turns the ring and
 * the scrollbar stays put — the visitor can keep turning). Progress therefore runs 0 → JOURNEY_END on the page;
 * the ring has its own endless turn count (store.ringTurn, components/home/useRingCarousel.ts).
 */
export const JOURNEY_END = RING.start;

/**
 * Height of the scroll track in viewport heights (scrollable distance = trackVh − 100). VH_PER_JOURNEY is what a
 * progress of 1 takes: lower = less scrolling to get through each scene.
 */
const VH_PER_JOURNEY = 750;
export const TRACK_VH = Math.round(100 + VH_PER_JOURNEY * JOURNEY_END);

/**
 * Legacy mapping of progress past the ring start to a hologram (0…count−1), from when the ring was scrolled.
 * Only QA tools still pass such values (scripts use p = 0.6625 for the second hologram, etc.).
 */
export const RING_SNAPS: readonly number[] = Array.from(
  { length: RING.count },
  (_, i) => RING.start + (i / (RING.count - 1)) * (RING.end - RING.start),
);

export function ringPosition(p: number): number {
  return clamp01((p - RING.start) / (RING.end - RING.start)) * (RING.count - 1);
}

/* ------------------------------------------------------------------ */
/* Camera shots. `fit` = world width that must stay visible at the look target (keeps portrait screens framed). */

export type Shot = { p: number; pos: Vec3; look: Vec3; fov: number; fit: number; parallax: number };

const RC = RING.center;
export const ringEye: Vec3 = [RC[0], RC[1] + RING.eyeHeight, RC[2] + RING.eyeBack];
export const ringLook: Vec3 = [RC[0], RC[1] + RING.eyeHeight - 0.15, RC[2] - RING.radius];
/** Field of view of the ring shot (degrees, vertical). */
export const RING_FOV = 50;

const [AX, AY] = APERTURE;

/**
 * Keyframes are joined by a monotone cubic spline (see sampleShot): motion flows through intermediate keys
 * without stopping, and never overshoots (holds stay holds).
 */
export const SHOTS: readonly Shot[] = [
  { p: 0.0, pos: [0, 0.4, 36], look: [0, 0, 0], fov: 38, fit: 16, parallax: 0.6 },
  { p: 0.1, pos: [0.8, 0.2, 26], look: [0, 0, 0], fov: 38, fit: 15, parallax: 0.5 },
  // Logo formed: framed on the whole lockup (mark + wordmark below it, ≈ y +3 … −5.5), with a slow push-in while
  // it holds.
  { p: 0.24, pos: [0.25, -0.75, 16.6], look: [0, -1.25, 0], fov: 36, fit: 13.4, parallax: 0.3 },
  { p: 0.4, pos: [0.2, -0.7, 15.2], look: [0, -1.2, 0], fov: 36, fit: 13, parallax: 0.25 },
  // Dive: drift toward the aperture, the logo grows past the frame…
  { p: 0.44, pos: [AX * 0.75, AY * 0.7, 8.5], look: [AX, AY, 0], fov: 38, fit: 5, parallax: 0.15 },
  // …the aperture ring frames the shot while the iris opens (fit keeps the whole ring in view)…
  { p: 0.475, pos: [AX, AY, 3.6], look: [AX, AY, 0], fov: 44, fit: 5, parallax: 0.05 },
  // …through the opened iris, the field of view widens into the warp…
  { p: 0.5, pos: [AX, AY, -1.5], look: [AX, AY, -30], fov: 62, fit: 0, parallax: 0 },
  { p: 0.53, pos: [AX * 0.45, 1.3, -72], look: [AX * 0.2, 1.5, -125], fov: 80, fit: 0, parallax: 0 },
  // …and lands at the centre of the hologram ring as the flash fades.
  { p: 0.55, pos: ringEye, look: ringLook, fov: RING_FOV, fit: 0, parallax: 0.15 },
  { p: 1.0, pos: ringEye, look: ringLook, fov: RING_FOV, fit: 0, parallax: 0.15 },
];

/**
 * Dive choreography (journey progress p). Windows are [start, end] ramps; `warp` is a 4-point window.
 */
export const DIVE = {
  /** The logo's aperture blades twist and slide under the ring — fully open before the camera reaches the plane. */
  iris: [0.44, 0.485] as const,
  /** Warm light behind the opening iris (seen through the hole); gone before the camera reaches it. */
  beyond: [0.45, 0.482, 0.49, 0.503] as const,
  /** Warp streak intensity. Fully out before the first ring snap (RING.start), where the visitor comes to rest. */
  warp: [0.486, 0.506, 0.53, 0.546] as const,
  /** Light flash: expands from the centre, then fades to reveal the inner world (also done before RING.start). */
  flashExpand: [0.514, 0.531] as const,
  flashFade: [0.531, 0.547] as const,
};

export function ramp(p: number, w: readonly [number, number]): number {
  return clamp01((p - w[0]) / (w[1] - w[0]));
}

/**
 * prefers-reduced-motion: no camera flights. The camera holds one of these stations (the shot at `shotP`) and
 * crossfades to the next when the journey crosses `until`. The assembly still plays in place (object motion,
 * driven by the visitor's own scroll); the warp and flash are skipped.
 */
export const REDUCED_STATIONS: readonly { until: number; shotP: number }[] = [
  { until: 0.06, shotP: 0 },
  { until: 0.5, shotP: 0.4 },
  { until: Infinity, shotP: 0.55 },
];
export const REDUCED_FADE_MS = 320;

export function reducedStation(p: number): number {
  return REDUCED_STATIONS.findIndex((s) => p < s.until);
}

/** Intro drift after the preloader: the camera starts this much further back and eases in. */
export const INTRO = { duration: 4.5, extraZ: 14 } as const;

/* ------------------------------------------------------------------ */
/* Visibility windows: [fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd]. */

export type Window4 = readonly [number, number, number, number];
export const VISIBILITY = {
  /** Space is gone by the time the flash covers the frame (no point drawing it underneath). */
  space: [-1, 0, 0.5, 0.524],
  /**
   * The icons hide themselves once their explosion (real time, METEORS.clock) has played out; this fade only cuts
   * it short for a visitor who is already far down the journey before it ends.
   */
  meteors: [-1, 0, 0.14, 0.17],
  /** The 3D logo (its own reveal comes from LOGO3D.reveal); gone once the camera has flown through its aperture. */
  logo: [-1, 0, 0.505, 0.53],
  /** HTML wordmark under the formed logo. */
  wordmark: [0.2, 0.235, 0.405, 0.43],
  inner: [0.5, 0.54, 2, 2],
} as const satisfies Record<string, Window4>;

export function windowAlpha(p: number, w: Window4): number {
  const fin = w[1] === w[0] ? (p >= w[1] ? 1 : 0) : clamp01((p - w[0]) / (w[1] - w[0]));
  const fout = w[3] === w[2] ? (p >= w[3] ? 0 : 1) : 1 - clamp01((p - w[2]) / (w[3] - w[2]));
  return Math.min(fin, fout);
}

/* ------------------------------------------------------------------ */

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export type ShotSample = { pos: [number, number, number]; look: [number, number, number]; fov: number; fit: number; parallax: number };

export function createShotSample(): ShotSample {
  return { pos: [0, 0, 0], look: [0, 0, 0], fov: 40, fit: 0, parallax: 0 };
}

/* Monotone cubic (Fritsch–Butland) through the shot keys, per channel: C1-smooth, no overshoot. */

const KNOTS = SHOTS.map((s) => s.p);
/** Channels per shot: pos xyz, look xyz, fov, fit, parallax. */
const VALUES = SHOTS.map((s) => [...s.pos, ...s.look, s.fov, s.fit, s.parallax]);
const CHANNELS = VALUES[0].length;

const TANGENTS: number[][] = (() => {
  const n = KNOTS.length;
  const m = Array.from({ length: n }, () => new Array<number>(CHANNELS).fill(0));
  for (let c = 0; c < CHANNELS; c++) {
    const h: number[] = [];
    const d: number[] = [];
    for (let k = 0; k < n - 1; k++) {
      h.push(KNOTS[k + 1] - KNOTS[k]);
      d.push((VALUES[k + 1][c] - VALUES[k][c]) / h[k]);
    }
    // Ends start/finish at rest; interior tangents use the weighted harmonic mean (zero at extrema).
    for (let k = 1; k < n - 1; k++) {
      const d0 = d[k - 1];
      const d1 = d[k];
      if (d0 * d1 <= 0) continue;
      const w1 = 2 * h[k] + h[k - 1];
      const w2 = h[k] + 2 * h[k - 1];
      m[k][c] = (w1 + w2) / (w1 / d0 + w2 / d1);
    }
  }
  return m;
})();

/** Writes the interpolated shot for progress p into `out` (no allocations, safe to call per frame). */
export function sampleShot(p: number, out: ShotSample): ShotSample {
  const n = KNOTS.length;
  const x = Math.min(Math.max(p, KNOTS[0]), KNOTS[n - 1]);
  let i = 0;
  while (i < n - 2 && x > KNOTS[i + 1]) i++;
  const h = KNOTS[i + 1] - KNOTS[i];
  const t = (x - KNOTS[i]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  const a = VALUES[i];
  const b = VALUES[i + 1];
  const ma = TANGENTS[i];
  const mb = TANGENTS[i + 1];
  const v = (c: number) => h00 * a[c] + h10 * h * ma[c] + h01 * b[c] + h11 * h * mb[c];
  out.pos[0] = v(0);
  out.pos[1] = v(1);
  out.pos[2] = v(2);
  out.look[0] = v(3);
  out.look[1] = v(4);
  out.look[2] = v(5);
  out.fov = v(6);
  out.fit = Math.max(0, v(7));
  out.parallax = Math.max(0, v(8));
  return out;
}
