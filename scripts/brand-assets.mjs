// Takes the clients' logos apart for the branding showcase (components/service/BrandShowcase.tsx).
// Source: one transparent PNG per brand in public/logos/ (not committed: see .gitignore). Output per brand, in
// public/work/brands/<id>/: layer-<n>.webp (all on one artboard, the trimmed logo), logo.webp (the whole logo),
// mark.webp (the symbol alone), icon.webp (the symbol for the gallery tile), type-<n>.webp (the lettering, cut from
// the logo). It also prints each logo's artboard and main colours, for lib/work.ts.
// Usage: node scripts/brand-assets.mjs [id ...]
//
// A logo is split along its own shapes: every separate shape (connected opaque pixels) is a component, and each
// layer takes the components (or the pixels of them) its rule accepts; rules are tried in order, the first match wins.
// Positions are shares of the trimmed logo (0–1). c: the component { cx, cy, x0, y0, x1, y1, area, rgb, lum };
// p: the pixel { x, y, r, g, b, lum, hue, sat }.
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const SRC = 'public/logos';
const OUT = 'public/work/brands';

const isBlue = (p) => p.b > p.g + 40 && p.b > p.r + 80;

const BRANDS = {
  express: {
    file: 'Express Dental Center Logo.png',
    layers: [
      (c) => c.x1 < 0.25 && c.rgb[1] < 100, // the tooth-heart, navy
      (c) => c.x1 < 0.25, // the cyan sweep around it
      (c) => c.cy < 0.65, // EXPRESS
      () => true, // DENTAL CENTER
    ],
    mark: (c) => c.x1 < 0.25,
    type: [[3], [4]],
  },
  haggag: {
    file: 'HAGGAG Design Studio gold logo.png',
    layers: [(c) => c.cy < 0.7, (c) => c.cy < 0.88, () => true],
    mark: (c) => c.cy < 0.7,
    type: [[2], [3]],
  },
  'hi-decor': {
    file: 'HI_DECOR_logo_page-0001-Photoroom.png',
    layers: [
      (c, p) => c.cy < 0.69 && c.lum < 80 && p.lum < 150, // the H and the D
      (c) => c.cy < 0.69, // the lit doorway and pillar
      (c) => c.cy < 0.88, // HI DECOR
      (c) => c.cy < 0.935, // the rule
      () => true, // MOHAMED MAGDY
    ],
    mark: (c) => c.cy < 0.69,
    type: [[3], [5]],
  },
  sea: {
    file: 'logo sea.png',
    layers: [
      (c, p) => c.cy < 0.84 && p.hue >= 185 && p.hue < 250, // the blue ribbon
      (c, p) => c.cy < 0.84 && (p.hue >= 250 || p.hue < 12), // the S
      (c, p) => c.cy < 0.84 && !(p.x > 0.86 && p.y > 0.45) && p.hue >= 12 && p.hue < 62, // the E and the swoosh
      (c) => c.cy < 0.84, // the A
      () => true, // Special Education Academy
    ],
    mark: (c) => c.cy < 0.84,
    type: [[5]],
  },
  'hatem-elsayed': {
    file: 'logo حاتم  السيد.png',
    layers: [
      (c, p) => c.cy < 0.72 && (isBlue(p) || (p.lum > 200 && p.x > 0.5)), // stethoscope and pulse
      (c) => c.cy < 0.72, // the stomach
      (c) => c.cy < 0.89, // Dr.Hatem Elsayed
      () => true, // Gastrointestinal surgery consultant
    ],
    mark: (c) => c.cy < 0.72,
    icon: (c, p) => c.cy < 0.72 && p.x < 0.335,
    type: [[3], [4]],
  },
  'simple-advertising': {
    file: 'logo لات.png',
    layers: [(c) => c.cy < 0.75 && c.rgb[1] < 120, (c) => c.cy < 0.75, () => true],
    mark: (c) => c.cy < 0.75,
    type: [[3]],
  },
  'hybrid-hearts': {
    file: 'logo-Photoroom.png',
    layers: [
      (c) => c.x0 < 0.05 && c.cy < 0.6, // the heart
      (c) => c.cy < 0.68, // HYBRID
      (c) => c.cy < 0.9 && c.x1 < 0.84, // HEARTS
      (c) => c.cy < 0.9, // the pulse line
      () => true, // CARDIAC SURGERY
    ],
    mark: (c) => c.x0 < 0.05 && c.cy < 0.6,
    type: [[2, 3], [5]],
  },
  'physio-well': {
    file: 'logo.png',
    layers: [
      (c) => c.cy < 0.75 && c.area > 30000 && c.x1 < 0.63, // the left arc
      (c) => c.area > 60000 || (c.cy < 0.75 && c.y0 > 0.29 && c.y1 < 0.42 && c.x1 < 0.5), // the figure, its arm
      (c) => c.cy < 0.25 && c.cx > 0.53 && c.area > 5000, // the head
      (c) => c.cy < 0.75, // the spine
      (c) => c.cx < 0.565, // Physio
      () => true, // -well
    ],
    mark: (c) => c.cy < 0.75,
    type: [[5, 6]],
  },
  aura: {
    file: 'Warm taupe dental clinic logo-Photoroom.png',
    layers: [
      (c) => c.cy < 0.85 && c.cx < 0.27, // A
      (c) => c.cy < 0.85 && c.cx < 0.545, // U
      (c) => c.cy < 0.85 && c.cx < 0.725, // R
      (c) => c.cy < 0.85, // A
      (c) => c.x1 - c.x0 > 0.2, // the rules
      () => true, // DENTAL CLINIC
    ],
    mark: (c) => c.cy < 0.85 && c.cx < 0.27,
    type: [[1, 2, 3, 4], [6]],
  },
};

