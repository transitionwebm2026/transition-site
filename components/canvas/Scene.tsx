'use client';

import { Suspense, useEffect, useRef, useState, type ReactElement } from 'react';
import { Canvas, advance, useThree } from '@react-three/fiber';
import {
  AgXToneMapping,
  HalfFloatType,
  WebGLRenderTarget,
  type Camera,
  type Mesh,
  type Object3D,
  type ShaderMaterial,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { MARK_IMAGE } from '@/lib/logo';
import { PALETTE } from '@/lib/palette';
import { PHASES, SHOTS } from '@/lib/timeline';
import { BACKDROP_FPS, useStore } from '@/lib/store';
import BakeWarmup, { prepareBakes } from './BakeWarmup';
import CameraRig from './CameraRig';
import DeviceTier from './DeviceTier';
import Effects from './Effects';
import { compilePasses, post } from './precompilePasses';
import DebugProbe from './DebugProbe';
import SoundDirector from './SoundDirector';
import { SPACE_STAGES } from './space/SpaceScene';
import LogoParticles from './logo/LogoParticles';
import { prepareLogoSamples } from './logo/useLogoSamples';
import Logo3D, { prepareLogo3D } from './logo/Logo3D';
import DiveScene from './dive/DiveScene';
import InnerWorld from './ring/InnerWorld';
import { MoonPrebuild, prepareMoon } from './ring/MoonSurface';
import { prepareTitleTextures } from './ring/titleTextures';
import { prepareRingSymbols } from './ring/HologramRing';
import { nextTask, slicer } from './utils/slice';

// Performance marks for scripts/vitals.mjs: chunk evaluated → canvas created → scene ready.
if (typeof performance !== 'undefined') performance.mark('scene-chunk');

/** The scene's parts, in scene-graph order. */
const STAGES: ReactElement[] = [
  ...SPACE_STAGES,
  <Logo3D key="logo" />,
  <LogoParticles key="particles" />,
  <DiveScene key="dive" />,
  <MoonPrebuild key="moon" />,
  <InnerWorld key="inner" />,
];

/** Parts that render a GPU bake as they mount (the sky, the nebula clouds, the Earth): they need the bake programs. */
const BAKES = new Set(['sky', 'far', 'inner']);
const keyOf = (i: number) => String(STAGES[i].key);
const bakes = (i: number) => BAKES.has(keyOf(i));

/**
 * The opening: what the first view shows, and what the first scroll needs at once (the icons burst into the dust that
 * gathers into the logo). The rest (the dive, the Moon, the ring) is only seen from the dive on.
 */
const OPENING = new Set(['sky', 'far', 'stars', 'meteors', 'logo', 'particles']);
const opening = (i: number) => OPENING.has(keyOf(i));
const OPENING_PARTS = [...STAGES.keys()].filter(opening);

/** Scrolled this far (half way to the dive), the parts still missing are built without waiting between them. */
const HURRY_AT = PHASES.find((p) => p.id === 'dive')!.start / 2;

/**
 * What a part needs before it can mount without suspending: fetches, the logo sampling, the Moon's ground, the ring's
 * title panels. Run while other parts mount, instead of one after another.
 */
const PREPARE: Record<string, () => Promise<unknown>> = {
  logo: prepareLogo3D,
  particles: prepareLogoSamples,
  moon: prepareMoon,
  // The ground under the ring is the Moon's: without it, it would be built at once, in one long task.
  inner: () => Promise.all([prepareMoon(), prepareTitleTextures(), prepareRingSymbols()]),
};
const prepareOf = (i: number) => PREPARE[keyOf(i)];
/**
 * Preparations that may run while the entrance is still opening: in a worker (the Moon's ground) or in slices of a few
 * ms (the logo's geometry and its dust). The rest is main-thread work in longer slices: once the shutter is open.
 */
const EARLY_PREPARE = new Set(['logo', 'particles', 'moon']);

/**
 * Mounting order, among the parts that are ready: the opening's parts first, and in each group the CPU-only parts
 * before the parts that bake (the GPU driver is still compiling the bake programs meanwhile: BakeWarmup).
 */
const ORDER = [...STAGES.keys()].sort(
  (a, b) => Number(!opening(a)) - Number(!opening(b)) || Number(bakes(a)) - Number(bakes(b)),
);

/**
 * Whether the scene may start running once the opening is in, the rest following while it runs. Opt-in (`?early`),
 * for testing on real phones: in emulation (CPU ×4) it showed the scene no sooner, and building the later parts while
 * the icons fly cost them frames (15 → 21 frames over 50 ms in the first 5 s). Even then only on the home journey near
 * its top (a service page opens on the ring), and only where shader programs compile in the background
 * (KHR_parallel_shader_compile): without it a program compiling while frames run would hold them up.
 */
function canStartEarly(gl: WebGLRenderer) {
  const s = useStore.getState();
  if (!new URLSearchParams(window.location.search).has('early')) return false;
  if (s.shotMode || s.off.has('precompile') || s.mode !== 'journey' || s.progress > HURRY_AT) return false;
  return gl.extensions.has('KHR_parallel_shader_compile');
}

/** Resolves after `n` frames have been drawn (and the task that drew the last one has ended). */
const afterFrames = (n: number) =>
  new Promise<void>((resolve) => {
    const step = () => (--n > 0 ? requestAnimationFrame(step) : setTimeout(resolve, 0));
    requestAnimationFrame(step);
  });

// The mark's outlines and image are small downloads: start them with the scene's code (the image only warms the cache).
if (typeof window !== 'undefined') {
  void prepareLogo3D();
  new Image().src = MARK_IMAGE.src;
}

/** Calls `fn` once its Suspense boundary has resolved. */
function Mounted({ fn }: { fn: () => void }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => fn(), []);
  return null;
}

