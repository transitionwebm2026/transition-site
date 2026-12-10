// Smaller copies of every picture under public/work, so a phone downloads what its screen needs and not the full
// file, and a version for each picture, so browsers keep it for a year (next.config.ts) and fetch it again only when
// it changes.
//   node scripts/images.mjs        (also runs before `npm run build`)
// For each <name>.webp it writes <name>.w<W>.webp at the widths in LADDER below the picture's own, and records
// [width, height, version, widths, colour] in lib/images.json, which components/ui/Img.tsx and lib/img.ts read.
// Run it after adding or replacing a picture; pictures that have not changed are skipped. Video posters (a .webp
// beside an .mp4 of the same name) only get a version: a <video> poster cannot pick a size. So do the videos, as
// [0, 0, version, []]: a replaced video gets a new URL, and an unchanged one is never asked for again.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, relative, sep } from 'node:path';

const ROOT = 'public';
const DIRS = ['work'];
const MANIFEST = 'lib/images.json';
/** Widths (px) of the smaller copies; a picture gets those up to 85% of its own width. */
const LADDER = [240, 360, 540, 720, 960];
/** Website screenshots are only ever shown screen-wide, inside the device viewer: they need no small copies. */
const SHOT_LADDER = [720, 960];
const VARIANT = /\.w(\d+)\.webp$/;

const variantOf = (file, w) => file.replace(/\.webp$/, `.w${w}.webp`);
const widthsFor = (key, file, width) => {
  if (existsSync(file.replace(/\.webp$/, '.mp4'))) return [];
  const ladder = key.startsWith('/work/sites/') && !key.endsWith('-cover.webp') ? SHOT_LADDER : LADDER;
  return ladder.filter((w) => w <= width * 0.85);
};

let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('images: sharp is not installed; new pictures are served as they are.');
}

const before = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
const sources = [];
const variants = [];
const videos = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (VARIANT.test(entry.name)) variants.push(path);
    else if (entry.name.endsWith('.webp')) sources.push(path);
    else if (entry.name.endsWith('.mp4')) videos.push(path);
    else if (/\.(png|jpe?g|gif|avif)$/i.test(entry.name)) console.warn(`images: ${path} is not webp; convert it.`);
  }
};
for (const dir of DIRS) walk(join(ROOT, dir));

const manifest = {};
let made = 0;

async function prepare(file) {
  const key = '/' + relative(ROOT, file).split(sep).join('/');
  const buffer = readFileSync(file);
  const version = createHash('sha1').update(buffer).digest('hex').slice(0, 8);
  const old = before[key];
  if (
    old &&
    old[2] === version &&
    String(old[3]) === String(widthsFor(key, file, old[0])) &&
    old[3].every((w) => existsSync(variantOf(file, w)))
  ) {
    manifest[key] = old;
    return;
  }
  if (!sharp) return;
  const image = sharp(buffer);
  const { width, height, hasAlpha } = await image.metadata();
  const widths = widthsFor(key, file, width);
  for (const w of widths) {
    await sharp(buffer).resize({ width: w }).webp({ quality: 80, alphaQuality: 90, effort: 5 }).toFile(variantOf(file, w));
    made++;
  }
  const entry = [width, height, version, widths];
  // An opaque picture's main colour fills its box while it loads.
  if (!hasAlpha) {
    const { dominant } = await image.stats();
    entry.push('#' + [dominant.r, dominant.g, dominant.b].map((c) => c.toString(16).padStart(2, '0')).join(''));
  }
  manifest[key] = entry;
}

// A few at a time: encoding is CPU-bound.
const queue = [...sources];
await Promise.all(
  Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => {
    while (queue.length) await prepare(queue.shift());
  }),
);

for (const file of videos) {
  const key = '/' + relative(ROOT, file).split(sep).join('/');
  manifest[key] = [0, 0, createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 8), []];
}

// Copies whose picture is gone, or that its width no longer calls for.
let removed = 0;
for (const file of variants) {
  const w = Number(file.match(VARIANT)[1]);
  const source = file.replace(VARIANT, '.webp');
  const entry = manifest['/' + relative(ROOT, source).split(sep).join('/')];
  if (!existsSync(source) || (entry && !entry[3].includes(w))) {
    unlinkSync(file);
    removed++;
  }
}

const keys = Object.keys(manifest).sort();
const json = `{\n${keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(manifest[k])}`).join(',\n')}\n}\n`;
if (json !== (existsSync(MANIFEST) ? readFileSync(MANIFEST, 'utf8') : '')) writeFileSync(MANIFEST, json);
console.log(`images: ${keys.length - videos.length} pictures and ${videos.length} videos, ${made} copies made, ${removed} removed.`);
