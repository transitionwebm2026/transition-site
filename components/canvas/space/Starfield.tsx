'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, Color, Float32BufferAttribute, Vector3, type Group } from 'three';
import { useStore, type Tier } from '@/lib/store';
import { useBuildTier, type DrawTier } from '../utils/useBuildTier';
import { createRandom } from '@/lib/random';
import { DUST, NEBULA_BAND, STARS } from '@/lib/space';
import { VISIBILITY, windowAlpha } from '@/lib/timeline';
import { PALETTE } from '@/lib/palette';
import { createStarMaterial } from '../materials/starMaterial';

type Layer = {
  count: Record<Tier, number>;
  radius: readonly [number, number];
  size: readonly [number, number];
  atten: number;
  band?: boolean;
};

const LAYERS: Layer[] = [
  { count: STARS.far.count, radius: STARS.far.radius, size: STARS.far.size, atten: 0 },
  // The Milky Way: far stars concentrated around the galactic band.
  { count: STARS.band.count, radius: STARS.far.radius, size: STARS.far.size, atten: 0, band: true },
  // Mid-layer sizes are in "pixels at depth = scale".
  { count: STARS.mid.count, radius: STARS.mid.radius, size: STARS.mid.size, atten: 1 },
];

/** How many stars a tier draws: the first ones of the buffer (see buildStars). */
const starsAt = (t: DrawTier) => LAYERS.reduce((s, l) => s + l.count[t], 0);

/** Band axes: the band is the circle dot(d, n) = offset; t1/t2 span its plane. */
const bandN = new Vector3(...NEBULA_BAND.normal).normalize();
const bandT1 = new Vector3().crossVectors(bandN, new Vector3(0, 0, 1)).normalize();
const bandT2 = new Vector3().crossVectors(bandN, bandT1);

/**
 * Stars for `top` and every tier below it, in tier order: the lowest tier's stars of every layer first, then what
 * the next tier adds. A lower tier draws only the start of the buffer, so stepping down rebuilds nothing.
 */
function buildStars(top: DrawTier) {
  const total = starsAt(top);
  const pos = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const size = new Float32Array(total);
  const bright = new Float32Array(total);
  const atten = new Float32Array(total);
  const tw = new Float32Array(total * 2);
  const palette = STARS.colors.map((c) => new Color(c));
  const rnd = createRandom(1337);

  const d = new Vector3();
  let i = 0;
  for (let t = 1; t <= top; t++) {
    for (const l of LAYERS) {
      const n = l.count[t as DrawTier] - (t > 1 ? l.count[(t - 1) as DrawTier] : 0);
      for (let k = 0; k < n; k++, i++) {
        const r = rnd.range(l.radius[0], l.radius[1]);
        if (l.band) {
          // Around the band circle, Gaussian across it (Box–Muller).
          const g = Math.sqrt(-2 * Math.log(1 - rnd.next())) * Math.cos(2 * Math.PI * rnd.next());
          const h = Math.max(-0.95, Math.min(0.95, NEBULA_BAND.offset + g * NEBULA_BAND.width * STARS.band.spread));
          const th = rnd.next() * Math.PI * 2;
          const s = Math.sqrt(1 - h * h);
          d.copy(bandT1).multiplyScalar(Math.cos(th) * s).addScaledVector(bandT2, Math.sin(th) * s).addScaledVector(bandN, h);
        } else {
          const th = rnd.next() * Math.PI * 2;
          const ph = Math.acos(2 * rnd.next() - 1);
          d.set(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph));
        }
        pos[i * 3] = d.x * r;
        pos[i * 3 + 1] = d.y * r;
        pos[i * 3 + 2] = d.z * r;
        const c = palette[rnd.weighted(STARS.colorWeights)];
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
        // Power-law brightness: mostly faint, a few bright enough to bloom. Band stars are mostly faint.
        const b = Math.pow(rnd.next(), l.band ? 9 : 6);
        bright[i] = (l.band ? 0.42 : 0.55) + b * 2.6;
        size[i] = (l.size[0] + (l.size[1] - l.size[0]) * Math.pow(rnd.next(), 3)) * (l.atten ? STARS.mid.radius[0] : 1);
        atten[i] = l.atten;
        tw[i * 2] = rnd.range(0.4, 2.2);
        tw[i * 2 + 1] = rnd.range(0, Math.PI * 2);
      }
    }
  }
  return toGeometry(pos, col, size, bright, atten, tw);
}