/** The trimmed logo as raw RGBA. */
async function load(file) {
  const { data, info } = await sharp(file).trim().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/** Labels the opaque pixels (alpha ≥ 64) by connected shape, then grows the labels into the faint edges. */
function components({ data, w, h }) {
  const lab = new Int32Array(w * h).fill(-1);
  const q = new Int32Array(w * h);
  const comps = [];
  const near = (p, x) => [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w].filter((n) => n >= 0 && n < w * h);
  for (let i = 0; i < w * h; i++) {
    if (lab[i] >= 0 || data[i * 4 + 3] < 64) continue;
    const id = comps.length;
    let head = 0;
    let tail = 0;
    q[tail++] = i;
    lab[i] = id;
    const s = { n: 0, x: 0, y: 0, x0: w, y0: h, x1: 0, y1: 0, r: 0, g: 0, b: 0 };
    while (head < tail) {
      const p = q[head++];
      const x = p % w;
      const y = (p / w) | 0;
      s.n++;
      s.x += x;
      s.y += y;
      s.r += data[p * 4];
      s.g += data[p * 4 + 1];
      s.b += data[p * 4 + 2];
      s.x0 = Math.min(s.x0, x);
      s.x1 = Math.max(s.x1, x);
      s.y0 = Math.min(s.y0, y);
      s.y1 = Math.max(s.y1, y);
      for (const n of near(p, x)) if (lab[n] < 0 && data[n * 4 + 3] >= 64) (lab[n] = id), (q[tail++] = n);
    }
    const rgb = [s.r / s.n, s.g / s.n, s.b / s.n];
    comps.push({
      area: s.n,
      cx: s.x / s.n / w,
      cy: s.y / s.n / h,
      x0: s.x0 / w,
      y0: s.y0 / h,
      x1: s.x1 / w,
      y1: s.y1 / h,
      rgb,
      lum: 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2],
    });
  }
  let head = 0;
  let tail = 0;
  for (let i = 0; i < w * h; i++) if (lab[i] >= 0) q[tail++] = i;
  while (head < tail) {
    const p = q[head++];
    for (const n of near(p, p % w)) if (lab[n] < 0 && data[n * 4 + 3] > 0) (lab[n] = lab[p]), (q[tail++] = n);
  }
  return { lab, comps };
}