/**
 * Runs `compile` (the renderer's compile or compileAsync) the way the frame renders: programs are keyed on whether a
 * render target is bound, so into the composer's half-float buffer when post-processing is on, straight to the canvas
 * when it is off. With KHR_parallel_shader_compile the GPU process compiles in the background either way;
 * compileAsync also returns a promise that resolves once every program is ready.
 */
function asFrameRenders<T>(gl: WebGLRenderer, compile: () => T): T {
  const target = post.composer ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }) : null;
  const prev = gl.getRenderTarget();
  gl.setRenderTarget(target);
  const result = compile();
  gl.setRenderTarget(prev);
  // The target only keys the programs: it has been read already.
  target?.dispose();
  return result;
}

type Program = { getUniforms(): unknown; getAttributes(): unknown };

/**
 * First uses are synchronous round trips to the GPU — texture uploads, and each program's uniform and attribute
 * locations. Done here in short slices, for everything in the scene (what was done already costs nothing), rather
 * than inside a frame.
 */
async function firstUses(gl: WebGLRenderer, scene: Object3D, cancelled: () => boolean) {
  const programs = new Set<Program>();
  const textures = new Set<Texture>();
  scene.traverse((o) => {
    const m = (o as Mesh).material;
    for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
      const program = (gl.properties.get(mat) as { currentProgram?: Program }).currentProgram;
      if (program) programs.add(program);
      for (const u of Object.values((mat as ShaderMaterial).uniforms ?? {})) {
        const t = u.value as Texture | null;
        if (t?.isTexture && t.image && !t.isRenderTargetTexture) textures.add(t);
      }
    }
  });
  const rest = slicer();
  for (const texture of textures) {
    if (cancelled()) return;
    gl.initTexture(texture);
    await rest();
  }
  for (const program of programs) {
    if (cancelled()) return;
    program.getUniforms();
    program.getAttributes();
    await rest();
  }
}

/**
 * Builds the scene one part per task instead of all at once (which froze the page for seconds on phones). A part
 * mounts once what it needs is prepared, so none of them suspends; its shader compile starts as soon as it is in, so
 * the GPU compiles while the CPU builds the next. The render loop starts once every program the frames need is
 * compiled: no frame ever waits on a compile.
 *
 * With `?early` (see canStartEarly) the scene starts once the opening is in (the sky, the stars, the icons and the
 * logo they turn into): the dive, the Moon and the ring follow while it runs, one part every few frames, each
 * compiled before it is ever seen.
 */
