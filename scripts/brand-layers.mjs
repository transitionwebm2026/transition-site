// Splits the Transition lockup into layers for the branding showcase: one SVG per layer on a shared artboard, plus
// the finished lockup. A client's logo is prepared the same way (see lib/work.ts).
// Usage: node scripts/brand-layers.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const mark = JSON.parse(readFileSync('public/brand/mark-shapes.json', 'utf8'));
const out = 'public/work/transition';
mkdirSync(out, { recursive: true });

const loop = (l) => 'M' + l.reduce((a, v, i) => a + (i % 2 ? ' ' + v : (i ? 'L' : '') + v), '') + 'Z';
const shape = (i) => loop(mark.shapes[i].outer) + mark.shapes[i].holes.map(loop).join('');

const xs = mark.shapes.flatMap((s) => s.outer.filter((_, i) => i % 2 === 0));
const ys = mark.shapes.flatMap((s) => s.outer.filter((_, i) => i % 2 === 1));
const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), bottom: Math.max(...ys) };

/** The wordmark placed under the mark with the proportions of the original lockup (lib/logo.ts, WORDMARK). */
function wordmark(file, width, top) {
  const svg = readFileSync(file, 'utf8');
  const [, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const k = width / w;
  const d = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join('');
  return { height: h * k, path: `<path transform="translate(${box.x + (box.w - width) / 2} ${top}) scale(${k})" d="${d}" fill-rule="evenodd"/>` };
}
const title = wordmark('public/brand/wordmark-title.svg', box.w, box.bottom + box.w * 0.0287);
const sub = wordmark('public/brand/wordmark-sub.svg', box.w * 0.5514, box.bottom + box.w * 0.0287 + title.height + box.w * 0.0196);

const W = mark.width;
const H = Math.ceil(box.bottom + box.w * (0.0287 + 0.0196) + title.height + sub.height + box.y);
const path = (indices) => `<path d="${indices.map(shape).join('')}" fill-rule="evenodd"/>`;
const layers = [path([0]), path([2, 7]), path([12, 13, 14]), path([1]), path([3, 4, 5, 6, 8, 9, 10, 11]), title.path + sub.path];
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="#F4ECE1">${body}</svg>\n`;

layers.forEach((l, i) => writeFileSync(`${out}/layer-${i + 1}.svg`, svg(l)));
writeFileSync(`${out}/logo.svg`, svg(layers.join('')));
console.log(`${layers.length} layers, artboard ${W}×${H} → ${out}`);
