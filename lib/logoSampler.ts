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
 * outline stays crisp. Order is random, so any prefix of the result is a uniform subset (used for tiering): the
 * first n of a larger sample are exactly a sample of n.
 * `rest` is awaited between rows and batches, so the work can be spread over several tasks (see utils/slice.ts).
 */
export async function sampleLogo(count: number, seed = 7, rest: () => Promise<void> = async () => {}): Promise<LogoSamples> {
  const img = await loadImage(MARK_IMAGE.src);
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  await rest();
  const { data } = ctx.getImageData(0, 0, W, H);
  await rest();
  const alpha = (x: number, y: number) => data[(y * W + x) * 4 + 3];

  // Every opaque pixel once, edge pixels twice.
  let pool = new Int32Array(W * H);
  let size = 0;
  for (let y = 1; y < H - 1; y++) {
    // Room for a whole row more (two entries per pixel at most).
    if (size + 2 * W > pool.length) {
      const grown = new Int32Array(pool.length * 2);
      grown.set(pool);
      pool = grown;
    }
    for (let x = 1; x < W - 1; x++) {
      if (alpha(x, y) < ALPHA_MIN) continue;
      const i = y * W + x;
      pool[size++] = i;
      const edge =
        alpha(x - 1, y) < ALPHA_MIN || alpha(x + 1, y) < ALPHA_MIN || alpha(x, y - 1) < ALPHA_MIN || alpha(x, y + 1) < ALPHA_MIN;
      if (edge) pool[size++] = i;
    }
    if ((y & 15) === 0) await rest();
  }

  const rnd = createRandom(seed);
  const points = new Float32Array(count * 3);
  const u = new Float32Array(count);
  const region = new Float32Array(count);
  const ap = LOGO.aperture;
  const apR = ap.r * W * 1.02;

  for (let k = 0; k < count; k++) {
    const i = pool[Math.floor(rnd.next() * size)];
    const px = (i % W) + rnd.next();
    const py = Math.floor(i / W) + rnd.next();
    const uu = px / W;
    const vv = py / H;
    const [wx, wy] = uvToWorld(uu, vv);
    points[k * 3] = wx;
    points[k * 3 + 1] = wy;
    points[k * 3 + 2] = rnd.range(-0.05, 0.05);
    u[k] = uu;
    region[k] = Math.hypot(px - ap.u * W, py - ap.v * H) <= apR ? 1 : 0;
    if ((k & 2047) === 0) await rest();
  }
  return { points, u, region, count };
}
