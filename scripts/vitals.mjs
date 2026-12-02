// Cold-load web vitals on a production build: FCP, LCP (+ element), CLS, time until the scene is ready and the
// preloader hands over, and JS transferred. Mobile runs Lighthouse-like throttling (slow 4G + CPU ×4).
// Usage: node scripts/vitals.mjs [--url http://localhost:3100] [--profile]
// --profile: loads with ?profile (bakes sync the GPU) and lists each load step's duration (CPU builds, bakes incl.
// shader compile). The sync itself adds a little, so read the load timeline from a run without it.
import { chromium } from 'playwright';

const base = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://localhost:3100';
const profile = process.argv.includes('--profile');
const url = profile ? `${base}/?profile` : base;

const profiles = [
  { name: 'desktop (no throttling)', viewport: { width: 1440, height: 900 }, dpr: 1, mobile: false },
  {
    name: 'mobile (slow 4G, CPU ×4)',
    viewport: { width: 390, height: 844 },
    dpr: 2,
    mobile: true,
    cpu: 4,
    net: { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
  },
];

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const pr of profiles) {
  const ctx = await browser.newContext({ viewport: pr.viewport, deviceScaleFactor: pr.dpr, isMobile: pr.mobile, hasTouch: pr.mobile });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (pr.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: pr.cpu });
  if (pr.net) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...pr.net });

  await page.addInitScript(() => {
    const v = (window.__vitals = { fcp: 0, lcp: 0, lcpEl: '', cls: 0 });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        v.lcp = e.startTime;
        const el = e.element;
        v.lcpEl = el ? `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('src') || '').trim().slice(0, 24)}"` : '';
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') v.fcp = e.startTime;
    }).observe({ type: 'paint', buffered: true });
  });

  await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
  // The preloader ends on the sound gate: "preloader ready" is when it shows; then enter without sound.
  const gate = page.locator('[data-enter="off"]');
  await gate.waitFor({ state: 'visible', timeout: 60_000 }).catch(() => {});
  if (await gate.isVisible()) await gate.click();
  await page
    .waitForFunction(() => performance.getEntriesByName('scene-started').length > 0, null, { timeout: 60_000 })
    .catch(() => {});
  await page.waitForTimeout(1500);

  const r = await page.evaluate(() => {
    const mark = (n) => Math.round(performance.getEntriesByName(n)[0]?.startTime ?? -1);
    const res = performance.getEntriesByType('resource');
    const js = res.filter((e) => e.name.endsWith('.js'));
    const sum = (list, k) => Math.round(list.reduce((s, e) => s + (e[k] || 0), 0) / 1024);
    return {
      ...window.__vitals,
      chunk: mark('scene-chunk'),
      canvas: mark('canvas-created'),
      ready: mark('scene-ready'),
      gate: mark('scene-gate'),
      started: mark('scene-started'),
      jsKB: sum(js, 'encodedBodySize'),
      jsFiles: js.length,
      totalKB: sum(res, 'encodedBodySize'),
      steps: performance
        .getEntriesByType('measure')
        .map((m) => `${m.name} ${Math.round(m.duration)} ms @${Math.round(m.startTime)}`),
    };
  });
  console.log(`\n${pr.name}`);
  console.log(`  FCP ${Math.round(r.fcp)} ms · LCP ${Math.round(r.lcp)} ms (${r.lcpEl}) · CLS ${r.cls.toFixed(3)}`);
  console.log(
    `  3D chunk ${r.chunk} ms → canvas ${r.canvas} ms → scene ready ${r.ready} ms → preloader ready (sound gate) ${r.gate} ms`,
  );
  console.log(`  JS ${r.jsKB} KB compressed in ${r.jsFiles} files · all resources ${r.totalKB} KB`);
  if (profile) console.log(`  load steps: ${r.steps.join(' · ')}`);
  await ctx.close();
}
await browser.close();