function Stages() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const ready = useStore((s) => s.tierReady);
  // The shader compile (BakeWarmup) starts as soon as the canvas exists; the CPU builds wait for the shutter to open.
  const entered = useStore((s) => s.entered || s.shotMode);
  const live = useStore((s) => s.sceneLive);
  const hurry = useStore((s) => s.mode !== 'journey' || s.progress > HURRY_AT);
  const [split] = useState(() => canStartEarly(gl));
  /** Start before the later parts are in. */
  const early = split && !hurry;
  /** The bake programs are compiled. */
  const [warm, setWarm] = useState(false);
  /** Parts whose data is ready, and parts that have mounted. */
  const [prepared, setPrepared] = useState<ReadonlySet<number>>(() => new Set());
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => new Set());
  const done = warm && mounted.size === STAGES.length;
  const openingDone = warm && OPENING_PARTS.every((i) => mounted.has(i));
  // Latched: once the start is under way it is not called off when `early` changes.
  const starting = useRef(false);
  if (done || (openingDone && early)) starting.current = true;
  const start = starting.current;
  /** Every part is in (read when the start completes), and everything compiled and warmed up (no more to do). */
  const allIn = useRef(done);
  allIn.current = done;
  const complete = useRef(false);
  /**
   * Parts that have mounted but are not in `mounted` yet (it is updated a task or a few frames later). They must stay
   * rendered: otherwise a part prepared meanwhile, earlier in the order, would take the slot, unmount this one, and it
   * would mount (and bake) a second time.
   */
  const landed = useRef(new Set<number>());
  // One part mounts at a time: the first in order that is prepared (and, if it bakes, has its bake programs). While
  // the scene starts early, the later parts wait for it to run.
  const mounting = entered
    ? ORDER.find(
        (i) =>
          !mounted.has(i) &&
          !landed.current.has(i) &&
          prepared.has(i) &&
          (warm || !bakes(i)) &&
          (opening(i) || !early || live),
      )
    : undefined;
  const precompile = !useStore.getState().off.has('precompile');

  useEffect(() => {
    if (!ready) return;
    let gone = false;
    void prepareBakes(gl).then(() => {
      if (gone) return;
      performance.mark('bake-programs-ready');
      setWarm(true);
    });
    return () => {
      gone = true;
    };
  }, [ready, gl]);

  useEffect(() => {
    if (!ready) return;
    let gone = false;
    STAGES.forEach((_, i) => {
      if (!entered && !EARLY_PREPARE.has(keyOf(i))) return;
      // Starting early: the later parts' main-thread work waits until the scene runs.
      if (early && !live && !opening(i) && keyOf(i) !== 'moon') return;
      const job = prepareOf(i)?.() ?? Promise.resolve();
      void job.then(() => !gone && setPrepared((s) => (s.has(i) ? s : new Set(s).add(i))));
    });
    return () => {
      gone = true;
    };
  }, [ready, entered, early, live]);

  // Profiling (scripts/vitals.mjs --profile): from when a part starts mounting until it has.
  const since = useRef(0);
  if (mounting !== undefined && since.current === 0) since.current = performance.now();
  const onMounted = (i: number) => {
    landed.current.add(i);
    performance.measure(`part ${keyOf(i)}`, { start: since.current, end: performance.now() });
    since.current = 0;
    // While the scene runs, a few frames between parts, so their builds never land in the same frame.
    const s = useStore.getState();
    const paced = s.sceneLive && !(s.mode !== 'journey' || s.progress > HURRY_AT);
    void (paced ? afterFrames(2) : nextTask()).then(() => {
      setMounted((m) => {
        const next = new Set(m).add(i);
        const label = useStore.getState().sceneLive ? 'running; built' : 'built';
        useStore.setState({ stage: `${label} ${next.size}/${STAGES.length}` });
        return next;
      });
      // Start this part's programs compiling now (no waiting here: plain compile, no polling). Not while the scene
      // runs: each call walks every material in the scene, and the later parts are compiled together once all are in.
      if (precompile && !useStore.getState().sceneLive) asFrameRenders(gl, () => gl.compile(scene, camera));
    });
  };

  // The start: every program the frames will use compiled, first uses done, then the render loop.
  useEffect(() => {
    if (!start) return;
    let cancelled = false;
    const run = async () => {
      const all = allIn.current;
      performance.mark('scene-mounted');
      useStore.setState({ stage: 'compiling shaders' });
      if (precompile) {
        const compiled = asFrameRenders(gl, () => gl.compileAsync(scene, camera));
        const target = post.composer ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }) : null;
        const passes = target ? compilePasses(gl, target) : null;
        await Promise.race([Promise.all([compiled, passes]), new Promise((resolve) => setTimeout(resolve, 8000))]);
        target?.dispose();
        useStore.setState({ stage: 'uploading textures/programs' });
        await firstUses(gl, scene, () => cancelled);
      }
      if (cancelled) return;
      useStore.setState({ stage: 'starting frames' });
      // Everything was in: nothing left to finish once it runs.
      complete.current = all;
      // The camera and every damped value start where the page already is.
      useStore.setState((v) => ({ sceneLive: true, snapId: v.snapId + 1 }));
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          performance.mark('scene-ready');
          performance.measure('first-frames', 'scene-mounted', 'scene-ready');
          if (all) performance.mark('scene-complete');
          useStore.setState({ stage: all ? 'complete' : 'running; building the rest' });
          // The intro drift runs from the moment the scene can be seen.
          if (useStore.getState().shotMode) useStore.setState({ assetsLoaded: true, started: true, startedAt: -1e6 });
          else useStore.setState({ assetsLoaded: true, startedAt: performance.now() / 1000 });
        }),
      );
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [start, gl, scene, camera, precompile]);

  // Started early: once the later parts are in too, their programs are compiled in the background (each part's compile
  // began as it mounted) and their first uses done in slices, long before the dive shows them.
  useEffect(() => {
    if (!done || !live || complete.current) return;
    let cancelled = false;
    const finish = async () => {
      if (precompile) {
        useStore.setState({ stage: 'compiling the rest' });
        await Promise.race([asFrameRenders(gl, () => gl.compileAsync(scene, camera)), new Promise((r) => setTimeout(r, 8000))]);
        await firstUses(gl, scene, () => cancelled);
      }
      if (cancelled) return;
      complete.current = true;
      performance.mark('scene-complete');
      useStore.setState({ stage: 'complete (started early)' });
    };
    void finish();
    return () => {
      cancelled = true;
    };
  }, [done, live, gl, scene, camera, precompile]);

  if (!ready) return null;
  return (
    <>
      {/* Holds the bake programs until the bakes have used them. */}
      {warm && <BakeWarmup done={done} />}
      {STAGES.map((stage, i) =>
        mounted.has(i) || landed.current.has(i) || i === mounting ? (
          <Suspense key={i} fallback={null}>
            {stage}
            <Mounted fn={() => onMounted(i)} />
          </Suspense>
        ) : null,
      )}
    </>
  );
}

