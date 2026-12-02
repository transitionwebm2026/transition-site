'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { useStore, type Tier } from '@/lib/store';
import { CLOUDS, CLOUD_BAKE_SIZE, CLOUD_COLORS } from '@/lib/space';
import { VISIBILITY, windowAlpha } from '@/lib/timeline';
import { createCloudBakeMaterial, createCloudMaterial } from '../materials/cloudMaterial';
import { bake2D } from '../utils/bake';

/**
 * Nebula cloud billboards at different depths — the parallax between them sells the volume. Noise baked once.
 * Layers are built for the highest tier seen; when the runtime monitor steps the tier down, the layers above it
 * are only hidden (no rebuild or re-bake mid-visit — that would be a hitch).
 */
export default function Clouds() {
  const gl = useThree((s) => s.gl);
  const tier = useStore((s) => s.tier);
  const group = useRef<Group>(null);
  const meshes = useRef<(Mesh | null)[]>([]);
  const builtFor = useRef<Tier>(tier);
  if (tier > builtFor.current) builtFor.current = tier;
  const quality = builtFor.current;
  const layers = useMemo(
    () =>
      CLOUDS.filter((c) => quality >= c.minTier).map((c) => ({
        ...c,
        material: createCloudMaterial({ intensity: c.intensity, seed: c.seed }),
      })),
    [quality],
  );

  useLayoutEffect(() => {
    const targets = layers.map((l) => {
      const bake = createCloudBakeMaterial({
        colorA: CLOUD_COLORS[l.colors[0]],
        colorB: CLOUD_COLORS[l.colors[1]],
        seed: l.seed,
      });
      const target = bake2D(gl, bake, ...CLOUD_BAKE_SIZE, 'bake-cloud');
      l.material.uniforms.uMap.value = target.texture;
      return target;
    });
    return () => {
      targets.forEach((t) => t.dispose());
      layers.forEach((l) => l.material.dispose());
    };
  }, [gl, layers]);

  useFrame((_, delta) => {
    const s = useStore.getState();
    const a = windowAlpha(s.progress, VISIBILITY.space);
    group.current!.visible = a > 0.001 && layers.length > 0;
    const dt = delta * (s.reducedMotion ? 0.2 : 1);
    layers.forEach((l, i) => {
      l.material.uniforms.uOpacity.value = a;
      l.material.uniforms.uTime.value += dt;
      const m = meshes.current[i];
      if (m) m.visible = s.tier >= l.minTier;
    });
  });

  return (
    <group ref={group}>
      {layers.map((l, i) => (
        <mesh key={i} ref={(el) => void (meshes.current[i] = el)} position={l.position} material={l.material} renderOrder={-5}>
          <planeGeometry args={l.size} />
        </mesh>
      ))}
    </group>
  );
}
