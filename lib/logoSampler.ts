import { LOGO } from './timeline';
import { MARK_IMAGE, uvToWorld } from './logo';
import { createRandom } from './random';

export type LogoSamples = {
  /** World xyz of each sample on the mark (z has a little depth jitter). */
  points: Float32Array;
  /** Normalised u (0 left … 1 right) — used to sweep the assembly left → right. */
  u: Float32Array;
  /** 1 inside the aperture, 0 elsewhere. */
  region: Float32Array;
  count: number;
};

const ALPHA_MIN = 140;

async function loadImage(src: string) {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  await img.decode();
  return img;
}

/**
 * Samples points on the mark from the PNG alpha (no SVG available). Edge pixels are weighted ×2 so the
 * outline stays crisp. Order is random, so any prefix of the result is a uniform subset (used for tiering).
 */
export async function sampleLogo(count: number, seed = 7): Promise<LogoSamples> {
  const img = await loadImage(MARK_IMAGE.src);
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, W, H);
  const alpha = (x: number, y: number) => data[(y * W + x) * 4 + 3];

  const pool: number[] = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (alpha(x, y) < ALPHA_MIN) continue;
      const i = y * W + x;
      pool.push(i);
      const edge =
        alpha(x - 1, y) < ALPHA_MIN || alpha(x + 1, y) < ALPHA_MIN || alpha(x, y - 1) < ALPHA_MIN || alpha(x, y + 1) < ALPHA_MIN;
      if (edge) pool.push(i);
    }
  }

  const rnd = createRandom(seed);
  const points = new Float32Array(count * 3);
  const u = new Float32Array(count);
  const region = new Float32Array(count);
  const ap = LOGO.aperture;
  const apR = ap.r * W * 1.02;

  for (let k = 0; k < count; k++) {
    const i = pool[Math.floor(rnd.next() * pool.length)];
    const px = (i % W) + rnd.next();
    const py = Math.floor(i / W) + rnd.next();
    const uu = px / W;
    const vv = py / H;
    const [wx, wy] = uvToWorld(uu, vv);
    points.set([wx, wy, rnd.range(-0.05, 0.05)], k * 3);
    u[k] = uu;
    region[k] = Math.hypot(px - ap.u * W, py - ap.v * H) <= apR ? 1 : 0;
  }
  return { points, u, region, count };
}