/** The render loop starts once `frameloop` turns to 'always'. */
function Wake() {
  const live = useStore((s) => s.sceneLive);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (live) invalidate();
  }, [live, invalidate]);
  return null;
}

/** While throttled (a backdrop), asks for `fps` frames a second. */
function Ticker({ fps }: { fps: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const timer = window.setInterval(() => invalidate(), 1000 / fps);
    return () => window.clearInterval(timer);
  }, [fps, invalidate]);
  return null;
}

/**
 * Shortest time between two frames, on every GPU. On a 120 Hz screen that is every other refresh, an even 60 fps; at
 * 60–90 Hz, every refresh.
 * Unpaced, a GPU on a 120 Hz laptop drew as fast as it could: integrated graphics (Edge, Intel UHD) 40–60 fps, a
 * GTX 1650 (Brave picked it) somewhere between 60 and 120, so frames stood for one, two or three refreshes in turn.
 * Even pacing matters most for the icons, the fastest things on screen, which looked like they were stuttering or
 * cutting out. Fewer frames also leave the GPU less hot, so it holds its speed.
 */
const PACED_MIN_MS = 10.5;

/**
 * Draws a frame (`advance`, in this refresh's callback) on each display refresh at least PACED_MIN_MS after the last
 * one. The canvas is on 'demand', so R3F's own loop stays idle. An invalidate() from here would draw a refresh later,
 * and every other one at 60 Hz, depending on which rAF callback ran first.
 * The frame's time step is the time between the two refreshes (rAF timestamps, aligned to the display), not R3F's
 * performance.now() reading: read inside the callback, that wandered by several ms from frame to frame (2–40 ms
 * between two 8.3 ms refreshes in Brave), and every moving thing moved by that much more or less.
 */
