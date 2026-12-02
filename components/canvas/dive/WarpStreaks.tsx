'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  Color,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Mesh,
} from 'three';
import { useStore } from '@/lib/store';
import { WARP } from '@/lib/dive';
import { createRandom } from '@/lib/random';
import { DIVE, windowAlpha } from '@/lib/timeline';
import { createWarpMaterial } from '../materials/warpMaterial';

function buildGeometry() {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(4 * 3), 3));
  g.setAttribute('aCorner', new Float32BufferAttribute([0, -1, 0, 1, 1, -1, 1, 1], 2));
  g.setIndex(new BufferAttribute(new Uint16Array([0, 2, 1, 1, 2, 3]), 1));

  const n = WARP.max;
  const rnd = createRandom(808);
  const streak = new Float32Array(n * 4);
  const look = new Float32Array(n * 4);
  const palette = WARP.colors.map((c) => new Color(c));
  for (let i = 0; i < n; i++) {
    // Radius biased outward so the centre of the tunnel stays open.
    const r = WARP.radius[0] + (WARP.radius[1] - WARP.radius[0]) * Math.sqrt(rnd.next());
    streak.set([rnd.next(), rnd.next() * Math.PI * 2, r, rnd.next()], i * 4);
    const c = palette[rnd.weighted(WARP.colorWeights)];
    look.set([c.r, c.g, c.b, rnd.range(WARP.brightness[0], WARP.brightness[1])], i * 4);
  }
  g.setAttribute('aStreak', new InstancedBufferAttribute(streak, 4));
  g.setAttribute('aLook', new InstancedBufferAttribute(look, 4));
  g.instanceCount = n;
  return g;
}

/** The logo's speed lines become a warp tunnel around the camera between the aperture and the inner world. */
export default function WarpStreaks() {
  const tier = useStore((s) => s.tier);
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(buildGeometry, []);
  const material = useMemo(createWarpMaterial, []);

  useEffect(() => {
    geometry.instanceCount = WARP.count[tier];
  }, [geometry, tier]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((_, delta) => {
    const s = useStore.getState();
    const warp = windowAlpha(s.progress, DIVE.warp);
    // Reduced motion: no warp — the camera cuts from the logo to the ring under a fade instead.
    mesh.current!.visible = warp > 0.001 && !s.off.has('warp') && !s.reducedMotion;
    material.uniforms.uWarp.value = warp;
    material.uniforms.uFlow.value += delta * WARP.flowSpeed * warp * (s.reducedMotion ? 0.2 : 1);
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}
