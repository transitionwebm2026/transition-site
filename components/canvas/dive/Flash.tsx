'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Mesh, type PerspectiveCamera } from 'three';
import { useStore } from '@/lib/store';
import { DIVE, ramp } from '@/lib/timeline';
import { routeFlash } from '@/lib/transition';
import { createFlashMaterial } from '../materials/flashMaterial';

const DISTANCE = 0.5; // just past the near plane (0.1)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Soft light flash that carries the shot from the warp into the inner world.
 * Kept glued to the camera every frame (the default camera is not part of the scene graph).
 */
export default function Flash() {
  const mesh = useRef<Mesh>(null);
  const material = useMemo(createFlashMaterial, []);
  const forward = useMemo(() => new Vector3(), []);

  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const s = useStore.getState();
    // Journey flash (dive) or route flash (flying into a hologram) — whichever is stronger.
    // No dive flash with reduced motion (bright full-frame flashes are exactly what that setting asks to avoid).
    const diveExpand = s.mode === 'journey' && !s.reducedMotion ? easeOutCubic(ramp(s.progress, DIVE.flashExpand)) : 0;
    const diveIntensity =
      MathUtils.smoothstep(diveExpand, 0, 0.15) * (1 - MathUtils.smoothstep(ramp(s.progress, DIVE.flashFade), 0, 1));
    const useRoute = routeFlash.intensity > diveIntensity;
    const expand = useRoute ? routeFlash.expand : diveExpand;
    const intensity = useRoute ? routeFlash.intensity : diveIntensity;
    const m = mesh.current!;
    m.visible = intensity > 0.001 && !s.off.has('flash');
    if (!m.visible) return;

    const cam = state.camera as PerspectiveCamera;
    cam.getWorldDirection(forward);
    m.position.copy(cam.position).addScaledVector(forward, DISTANCE);
    m.quaternion.copy(cam.quaternion);
    const h = 2 * DISTANCE * Math.tan(MathUtils.degToRad(cam.fov / 2));
    m.scale.set(h * cam.aspect, h, 1);

    const u = material.uniforms;
    u.uExpand.value = expand;
    u.uIntensity.value = intensity;
    u.uAspect.value = cam.aspect;
    u.uTime.value += delta;
  });

  return (
    <mesh ref={mesh} material={material} renderOrder={1000} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
