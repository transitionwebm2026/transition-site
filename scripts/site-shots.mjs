// Screenshots of a client website for the Web Development pages (lib/work.ts, `shots`).
//   node scripts/site-shots.mjs <name> <url>
// Writes public/work/sites/<name>-{phone,desktop}-<n>.webp (the whole page, cut into pieces so a phone only decodes
// what is on screen) and <name>-{phone,desktop}-cover.webp (the first screen, for the thumbnails), and records the
// pieces' sizes in lib/siteShots.json. Run it again whenever the site changes.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';

const [name, url] = process.argv.slice(2);
if (!name || !url) throw new Error('usage: node scripts/site-shots.mjs <name> <url>');

const OUT = 'public/work/sites';
mkdirSync(OUT, { recursive: true });

const DEVICES = {
  phone: { options: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, cover: 390 },
  desktop: { options: { viewport: { width: 1280, height: 800 } }, cover: 640 },
};
/** Image pixels per piece. */
const PIECE = 3000;

const MANIFEST = 'lib/siteShots.json';
const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
manifest[name] = {};

const browser = await chromium.launch();
for (const [device, { options, cover }] of Object.entries(DEVICES)) {
  const context = await browser.newContext({ ...options, locale: 'ar-EG', reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 90_000 });
  await page.waitForTimeout(3000);
  // Walk down the page so lazy images load and scroll-in sections appear.
  for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += options.viewport.height * 0.6) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(350);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(2500);

  const first = await page.screenshot();
  await sharp(first).resize({ width: cover }).webp({ quality: 80 }).toFile(`${OUT}/${name}-${device}-cover.webp`);

  const full = await page.screenshot({ fullPage: true });
  const { width, height } = await sharp(full).metadata();
  const pieces = [];
  for (let top = 0; top < height; top += PIECE) {
    const piece = Math.min(PIECE, height - top);
    await sharp(full)
      .extract({ left: 0, top, width, height: piece })
      .webp({ quality: 74 })
      .toFile(`${OUT}/${name}-${device}-${pieces.length + 1}.webp`);
    pieces.push([width, piece]);
  }
  manifest[name][device] = pieces;
  console.log(name, device, `${width}x${height}`, `${pieces.length} pieces`);
  await context.close();
}
await browser.close();
writeFileSync(MANIFEST, JSON.stringify(manifest) + String.fromCharCode(10));
