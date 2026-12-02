// Interaction QA for the hologram ring: hover → click → fly-in + flash → service page → back to the same hologram.
// Usage: node scripts/flow.mjs [--url http://localhost:3000] [--ring 2] [--width 1440]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']);
    return acc;
  }, []),
);
const url = args.url ?? 'http://localhost:3000';
const ring = Number(args.ring ?? 2);
const width = Number(args.width ?? 1440);
const height = width < 768 ? 844 : 900;
const out = join('.shots', args.reduced ? 'f-flow-reduced' : 'e-flow');
mkdirSync(out, { recursive: true });

const log = (...m) => console.log(...m);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height }, reducedMotion: args.reduced ? 'reduce' : 'no-preference' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = async (name) => {
  await page.screenshot({ path: join(out, `w${width}-${name}.png`) });
  log('shot', name, '→', page.url());
};
const state = () => page.evaluate(() => window.__transition.state());

await page.goto(`${url}/?shot=1&tier=3`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });

// 1. Arrive at a hologram.
const snaps = [0.55, 0.6625, 0.775, 0.8875, 1];
await page.evaluate((p) => window.__transition.scrollToProgress(p, true), snaps[ring]);
await page.waitForTimeout(2000);
log('ring index', (await state()).ringIndex);

// 2. Hover the front hologram (centre of the frame, a little above).
const cx = width / 2;
const cy = height * 0.42;
await page.mouse.move(cx, cy);
await page.waitForTimeout(900);
log('cursor', await page.evaluate(() => document.body.style.cursor));
await shot('1-hover');

// 3. Click → fly in + flash → route.
await page.mouse.click(cx, cy);
await page.waitForTimeout(650);
await shot('2-flight');
await page.waitForURL(/\/services\//, { timeout: 10_000 });
await page.waitForTimeout(2600);
await shot('3-service');
log('mode', (await state()).mode ?? '(n/a)');

// 4. Back to the ring via the header link.
await page.getByRole('link', { name: 'All services' }).click();
await page.waitForURL((u) => !u.pathname.startsWith('/services'), { timeout: 10_000 });
await page.waitForTimeout(2600);
const s = await state();
log('back at ring index', s.ringIndex, 'progress', s.progress.toFixed(4), 'url', page.url());
await shot('4-back');

// 5. Keyboard: focus the service list and tab through it.
await page.keyboard.press('Tab');
await page.waitForTimeout(300);
log('focused', await page.evaluate(() => document.activeElement?.textContent?.trim()));

await browser.close();
log(errors.length ? `errors:\n${errors.join('\n')}` : 'no page errors');
