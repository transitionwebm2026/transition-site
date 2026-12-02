'use client';

import { Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { AgXToneMapping, HalfFloatType, WebGLRenderTarget, type Mesh } from 'three';
import { PALETTE } from '@/lib/palette';
import { SHOTS } from '@/lib/timeline';
import { useStore } from '@/lib/store';
import BakeWarmup from './BakeWarmup';
import CameraRig from './CameraRig';
import DeviceTier from './DeviceTier';
import Effects from './Effects';
import DebugProbe from './DebugProbe';
import SoundDirector from './SoundDirector';
import SpaceScene from './space/SpaceScene';
import LogoParticles from './logo/LogoParticles';
import Logo3D from './logo/Logo3D';
import DiveScene from './dive/DiveScene';
import InnerWorld from './ring/InnerWorld';

// Performance marks for scripts/vitals.mjs: chunk evaluated → canvas created → scene ready.
if (typeof performance !== 'undefined') performance.mark('scene-chunk');

/**
 * Marks the scene as loaded once everything inside the Suspense boundary has resolved and two frames rendered
 * (shaders compiled). The preloader then plays its exit and sets `started`.
 * Screenshot mode has no preloader: start immediately with the intro drift already finished.
 */
function Ready() {
  useEffect(() => {
    // Everything mounted (CPU builds and bakes done); the next two frames compile the visible shaders.
    performance.mark('scene-mounted');
    let f2 = 0;
    const f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => {
        performance.mark('scene-ready');
        performance.measure('first-frames (shader compile)', 'scene-mounted', 'scene-ready');
        if (useStore.getState().shotMode) useStore.setState({ assetsLoaded: true, started: true, startedAt: -1e6 });
        else useStore.setState({ assetsLoaded: true });
      });
    });
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
    };
  }, []);
  return null;
}

/**
 * Once the scene is up, compile every program it will ever need — the dive, the Moon, the holograms, still hidden —
 * in the background (KHR_parallel_shader_compile via compileAsync), typically while the sound gate waits. Otherwise
 * each compiles on its first visible frame: a hitch right in the middle of the dive.
 * Programs are keyed on whether a render target is bound, so compile the way the frame renders: into the
 * composer's half-float buffer when post-processing is on, straight to the canvas when it is off.
 */
function Precompile() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let f2 = 0;
    let f3 = 0;
    const f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => {
        const s = useStore.getState();
        if (s.off.has('precompile')) return; // profiling switch: ?off=precompile
        const viaComposer = s.tier > 1 && !s.off.has('post');
        const target = viaComposer ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }) : null;
        const start = performance.now();
        const prev = gl.getRenderTarget();
        gl.setRenderTarget(target);
        const ready = gl.compileAsync(scene, camera);
        gl.setRenderTarget(prev);
        void ready.then(() => {
          performance.measure('precompile (background)', { start, end: performance.now() });
          target?.dispose();
          // A program's first use still asks the GPU for its uniform/attribute locations — synchronous round trips
          // that wait for the GPU to drain. Do them now, a few per frame, not on their first visible frame mid-dive.
          type Program = { getUniforms(): unknown; getAttributes(): unknown };
          const programs = new Set<Program>();
          scene.traverse((o) => {
            const m = (o as Mesh).material;
            for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
              const program = (gl.properties.get(mat) as { currentProgram?: Program }).currentProgram;
              if (program) programs.add(program);
            }
          });
          const list = [...programs];
          const warm = () => {
            for (let i = 0; i < 3 && list.length; i++) {
              const program = list.pop()!;
              program.getUniforms();
              program.getAttributes();
            }
            if (list.length) f3 = requestAnimationFrame(warm);
            else performance.measure('precompile warmed', { start, end: performance.now() });
          };
          f3 = requestAnimationFrame(warm);
        });
      });
    });
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
      cancelAnimationFrame(f3);
    };
  }, [gl, scene, camera]);
  return null;
}

export default function Scene() {
  const dpr = useStore((s) => s.dpr);
  const probe = useStore((s) => s.debug || s.shotMode);
  const first = SHOTS[0];

  return (
    <Canvas
      dpr={dpr}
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
      <Suspense fallback={null}>
        {/* First: starts the parallel compile of the bake programs while the rest of the scene loads. */}
        <BakeWarmup />
        <SpaceScene />
        <Logo3D />
        <LogoParticles />
        <DiveScene />
        <InnerWorld />
        <Ready />
        <Precompile />
      </Suspense>
      <Effects />
      <SoundDirector />
      {probe && <DebugProbe />}
    </Canvas>
  );
}
