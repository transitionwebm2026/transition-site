import { create } from 'zustand';
import { RING, phaseAt, type PhaseId } from './timeline';

const wrap = (i: number) => ((i % RING.count) + RING.count) % RING.count;

/** 0 = no WebGL (static fallback), 1 = low, 2 = mid, 3 = high. */
export type Tier = 0 | 1 | 2 | 3;

export type Perf = {
  fps: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  /** Camera snapshot for the HUD: position, fov and viewport aspect. */
  cam: [number, number, number, number, number];
};

type State = {
  /* Scroll — written by the scroll system, read in useFrame via getState(). Never subscribe to `progress` in UI. */
  progress: number;
  phase: PhaseId;
  /**
   * The ring turns on its own, endlessly (not with the page scroll): `ringTurn` counts steps (any integer, so a
   * turn past the last service carries on to the first the short way round); `ringIndex` is the service in front.
   */
  ringTurn: number;
  ringIndex: number;
  /**
   * Incremented to ask every damped value (camera, assembly…) to jump to its target this frame
   * (screenshots, deep links). Consumers remember the last id they handled.
   */
  snapId: number;

  /* Route */
  /** 'journey' = the home scroll journey; 'service' = a service page (camera parked at that hologram). */
  mode: 'journey' | 'service';
  serviceIndex: number;
  /** Hologram under the pointer (−1 = none). */
  hovered: number;
  /**
   * Frames per second the scene draws at while it is only a darkened backdrop behind a page (the service pages), or 0
   * for every frame (the journey). The page above scrolls, plays video and animates on a GPU left mostly free.
   */
  backdrop: number;

  /* Sound (UI state; the engine in lib/audio follows it) */
  soundOn: boolean;

  /* Loading */
  loadProgress: number;
  assetsLoaded: boolean;
  /** The entrance shutter has finished opening: the 3D may now load without making it stutter. */
  entered: boolean;
  /** The entrance has begun: the canvas may be created and the shaders compiled (GPU work, off the main thread) while the shutter is still closed. */
  mounting: boolean;
  /** The device tier is known, so the scene can be built once, at the right size. */
  tierReady: boolean;
  /** Everything is built and compiled: the render loop may run. */
  sceneLive: boolean;
  /** Preloader finished and the intro drift may start. */
  started: boolean;
  startedAt: number;

  /* Device */
  /** null until checked on the client; false → static fallback pages (no canvas). */
  webgl: boolean | null;
  /** Reduced motion: the 3D layer is faded to black while the camera jumps between stations. */
  sceneFade: boolean;
  tier: Tier;
  detectedTier: Tier;
  gpu: string;
  /** Why the static pages are showing (empty while 3D runs): for ?debug and bug reports. */
  fallbackReason: string;
  /** Loading diagnostics for ?debug: how many build stages have finished, and the phase being waited on. */
  stage: string;
  /** Highest tier allowed: lowered when the scene crashed once and is retried lighter. */
  tierCap: Tier;
  /** Still too slow at the lowest tier: the scene is drawn on fewer pixels for the rest of the visit. */
  lean: boolean;
  dpr: number;
  reducedMotion: boolean;
  isTouch: boolean;

  /* Debug */
  debug: boolean;
  shotMode: boolean;
  perf: Perf;
  /** Layers switched off for profiling via `?off=warp,flash,inner,post`. */
  off: ReadonlySet<string>;
};

type Actions = {
  setProgress: (p: number) => void;
  /** Turn the ring by ±n services. */
  turnRing: (n: number) => void;
  /** Bring service `index` to the front, the short way round. */
  ringTo: (index: number) => void;
  setTier: (tier: Tier) => void;
  stepTier: (dir: 1 | -1) => void;
};

export const DPR_BY_TIER: Record<Tier, number> = { 0: 1, 1: 1, 2: 1.5, 3: 2 };

/**
 * The most pixels the 3D is drawn with, by tier. A pixel ratio alone is not enough: a laptop at 150% scaling, or a
 * large screen, would draw two to three million pixels on integrated graphics (Intel UHD: 30–40 fps at 1920×1080,
 * 50–60 at 1440×900, so tier 2, where integrated graphics are capped, gets about 1440×900's worth). The HTML on top
 * stays sharp; only the 3D is drawn a little softer. Phones stay well under it; tier 3 (dedicated GPUs) hardly ever
 * reaches it.
 */
const PIXELS_BY_TIER: Record<Tier, number> = { 0: 1.1e6, 1: 1.1e6, 2: 1.4e6, 3: 6e6 };

/**
 * Frame rate of the scene behind service pages (`backdrop`): a service's own page keeps its hologram turning smoothly,
 * the pages under it (profiles, videos, logos, sites) are mostly covered. Those also draw at a pixel ratio of 1.
 */
export const BACKDROP_FPS = { service: 30, deep: 15 } as const;

export const useStore = create<State & Actions>()((set, get) => ({
  progress: 0,
  phase: 'space',
  ringTurn: 0,
  ringIndex: 0,
  snapId: 0,

  mode: 'journey',
  serviceIndex: 0,
  hovered: -1,
  backdrop: 0,

  soundOn: false,

  loadProgress: 0,
  assetsLoaded: false,
  entered: false,
  mounting: false,
  tierReady: false,
  sceneLive: false,
  started: false,
  startedAt: 0,

  webgl: null,
  sceneFade: false,
  tier: 2,
  detectedTier: 2,
  gpu: '',
  fallbackReason: '',
  stage: 'idle',
  tierCap: 3,
  lean: false,
  dpr: 1.5,
  reducedMotion: false,
  isTouch: false,

  debug: false,
  shotMode: false,
  perf: { fps: 0, calls: 0, triangles: 0, geometries: 0, textures: 0, cam: [0, 0, 0, 0, 0] },
  off: new Set(),

  setProgress: (p) => {
    const phase = phaseAt(p);
    if (phase !== get().phase) set({ progress: p, phase });
    else set({ progress: p });
  },

  turnRing: (n) => {
    const ringTurn = get().ringTurn + n;
    set({ ringTurn, ringIndex: wrap(ringTurn) });
  },

  ringTo: (index) => {
    const { ringTurn } = get();
    // Shortest way round: −2…+2 steps from the current turn.
    let d = wrap(index) - wrap(ringTurn);
    if (d > RING.count / 2) d -= RING.count;
    if (d < -RING.count / 2) d += RING.count;
    set({ ringTurn: ringTurn + d, ringIndex: wrap(index) });
  },

  setTier: (tier) => {
    const server = typeof window === 'undefined';
    const deviceDpr = server ? 1 : window.devicePixelRatio || 1;
    const budget = server ? 1 : Math.sqrt(PIXELS_BY_TIER[tier] / Math.max(1, window.innerWidth * window.innerHeight));
    set({ tier, dpr: Math.min(DPR_BY_TIER[tier], deviceDpr, Math.max(0.75, budget)) });
  },

  stepTier: (dir) => {
    const { tier, detectedTier, setTier } = get();
    const next = Math.max(1, Math.min(detectedTier, tier + dir)) as Tier;
    if (next !== tier) setTier(next);
  },
}));
