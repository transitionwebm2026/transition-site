// Checks that the journey never rests inside the dive flash, that it rests anywhere else, and that a `/?ring=slug`
// link lands on that hologram. (The ring itself no longer snaps with the scroll: it turns on its own, see
// ring-check.mjs.)
// Usage: node scripts/snap-check.mjs [--url http://localhost:3000]
import { chromium } from 'playwright';

const url = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://localhost:3000';
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${url}/?shot=1&tier=2`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });

const cases = [
  { from: 0.47, to: 0.525, name: 'forward out of the flash → the ring', ok: (p) => p >= 0.549 },
  { from: 0.55, to: 0.52, name: 'backward out of the flash → the open iris', ok: (p) => Math.abs(p - 0.49) < 0.004 },
  { from: 0.2, to: 0.3, name: 'no snap outside the flash', ok: (p) => Math.abs(p - 0.3) < 0.004 },
];
for (const c of cases) {
  await page.evaluate((p) => window.__transition.scrollToProgress(p, true), c.from);
  await page.waitForTimeout(800);
  await page.evaluate((p) => window.__transition.scrollToProgress(p, false), c.to);
  await page.waitForTimeout(4200);
  const { progress } = await page.evaluate(() => window.__transition.state());
  check(`${c.name}`, c.ok(progress), `${c.from} → ${c.to}: rested at ${progress.toFixed(4)}`);
}

// Fresh load straight onto a hologram.
await page.goto(`${url}/?ring=web-development&shot=1&tier=2`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });
await page.waitForTimeout(1500);
const s = await page.evaluate(() => window.__transition.state());
check('/?ring=web-development → its hologram at the ring', s.progress >= 0.549 && s.ringIndex === 3, `ring ${s.ringIndex}, progress ${s.progress.toFixed(4)}`);
await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall snap checks passed');
process.exit(failed ? 1 : 0);
