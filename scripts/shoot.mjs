// Visual verification: screenshots of the journey at several scroll positions and widths.
// Usage: node scripts/shoot.mjs --name a-skeleton [--url http://localhost:3000] [--widths 1440,390]
//        [--progress 0,0.1,0.25] [--tier 3] [--hud] [--off post,warp] [--burst 12]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']);
    return acc;
  }, []),
);

const url = args.url ?? 'http://localhost:3000';
const name = args.name ?? 'latest';
const widths = (args.widths ?? '1440,390').split(',').map(Number);
const progress = (args.progress ?? '0,0.08,0.2,0.3,0.4,0.47,0.52,0.55,0.6625,0.775,1').split(',').map(Number);
const tier = args.tier ?? '3';
const settle = Number(args.settle ?? 1800);
const out = join('.shots', name);
mkdirSync(out, { recursive: true });

// --nowebgl: launch without any 3D APIs to verify the static fallback.
const browser = await chromium.launch({
  args: args.nowebgl
    ? ['--disable-3d-apis', '--disable-webgl']
    : ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-unsafe-swiftshader'],
});

const report = { url, tier, shots: [], errors: [] };

for (const width of widths) {
  const mobile = width < 768;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: args.reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') report.errors.push(`[${width}] ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => report.errors.push(`[${width}] pageerror: ${e.message}`));

  // --intro: real first-visit sequence (preloader → wipe → hero reveal) captured over time, no shot mode.
  if (args.intro) {
    // --slowmo N: GSAP runs N× slower, so the frames (still labelled in real ms) can be read at timeline time ms/N.
    const iq = new URLSearchParams({ tier, debug: '1', ...(args.slowmo ? { slowmo: args.slowmo } : {}) });
    await page.goto(`${url}/?${iq}`, { waitUntil: 'commit' });
    await page.evaluate(() => {
      const hud = document.querySelector('pre');
      if (hud?.parentElement) hud.parentElement.style.display = 'none';
    }).catch(() => {});
    // The preloader ends on the sound gate: frames are timed from the visitor's click (without sound).
    const gate = page.locator('[data-enter="off"]');
    await gate.waitFor({ state: 'visible', timeout: 60_000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(out, `w${width}-intro-gate.png`) });
    await gate.click();
    const t0 = Date.now();
    for (const ms of (args.intro === 'true' ? '250,700,1300,2200,4000' : args.intro).split(',').map(Number)) {
      await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0)));
      const file = `w${width}-intro-${ms}ms.png`;
      await page.screenshot({ path: join(out, file) });
      console.log(file);
    }
    await context.close();
    continue;
  }

  const q = new URLSearchParams({ shot: '1', tier });
  if (args.hud) q.set('debug', '1');
  if (args.off) q.set('off', args.off); // e.g. --off post (isolate the raw render from the post stack)

  // --path services/x: shoot a page (first screen, then one screen down) instead of journey positions.
  // (Leading slash optional — Git Bash on Windows rewrites "/services/x" into a filesystem path.)
  if (args.path) {
    const path =
      args.path === 'home' ? '/' : '/' + args.path.replace(/^.*?(services\/|\/)/, (m, g) => (g === '/' ? '' : g)).replace(/^\//, '');
    await page.goto(`${url}${path}?${q}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });
    const base = args.path.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
    for (const [k, y] of [['top', 0], ['down', 1]]) {
      await page.evaluate((f) => window.scrollTo(0, f * window.innerHeight), y);
      await page.waitForTimeout(settle + 800);
      const file = `w${width}-${base}-${k}.png`;
      await page.screenshot({ path: join(out, file) });
      console.log(file);
    }
    await context.close();
    continue;
  }

  await page.goto(`${url}/?${q}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 90_000 });

  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
  });
  report.renderer = renderer;

  for (const p of progress) {
    if (args.from) {
      // Reverse/forward check: jump to --from, then scroll smoothly (as a visitor would) to p.
      await page.evaluate((v) => window.__transition.scrollToProgress(v, true), Number(args.from));
      await page.waitForTimeout(1500);
      await page.evaluate((v) => window.__transition.scrollToProgress(v, false), p);
      await page.waitForTimeout(2200);
    } else {
      await page.evaluate((v) => window.__transition.scrollToProgress(v, true), p);
    }
    await page.waitForTimeout(settle);
    const file = `w${width}-p${String(p).replace('.', '_')}.png`;
    await page.screenshot({ path: join(out, file) });
    // --burst N: N more frames 350 ms apart (time-driven effects such as shooting stars).
    for (let b = 1; b <= Number(args.burst ?? 0); b++) {
      await page.waitForTimeout(350);
      await page.screenshot({ path: join(out, file.replace('.png', `-b${b}.png`)) });
    }
    const state = await page.evaluate(() => window.__transition.state());
    report.shots.push({ width, p, file, state });
    console.log(`${file}  phase=${state.phase} ring=${state.ringIndex} fps=${state.perf.fps} calls=${state.perf.calls}`);
  }
  await context.close();
}

await browser.close();
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(`renderer: ${report.renderer}`);
console.log(report.errors.length ? `errors:\n${report.errors.join('\n')}` : 'no console errors');
