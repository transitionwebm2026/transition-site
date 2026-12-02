'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, ShaderMaterial, type Mesh } from 'three';
import { PALETTE } from '@/lib/palette';
import { APERTURE_WORLD } from '@/lib/logo';
import { useStore } from '@/lib/store';
import { DIVE, windowAlpha } from '@/lib/timeline';
import { apertureLightFragment, apertureLightVertex } from '../shaders/apertureLight';

/** Light glimpsed through the opening iris; it becomes the warp once we pass the aperture plane. */
export default function ApertureLight() {
  const mesh = useRef<Mesh>(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: apertureLightVertex,
        fragmentShader: apertureLightFragment,
        uniforms: {
          uIntensity: { value: 0 },
          uCore: { value: new Color(PALETTE.holoRim).multiplyScalar(2.2) },
          uHalo: { value: new Color(PALETTE.amber).multiplyScalar(1.2) },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    const k = windowAlpha(useStore.getState().progress, DIVE.beyond);
    mesh.current!.visible = k > 0.001;
    material.uniforms.uIntensity.value = k;
  });

  // Far enough behind the aperture that it reads as distant light, not a blob in front of the lens.
  const size = APERTURE_WORLD.r * 6;
  return (
    <mesh ref={mesh} position={[APERTURE_WORLD.x, APERTURE_WORLD.y, -9]} material={material}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}
