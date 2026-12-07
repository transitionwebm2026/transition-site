'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Vector3, type Mesh } from 'three';
import { createRandom } from '@/lib/random';
import { BRIGHT_STARS, STARS } from '@/lib/space';
import { useStore } from '@/lib/store';
import { useBuildTier, type DrawTier } from '../utils/useBuildTier';
import { VISIBILITY, windowAlpha } from '@/lib/timeline';
import { createBrightStarMaterial } from '../materials/deepSpaceMaterials';
import { CENTERED, instancedQuad } from '../utils/instancedQuad';

/** Telescope spikes all share one orientation in a real photograph. */
const SPIKE_ANGLE = 0.14;

/** Built for `top`; heroes first, then the rest in order, so a lower tier draws the first `drawn(tier)`. */
const drawn = (t: DrawTier) => BRIGHT_STARS.heroes.length + BRIGHT_STARS.count[t];

function build(top: DrawTier) {
  const B = BRIGHT_STARS;
  const n = B.count[top];
  const total = n + B.heroes.length;
  const center = new Float32Array(total * 3);
  const star = new Float32Array(total * 4);
  const color = new Float32Array(total * 3);
  const palette = STARS.colors.map((c) => new Color(c));
  const rnd = createRandom(777);
  const d = new Vector3();

  const place = (i: number, tx: number, ty: number, size: number, brightness: number) => {
    d.set(tx, ty, -1).normalize().multiplyScalar(B.radius);
    d.toArray(center, i * 3);
    star[i * 4] = size;
    star[i * 4 + 1] = brightness;
    star[i * 4 + 2] = SPIKE_ANGLE;
    star[i * 4 + 3] = rnd.next();
    // Bright stars lean white / blue-white / warm white (the reddest ones are rarely the brightest).
    const c = palette[rnd.weighted([0.3, 0.35, 0.25, 0.1, 0])];
    c.toArray(color, i * 3);
  };

  B.heroes.forEach((h, i) => place(i, h.at[0], h.at[1], h.size, h.brightness));
  for (let k = 0; k < n; k++) {
    const t = Math.pow(rnd.next(), 2.5);
    place(
      B.heroes.length + k,
      rnd.range(-B.spread[0], B.spread[0]),
      rnd.range(-B.spread[1], B.spread[1]),
      B.size[0] + (B.size[1] - B.size[0]) * t,
      B.brightness[0] + (B.brightness[1] - B.brightness[0]) * t,
    );
  }
  return instancedQuad(CENTERED, total, {
    aCenter: { array: center, size: 3 },
    aStar: { array: star, size: 4 },
    aColor: { array: color, size: 3 },
  });
}

/** The brightest stars, with diffraction spikes — what makes the sky read as a telescope photograph. */
export default function BrightStars() {
  const { tier, built } = useBuildTier();
  const geometry = useMemo(() => build(built), [built]);
  const material = useMemo(createBrightStarMaterial, []);
  const mesh = useRef<Mesh>(null);

  useEffect(() => {
    geometry.instanceCount = drawn(tier);
  }, [geometry, tier]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const s = useStore.getState();
    const a = windowAlpha(s.progress, VISIBILITY.space);
    mesh.current!.visible = a > 0.001;
    const u = material.uniforms;
    u.uOpacity.value = a;
    u.uTime.value += delta * (s.reducedMotion ? 0.15 : 1);
    u.uPixelRatio.value = state.viewport.dpr;
    u.uResolution.value.set(state.size.width * state.viewport.dpr, state.size.height * state.viewport.dpr);
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={-4} />;
}
