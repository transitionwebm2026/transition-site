// Hitches on a first visit: fresh load, wait (as a visitor reading the gate would), then scroll smoothly through
// the explosion, the logo and the dive into the Moon, recording every frame time. Reports the worst frames —
// a shader compiling on first sight shows up here as a 100+ ms frame.
// Usage: node scripts/hitch-check.mjs [--url http://localhost:3000] [--tier 2] [--off precompile] [--from 0.38 --to 0.62]
import { chromium } from 'playwright';

const arg = (k, d) => (process.argv.includes(`--${k}`) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : d);
const url = arg('url', 'http://localhost:3000');
const tier = arg('tier', '2');
const off = arg('off', '');
const from = Number(arg('from', '0'));
const to = Number(arg('to', '0.62'));

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const q = new URLSearchParams({ shot: '1', tier, ...(off ? { off } : {}) });
await page.goto(`${url}/?${q}`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });
await page.evaluate((p) => window.__transition.scrollToProgress(p, true), from);
await page.waitForTimeout(3000);
const precompile = await page.evaluate(() => {
  const m = performance.getEntriesByName('precompile (background)')[0];
  return m ? `precompile finished in ${Math.round(m.duration)} ms (at ${Math.round(m.startTime + m.duration)} ms)` : 'precompile not finished (or off)';
});

const frames = await page.evaluate(
  ({ to }) =>
    new Promise((res) => {
      const times = [];
      let last = performance.now();
      let raf = 0;
      const tick = (t) => {
        times.push({ dt: t - last, p: window.__transition.state().progress });
        last = t;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      window.__transition.scrollToProgress(to, false);
      setTimeout(() => {
        cancelAnimationFrame(raf);
        res(times.slice(2));
      }, 9000);
    }),
  { to },
);
await browser.close();

const sorted = [...frames].sort((a, b) => b.dt - a.dt);
const over = (ms) => frames.filter((f) => f.dt > ms).length;
const avg = frames.reduce((s, f) => s + f.dt, 0) / frames.length;
console.log(`tier ${tier}${off ? ` off=${off}` : ''}: ${frames.length} frames, avg ${avg.toFixed(1)} ms (${(1000 / avg).toFixed(0)} fps) — ${precompile}`);
console.log(`  worst: ${sorted.slice(0, 5).map((f) => `${f.dt.toFixed(0)} ms @p${f.p.toFixed(3)}`).join(' · ')}`);
console.log(`  frames > 50 ms: ${over(50)} · > 100 ms: ${over(100)}`);
