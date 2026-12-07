'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, Float32BufferAttribute, type Points } from 'three';
import { useStore } from '@/lib/store';
import { useBuildTier } from '../utils/useBuildTier';
import { ASSEMBLY, LOGO3D } from '@/lib/logo';
import type { LogoSamples } from '@/lib/logoSampler';
import { createRandom } from '@/lib/random';
import { ramp } from '@/lib/timeline';
import { createLogoParticlesMaterial } from '../materials/logoParticlesMaterial';
import { explosionOrigins } from '../space/explosionOrigins';
import { createAssembleTracker, stepAssemble } from './assemble';
import { useLogoSamples } from './useLogoSamples';

function buildGeometry(samples: LogoSamples) {
  const n = samples.count;
  const rnd = createRandom(99);
  const burst = new Float32Array(n * 4);
  const ctrl = new Float32Array(n * 4);
  const delay = new Float32Array(n);
  const size = new Float32Array(n);
  const seed = new Float32Array(n);
  const { burst: B, curve, particleDelay: d, particleSize } = ASSEMBLY;

  for (let i = 0; i < n; i++) {
    // Direction: uniform on the sphere; distance skewed a little short so each icon keeps a denser core.
    const z = rnd.range(-1, 1);
    const a = rnd.next() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    burst[i * 4] = r * Math.cos(a);
    burst[i * 4 + 1] = r * Math.sin(a);
    burst[i * 4 + 2] = z;
    burst[i * 4 + 3] = B.distance[0] + (B.distance[1] - B.distance[0]) * Math.pow(rnd.next(), B.skew);
    // Control offset (a gentle swirl on the way into the mark) + which icon this particle comes from.
    ctrl[i * 4] = rnd.range(-curve.x, curve.x);
    ctrl[i * 4 + 1] = rnd.range(-curve.y, curve.y);
    ctrl[i * 4 + 2] = rnd.range(curve.z[0], curve.z[1]);
    ctrl[i * 4 + 3] = rnd.next();
    delay[i] = rnd.range(d.min, d.max);
    size[i] = rnd.range(particleSize[0], particleSize[1]);
    seed[i] = rnd.next();
  }

  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(samples.points, 3));
  g.setAttribute('aBurst', new Float32BufferAttribute(burst, 4));
  g.setAttribute('aCtrl', new Float32BufferAttribute(ctrl, 4));
  g.setAttribute('aDelay', new Float32BufferAttribute(delay, 1));
  g.setAttribute('aSize', new Float32BufferAttribute(size, 1));
  g.setAttribute('aRegion', new Float32BufferAttribute(samples.region, 1));
  g.setAttribute('aSeed', new Float32BufferAttribute(seed, 1));
  return g;
}

/**
 * The icons' dust becomes the logo: thousands of grains blow out of the crumbling icons and fill the screen; most
 * swirl into the mark, the rest drift and thin out. Once the original 3D logo has formed over them they fade out
 * completely — the logo stays solid from there on, through the dive.
 */
export default function LogoParticles() {
  const { tier, built } = useBuildTier();
  const samples = useLogoSamples(built);
  const points = useRef<Points>(null);
  const geometry = useMemo(() => buildGeometry(samples), [samples]);
  const material = useMemo(() => createLogoParticlesMaterial(), []);
  const tracker = useMemo(createAssembleTracker, []);

  // Sampled for the highest tier seen; a lower one draws a prefix of the (randomly ordered) samples — no rebuild.
  useEffect(() => {
    geometry.setDrawRange(0, ASSEMBLY.particles.count[tier]);
  }, [geometry, tier]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    const s = useStore.getState();
    const A = stepAssemble(tracker, delta);
    const p = s.progress;
    // The explosion clock of the icons (real time, published by <Meteors />): the dust leaves with its icon.
    const E = explosionOrigins.E;
    // Gone once the solid logo has replaced it.
    const vis = 1 - ramp(p, LOGO3D.particlesUnder);
    points.current!.visible = E > 0 && vis > 0.001;
    const u = material.uniforms;
    u.uAssemble.value = A;
    u.uExplode.value = E;
    // Where the icons are exploding (published by <Meteors />).
    const o = explosionOrigins;
    u.uOriginCount.value = Math.max(1, o.count);
    for (let j = 0; j < o.count; j++) {
      u.uOrigins.value[j].set(o.positions[j * 3], o.positions[j * 3 + 1], o.positions[j * 3 + 2]);
      u.uOriginDelay.value[j] = o.delays[j];
    }
    u.uOpacity.value = vis;
    u.uTime.value += delta * (s.reducedMotion ? 0.2 : 1);
    u.uBreath.value = s.reducedMotion ? 0 : 1;
    u.uPixelRatio.value = state.viewport.dpr;
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}
