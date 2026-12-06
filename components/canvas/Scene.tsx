'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { AgXToneMapping, HalfFloatType, WebGLRenderTarget, type Mesh, type ShaderMaterial, type Texture } from 'three';
import { PALETTE } from '@/lib/palette';
import { SHOTS } from '@/lib/timeline';
import { useStore } from '@/lib/store';
import BakeWarmup from './BakeWarmup';
import CameraRig from './CameraRig';
import DeviceTier from './DeviceTier';
import Effects from './Effects';
import { compilePasses } from './precompilePasses';
import DebugProbe from './DebugProbe';
import SoundDirector from './SoundDirector';
import { SPACE_STAGES } from './space/SpaceScene';
import LogoParticles from './logo/LogoParticles';
import Logo3D from './logo/Logo3D';
import DiveScene from './dive/DiveScene';
import InnerWorld from './ring/InnerWorld';
import { MoonPrebuild } from './ring/MoonSurface';
import { nextTask, slicer } from './utils/slice';

// Performance marks for scripts/vitals.mjs: chunk evaluated → canvas created → scene ready.
if (typeof performance !== 'undefined') performance.mark('scene-chunk');

/** What is built after the bake programs, in order (the same order as the scene graph always had). */
const STAGES: ReactNode[] = [
  ...SPACE_STAGES,
  <Logo3D key="logo" />,
  <LogoParticles key="particles" />,
  <DiveScene key="dive" />,
  <MoonPrebuild key="moon" />,
  <InnerWorld key="inner" />,
];

/** Calls `fn` once its Suspense boundary has resolved. */
function Mounted({ fn }: { fn: () => void }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => fn(), []);
  return null;
}

/**
 * Builds the scene one stage per task instead of all at once (which froze the page for seconds on phones), then
 * compiles every program it will ever need — the dive, the Moon, the holograms, still hidden — in the background
 * (KHR_parallel_shader_compile via compileAsync), and only then starts the render loop: no frame ever waits on a
 * compile, at load or in the middle of the dive.
 */
function Stages() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const ready = useStore((s) => s.tierReady);
  // The shader compile (BakeWarmup) starts as soon as the canvas exists; the CPU builds wait for the shutter to open.
  const entered = useStore((s) => s.entered || s.shotMode);
  // 0: the bake programs; then one more of STAGES each time.
  const [count, setCount] = useState(0);
  const done = count > STAGES.length;
  const advance = (to: number) =>
    void nextTask().then(() => {
      useStore.setState({ stage: `built ${to}/${STAGES.length + 1}` });
      setCount((c) => Math.max(c, to));
    });

  useEffect(() => {
    if (!done) return;
    let cancelled = false;
    const run = async () => {
      performance.mark('scene-mounted');
      useStore.setState({ stage: 'compiling shaders' });
      const s = useStore.getState();
      if (!s.off.has('precompile')) {
        // Programs are keyed on whether a render target is bound, so compile the way the frame renders: into the
        // composer's half-float buffer when post-processing is on, straight to the canvas when it is off.
        const viaComposer = s.tier > 1 && !s.off.has('post');
        const target = viaComposer ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }) : null;
        const prev = gl.getRenderTarget();
        gl.setRenderTarget(target);
        const compiled = gl.compileAsync(scene, camera);
        gl.setRenderTarget(prev);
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
      <Suspense fallback={null}>
        {/* Starts the parallel compile of the bake programs. */}
        <BakeWarmup done={done} />
        <Mounted fn={() => advance(1)} />
      </Suspense>
      {STAGES.slice(0, entered ? count : 0).map((stage, i) => (
        <Suspense key={i} fallback={null}>
          {stage}
          <Mounted fn={() => advance(i + 2)} />
        </Suspense>
      ))}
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

export default function Scene() {
  const dpr = useStore((s) => s.dpr);
  const probe = useStore((s) => s.debug || s.shotMode);
  const live = useStore((s) => s.sceneLive);
  const first = SHOTS[0];

  return (
    <Canvas
      dpr={dpr}
      frameloop={live ? 'always' : 'never'}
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
      <DeviceTier />
      <CameraRig />
      <Wake />
      <Stages />
      <Effects />
      <SoundDirector />
      {probe && <DebugProbe />}
    </Canvas>
  );
}
