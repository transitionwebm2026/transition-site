// Navigation QA in a real visit (through the sound gate, no shot mode — shot mode skips the preloader, which is
// where a past regression lived): the home logo, a service reached from the ring and back via "All services",
// a service page opened directly and back via "Back to the ring" (then a small scroll must stay in the ring),
// and the service page logo. Fails on any page error (in dev, one error covers the page with the error overlay).
// Usage: node scripts/nav-check.mjs [--url http://localhost:3000]
import { chromium } from 'playwright';

const url = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://localhost:3000';
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

/** Fresh visit to `path`, entered without sound. */
async function visit(path) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}${path}${path.includes('?') ? '&' : '?'}debug`, { waitUntil: 'load' });
  await page.waitForSelector('[data-intro]', { state: 'detached', timeout: 60_000 });
  await page.waitForTimeout(2500);
  return { page, errors };
}
const state = (page) =>
  page.evaluate(() => {
    const s = window.__transition.state();
    return { path: location.pathname, p: +s.progress.toFixed(4), ring: s.ringIndex, mode: s.mode };
  });
/** Wait until the home journey has taken over (route changed, ring parked); returns how long it took. */
async function arrived(page) {
  const t0 = Date.now();
  await page
    .waitForFunction(() => location.pathname === '/' && window.__transition?.state().mode === 'journey', null, { timeout: 20_000 })
    .catch(() => {});
  await page.waitForTimeout(600);
  return Date.now() - t0;
}

/** The real scroll position must agree with the journey, and survive a small scroll. */
/** One wheel notch in the ring: it turns to the next service while the page stays at the ring. */
async function nudge(page) {
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(2200);
  return state(page);
}

// 1. Home: to the ring, then the logo back to the start.
{
  const { page, errors } = await visit('/');
  await page.getByRole('button', { name: 'Services' }).click();
  await page.waitForTimeout(4500);
  // The logo ("Transition — back to start"), not the corner button that carries the same words in the ring.
  await page.getByRole('button', { name: /— back to start/ }).click();
  await page.waitForTimeout(3500);
  const s = await state(page);
  check('home logo → start of the journey', s.p < 0.005, JSON.stringify(s));

  // 2. A service from the ring list, then "All services" back to the same hologram.
  await page.getByRole('button', { name: 'Services' }).click();
  await page.waitForTimeout(4500);
  await page.locator('nav[aria-label="All services"] a').nth(1).click();
  await page.waitForTimeout(3500);
  check('ring list → service page', (await state(page)).path === '/services/media-production');
  // The header's back pill ("Back: All services" to screen readers).
  await page.getByRole('link', { name: /All services$/ }).click();
  const ms = await arrived(page);
  const back = await state(page);
  check('"All services" → same hologram', back.path === '/' && back.ring === 1, `${JSON.stringify(back)} in ${ms} ms`);
  const after = await nudge(page);
  check('…and a scroll turns the ring (page stays there)', after.p >= 0.549 && after.ring === 2, JSON.stringify(after));
  check('no page errors (home ↔ service)', errors.length === 0, errors.join(' | '));
  await page.close();
}

// 3. Service page opened directly → the header's back pill ("Back: All services") → the ring.
{
  const { page, errors } = await visit('/services/media-production');
  await page.getByRole('link', { name: /All services$/ }).click();
  const ms = await arrived(page);
  const back = await state(page);
  check('direct service → "All services" → its hologram', back.path === '/' && back.ring === 1, `${JSON.stringify(back)} in ${ms} ms`);
  const after = await nudge(page);
  check('…and a scroll turns the ring (page stays there)', after.p >= 0.549 && after.ring === 2, JSON.stringify(after));
  check('no page errors (direct service → ring)', errors.length === 0, errors.join(' | '));
  await page.close();
}

// 4. Service page opened directly → logo → home at the start.
{
  const { page, errors } = await visit('/services/media-production');
  await page.getByRole('link', { name: /home/ }).click();
  const ms = await arrived(page);
  const s = await state(page);
  check('service logo → home at the start', s.path === '/' && s.p < 0.005, `${JSON.stringify(s)} in ${ms} ms`);
  check('no page errors (service logo → home)', errors.length === 0, errors.join(' | '));
  await page.close();
}

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall navigation checks passed');
process.exit(failed ? 1 : 0);
