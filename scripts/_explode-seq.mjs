// Frames of the icon explosion at fixed clock values (the clock runs in real time, too fast for headless shots).
// Usage: node scripts/_explode-seq.mjs <outDir> [width] [E values]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
const width = Number(process.argv[3] ?? 1440);
const values = (process.argv[4] ?? '0,0.06,0.14,0.24,0.36,0.5,0.7,0.9').split(',').map(Number);
mkdirSync(out, { recursive: true });
const mobile = width < 768;
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const context = await browser.newContext({
  viewport: { width, height: mobile ? 844 : 900 },
  deviceScaleFactor: mobile ? 2 : 1,
  isMobile: mobile,
  hasTouch: mobile,
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto('http://localhost:3000/?shot=1&tier=3', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });
await page.evaluate(() => window.__transition.scrollToProgress(0, true));
await page.waitForTimeout(2500);
await page.evaluate(() => window.__transition.explode(0));
await page.evaluate(() => window.__transition.scrollToProgress(0.03, true));
await page.waitForTimeout(800);
for (const E of values) {
  await page.evaluate((v) => window.__transition.explode(v), E);
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(out, `w${width}-E${String(E).replace('.', '_')}.png`) });
  console.log(`E=${E}`);
}
console.log(errors.length ? `errors:\n${errors.join('\n')}` : 'no errors');
await browser.close();