function Pacer() {
  const clock = useThree((s) => s.clock);
  useEffect(() => {
    let last = -1;
    let id = requestAnimationFrame(function tick(t) {
      id = requestAnimationFrame(tick);
      if (last >= 0 && t - last < PACED_MIN_MS) return;
      const step = last < 0 ? 1000 / 60 : Math.min(t - last, 100);
      last = t;
      // R3F takes the step from clock.getDelta() (now − oldTime): set oldTime so that it comes out as `step`.
      if (clock.running) clock.oldTime = performance.now() - step;
      advance(t);
    });
    return () => cancelAnimationFrame(id);
  }, [clock]);
  return null;
}

/** Pixel ratio of the services ring on touch screens, by quality tier. */
const RING_DPR = { low: 1.5, high: 2 };
/** The ring is drawn finer once the scroll has come to rest there: resizing the canvas mid-scroll is a visible hitch. */
const SHARPEN_AFTER_MS = 450;
/** Still too slow at the lowest tier (`lean`): this share of its pixel ratio. */
const LEAN_DPR = 0.8;

/** After a page change the scene draws every frame this long (the camera settling at its hologram), then throttles. */
const SETTLE_MS = 1500;

export default function Scene() {
  const lean = useStore((s) => s.lean);
  const tierDpr = useStore((s) => (s.lean ? s.dpr * LEAN_DPR : s.dpr));
  // On phones the symbols are thin lines: at the flight's pixel ratio they blur. The services ring is drawn finer
  // once the scroll has come to rest there. Struggling phones too (not `lean` ones): the ring is a still, light scene.
  const inRing = useStore((s) => s.isTouch && s.mode === 'journey' && s.phase === 'ring');
  const [rested, setRested] = useState(false);
  useEffect(() => {
    setRested(false);
    if (!inRing) return;
    const timer = window.setTimeout(() => setRested(true), SHARPEN_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [inRing]);
  const sharp = inRing && rested && !lean;
  const sharpDpr = useStore((s) => (s.tier >= 2 ? RING_DPR.high : RING_DPR.low));
  const probe = useStore((s) => s.debug || s.shotMode);
  const live = useStore((s) => s.sceneLive);
  const backdrop = useStore((s) => (s.shotMode ? 0 : s.backdrop));
  const [throttled, setThrottled] = useState(false);
  useEffect(() => {
    setThrottled(false);
    if (!backdrop) return;
    const timer = window.setTimeout(() => setThrottled(true), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [backdrop]);
  // The pages deeper down cover the backdrop almost entirely: no need for more pixels than CSS ones.
  const flightDpr = sharp ? Math.max(tierDpr, Math.min(sharpDpr, window.devicePixelRatio || 1)) : tierDpr;
  const dpr = backdrop && backdrop <= BACKDROP_FPS.deep ? Math.min(tierDpr, 1) : flightDpr;
  const first = SHOTS[0];
  // `?off=pace` (profiling): every refresh drawn, as fast as the GPU goes.
  const unpaced = useStore((s) => s.off.has('pace'));
  const paced = live && !throttled && !unpaced;

  return (
    <Canvas
      dpr={dpr}
      frameloop={live ? (throttled || paced ? 'demand' : 'always') : 'never'}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', toneMapping: AgXToneMapping }}
      camera={{ fov: first.fov, near: 0.1, far: 900, position: [first.pos[0], first.pos[1], first.pos[2]] }}
      eventSource={document.body}
      eventPrefix="client"
      onCreated={({ gl }) => {
        performance.mark('canvas-created');
        // Shader error checks make every program's first use wait on the GPU (sync queries). Keep them for ?debug.
        gl.debug.checkShaderErrors = new URLSearchParams(window.location.search).has('debug');
      }}
    >
      <color attach="background" args={[PALETTE.void]} />
      {/* The monitor would read a throttled backdrop as a slow GPU. */}
      {!backdrop && <DeviceTier />}
      <CameraRig />
      <Wake />
      {live && throttled && <Ticker fps={backdrop} />}
      {paced && <Pacer />}
      <Stages />
      <Effects />
      <SoundDirector />
      {probe && <DebugProbe />}
    </Canvas>
  );
}
