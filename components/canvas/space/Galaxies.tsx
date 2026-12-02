'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Mesh } from 'three';
import { GALAXIES } from '@/lib/space';
import { useStore, type Tier } from '@/lib/store';
import { VISIBILITY, windowAlpha } from '@/lib/timeline';
import { createGalaxyMaterial } from '../materials/deepSpaceMaterials';
import { CENTERED, instancedQuad } from '../utils/instancedQuad';

function build(tier: Tier) {
  const list = GALAXIES.list.filter((g) => tier >= g.minTier);
  const center = new Float32Array(list.length * 3);
  const shape = new Float32Array(list.length * 4);
  const sizeBright = new Float32Array(list.length * 2);
  const d = new Vector3();
  list.forEach((g, i) => {
    d.set(g.at[0], g.at[1], -1).normalize().multiplyScalar(GALAXIES.radius);
    center.set([d.x, d.y, d.z], i * 3);
    shape.set([g.rot, g.incl, g.type, i * 2.3 + 0.7], i * 4);
    sizeBright.set([g.size, g.brightness], i * 2);
  });
  return instancedQuad(CENTERED, list.length, {
    aCenter: { array: center, size: 3 },
    aShape: { array: shape, size: 4 },
    aSizeBright: { array: sizeBright, size: 2 },
  });
}

/** Distant galaxies: one clear spiral and a few faint smudges — the sense of depth beyond our own galaxy. */
export default function Galaxies() {
  const tier = useStore((s) => s.tier);
  const geometry = useMemo(() => build(tier), [tier]);
  const material = useMemo(createGalaxyMaterial, []);
  const mesh = useRef<Mesh>(null);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    const a = windowAlpha(useStore.getState().progress, VISIBILITY.space);
    mesh.current!.visible = a > 0.001;
    material.uniforms.uOpacity.value = a;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={-6} />;
}
