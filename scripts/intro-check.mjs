// Entrance QA: frame rate while the hero word is converging (the costly part: 30 blurred, additively blended
// light copies) against the settled page in the same session, and the end state (every letter's core opaque,
// light copies gone, descriptor decoded, preloader removed).
// The intro runs --slowmo times slower (default 5) so the measuring window falls inside the convergence.
// Usage: node scripts/intro-check.mjs [--url http://localhost:3000] [--width 1440] [--slowmo 5] [--tier 3]
import { chromium } from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']);
    return acc;
  }, []),
);
const url = args.url ?? 'http://localhost:3000';
const width = Number(args.width ?? 1440);
const slowmo = Number(args.slowmo ?? 5);
const tier = args.tier ?? '3';
// --off exposure: the same run with the plain word, as a baseline.
const off = args.off ? `&off=${args.off}` : '';
const mobile = width < 768;

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({
  viewport: { width, height: mobile ? 844 : 900 },
  deviceScaleFactor: mobile ? 2 : 1,
  isMobile: mobile,
  hasTouch: mobile,
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

const fps = (ms) =>
  page.evaluate(
    (ms) =>
      new Promise((res) => {
        let n = 0;
        let worst = 0;
        let last = performance.now();
        const t0 = last;
        const f = () => {
          const now = performance.now();
          worst = Math.max(worst, now - last);
          last = now;
          n++;
          if (now - t0 < ms) requestAnimationFrame(f);
          else res({ fps: Math.round(n / ((now - t0) / 1000)), worstMs: Math.round(worst) });
        };
        requestAnimationFrame(f);
      }),
    ms,
  );

const live = () => page.evaluate(() => document.querySelectorAll('.exposure-letter.is-live').length);

await page.goto(`${url}/?debug&tier=${tier}&slowmo=${slowmo}${off}`, { waitUntil: 'load' });
const gate = page.locator('[data-enter="off"]');
await gate.waitFor({ state: 'visible', timeout: 90_000 });
await page.waitForTimeout(800 * slowmo);
await gate.click();
// Into the convergence: the word starts 0.75 s (timeline) after the click.
await page.waitForTimeout(1000 * slowmo);
const liveDuring = await live();
const during = await fps(Math.min(3000, 1200 * slowmo));
// Settled: the reveal has finished (≈ 0.75 + 0.4 + 2.1 s timeline) and the idle glitch is rare.
await page.waitForTimeout(Math.max(500, 3600 * slowmo - 1000 * slowmo - 3000));
await page.waitForTimeout(600);
const after = await fps(3000);

const end = await page.evaluate(() => {
  const cores = [...document.querySelectorAll('.exposure-core')].map((e) => Number(getComputedStyle(e).opacity));
  const ghosts = [...document.querySelectorAll('.exposure-ghost')].map((e) => Number(getComputedStyle(e).opacity));
  const desc = document.querySelector('#hero-title')?.closest('section')?.querySelector('p span[aria-hidden]')?.textContent;
  return {
    cores: cores.length,
    coresOpaque: cores.every((o) => o > 0.99),
    ghostsMax: Math.max(...ghosts),
    descriptor: desc,
    preloader: !!document.querySelector('[data-enter]'),
    tier: window.__transition?.state().tier,
  };
});
const liveAfter = await live();

console.log(`width ${width}  slowmo ×${slowmo}  tier ${tier}${off ? `  ${off.slice(1)}` : ''}`);
console.log(`converging: ${during.fps} fps (worst frame ${during.worstMs} ms), ${liveDuring} letters live`);
console.log(`settled:    ${after.fps} fps (worst frame ${after.worstMs} ms), ${liveAfter} letters live`);
console.log(`end state:  ${JSON.stringify(end)}`);
const ok = end.cores === 10 && end.coresOpaque && end.ghostsMax < 0.01 && !end.preloader && liveAfter === 0;
console.log(ok ? 'PASS end state' : 'FAIL end state');
console.log(errors.length ? `errors:\n${errors.join('\n')}` : 'no console errors');
await browser.close();
process.exit(ok ? 0 : 1);