function pixel(data, i, w, h) {
  const r = data[i * 4];
  const g = data[i * 4 + 1];
  const b = data[i * 4 + 2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let hue = 0;
  if (d) hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { x: (i % w) / w, y: ((i / w) | 0) / h, r, g, b, lum: 0.2126 * r + 0.7152 * g + 0.0722 * b, hue: hue * 60, sat: max ? d / max : 0 };
}

/** The pixels a predicate keeps, as a full-artboard RGBA buffer. */
function keep(img, pick) {
  const out = Buffer.alloc(img.data.length);
  for (let i = 0; i < img.w * img.h; i++) if (img.data[i * 4 + 3] && pick(i)) img.data.copy(out, i * 4, i * 4, i * 4 + 4);
  return out;
}

const webp = (buf, img) => sharp(buf, { raw: { width: img.w, height: img.h, channels: 4 } });
const save = async (s, file, max) => {
  // Trimmed parts (the mark, the lettering) are cut to their own box first.
  await s.resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(file);
};

/** The main colours: k-means over the solid pixels, largest first. */
function palette(img, k = 7) {
  const px = [];
  for (let i = 0; i < img.w * img.h; i += 3) if (img.data[i * 4 + 3] > 230) px.push([img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]]);
  let centres = Array.from({ length: k }, (_, j) => px[Math.floor(((j + 0.5) * px.length) / k)]);
  let count = [];
  for (let iter = 0; iter < 25; iter++) {
    const sum = centres.map(() => [0, 0, 0]);
    count = centres.map(() => 0);
    for (const p of px) {
      let best = 0;
      let bd = Infinity;
      centres.forEach((c, j) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < bd) (bd = d), (best = j);
      });
      count[best]++;
      for (let ch = 0; ch < 3; ch++) sum[best][ch] += p[ch];
    }
    centres = centres.map((c, j) => (count[j] ? sum[j].map((v) => v / count[j]) : c));
  }
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  return centres
    .map((c, j) => ({ hex: hex(c), share: count[j] / px.length }))
    .filter((c) => c.share > 0.01)
    .sort((a, b) => b.share - a.share);
}

async function build(id, brand) {
  const img = await load(`${SRC}/${brand.file}`);
  const { lab, comps } = components(img);
  const dir = `${OUT}/${id}`;
  mkdirSync(dir, { recursive: true });

  // Every pixel goes to the first layer whose rule accepts it.
  const layerOf = new Int8Array(img.w * img.h).fill(-1);
  const counts = brand.layers.map(() => 0);
  for (let i = 0; i < img.w * img.h; i++) {
    if (!img.data[i * 4 + 3] || lab[i] < 0) continue;
    const c = comps[lab[i]];
    const p = pixel(img.data, i, img.w, img.h);
    const n = brand.layers.findIndex((rule) => rule(c, p));
    layerOf[i] = n;
    counts[n]++;
  }
  // The artboard: the trimmed logo, scaled so its longer side is at most 1200px. Layers are not trimmed.
  const scale = Math.min(1, 1200 / Math.max(img.w, img.h));
  const W = Math.round(img.w * scale);
  const H = Math.round(img.h * scale);
  for (let n = 0; n < brand.layers.length; n++) {
    await webp(keep(img, (i) => layerOf[i] === n), img)
      .resize(W, H)
      .webp({ quality: 90, alphaQuality: 100, effort: 6 })
      .toFile(`${dir}/layer-${n + 1}.webp`);
  }
  await save(webp(img.data, img), `${dir}/logo.webp`, 1200);

  const part = (rule) =>
    keep(img, (i) => {
      const c = comps[lab[i]];
      return lab[i] >= 0 && rule(c, pixel(img.data, i, img.w, img.h));
    });
  const trimmed = async (buf) => sharp(await webp(buf, img).png().toBuffer()).trim();
  await save(await trimmed(part(brand.mark)), `${dir}/mark.webp`, 800);
  await save(await trimmed(part(brand.icon ?? brand.mark)), `${dir}/icon.webp`, 400);
  for (const [k, layers] of brand.type.entries()) {
    await save(await trimmed(keep(img, (i) => layers.includes(layerOf[i] + 1))), `${dir}/type-${k + 1}.webp`, 900);
  }

  console.log(`\n${id}: artboard ${W}×${H}, layers ${counts.map((c) => c).join(' / ')} px`);
  console.log('  colours:', palette(img).map((c) => `${c.hex} ${(c.share * 100).toFixed(0)}%`).join(', '));
}

const only = process.argv.slice(2);
for (const [id, brand] of Object.entries(BRANDS)) if (!only.length || only.includes(id)) await build(id, brand);
