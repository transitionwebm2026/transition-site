'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { suspend } from 'suspend-react';
import {
  AdditiveBlending,
  BackSide,
  Color,
  MathUtils,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  type Mesh,
  type Texture,
} from 'three';
import { DISC_LIGHT, EARTH, SUN, TERRAIN } from '@/lib/moon';
import { detailSteps, terrainSteps } from '@/lib/moonTerrain';
import { useStore } from '@/lib/store';
import { RING, RING_FOV, VISIBILITY, ringEye, ringLook, windowAlpha } from '@/lib/timeline';
import { STEP } from '@/lib/ring';
import { createEarthBakeMaterial } from '../materials/earthBakeMaterial';
import {
  earthFragment,
  earthVertex,
  moonSkyFragment,
  moonSkyVertex,
  terrainFragment,
  terrainVertex,
} from '../shaders/moon';
import { bake2D } from '../utils/bake';
import { timed } from '../utils/profile';
import { cachedBuild, prebuild, releaseBuild } from '../utils/buildCache';
import { runNow } from '../utils/slice';
import { ringState } from './ringState';

const sunDir = new Vector3(...SUN.dir).normalize();
const sunColor = new Color(SUN.color);

const terrainBuild = (segments: number) => ({
  key: `moon-terrain-${segments}`,
  steps: () => terrainSteps(segments),
});
const cratersBuild = (size: number) => ({ key: `moon-craters-${size}`, steps: () => detailSteps(size) });

/**
 * At load, suspends while the ground and its crater map are built a piece at a time (they would freeze a phone for
 * half a second each); Terrain then finds them in the cache. A later change of tier builds them at once.
 */
export function MoonPrebuild() {
  const tier = useStore.getState().tier;
  suspend(async () => {
    const terrain = terrainBuild(TERRAIN.segments[tier]);
    const craters = cratersBuild(TERRAIN.detail.size[tier]);
    await prebuild(terrain.key, terrain.steps);
    await prebuild(craters.key, craters.steps);
  }, ['moon-prebuild']);
  return null;
}

