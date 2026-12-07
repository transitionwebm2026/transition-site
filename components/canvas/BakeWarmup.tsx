'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { suspend } from 'suspend-react';
import {
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderTarget,
  type ShaderMaterial,
  type WebGLRenderer,
} from 'three';
import { CLOUDS, CLOUD_COLORS, SKY } from '@/lib/space';
import { createCloudBakeMaterial } from './materials/cloudMaterial';
import { createEarthBakeMaterial } from './materials/earthBakeMaterial';
import { createSkyBakeMaterial } from './materials/skyMaterial';
import { timed } from './utils/profile';
import { prepare } from './utils/prepared';

/**
 * Compiles the programs of the one-off bakes (sky, nebula clouds, Earth) in parallel, off the main thread
 * (KHR_parallel_shader_compile via compileAsync), before the components that bake mount. Compiled one after the
 * other on first use they cost ~1.5 s on ANGLE/D3D11; in parallel, about as long as the slowest one.
 *
 * The bakes render into half-float targets, so the warm-up compiles with one bound too: the program cache key
 * depends on whether a render target is bound (tone mapping and output colour space), not on its type.
 * Same shader sources and parameters → the bakes find these programs in three's cache.
 */
async function warmBakes(gl: WebGLRenderer) {
  const start = performance.now();
  const c = CLOUDS[0];
  // Octaves and grain are uniforms, so these programs are the same on every tier: no re-warm when the tier changes
  // (which would suspend — and blank — the whole scene).
  const materials: ShaderMaterial[] = [
    createSkyBakeMaterial(SKY.octaves[3], SKY.grain[3]),
    createEarthBakeMaterial(),
    createCloudBakeMaterial({ colorA: CLOUD_COLORS[c.colors[0]], colorB: CLOUD_COLORS[c.colors[1]], seed: c.seed }),
  ];
  const geometry = new PlaneGeometry(2, 2);
  const scene = new Scene();
  for (const m of materials) scene.add(new Mesh(geometry, m));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });

  const prev = gl.getRenderTarget();
  gl.setRenderTarget(target);
  const ready = timed('bake-warmup (submit)', () => gl.compileAsync(scene, camera));
  gl.setRenderTarget(prev);
  await ready;
  performance.measure('bake-warmup (parallel compile)', { start, end: performance.now() });

  // Kept alive until the bakes have taken the programs (disposing the last user of a program deletes it).
  let released = false;
  return () => {
    if (released) return;
    released = true;
    materials.forEach((m) => m.dispose());
    geometry.dispose();
    target.dispose();
  };
}

const KEYS = ['bake-warmup'];

/** Starts the compile as soon as the canvas exists (see utils/prepared.ts); settles when the programs are ready. */
export const prepareBakes = (gl: WebGLRenderer) => prepare(() => warmBakes(gl), KEYS);

/** Mounted once prepareBakes has settled: keeps the programs alive until every bake has used them (`done`). */
export default function BakeWarmup({ done }: { done: boolean }) {
  const gl = useThree((s) => s.gl);
  const release = suspend(() => warmBakes(gl), KEYS);
  // `done`: every stage has mounted, i.e. the bakes have used the programs.
  useEffect(() => {
    if (done) release();
  }, [done, release]);
  return null;
}
