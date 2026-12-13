'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Vector3,
  type Mesh,
} from 'three';
import { useStore } from '@/lib/store';
import { useBuildTier } from '../utils/useBuildTier';
import { FLYING_ICONS, buildIconAtlas, softenedBrandColor, type FlyingIcon } from '@/lib/icons';
import { createRandom } from '@/lib/random';
import { METEORS } from '@/lib/space';
import { EXPLODE, VISIBILITY, windowAlpha } from '@/lib/timeline';
import { createMeteorMaterial } from '../materials/meteorMaterial';
import { MAX_ORIGINS, explosionOrigins } from './explosionOrigins';
import { sound } from '@/lib/audio/engine';
import { soundCues } from '@/lib/audio/events';

/**
 * An icon "flies past" when it crosses this angle from the view axis (≈ the frame edge) within this depth.
 * Lanes diverge, so only icons on the inner lanes leave the frame this close: ~15% of them, a whoosh every few s.
 */
const PASS_ANGLE = 0.45;
const PASS_DEPTH = 60;

/**
 * Base geometry shared by every instance: trail (part 0), head (1) and its debris grains (2).
 * aVert = corner xy + part; aDebris = grain index (column in the ink texture) + three randoms.
 */
function buildBase(g: InstancedBufferGeometry) {
  const vert: number[] = [];
  const debris: number[] = [];
  const index: number[] = [];
  const rnd = createRandom(31);
  const quad = (corners: number[], part: number, d: [number, number, number, number] = [0, 0, 0, 0]) => {
    const base = vert.length / 3;
    for (let i = 0; i < 4; i++) {
      vert.push(corners[i * 2], corners[i * 2 + 1], part);
      debris.push(...d);
    }
    index.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  };
  const square = [-1, -1, 1, -1, -1, 1, 1, 1];
  quad([0, -1, 0, 1, 1, -1, 1, 1], 0); // ribbon: x 0 → 1 along, y −1 → 1 across
  quad(square, 1); // head
  for (let k = 0; k < METEORS.debris.count; k++) quad(square, 2, [k, rnd.next(), rnd.next(), rnd.next()]);
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(vert.length), 3));
  g.setAttribute('aVert', new Float32BufferAttribute(vert, 3));
  g.setAttribute('aDebris', new Float32BufferAttribute(debris, 4));
  g.setIndex(new BufferAttribute(new Uint16Array(index), 1));
}

/**
 * The icon for the next lane: `angles` holds every lane's angle round the view axis so far (the new one last),
 * `kinds` the icons of the lanes before it. Each lane is a line out from the middle
 * of the screen, so two copies of one icon on lanes a few degrees apart fly one behind the other and read as a
 * single icon stuttering (the client saw it on WhatsApp, then on X and Messenger, when `i % icons` put them there).
 * So: among the icons used least so far (every prefix of lanes, i.e. every tier, shows them all), the one whose
 * nearest copy is furthest round the circle.
 */
function iconFor(angles: readonly number[], kinds: number[], count: number) {
  const i = kinds.length;
  const used = new Array<number>(count).fill(0);
  for (let j = 0; j < i; j++) used[kinds[j]]++;
  const fewest = Math.min(...used);
  let best = -1;
  let bestGap = -1;
  for (let k = 0; k < count; k++) {
    if (used[k] !== fewest) continue;
    let gap = Math.PI;
    for (let j = 0; j < i; j++) {
      if (kinds[j] !== k) continue;
      const a = Math.abs(angles[i] - angles[j]) % (Math.PI * 2);
      gap = Math.min(gap, a > Math.PI ? Math.PI * 2 - a : a);
    }
    if (gap > bestGap + 1e-9) {
      best = k;
      bestGap = gap;
    }
  }
  kinds.push(best);
  return best;
}

/** Lanes around the view axis, streaming toward the camera; fewer through the hero text corner (lower left). */
function buildGeometry(icons: readonly FlyingIcon[], max: number) {
  const g = new InstancedBufferGeometry();
  buildBase(g);
  const rnd = createRandom(2026);
  const start = new Float32Array(max * 3);
  const dir = new Float32Array(max * 3);
  const color = new Float32Array(max * 3);
  const motion = new Float32Array(max * 4);
  const burst = new Float32Array(max * 4);
  const d = new Vector3();

  const angles: number[] = [];
  const kinds: number[] = [];
  for (let i = 0; i < max; i++) {
    let angle = 0;
    do angle = rnd.next() * Math.PI * 2;
    while (angle > Math.PI * 1.05 && angle < Math.PI * 1.45 && rnd.next() > METEORS.heroQuadrantKeep);
    angles.push(angle);
    const k = iconFor(angles, kinds, icons.length);
    const radius = METEORS.radius[0] + (METEORS.radius[1] - METEORS.radius[0]) * Math.sqrt(rnd.next());
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    start.set([x, y, METEORS.zCenter], i * 3);
    d.set(x * METEORS.diverge, y * METEORS.diverge, 1).normalize();
    dir.set([d.x, d.y, d.z], i * 3);
    const c = softenedBrandColor(icons[k].hex, METEORS.warmMix);
    color.set([c.r, c.g, c.b], i * 3);
    motion.set(
      [
        rnd.range(METEORS.speed[0], METEORS.speed[1]),
        rnd.range(METEORS.size[0], METEORS.size[1]),
        rnd.range(0, METEORS.loop),
        rnd.range(METEORS.trail[0], METEORS.trail[1]),
      ],
      i * 4,
    );
    burst.set([rnd.range(METEORS.burst.delay[0], METEORS.burst.delay[1]), METEORS.burst.dur, rnd.next(), k], i * 4);
  }

  g.setAttribute('aStart', new InstancedBufferAttribute(start, 3));
  g.setAttribute('aDir', new InstancedBufferAttribute(dir, 3));
  g.setAttribute('aColor', new InstancedBufferAttribute(color, 3));
  g.setAttribute('aMotion', new InstancedBufferAttribute(motion, 4));
  g.setAttribute('aBurst', new InstancedBufferAttribute(burst, 4));
  g.instanceCount = max;
  return { geometry: g, data: { start, dir, motion, burst } };
}

