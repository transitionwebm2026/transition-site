'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Mesh, type PerspectiveCamera } from 'three';
import { createRandom } from '@/lib/random';
import { SHOOTING_STARS } from '@/lib/space';
import { useStore } from '@/lib/store';
import { useBuildTier, type DrawTier } from '../utils/useBuildTier';
import { VISIBILITY, windowAlpha } from '@/lib/timeline';
import { createShootingStarMaterial } from '../materials/deepSpaceMaterials';
import { instancedQuad } from '../utils/instancedQuad';

/** Ribbon corners: x 0 = tail, 1 = head; y across. */
const RIBBON: readonly [number, number][] = [
  [0, -1],
  [1, -1],
  [1, 1],
  [0, 1],
];

/** Built for `top`; a lower tier fires only the first emitters. */
function build(top: DrawTier) {
  const S = SHOOTING_STARS;
  const n = S.count[top];
  const emitter = new Float32Array(n * 3);
  const rnd = createRandom(2024);
  for (let i = 0; i < n; i++) {
    const period = rnd.range(S.period[0], S.period[1]);
    // Offsets spread the emitters through their cycles; the first shot comes a second or two after load.
    emitter.set([period, rnd.range(0, period) - 1.5 * (i === 0 ? 1 : 0), rnd.range(1, 100)], i * 3);
  }
  return instancedQuad(RIBBON, n, { aEmitter: { array: emitter, size: 3 } });
}

/**
 * Shooting stars streaking across the sky every few seconds. Fully GPU-driven (each shot is hashed from its emitter
 * and cycle). Not shown with reduced motion.
 */
export default function ShootingStars() {
  const { tier, built } = useBuildTier();
  const geometry = useMemo(() => build(built), [built]);
  const material = useMemo(createShootingStarMaterial, []);
  const mesh = useRef<Mesh>(null);

  useEffect(() => {
    geometry.instanceCount = SHOOTING_STARS.count[tier];
  }, [geometry, tier]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const s = useStore.getState();
    const a = windowAlpha(s.progress, VISIBILITY.space);
    mesh.current!.visible = a > 0.001 && !s.reducedMotion;
    const u = material.uniforms;
    u.uOpacity.value = a;
    u.uTime.value += Math.min(delta, 0.1);
    u.uPixelRatio.value = state.viewport.dpr;
    u.uResolution.value.set(state.size.width * state.viewport.dpr, state.size.height * state.viewport.dpr);
    // Keep the shots inside the current frame (half-extents in tan units), on any screen shape.
    const tanV = Math.tan(MathUtils.degToRad((state.camera as PerspectiveCamera).fov / 2));
    const tanH = tanV * (state.size.width / Math.max(1, state.size.height));
    const S = SHOOTING_STARS;
    u.uArea.value.set(S.area.x[0] * tanH, S.area.x[1] * tanH, S.area.y[0] * tanV, S.area.y[1] * tanV);
    u.uTravel.value.set(S.travel[0] * tanV, S.travel[1] * tanV, S.tail[0] * tanV, S.tail[1] * tanV);
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={-3} />;
}
