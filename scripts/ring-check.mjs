// Services carousel + back-to-top QA, with real input: wheel down through the journey into the ring; there, the
// wheel turns the services (endlessly, both ways) while the page stays put; arrow keys too; then the back-to-top
// button flies the journey back to the start.
// Usage: node scripts/ring-check.mjs [--url http://localhost:3000] [--width 1440]
import { chromium } from 'playwright';

const arg = (k, d) => (process.argv.includes(`--${k}`) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : d);
const url = arg('url', 'http://localhost:3000');
const width = Number(arg('width', '1440'));
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${url}/?debug&tier=2`, { waitUntil: 'load' });
const off = page.locator('[data-enter="off"]');
await off.waitFor({ state: 'visible', timeout: 60_000 });
await off.click();
await page.waitForFunction(() => window.__transition?.ready(), null, { timeout: 10_000 });
await page.waitForTimeout(1500);
const st = () =>
  page.evaluate(() => {
    const s = window.__transition.state();
    return { p: +s.progress.toFixed(4), ring: s.ringIndex, turn: s.ringTurn, y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight };
  });
await page.mouse.move(width / 2, 450);

// 1. Wheel down through the whole journey.
for (let i = 0; i < 60 && (await st()).p < 0.549; i++) {
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(120);
}
await page.waitForTimeout(2500);
const arrived = await st();
check('wheel reaches the ring at the end of the page', arrived.p >= 0.549 && arrived.y >= arrived.max - 2, JSON.stringify(arrived));

// 2. In the ring: wheel down turns the services, the page does not move.
const turns = [];
for (let i = 0; i < 6; i++) {
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(700);
  turns.push((await st()).ring);
}
const after = await st();
check('wheel down turns the services', JSON.stringify(turns) === JSON.stringify([1, 2, 3, 4, 0, 1]), `ring index after each notch: ${turns.join(',')}`);
check('…endlessly (wraps from the last to the first)', turns.includes(0) && after.turn === 6, `turn count ${after.turn}`);
check('…and the page stays put', after.y === arrived.y && Math.abs(after.p - arrived.p) < 1e-4, `scrollY ${arrived.y} → ${after.y}`);

// 3. Wheel up turns back (it does not scroll the page up).
for (let i = 0; i < 2; i++) {
  await page.mouse.wheel(0, -120);
  await page.waitForTimeout(700);
}
const back = await st();
check('wheel up turns back', back.ring === 4 && back.turn === 4, JSON.stringify(back));
check('…page still put', back.y === arrived.y, `scrollY ${back.y}`);

// 4. Keys.
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(400);
const key = await st();
check('arrow key turns the ring', key.ring === 0 && key.y === arrived.y, JSON.stringify(key));
await page.screenshot({ path: `.shots/ring-carousel-w${width}.png` });

// 5. Back to top.
const btn = page.getByRole('button', { name: 'Back to top' });
check('back-to-top button visible in the ring', await btn.isVisible());
await btn.click();
await page.waitForTimeout(4500);
const top = await st();
check('back to top → start of the journey', top.p < 0.002 && top.y < 5, JSON.stringify(top));
check('no page errors', errors.length === 0, errors.join(' | '));

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall ring checks passed');
process.exit(failed ? 1 : 0);
