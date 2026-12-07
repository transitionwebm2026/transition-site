import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  PlaneGeometry,
  RepeatWrapping,
  RGBAFormat,
} from 'three';
import { TERRAIN } from './moon';
import { createRandom } from './random';

/*
 * Seeded 2D value noise (smooth interpolation of a hashed lattice) for terrain undulation and albedo patches.
 * With `period`, the lattice wraps so the noise tiles seamlessly.
 */
function valueNoise(seed: number, period = 0) {
  const hash = (x: number, y: number) => {
    if (period) {
      x = ((x % period) + period) % period;
      y = ((y % period) + period) % period;
    }
    let h = (x * 374761393 + y * 668265263 + seed * 144269) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = fade(x - xi), yf = fade(y - yi);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Classic crater profile in units of its radius: a parabolic bowl plus a raised rim. */
function craterProfile(d: number) {
  const bowl = d < 1 ? d * d - 1 : 0;
  const rim = 0.42 * Math.exp(-Math.pow((d - 1) / 0.24, 2));
  return bowl + rim;
}

/**
 * The lunar surface around the ring: big craters in the geometry, gentle undulation, a level clearing for the
 * holograms, and planetary curvature so the horizon is the curved limb of the Moon (≈37 units away at eye height).
 * `aShade` carries the large-scale albedo variation (darker mare patches).
 * A generator, so loading can run it a piece at a time (components/canvas/utils/slice.ts).
 */
export function* terrainSteps(segments: number) {
  const { size, radius, clearing, craters: C, undulation: U } = TERRAIN;
  const g = new PlaneGeometry(size, size, segments, segments);
  g.rotateX(-Math.PI / 2);
  const rnd = createRandom(1969);
  const noise = valueNoise(11);
  const mareNoise = valueNoise(23);

  const craters: { x: number; z: number; r: number; depth: number }[] = [];
  while (craters.length < C.count) {
    const r = C.radius[0] + (C.radius[1] - C.radius[0]) * Math.pow(rnd.next(), 2.2);
    const x = rnd.range(-size / 2, size / 2);
    const z = rnd.range(-size / 2, size / 2);
    if (Math.hypot(x, z) < clearing[1] + r * 1.3) continue;
    craters.push({ x, z, r, depth: r * C.depth });
  }

  const pos = g.attributes.position as BufferAttribute;
  const shade = new Float32Array(pos.count);
  const heights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    if (i % 2000 === 0) yield;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    heights[i] = (noise(x * U.scale, z * U.scale) - 0.5) * 2 * U.amp + (noise(x * U.scale * 3, z * U.scale * 3) - 0.5) * U.amp * 0.4;
  }
  // Each crater only touches the grid vertices inside its reach (PlaneGeometry rotated −90° about x lays vertex
  // (ix, iz) at x = ix·cell − size/2, z = iz·cell − size/2). ~100× fewer distance checks than testing every crater
  // at every vertex, and the same sum in the same order.
  const cell = size / segments;
  const row = segments + 1;
  const toIndex = (v: number) => (v + size / 2) / cell;
  for (const c of craters) {
    yield;
    const reach = c.r * 1.8;
    const x0 = Math.max(0, Math.floor(toIndex(c.x - reach)));
    const x1 = Math.min(segments, Math.ceil(toIndex(c.x + reach)));
    const z0 = Math.max(0, Math.floor(toIndex(c.z - reach)));
    const z1 = Math.min(segments, Math.ceil(toIndex(c.z + reach)));
    for (let iz = z0; iz <= z1; iz++) {
      for (let ix = x0; ix <= x1; ix++) {
        const i = iz * row + ix;
        const d = Math.hypot(pos.getX(i) - c.x, pos.getZ(i) - c.z) / c.r;
        if (d < 1.8) heights[i] += craterProfile(d) * c.depth;
      }
    }
  }
  for (let i = 0; i < pos.count; i++) {
    if (i % 4000 === 0) yield;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    pos.setY(i, heights[i] * smooth(clearing[0], clearing[1], dist) - (dist * dist) / (2 * radius));
    shade[i] = smooth(0.45, 0.75, mareNoise(x * 0.012 + 3.1, z * 0.012 - 1.7));
  }
  g.setAttribute('aShade', new BufferAttribute(shade, 1));
  yield;
  g.computeVertexNormals();
  return g;
}

/**
 * Tileable small-crater detail: RG = surface slope (normal perturbation), B = relative height (albedo: brighter
 * rims, darker floors). Generated once on the CPU; each crater only touches its own bounding box.
 */
export function* detailSteps(N: number) {
  const { craters: count } = TERRAIN.detail;
  // Authored at 512 px; heights scale with the resolution so per-pixel slopes (the normal map) look the same.
  const k512 = N / 512;
  const H = new Float32Array(N * N);
  const rnd = createRandom(4242);
  const coarse = valueNoise(5, 24);
  const fine = valueNoise(9, 96);
  for (let y = 0; y < N; y++) {
    if (y % 16 === 0) yield;
    for (let x = 0; x < N; x++) {
      // Fine regolith grain; both lattices wrap exactly once across the tile.
      H[y * N + x] =
        ((coarse((x * 24) / N, (y * 24) / N) - 0.5) * 0.25 + (fine((x * 96) / N, (y * 96) / N) - 0.5) * 0.08) * k512;
    }
  }
  for (let k = 0; k < count; k++) {
    if (k % 24 === 0) yield;
    const r = (2 + Math.pow(rnd.next(), 3) * 34) * k512;
    const cx = rnd.next() * N;
    const cy = rnd.next() * N;
    // Varied depth (fresh vs. eroded craters) so the field doesn't read as a repeated stamp.
    const depth = r * (0.025 + 0.05 * rnd.next());
    const R = Math.ceil(r * 1.6);
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        const d = Math.hypot(dx, dy) / r;
        if (d > 1.6) continue;
        const px = (((Math.floor(cx) + dx) % N) + N) % N;
        const py = (((Math.floor(cy) + dy) % N) + N) % N;
        H[py * N + px] += craterProfile(d) * depth;
      }
    }
  }
  const data = new Uint8Array(N * N * 4);
  let min = Infinity, max = -Infinity;
  for (const h of H) { if (h < min) min = h; if (h > max) max = h; }
  const at = (x: number, y: number) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) {
    if (y % 32 === 0) yield;
    for (let x = 0; x < N; x++) {
      const sx = (at(x + 1, y) - at(x - 1, y)) * 0.5;
      const sy = (at(x, y + 1) - at(x, y - 1)) * 0.5;
      const i = (y * N + x) * 4;
      data[i] = Math.max(0, Math.min(255, 128 - sx * 180));
      data[i + 1] = Math.max(0, Math.min(255, 128 - sy * 180));
      data[i + 2] = Math.round(((at(x, y) - min) / (max - min)) * 255);
      data[i + 3] = 255;
    }
  }
  return craterTexture(data, N);
}

/** The crater map's texture, from its N×N RGBA pixels (built here or in lib/moonWorker.ts). */
export function craterTexture(data: Uint8Array, N: number) {
  const t = new DataTexture(data, N, N, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** The ground's geometry from the arrays lib/moonWorker.ts built (the same attributes as terrainSteps' result). */
export function groundGeometry(a: { position: Float32Array; normal: Float32Array; uv: Float32Array; shade: Float32Array; index: Uint16Array | Uint32Array }) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(a.position, 3));
  g.setAttribute('normal', new BufferAttribute(a.normal, 3));
  g.setAttribute('uv', new BufferAttribute(a.uv, 2));
  g.setAttribute('aShade', new BufferAttribute(a.shade, 1));
  g.setIndex(new BufferAttribute(a.index, 1));
  return g;
}
