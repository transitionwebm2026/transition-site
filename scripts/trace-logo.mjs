// Traces the logo mark PNG into vector shapes for the extruded 3D logo (tracing in scripts/lib/trace.mjs).
// Output: public/brand/mark-shapes.json (pixel coordinates of the PNG).
// Usage: node scripts/trace-logo.mjs [public/brand/mark-1024.png]
// If an SVG of the logo arrives later, its paths can replace this file (same { width, height, shapes } format).
import { readFileSync, writeFileSync } from 'node:fs';
import { area, decodePng, nest, simplifyClosed, trace } from './lib/trace.mjs';

const input = process.argv[2] ?? 'public/brand/mark-1024.png';
const output = 'public/brand/mark-shapes.json';
const EPSILON = 0.35; // px, simplification tolerance

const img = decodePng(readFileSync(input));
const loops = trace(img).map((l) => simplifyClosed(l, EPSILON)).filter((l) => Math.abs(area(l)) > 4);
const shapes = nest(loops);
const round = (l) => l.flatMap(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
const json = { width: img.width, height: img.height, shapes: shapes.map((s) => ({ outer: round(s.outer), holes: s.holes.map(round) })) };
writeFileSync(output, JSON.stringify(json));
const points = loops.reduce((s, l) => s + l.length, 0);
console.log(`${input}: ${loops.length} loops (${points} points) → ${shapes.length} shapes, ${shapes.reduce((s, x) => s + x.holes.length, 0)} holes → ${output} (${Math.round(JSON.stringify(json).length / 1024)} KB)`);
