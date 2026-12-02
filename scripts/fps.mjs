// Steady-state FPS at journey positions, measured with rAF and no screenshots running.
// Usage: node scripts/fps.mjs [--url http://localhost:3000] [--progress 0,0.1] [--cpu 4]
import { chromium } from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']);
    return acc;
  }, []),
);
const url = args.url ?? 'http://localhost:3000';
const progress = (args.progress ?? '0,0.1').split(',').map(Number);
const cpu = Number(args.cpu ?? 1);
const off = args.off ? `&off=${args.off}` : '';
const only = args.only; // e.g. --only desktop

const profiles = [
  { name: 'desktop 1440@1 tier3', viewport: { width: 1440, height: 900 }, dpr: 1, mobile: false, tier: 3 },
  { name: 'mobile 390@2 tier2', viewport: { width: 390, height: 844 }, dpr: 2, mobile: true, tier: 2 },
  { name: 'mobile 390@3 tier2', viewport: { width: 390, height: 844 }, dpr: 3, mobile: true, tier: 2 },
];

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const pr of profiles) {
  if (only && !pr.name.startsWith(only)) continue;
  // --tier N overrides every profile's tier (e.g. to measure the low-tier path the site falls back to).
  if (args.tier) {
    pr.tier = Number(args.tier);
    pr.name = pr.name.replace(/tier\d/, `tier${pr.tier}`);
  }
  const ctx = await browser.newContext({ viewport: pr.viewport, deviceScaleFactor: pr.dpr, isMobile: pr.mobile, hasTouch: pr.mobile });
  const page = await ctx.newPage();
  if (cpu > 1) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  }
  await page.goto(`${url}/?shot=1&tier=${pr.tier}${off}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });
  for (const p of progress) {
    await page.evaluate((v) => window.__transition.scrollToProgress(v, true), p);
    await page.waitForTimeout(1500);
    const fps = await page.evaluate(
      () =>
        new Promise((res) => {
          let n = 0;
          const t0 = performance.now();
          const f = () => {
            n++;
            if (performance.now() - t0 < 3000) requestAnimationFrame(f);
            else res(Math.round(n / ((performance.now() - t0) / 1000)));
          };
          requestAnimationFrame(f);
        }),
    );
    const { perf } = await page.evaluate(() => window.__transition.state());
    console.log(`${pr.name}${cpu > 1 ? ` cpu×${cpu}` : ''}  p=${p}  ${fps} fps  calls=${perf.calls}  tris=${perf.triangles}`);
  }
  await ctx.close();
}
await browser.close();
