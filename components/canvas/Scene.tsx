'use client';

import { Suspense, useEffect, useRef, useState, type ReactElement } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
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
import { SHOTS } from '@/lib/timeline';
import { BACKDROP_FPS, useStore } from '@/lib/store';
import BakeWarmup, { prepareBakes } from './BakeWarmup';
import CameraRig from './CameraRig';
import DeviceTier from './DeviceTier';
import Effects from './Effects';
import { compilePasses } from './precompilePasses';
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
const bakes = (i: number) => BAKES.has(String(STAGES[i].key));

/**
 * What a part needs before it can mount without suspending: fetches, the logo sampling, the Moon's ground, the ring's
 * title panels. They all start together when the shutter has opened (the fetch at once), and run while other parts
 * mount, instead of one after another.
 */
const PREPARE: Record<string, () => Promise<unknown>> = {
  logo: prepareLogo3D,
  particles: prepareLogoSamples,
  moon: prepareMoon,
  // The ground under the ring is the Moon's: without it, it would be built at once, in one long task.
  inner: () => Promise.all([prepareMoon(), prepareTitleTextures()]),
};
const prepareOf = (i: number) => PREPARE[String(STAGES[i].key)];

/**
 * Mounting order, among the parts that are ready: the CPU-only parts first, while the GPU driver is still compiling
 * the bake programs in parallel (BakeWarmup), then the parts that bake.
 */
const ORDER = [...STAGES.keys()].sort((a, b) => Number(bakes(a)) - Number(bakes(b)));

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
  const s = useStore.getState();
  const viaComposer = s.tier > 1 && !s.off.has('post');
  const target = viaComposer ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }) : null;
  const prev = gl.getRenderTarget();
  gl.setRenderTarget(target);
  const result = compile();
  gl.setRenderTarget(prev);
  // The target only keys the programs: it has been read already.
  target?.dispose();
  return result;
}

/**
 * Builds the scene one part per task instead of all at once (which froze the page for seconds on phones). A part
 * mounts once what it needs is prepared, so none of them suspends; its shader compile starts as soon as it is in, so
 * the GPU compiles while the CPU builds the next. Then it waits for every program it will ever need — the dive, the
 * Moon, the holograms, still hidden — and only then starts the render loop: no frame ever waits on a compile, at load
 * or in the middle of the dive.
 */
function Stages() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const ready = useStore((s) => s.tierReady);
  // The shader compile (BakeWarmup) starts as soon as the canvas exists; the CPU builds wait for the shutter to open.
  const entered = useStore((s) => s.entered || s.shotMode);
  /** The bake programs are compiled. */
  const [warm, setWarm] = useState(false);
  /** Parts whose data is ready, and parts that have mounted. */
  const [prepared, setPrepared] = useState<ReadonlySet<number>>(() => new Set());
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => new Set());
  const done = warm && mounted.size === STAGES.length;
  // One part mounts at a time: the first in order that is prepared (and, if it bakes, has its bake programs).
  const mounting = entered ? ORDER.find((i) => !mounted.has(i) && prepared.has(i) && (warm || !bakes(i))) : undefined;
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
      // The Moon builds in a worker: it can start during the entrance. The rest is main-thread work: after it.
      if (!entered && STAGES[i].key !== 'moon') return;
      const job = prepareOf(i)?.() ?? Promise.resolve();
      void job.then(() => !gone && setPrepared((s) => new Set(s).add(i)));
    });
    return () => {
      gone = true;
    };
  }, [ready, entered]);

  // Profiling (scripts/vitals.mjs --profile): from when a part starts mounting until it has.
  const since = useRef(0);
  if (mounting !== undefined && since.current === 0) since.current = performance.now();
  const onMounted = (i: number) => {
    performance.measure(`part ${String(STAGES[i].key)}`, { start: since.current, end: performance.now() });
    since.current = 0;
    void nextTask().then(() => {
      setMounted((s) => {
        const next = new Set(s).add(i);
        useStore.setState({ stage: `built ${next.size}/${STAGES.length}` });
        return next;
      });
      // Start this part's programs compiling now (no waiting here: plain compile, no polling).
      if (precompile) asFrameRenders(gl, () => gl.compile(scene, camera));
    });
  };

  useEffect(() => {
    if (!done) return;
    let cancelled = false;
    const run = async () => {
      performance.mark('scene-mounted');
      useStore.setState({ stage: 'compiling shaders' });
      const s = useStore.getState();
      if (!s.off.has('precompile')) {
        const compiled = asFrameRenders(gl, () => gl.compileAsync(scene, camera));
        const target = s.tier > 1 && !s.off.has('post') ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }) : null;
        const passes = target ? compilePasses(gl, target) : null;
        await Promise.race([Promise.all([compiled, passes]), new Promise((resolve) => setTimeout(resolve, 8000))]);
        target?.dispose();
        // First uses are synchronous round trips to the GPU — texture uploads, and each program's uniform and
        // attribute locations. Do them now, in short slices, rather than all inside the first frame.
        type Program = { getUniforms(): unknown; getAttributes(): unknown };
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
        useStore.setState({ stage: 'uploading textures/programs' });
        const rest = slicer();
        for (const texture of textures) {
          gl.initTexture(texture);
          await rest();
        }
        for (const program of programs) {
          program.getUniforms();
          program.getAttributes();
          await rest();
        }
      }
      if (cancelled) return;
      useStore.setState({ stage: 'starting frames' });
      // The camera and every damped value start where the page already is.
      useStore.setState((v) => ({ sceneLive: true, snapId: v.snapId + 1 }));
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          performance.mark('scene-ready');
          performance.measure('first-frames', 'scene-mounted', 'scene-ready');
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
  }, [done, gl, scene, camera]);

  if (!ready) return null;
  return (
    <>
      {/* Holds the bake programs until the bakes have used them. */}
      {warm && <BakeWarmup done={done} />}
      {STAGES.map((stage, i) =>
        mounted.has(i) || i === mounting ? (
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

/** After a page change the scene draws every frame this long (the camera settling at its hologram), then throttles. */
const SETTLE_MS = 1500;

export default function Scene() {
  const tierDpr = useStore((s) => s.dpr);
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
  const dpr = backdrop && backdrop <= BACKDROP_FPS.deep ? Math.min(tierDpr, 1) : tierDpr;
  const first = SHOTS[0];

  return (
    <Canvas
      dpr={dpr}
      frameloop={live ? (throttled ? 'demand' : 'always') : 'never'}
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
      <Stages />
      <Effects />
      <SoundDirector />
      {probe && <DebugProbe />}
    </Canvas>
  );
}
