'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Mesh } from 'three';
import { useStore, type Tier } from '@/lib/store';
import { SKY } from '@/lib/space';
import { VISIBILITY, windowAlpha } from '@/lib/timeline';
import { createSkyBakeMaterial, createSkyDomeMaterial } from '../materials/skyMaterial';
import { bakeCube } from '../utils/bake';

/** Galaxy-band sky: baked once into a cube map (resolution by tier), displayed on a dome that follows the camera. */
export default function Sky() {
  const gl = useThree((s) => s.gl);
  const tier = useStore((s) => s.tier);
  const material = useMemo(() => createSkyDomeMaterial(), []);
  const mesh = useRef<Mesh>(null);

  // Layout effect: the bake is ready before the first frame renders. The bake's resolution costs nothing per frame
  // (one cube lookup), so it is redone only when the tier goes UP (device detection right after load) — never when
  // the runtime monitor steps down, where a re-bake would be a visible hitch at the worst moment.
  const bakeTier = useRef<Tier>(tier);
  if (tier > bakeTier.current) bakeTier.current = tier;
  const quality = bakeTier.current;
  useLayoutEffect(() => {
    const target = bakeCube(gl, createSkyBakeMaterial(SKY.octaves[quality], SKY.grain[quality]), SKY.bakeSize[quality], 'bake-sky');
    material.uniforms.uSky.value = target.texture;
    return () => target.dispose();
  }, [gl, quality, material]);

  useLayoutEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    const a = windowAlpha(useStore.getState().progress, VISIBILITY.space);
    mesh.current!.visible = a > 0.001;
    mesh.current!.position.copy(state.camera.position);
    material.uniforms.uOpacity.value = a;
  });

  return (
    <mesh ref={mesh} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[SKY.radius, 48, 32]} />
    </mesh>
  );
}
