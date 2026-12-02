// Sound QA (it can't listen, so it measures): the preloader gate, that each cue fires at its moment along the
// journey, that there is signal on the output where there should be (RMS on the master), the header toggle,
// "Enter without sound", and reduced motion (no gate, silent).
// Usage: node scripts/sound-check.mjs [--url http://localhost:3000]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://localhost:3000';
const out = join('.shots', 'k-sound');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};
const hideHud = (page) =>
  page.evaluate(() => {
    const hud = document.querySelector('pre');
    if (hud?.parentElement) hud.parentElement.style.display = 'none';
  });

/** Peak output level (RMS of the master) over `ms`, sampled every 50 ms. */
const peak = (page, ms) =>
  page.evaluate(
    (ms) =>
      new Promise((res) => {
        let max = 0;
        const id = setInterval(() => (max = Math.max(max, window.__sound?.rms() ?? 0)), 50);
        setTimeout(() => {
          clearInterval(id);
          res(max);
        }, ms);
      }),
    ms,
  );

// 1. Gate → with sound → journey cues.
{
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${url}/?debug&tier=3`, { waitUntil: 'load' });
  const on = page.locator('[data-enter="on"]');
  await on.waitFor({ state: 'visible', timeout: 60_000 });
  await page.waitForTimeout(1200);
  await hideHud(page);
  await page.screenshot({ path: join(out, 'w1440-gate.png') });
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-enter'));
  check('gate shows, "with sound" focused', focused === 'on', `focused=${focused}`);
  const scrollY0 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(400);
  check('scroll locked while the gate waits', (await page.evaluate(() => scrollY)) === scrollY0);

  await on.click();
  await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 10_000 });
  await page.waitForTimeout(1800);
  const state = await page.evaluate(() => window.__sound?.state());
  check('audio running after "Enter with sound"', state === 'running', `state=${state}`);
  const events = () => page.evaluate(() => window.__sound.events.map((e) => e.name));
  // Beds sit low (≈ −26 dBFS RMS); peaks can be momentarily higher.
  const bed = (name, rms) => check(`${name} in range`, rms > 0.01 && rms < 0.12, `peak rms=${rms.toFixed(4)}`);

  // Idle in space: ambience, icon fly-by whooshes, star notes. Also how loud it is on a laptop speaker — the
  // reference for "audible" (the client hears it there).
  // Loudness on the small speaker is an energy average (what the ear integrates), not a peak: a few ms of onset
  // transient must not count as "audible".
  const [ambient, ambientSmall] = await page.evaluate(
    () =>
      new Promise((res) => {
        let a = 0;
        let s = 0;
        let n = 0;
        const id = setInterval(() => {
          a = Math.max(a, window.__sound.rms());
          s += window.__sound.rmsSmall() ** 2;
          n++;
        }, 50);
        setTimeout(() => {
          clearInterval(id);
          res([a, Math.sqrt(s / n)]);
        }, 9000);
      }),
  );
  bed('space ambience', ambient);
  console.log(`      space ambience on a laptop speaker: mean rms ${ambientSmall.toFixed(4)}`);
  const idle = await events();
  check('icons flying past → whooshes', idle.some((n) => n.startsWith('whoosh')), idle.join(' '));

  const go = async (p, wait) => {
    await page.evaluate((p) => window.__transition.scrollToProgress(p, false), p);
    await page.waitForTimeout(wait);
  };

  await page.evaluate((p) => window.__transition.scrollToProgress(p, false), 0.05);
  const boomLevel = await peak(page, 2500);
  check('explosion → boom', (await events()).includes('boom'));
  check('the boom stands out above the bed', boomLevel > ambient * 1.8, `boom rms=${boomLevel.toFixed(4)}`);
  await go(0.26, 3500);
  check('logo formed → logoHit', (await events()).includes('logoHit'));
  bed('logo pad + ambience', await peak(page, 800));
  await go(0.6, 5000);
  const e3 = await events();
  check('dive → flash', e3.includes('flash'));
  check('ring → arrive', e3.includes('arrive'));
  await go(0.775, 2500);
  const e4 = await events();
  check('ring snap → note', e4.some((n) => n.startsWith('snap')), e4.filter((n) => n.startsWith('snap')).join(','));
  await page.mouse.move(720, 900 * 0.42);
  await page.waitForTimeout(800);
  check('hologram hover → tick', (await events()).includes('hover'));
  await page.waitForTimeout(3000); // let the snap / hover notes ring out
  bed('moon hum', await peak(page, 1000));

  // The boom in isolation over the quiet Moon bed (a low hum): deep, muffled (nothing above 2 kHz worth hearing)
  // — and still clearly audible on a laptop / phone speaker, which plays nothing below ~180 Hz.
  const bandsMax = (ms) =>
    page.evaluate(
      (ms) =>
        new Promise((res) => {
          const m = { low: -200, body: -200, high: -200, peak: 0, rms: 0, small: 0 };
          let ms2 = 0;
          let n = 0;
          const id = setInterval(() => {
            const b = window.__sound.bands();
            for (const k of ['low', 'body', 'high']) m[k] = Math.max(m[k], b[k]);
            m.peak = Math.max(m.peak, window.__sound.peak());
            m.rms = Math.max(m.rms, window.__sound.rms());
            ms2 += window.__sound.rmsSmall() ** 2;
            n++;
          }, 30);
          setTimeout(() => {
            clearInterval(id);
            m.small = Math.sqrt(ms2 / n);
            res(m);
          }, ms);
        }),
      ms,
    );
  const quiet = await bandsMax(800);
  await page.evaluate(() => window.__sound.play('boom'));
  const loud = await bandsMax(1200);
  const f = (x) => x.toFixed(1);
  console.log(
    `      boom: low ${f(loud.low)} dB · body (150 Hz–1 kHz) ${f(loud.body)} dB · high (>2 kHz) ${f(loud.high)} dB · ` +
      `rms ${loud.rms.toFixed(3)} · on a laptop speaker ${loud.small.toFixed(3)}`,
  );
  check('boom is deep (low band +12 dB or more)', loud.low - quiet.low >= 12, `+${f(loud.low - quiet.low)} dB`);
  check(
    'boom audible on laptop / phone speakers (2× the space ambience there)',
    loud.small >= ambientSmall * 2,
    `${loud.small.toFixed(3)} vs ambience ${ambientSmall.toFixed(3)}`,
  );
  check('boom is muffled (hiss > 2 kHz 35 dB+ under its body)', loud.body - loud.high >= 35, `${f(loud.body - loud.high)} dB under`);
  check('boom does not clip', loud.peak < 0.95, `peak ${loud.peak.toFixed(3)}`);
  await page.waitForTimeout(2500);

  // Entering a service: a discreet whoosh (client asked for it quieter) — well under the boom.
  await page.evaluate(() => window.__sound.play('travelIn'));
  const travel = await bandsMax(1400);
  check(
    'entering a service is discreet (under half the boom)',
    travel.rms < loud.rms * 0.5,
    `peak rms ${travel.rms.toFixed(3)} vs boom ${loud.rms.toFixed(3)}`,
  );
  await page.waitForTimeout(1500);

  // Header toggle: off → suspended and silent; on again → running.
  const toggle = page.getByRole('button', { name: 'Sound' });
  check('toggle pressed', (await toggle.getAttribute('aria-pressed')) === 'true');
  await toggle.click();
  await page.waitForTimeout(900);
  const offState = await page.evaluate(() => window.__sound.state());
  check('toggle off → suspended', offState === 'suspended', `state=${offState}`);
  await toggle.click();
  await page.waitForTimeout(1500);
  const back = await page.evaluate(() => window.__sound.state());
  check('toggle on → running again', back === 'running', `state=${back}`);
  await page.screenshot({ path: join(out, 'w1440-ring-sound-on.png') });

  console.log(`events: ${(await events()).join(' ')}`);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// 2. "Enter without sound": no audio engine at all, toggle off.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${url}/?debug`, { waitUntil: 'load' });
  const off = page.locator('[data-enter="off"]');
  await off.waitFor({ state: 'visible', timeout: 60_000 });
  await page.waitForTimeout(1200);
  await hideHud(page);
  await page.screenshot({ path: join(out, 'w390-gate.png') });
  await off.tap();
  await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 10_000 });
  await page.waitForTimeout(1500);
  check('"without sound" → no audio context', (await page.evaluate(() => window.__sound === undefined)) === true);
  check(
    'toggle shows off',
    (await page.getByRole('button', { name: 'Sound' }).getAttribute('aria-pressed')) === 'false',
  );
  await page.screenshot({ path: join(out, 'w390-entered-silent.png') });
  await ctx.close();
}

// 3. Reduced motion: no gate, enters silently.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${url}/?debug`, { waitUntil: 'load' });
  const started = await page
    .waitForFunction(() => window.__transition?.ready(), null, { timeout: 60_000 })
    .then(() => true)
    .catch(() => false);
  // The gate is always laid out (hidden, to avoid a layout shift) — count only visible buttons.
  const gate = await page.locator('[data-enter]:visible').count();
  check('reduced motion: enters without a gate', started && gate === 0, `gate buttons=${gate}`);
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed` : '\nall sound checks passed');
process.exit(failed ? 1 : 0);
