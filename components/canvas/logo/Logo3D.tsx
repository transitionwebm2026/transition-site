'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Group, type Mesh } from 'three';
import { suspend } from 'suspend-react';
import { LOGO3D, WORDMARK } from '@/lib/logo';
import { buildLogoGeometry, loadMarkShapes, logoGeometrySteps } from '@/lib/logoShapes';
import { useStore } from '@/lib/store';
import { DIVE, VISIBILITY, easeInOutCubic, ramp, windowAlpha } from '@/lib/timeline';
import { wordmarkAnchor } from '@/lib/wordmarkAnchor';

const corner = new Vector3();
import { createLogo3DMaterial, createMatcap } from '../materials/logo3dMaterial';
import { timed } from '../utils/profile';
import { cachedBuild, prebuild, releaseBuild } from '../utils/buildCache';
import { prepare } from '../utils/prepared';

const easeInOut = (t: number) => t * t * (3 - 2 * t);

const SHAPES = ['mark-shapes'];

/**
 * The mark's outlines, then its geometry built a shape at a time (a few ms per task: it may run while the entrance is
 * still opening). Logo3D then finds the geometry in the build cache.
 */
async function loadAndBuild() {
  const data = await loadMarkShapes();
  await prebuild('logo-3d', () => logoGeometrySteps(data), 6);
  return data;
}

/** Fetches and builds the logo ahead of it mounting (see utils/prepared.ts). */
export const prepareLogo3D = () => prepare(loadAndBuild, SHAPES);

/**
 * The 3D logo: materialises out of the gathered dust, turns to face the camera, sways gently with the pointer
 * (showing its depth) and catches a light sweep. It stays the original logo for the dive: its aperture opens like
 * a real iris and the camera flies through. It also places the HTML wordmark under itself (lib/wordmarkAnchor.ts).
 */
export default function Logo3D() {
  const data = suspend(loadAndBuild, SHAPES);
  const geometry = useMemo(() => cachedBuild('logo-3d', () => timed('logo-3d', () => buildLogoGeometry(data))), [data]);
  const matcap = useMemo(() => createMatcap(), []);
  const material = useMemo(() => createLogo3DMaterial(matcap), [matcap]);
  const group = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);

  useEffect(
    () => () => {
      releaseBuild('logo-3d');
      geometry.dispose();
      material.dispose();
      matcap.dispose();
    },
    [geometry, material, matcap],
  );

  useFrame((state, delta) => {
    const s = useStore.getState();
    const p = s.progress;
    // Grows out of the dust, then stays the original solid logo — through the dive (no dissolve back to dust).
    const reveal = ramp(p, LOGO3D.reveal);
    const vis = windowAlpha(p, VISIBILITY.logo);
    mesh.current!.visible = reveal > 0.001 && vis > 0.001;
    material.uniforms.uReveal.value = easeInOut(reveal);
    // Its own aperture opens for the camera to fly through.
    material.uniforms.uIris.value = easeInOutCubic(ramp(p, DIVE.iris));

    // The wordmark sits under the mark like in the original lockup: as wide as the mark, centred, a small gap below.
    const wm = wordmarkAnchor.el;
    const box = geometry.boundingBox;
    if (wm && box && windowAlpha(p, VISIBILITY.wordmark) > 0.001) {
      const { width, height } = state.size;
      const toPx = (x: number, y: number) => {
        corner.set(x, y, 0).project(state.camera);
        return [((corner.x + 1) / 2) * width, ((1 - corner.y) / 2) * height] as const;
      };
      const [x0, y0] = toPx(box.min.x, box.min.y);
      const [x1] = toPx(box.max.x, box.min.y);
      const w = x1 - x0;
      const y = y0 + WORDMARK.markGap * w;
      const last = wordmarkAnchor.last;
      // Written as "not unchanged" so the initial NaNs count as changed (any comparison with NaN is false).
      const same = Math.abs(last.x - x0) <= 0.25 && Math.abs(last.y - y) <= 0.25 && Math.abs(last.w - w) <= 0.25;
      if (!same) {
        wm.style.transform = `translate3d(${x0.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        wm.style.width = `${w.toFixed(2)}px`;
        wordmarkAnchor.last = { x: x0, y, w };
      }
    }

    // Light sweep crossing the logo every few seconds.
    const t = state.clock.elapsedTime;
    material.uniforms.uSweep.value = s.reducedMotion ? -2 : ((t % LOGO3D.sweepPeriod) / LOGO3D.sweepPeriod) * 3.4 - 1.7;

    // Turn to face the camera while forming; sway with the pointer while held; dead straight for the dive.
    const form = easeInOut(ramp(p, LOGO3D.form));
    const sway = (1 - ramp(p, [0.385, 0.41])) * (s.reducedMotion ? 0 : 1);
    const g = group.current!;
    const ry = MathUtils.lerp(LOGO3D.formRotY, 0, form) + state.pointer.x * LOGO3D.sway.y * sway;
    const rx = -state.pointer.y * LOGO3D.sway.x * sway;
    g.rotation.y = MathUtils.damp(g.rotation.y, ry, 4, delta);
    g.rotation.x = MathUtils.damp(g.rotation.x, rx, 4, delta);
  });

  return (
    <group ref={group}>
      <mesh ref={mesh} geometry={geometry} material={material} />
    </group>
  );
}
