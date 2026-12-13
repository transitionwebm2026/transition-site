'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '@/lib/store';

/** Counts FPS and per-frame renderer stats (across all post passes) and publishes them twice a second. */
export default function DebugProbe() {
  const gl = useThree((s) => s.gl);
  const acc = useRef({ frames: 0, t: 0 });

  const scene = useThree((s) => s.scene);
  // QA scripts time the scene's own renders through it (a paced canvas skips refreshes).
  useEffect(() => {
    (window as unknown as { __scene?: unknown }).__scene = scene;
    return () => void delete (window as unknown as { __scene?: unknown }).__scene;
  }, [scene]);
  useEffect(() => {
    gl.info.autoReset = false;
    acc.current.t = performance.now();
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);

  // Priority 0 runs before the composer (priority 1), so `info` still holds the previous frame's totals.
  useFrame(({ camera, size }) => {
    const a = acc.current;
    a.frames++;
    const now = performance.now();
    if (now - a.t >= 500) {
      const { render, memory } = gl.info;
      const fov = 'fov' in camera ? (camera.fov as number) : 0;
      const r = (n: number) => Math.round(n * 100) / 100;
      useStore.setState({
        perf: {
          fps: Math.round((a.frames * 1000) / (now - a.t)),
          calls: render.calls,
          triangles: render.triangles,
          geometries: memory.geometries,
          textures: memory.textures,
          cam: [r(camera.position.x), r(camera.position.y), r(camera.position.z), r(fov), r(size.width / size.height)],
        },
      });
      a.frames = 0;
      a.t = now;
    }
    gl.info.reset();
  });

  return null;
}
