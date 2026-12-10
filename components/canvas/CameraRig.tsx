'use client';

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { easing } from 'maath';
import { useStore } from '@/lib/store';
import { FRONT_BASE, SERVICE_SHOT } from '@/lib/ring';
import {
  INTRO,
  REDUCED_FADE_MS,
  REDUCED_STATIONS,
  clamp01,
  createShotSample,
  phaseProgress,
  reducedStation,
  sampleShot,
  type ShotSample,
} from '@/lib/timeline';

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Service page: parked close to the front hologram's symbol (landscape: symbol right of centre). */
function serviceShot(aspect: number, out: ShotSample) {
  const { landscape: L, portrait: P, blend } = SERVICE_SHOT;
  const t = MathUtils.smoothstep(aspect, blend[0], blend[1]);
  for (let k = 0; k < 3; k++) {
    out.pos[k] = FRONT_BASE[k] + MathUtils.lerp(P.pos[k], L.pos[k], t);
    out.look[k] = FRONT_BASE[k] + MathUtils.lerp(P.look[k], L.look[k], t);
  }
  out.fov = MathUtils.lerp(P.fov, L.fov, t);
  out.fit = 0;
  out.parallax = 0.12;
  return out;
}

/**
 * Reads journey progress every frame, samples the shot keyframes and damps the camera toward them.
 * On service pages the camera parks at the active hologram instead (the damping turns the switch into a flight).
 * With prefers-reduced-motion it never flies: it holds stations and cuts between them under a fade.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const v = useMemo(
    () => ({
      sample: createShotSample(),
      pos: new Vector3(),
      lookTarget: new Vector3(),
      look: new Vector3(),
      offset: new Vector3(),
      snap: -1,
      /** Reduced motion: the station currently on screen (−1 = none yet) and when its fade-out started. */
      station: -1,
      fadeAt: 0,
    }),
    [],
  );

  useFrame((state, delta) => {
    const s = useStore.getState();
    const { sample, pos, lookTarget, look, offset } = v;
    const aspect = state.size.width / Math.max(1, state.size.height);
    let cut = false;

    if (s.reducedMotion) {
      // Hold a station; when the journey moves on, fade the 3D layer out, cut, fade back in. No flights.
      const key = s.mode === 'service' ? 100 + s.serviceIndex : reducedStation(s.progress);
      const now = performance.now();
      if (v.station === -1) {
        v.station = key;
        cut = true;
      } else if (key !== v.station) {
        if (v.fadeAt === 0) {
          v.fadeAt = now;
          useStore.setState({ sceneFade: true });
        } else if (now - v.fadeAt >= REDUCED_FADE_MS) {
          v.station = key;
          v.fadeAt = 0;
          cut = true;
          useStore.setState({ sceneFade: false });
        }
      } else if (v.fadeAt !== 0) {
        v.fadeAt = 0;
        useStore.setState({ sceneFade: false });
      }
      if (v.station >= 100) serviceShot(aspect, sample);
      else sampleShot(REDUCED_STATIONS[v.station].shotP, sample);
    } else {
      v.station = -1;
      if (s.mode === 'service') serviceShot(aspect, sample);
      else sampleShot(s.progress, sample);
    }
    pos.fromArray(sample.pos);
    lookTarget.fromArray(sample.look);

    // Keep `fit` world units visible horizontally (pulls the camera back on portrait screens).
    if (sample.fit > 0) {
      offset.subVectors(pos, lookTarget);
      const dist = offset.length();
      const visibleW = 2 * dist * Math.tan(MathUtils.degToRad(sample.fov / 2)) * aspect;
      if (visibleW < sample.fit) pos.copy(lookTarget).addScaledVector(offset, sample.fit / visibleW);
    }

    if (!s.reducedMotion) {
      // Intro drift: start further back and ease in after the preloader (space phase only).
      const introT = s.started ? clamp01((performance.now() / 1000 - s.startedAt) / INTRO.duration) : 0;
      const introWeight = 1 - phaseProgress(s.progress, 'space');
      pos.z += INTRO.extraZ * (1 - easeOutExpo(introT)) * introWeight;

      // Never fully still: slow idle drift plus damped pointer parallax.
      const t = state.clock.elapsedTime;
      pos.x += Math.sin(t * 0.13) * 0.12 + state.pointer.x * sample.parallax;
      pos.y += Math.sin(t * 0.17 + 1.3) * 0.08 + state.pointer.y * sample.parallax * 0.6;
    }

    // Reduced motion: the station shot is applied as-is (station changes are hidden by the fade).
    if (v.snap !== s.snapId || cut || s.reducedMotion) {
      v.snap = s.snapId;
      camera.position.copy(pos);
      look.copy(lookTarget);
      camera.fov = sample.fov;
    } else {
      easing.damp3(camera.position, pos, 0.22, delta);
      easing.damp3(look, lookTarget, 0.19, delta);
      camera.fov = MathUtils.damp(camera.fov, sample.fov, 6, delta);
    }
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  });

  return null;
}