/** Motes for `top`; they are all alike, so a lower tier draws the first DUST.count[tier]. */
function buildDust(top: DrawTier) {
  const n = DUST.count[top];
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const bright = new Float32Array(n);
  const atten = new Float32Array(n).fill(1);
  const tw = new Float32Array(n * 2);
  const warm = [new Color(PALETTE.amber), new Color(PALETTE.rose), new Color(PALETTE.ink)];
  const rnd = createRandom(4242);
  const { min, max } = DUST.box;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = rnd.range(min[k], max[k]);
    const c = warm[rnd.weighted([0.5, 0.3, 0.2])];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    size[i] = rnd.range(DUST.size[0], DUST.size[1]);
    bright[i] = rnd.range(0.08, 0.28);
    tw[i * 2] = rnd.range(0.2, 0.6);
    tw[i * 2 + 1] = rnd.range(0, Math.PI * 2);
  }
  return toGeometry(pos, col, size, bright, atten, tw);
}

function toGeometry(
  pos: Float32Array,
  col: Float32Array,
  size: Float32Array,
  bright: Float32Array,
  atten: Float32Array,
  tw: Float32Array,
) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aColor', new Float32BufferAttribute(col, 3));
  g.setAttribute('aSize', new Float32BufferAttribute(size, 1));
  g.setAttribute('aBright', new Float32BufferAttribute(bright, 1));
  g.setAttribute('aAtten', new Float32BufferAttribute(atten, 1));
  g.setAttribute('aTwinkle', new Float32BufferAttribute(tw, 2));
  return g;
}

/** Far + mid star layers (one draw call) and a near layer of warm dust motes for foreground parallax. */
export default function Starfield() {
  const { tier, built } = useBuildTier();
  const group = useRef<Group>(null);
  const dustGroup = useRef<Group>(null);
  const stars = useMemo(() => buildStars(built), [built]);
  const dust = useMemo(() => buildDust(built), [built]);
  const starMat = useMemo(() => createStarMaterial({ scale: 1, softness: 5, twinkle: 0.35 }), []);
  const dustMat = useMemo(() => createStarMaterial({ scale: DUST.scale, softness: 1.6, twinkle: 0.4 }), []);

  useEffect(() => {
    stars.setDrawRange(0, starsAt(tier));
    dust.setDrawRange(0, DUST.count[tier]);
  }, [stars, dust, tier]);
  useEffect(() => () => stars.dispose(), [stars]);
  useEffect(() => () => dust.dispose(), [dust]);
  useEffect(
    () => () => {
      starMat.dispose();
      dustMat.dispose();
    },
    [starMat, dustMat],
  );

  useFrame((state, delta) => {
    const s = useStore.getState();
    const a = windowAlpha(s.progress, VISIBILITY.space);
    group.current!.visible = a > 0.001;
    const dt = delta * (s.reducedMotion ? 0.15 : 1);
    for (const m of [starMat, dustMat]) {
      m.uniforms.uOpacity.value = a;
      m.uniforms.uTime.value += dt;
      m.uniforms.uPixelRatio.value = state.viewport.dpr;
    }
    // Dust drifts very slowly so the foreground is never static.
    dustGroup.current!.rotation.y += dt * 0.0035;
    dustGroup.current!.position.y = Math.sin(state.clock.elapsedTime * 0.05) * 0.6;
  });

  return (
    <group ref={group}>
      <points geometry={stars} material={starMat} frustumCulled={false} renderOrder={-4} />
      <group ref={dustGroup}>
        <points geometry={dust} material={dustMat} frustumCulled={false} />
      </group>
    </group>
  );
}
