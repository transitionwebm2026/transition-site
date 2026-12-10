// How the scroll feels: a first visit, then the whole journey scrolled with real input (mouse wheel on desktop, a finger
// on the phone profile), every frame timed. Reports frame pacing, where the long frames fell, canvas resizes (each one
// is a visible hitch) and how long the page keeps gliding after the last wheel notch (the "weight" of the scroll).
// Usage: node scripts/scroll-check.mjs [--url http://localhost:3100] [--only desktop|mobile] [--cpu 4] [--early]
// --early: start scrolling as soon as the page can be scrolled, not once the scene is ready.
import { chromium } from 'playwright';

const arg = (k, d) => (process.argv.includes(`--${k}`) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : d);
const url = arg('url', 'http://localhost:3100');
const only = arg('only', '');
const early = process.argv.includes('--early');

const profiles = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, dpr: 1, mobile: false, cpu: 1 },
  { name: 'mobile', viewport: { width: 390, height: 844 }, dpr: 2, mobile: true, cpu: Number(arg('cpu', '4')) },
];

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
for (const pr of profiles) {
  if (only && pr.name !== only) continue;
  const ctx = await browser.newContext({ viewport: pr.viewport, deviceScaleFactor: pr.dpr, isMobile: pr.mobile, hasTouch: pr.mobile });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  if (pr.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: pr.cpu });
  await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
  if (early) await page.waitForFunction(() => !document.querySelector('[data-intro]'), null, { timeout: 60_000 });
  else {
    await page.waitForFunction(() => performance.getEntriesByName('scene-ready').length > 0, null, { timeout: 90_000 });
    await page.waitForTimeout(6000);
  }

  await page.evaluate(() => {
    const log = (window.__scroll = { frames: [], resizes: [], on: true });
    let last = performance.now();
    let width = 0;
    const tick = (t) => {
      if (!log.on) return;
      log.frames.push({ t, dt: t - last, y: window.scrollY });
      last = t;
      const w = document.querySelector('canvas')?.width ?? 0;
      if (width && w && w !== width) log.resizes.push({ from: width, to: w, y: window.scrollY });
      if (w) width = w;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const end = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  let released = 0;
  if (pr.mobile) {
    // Flicks, as a thumb does them.
    for (let i = 0; i < 12 && (await page.evaluate(() => window.scrollY)) < end - 2; i++) {
      await cdp.send('Input.synthesizeScrollGesture', {
        x: 195,
        y: 650,
        yDistance: -420,
        speed: 1100,
        gestureSourceType: 'touch',
      });
      await page.waitForTimeout(250);
    }
  } else {
    await page.mouse.move(720, 450);
    for (let i = 0; i < 90 && (await page.evaluate(() => window.scrollY)) < end * 0.8; i++) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(90);
    }
    released = await page.evaluate(() => performance.now());
  }
  await page.waitForTimeout(3000);

  const r = await page.evaluate(() => {
    window.__scroll.on = false;
    return window.__scroll;
  });
  const frames = r.frames.slice(2);
  const sorted = frames.map((f) => f.dt).sort((a, b) => a - b);
  const pct = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))].toFixed(0);
  const avg = sorted.reduce((s, v) => s + v, 0) / sorted.length;
  const over = (ms) => frames.filter((f) => f.dt > ms).length;
  const worst = [...frames].sort((a, b) => b.dt - a.dt).slice(0, 5);
  console.log(`\n${pr.name}${pr.cpu > 1 ? ` (CPU ×${pr.cpu})` : ''}${early ? ', scrolling at once' : ''}`);
  console.log(`  ${frames.length} frames · avg ${(1000 / avg).toFixed(0)} fps · p95 ${pct(0.95)} ms · p99 ${pct(0.99)} ms`);
  console.log(`  frames > 34 ms: ${over(34)} · > 50 ms: ${over(50)} · > 100 ms: ${over(100)}`);
  console.log(`  worst: ${worst.map((f) => `${f.dt.toFixed(0)} ms @${Math.round((f.y / end) * 100)}%`).join(' · ')}`);
  console.log(`  canvas resizes: ${r.resizes.map((x) => `${x.from}→${x.to} @${Math.round((x.y / end) * 100)}%`).join(', ') || 'none'}`);
  if (released) {
    // Still gliding: the last frame after the last notch on which the page still moved.
    const after = frames.filter((f) => f.t > released);
    let moved = released;
    for (let i = 1; i < after.length; i++) if (Math.abs(after[i].y - after[i - 1].y) >= 1) moved = after[i].t;
    console.log(`  glide after the last wheel notch: ${(moved - released).toFixed(0)} ms`);
  }
  await ctx.close();
}
await browser.close();
