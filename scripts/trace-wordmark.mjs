// Traces the original wordmark (cropped from the client's logo, public/brand/wordmark-1600.png) into two SVGs —
// "TRANSITION" and "ADVERTISING AGENCY" — so the site shows the logo's own lettering, crisp at any size, instead of
// a look-alike font. Prints their proportions (the layout constants in lib/logo.ts WORDMARK).
// Usage: node scripts/trace-wordmark.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { area, decodePng, nest, simplifyClosed, trace } from './lib/trace.mjs';

const input = 'public/brand/wordmark-1600.png';
const EPSILON = 0.3;
const FILL = '#F4ECE1'; // ink

const img = decodePng(readFileSync(input));

// The two lines are separated by the empty band of rows between them.
const rowHasInk = Array.from({ length: img.height }, (_, y) => {
  for (let x = 0; x < img.width; x++) if (img.alpha[y * img.width + x] >= 128) return true;
  return false;
});
let best = { len: 0, mid: 0 };
for (let y = 0, run = 0, first = -1; y < img.height; y++) {
  const empty = !rowHasInk[y];
  if (empty && first < 0) first = y;
  run = empty ? run + 1 : 0;
  const inked = rowHasInk.slice(0, first).some(Boolean) && rowHasInk.slice(y + 1).some(Boolean);
  if (empty && inked && run > best.len) best = { len: run, mid: first + run / 2 };
  if (!empty) first = -1;
}

const loops = trace(img).map((l) => simplifyClosed(l, EPSILON)).filter((l) => Math.abs(area(l)) > 3);
const shapes = nest(loops);
const bounds = (ls) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of ls) for (const [x, y] of l) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
};
const groups = { title: [], sub: [] };
for (const s of shapes) (bounds([s.outer]).y1 < best.mid ? groups.title : groups.sub).push(s);

const svg = (group) => {
  const all = group.flatMap((s) => [s.outer, ...s.holes]);
  const b = bounds(all);
  const f = (v) => Math.round(v * 10) / 10;
  const d = all.map((l) => `M${l.map(([x, y]) => `${f(x - b.x0)} ${f(y - b.y0)}`).join('L')}Z`).join('');
  return {
    b,
    text: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(b.w)} ${f(b.h)}"><path fill="${FILL}" fill-rule="evenodd" d="${d}"/></svg>`,
  };
};
const title = svg(groups.title);
const sub = svg(groups.sub);
writeFileSync('public/brand/wordmark-title.svg', title.text);
writeFileSync('public/brand/wordmark-sub.svg', sub.text);

const r = (v) => Math.round(v * 10000) / 10000;
console.log(`${input}: ${loops.length} loops → title ${groups.title.length} shapes (${(title.text.length / 1024).toFixed(1)} KB), sub ${groups.sub.length} shapes (${(sub.text.length / 1024).toFixed(1)} KB)`);
console.log('Proportions, relative to the title width (lib/logo.ts WORDMARK):');
console.log(JSON.stringify({
  titleAspect: r(title.b.w / title.b.h),
  subWidth: r(sub.b.w / title.b.w),
  subAspect: r(sub.b.w / sub.b.h),
  gap: r((sub.b.y0 - title.b.y1) / title.b.w),
  subOffsetX: r(((sub.b.x0 + sub.b.x1) / 2 - (title.b.x0 + title.b.x1) / 2) / title.b.w),
}));