/** Lunar ground under the ring, lit by the low near-Sun light and by the hologram emitters. */
function Terrain() {
  const tier = useStore((s) => s.tier);
  const segments = TERRAIN.segments[tier];
  const detailSize = TERRAIN.detail.size[tier];
  const { key: terrainKey, steps: terrain } = terrainBuild(segments);
  const { key: detailKey, steps: craters } = cratersBuild(detailSize);
  const geometry = useMemo(
    () => cachedBuild(terrainKey, () => timed('moon-terrain', () => runNow(terrain()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [terrainKey],
  );
  const detail = useMemo(
    () => cachedBuild(detailKey, () => timed('moon-craters', () => runNow(craters()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [detailKey],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: terrainVertex,
        fragmentShader: terrainFragment,
        uniforms: {
          uDetail: { value: detail },
          uSunDir: { value: sunDir },
          uSunColor: { value: sunColor },
          uSunIntensity: { value: SUN.intensity },
          uAlbedo: { value: new Color(TERRAIN.albedo) },
          uAmbient: { value: new Color(TERRAIN.ambient) },
          uMare: { value: TERRAIN.mare },
          uScale: { value: new Vector2(TERRAIN.detail.scaleA, TERRAIN.detail.scaleB) },
          uWeight: { value: new Vector2(TERRAIN.detail.weightA, TERRAIN.detail.weightB) },
          uStrength: { value: TERRAIN.detail.strength },
          uOpacity: { value: 1 },
          uDiscs: { value: Array.from({ length: RING.count }, () => new Vector3()) },
          uDiscK: { value: new Array<number>(RING.count).fill(0) },
          uDiscColor: { value: new Color(DISC_LIGHT.color).multiplyScalar(DISC_LIGHT.intensity) },
          uDiscRadius: { value: DISC_LIGHT.radius },
        },
      }),
    [detail],
  );

  useEffect(
    () => () => {
      releaseBuild(terrainKey);
      geometry.dispose();
    },
    [geometry, terrainKey],
  );
  useEffect(
    () => () => {
      releaseBuild(detailKey);
      detail.dispose();
    },
    [detail, detailKey],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    const s = useStore.getState();
    material.uniforms.uOpacity.value = windowAlpha(s.progress, VISIBILITY.inner);
    // Emitter positions follow the ring rotation (local −z front, rotated around y).
    const r = ringState.rotation;
    for (let i = 0; i < RING.count; i++) {
      const a = i * STEP;
      const lx = RING.radius * Math.sin(a);
      const lz = -RING.radius * Math.cos(a);
      const x = lx * Math.cos(r) + lz * Math.sin(r);
      const z = -lx * Math.sin(r) + lz * Math.cos(r);
      (material.uniforms.uDiscs.value as Vector3[])[i].set(RING.center[0] + x, 0, RING.center[2] + z);
      (material.uniforms.uDiscK.value as number[])[i] = 0.5 + 0.5 * ringState.front[i];
    }
  });

  return <mesh geometry={geometry} material={material} position={[RING.center[0], RING.center[1], RING.center[2]]} />;
}

/** Black sky with the Sun close by; a dome that follows the camera. */
function Sky() {
  const mesh = useRef<Mesh>(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: moonSkyVertex,
        fragmentShader: moonSkyFragment,
        uniforms: {
          uSunDir: { value: sunDir },
          uSunColor: { value: sunColor },
          uDisc: { value: SUN.disc },
          uGlow: { value: SUN.glow },
          uStreak: { value: SUN.streak },
          uOpacity: { value: 1 },
        },
        side: BackSide,
        depthWrite: false,
        depthTest: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame((state) => {
    mesh.current!.position.copy(state.camera.position);
    material.uniforms.uOpacity.value = windowAlpha(useStore.getState().progress, VISIBILITY.inner);
  });
  return (
    <mesh ref={mesh} material={material} renderOrder={-9} frustumCulled={false}>
      <sphereGeometry args={[380, 48, 24]} />
    </mesh>
  );
}

/** Earth as a crescent in the lunar sky: surface baked once, lit by the same sun, with an atmosphere rim. */
function Earth() {
  const gl = useThree((s) => s.gl);
  const globe = useRef<Mesh>(null);
  const light = useMemo(() => sunDir.clone(), []);
  const { surface, halo } = useMemo(() => {
    const uniforms = (halo: number) => ({
      uMap: { value: null as Texture | null },
      uSunDir: { value: light },
      uAtmosphere: { value: new Color(EARTH.atmosphere) },
      uOpacity: { value: 1 },
      uHalo: { value: halo },
    });
    const surface = new ShaderMaterial({ vertexShader: earthVertex, fragmentShader: earthFragment, uniforms: uniforms(0) });
    const halo = new ShaderMaterial({
      vertexShader: earthVertex,
      fragmentShader: earthFragment,
      uniforms: uniforms(1),
      side: BackSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    return { surface, halo };
  }, [light]);
  const geo = useMemo(() => new SphereGeometry(EARTH.radius, 96, 48), []);

  // Bake in a layout effect (ready before the first frame, and StrictMode-safe: a render target disposed by the
  // dev double-mount would otherwise come back empty).
  useLayoutEffect(() => {
    const target = bake2D(gl, createEarthBakeMaterial(), EARTH.texture.width, EARTH.texture.height, 'bake-earth');
    surface.uniforms.uMap.value = target.texture;
    halo.uniforms.uMap.value = target.texture;
    return () => target.dispose();
  }, [gl, surface, halo]);

  useLayoutEffect(
    () => () => {
      surface.dispose();
      halo.dispose();
      geo.dispose();
    },
    [surface, halo, geo],
  );

  // Placed where it should appear in the ring shot for this screen shape (re-placed on resize).
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const position = useMemo(() => {
    const [nx, ny] = EARTH.screen[aspect < 1 ? 'portrait' : 'landscape'];
    const eye = new Vector3(...ringEye);
    const forward = new Vector3(...ringLook).sub(eye).normalize();
    const right = new Vector3().crossVectors(forward, new Vector3(0, 1, 0)).normalize();
    const up = new Vector3().crossVectors(right, forward);
    const tanV = Math.tan(MathUtils.degToRad(RING_FOV / 2));
    const dir = forward.addScaledVector(right, nx * tanV * aspect).addScaledVector(up, ny * tanV).normalize();
    // Earth's light: the sun direction nudged toward the viewer (−dir) for a fuller crescent.
    light.copy(sunDir).addScaledVector(dir, -EARTH.phaseNudge).normalize();
    return eye.addScaledVector(dir, EARTH.distance).toArray();
  }, [aspect, light]);

  useFrame((_, delta) => {
    const s = useStore.getState();
    const k = windowAlpha(s.progress, VISIBILITY.inner);
    surface.uniforms.uOpacity.value = k;
    halo.uniforms.uOpacity.value = k;
    globe.current!.rotation.y += delta * 0.01 * (s.reducedMotion ? 0 : 1);
  });

  return (
    <group position={position}>
      <mesh ref={globe} geometry={geo} material={surface} rotation={[0.35, 2.2, 0]} />
      <mesh geometry={geo} material={halo} scale={1.035} />
    </group>
  );
}

/** Scene 4 setting: the Moon. */
export default function MoonSurface() {
  return (
    <>
      <Sky />
      <Earth />
      <Terrain />
    </>
  );
}