type FlightData = ReturnType<typeof buildGeometry>['data'];

/** CPU copy of the shader's flight formula: where icon i is for a given flight clock, and whether it is on screen. */
function iconAt(d: FlightData, i: number, flight: number, camZ: number, out: Float32Array, o: number) {
  const { loop } = METEORS;
  const speed = d.motion[i * 4];
  const phase = d.motion[i * 4 + 2];
  const s = ((((phase + flight * speed) % loop) + loop) % loop) - loop / 2;
  for (let k = 0; k < 3; k++) out[o + k] = d.start[i * 3 + k] + d.dir[i * 3 + k] * s;
  const seam = 1 - MathUtils.smoothstep(Math.abs(s) / loop, 0.36, 0.5);
  const inFront = out[o + 2] < camZ - 10;
  return seam > 0.6 && inFront;
}

/** Icons flying out of the depth toward the camera — they all crumble into dust on the first scroll. One draw call. */
export default function Meteors() {
  const { built } = useBuildTier();
  const mesh = useRef<Mesh>(null);
  const icons = FLYING_ICONS;
  const atlas = useMemo(() => buildIconAtlas(icons, METEORS.debris.count), [icons]);
  const material = useMemo(
    () => createMeteorMaterial(atlas.texture, atlas.grid, atlas.ink, icons.length),
    [atlas, icons.length],
  );
  /** The explosion clock (0…1): runs in real time once the scroll has passed the trigger, back when it returns. */
  const clock = useRef(0);
  const { geometry, data } = useMemo(() => buildGeometry(icons, METEORS.count[3]), [icons]);
  /** Icons chosen as explosion origins (the ones on screen when the first scroll happened). */
  const chosen = useRef<number[]>([]);
  const tmp = useMemo(() => new Float32Array(3), []);
  /** Per icon, last angular distance from the view axis (tan units) — for fly-by sound cues. */
  const lastAngle = useRef(new Float32Array(0));

  // As many icons as the highest tier seen: a step down mid-flight must not make icons vanish (it read as the icons
  // cutting out). Tiering only changes how many instances are drawn — no rebuild.
  useEffect(() => {
    geometry.instanceCount = METEORS.count[built];
  }, [geometry, built]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      atlas.texture.dispose();
      atlas.ink.dispose();
    },
    [geometry, material, atlas],
  );

  useFrame((state, delta) => {
    const s = useStore.getState();
    const vis = windowAlpha(s.progress, VISIBILITY.meteors);
    // Real time, not scrubbed: past the trigger the icons crumble at their own pace, however fast the scroll.
    const { duration, back } = METEORS.clock;
    const fired = s.progress > EXPLODE.start;
    clock.current = fired ? Math.min(1, clock.current + delta / duration) : Math.max(0, clock.current - delta / back);
    if (explosionOrigins.hold !== null) clock.current = explosionOrigins.hold;
    const E = clock.current;
    explosionOrigins.E = E;
    // Nothing left to draw once every icon has crumbled.
    mesh.current!.visible = vis > 0.001 && E < 1 && !s.off.has('icons');
    const u = material.uniforms;
    u.uOpacity.value = vis;
    u.uExplode.value = E;
    u.uBlast.value = METEORS.debris.blast * (s.reducedMotion ? 0.35 : 1);
    // The flight clock brakes to a stop as the explosion begins (burst origins stay put; nothing jumps).
    const brake = 1 - MathUtils.smoothstep(E, 0, 0.12);
    u.uFlight.value += delta * (s.reducedMotion ? 0.25 : 1) * brake;

    // Explosion origins for the logo particles: pick the on-screen icons when the explosion starts, then
    // publish their live positions (they are braking to a stop) every frame.
    const active = geometry.instanceCount;
    const camZ = state.camera.position.z;
    if (E <= 0) chosen.current = [];
    else if (chosen.current.length === 0) {
      for (let i = 0; i < active; i++) if (iconAt(data, i, u.uFlight.value, camZ, tmp, 0)) chosen.current.push(i);
      if (chosen.current.length === 0) for (let i = 0; i < active; i++) chosen.current.push(i);
    }
    // Sound: an icon leaving the frame while close and big is "flying past" — cue a whoosh on its side.
    if (sound.active && E <= 0 && vis > 0.001) {
      if (lastAngle.current.length !== active) lastAngle.current = new Float32Array(active);
      for (let i = 0; i < active; i++) {
        iconAt(data, i, u.uFlight.value, camZ, tmp, 0);
        const depth = camZ - tmp[2];
        const r = Math.hypot(tmp[0], tmp[1]);
        const angle = depth > 0.5 ? r / depth : 9;
        if (lastAngle.current[i] < PASS_ANGLE && angle >= PASS_ANGLE && depth < PASS_DEPTH) {
          soundCues.passes.push({ pan: tmp[0] / Math.max(r, 1e-3), strength: 1 - depth / PASS_DEPTH });
        }
        lastAngle.current[i] = angle;
      }
    }

    const list = chosen.current;
    explosionOrigins.count = Math.min(list.length, MAX_ORIGINS);
    for (let j = 0; j < explosionOrigins.count; j++) {
      iconAt(data, list[j], u.uFlight.value, camZ, explosionOrigins.positions, j * 3);
      explosionOrigins.delays[j] = data.burst[list[j] * 4];
    }
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}
