// Shared picture → vector tracing for the brand artwork (scripts/trace-logo.mjs, scripts/trace-wordmark.mjs).
// Marching squares on the alpha channel (sub-pixel, anti-aliased edges) → closed loops → Douglas–Peucker →
// nesting (outer shapes + holes).

const ISO = 128;

/* ---------- The alpha channel of a picture (WebP, PNG…) ---------- */
export async function readAlpha(file) {
  const sharp = (await import('sharp')).default;
  const { data, info } = await sharp(file).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, alpha: new Uint8Array(data) };
}

/* ---------- Marching squares → closed loops ---------- */
export function trace({ width, height, alpha }) {
  // Pad by one pixel of "outside" so every contour closes.
  const W = width + 2, H = height + 2;
  const val = (x, y) => (x < 1 || y < 1 || x > width || y > height ? 0 : alpha[(y - 1) * width + (x - 1)]);
  const lerp = (a, b) => (ISO - a) / (b - a);
  // Points live on cell edges: horizontal edge h(x,y) between (x,y)-(x+1,y); vertical v(x,y) between (x,y)-(x,y+1).
  const pts = new Map();
  const point = (kind, x, y) => {
    const key = `${kind}${x},${y}`;
    if (!pts.has(key)) {
      pts.set(
        key,
        kind === 'h' ? [x + lerp(val(x, y), val(x + 1, y)) - 1, y - 1] : [x - 1, y + lerp(val(x, y), val(x, y + 1)) - 1],
      );
    }
    return key;
  };
  const adj = new Map();
  const link = (a, b) => {
    (adj.get(a) ?? adj.set(a, []).get(a)).push(b);
    (adj.get(b) ?? adj.set(b, []).get(b)).push(a);
  };
  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W - 1; x++) {
      const tl = val(x, y) >= ISO, tr = val(x + 1, y) >= ISO, br = val(x + 1, y + 1) >= ISO, bl = val(x, y + 1) >= ISO;
      const c = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      if (c === 0 || c === 15) continue;
      const T = () => point('h', x, y), B = () => point('h', x, y + 1), L = () => point('v', x, y), R = () => point('v', x + 1, y);
      switch (c) {
        case 1: case 14: link(L(), B()); break;
        case 2: case 13: link(B(), R()); break;
        case 3: case 12: link(L(), R()); break;
        case 4: case 11: link(T(), R()); break;
        case 6: case 9: link(T(), B()); break;
        case 7: case 8: link(L(), T()); break;
        case 5: case 10: {
          // Saddle: resolve with the cell centre.
          const centre = (val(x, y) + val(x + 1, y) + val(x + 1, y + 1) + val(x, y + 1)) / 4 >= ISO;
          if ((c === 5) === centre) { link(L(), T()); link(B(), R()); } else { link(L(), B()); link(T(), R()); }
          break;
        }
      }
    }
  }
  const loops = [];
  const used = new Set();
  for (const start of adj.keys()) {
    if (used.has(start)) continue;
    const loop = [];
    let prev = null, cur = start;
    while (cur && !used.has(cur)) {
      used.add(cur);
      loop.push(pts.get(cur));
      const next = adj.get(cur).find((n) => n !== prev && !used.has(n));
      prev = cur;
      cur = next;
    }
    if (loop.length >= 8) loops.push(loop);
  }
  return loops;
}

/* ---------- Douglas–Peucker for closed loops ---------- */
function simplifyOpen(points, eps) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points[points.length - 1]];
  let max = 0, idx = 0;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < points.length - 1; i++) {
    const d = Math.abs(dy * points[i][0] - dx * points[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [a, b];
  return [...simplifyOpen(points.slice(0, idx + 1), eps).slice(0, -1), ...simplifyOpen(points.slice(idx), eps)];
}
export function simplifyClosed(loop, eps) {
  // Split at the point farthest from the first one, simplify both halves.
  let far = 0, best = 0;
  loop.forEach((p, i) => { const d = Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]); if (d > best) { best = d; far = i; } });
  const a = simplifyOpen(loop.slice(0, far + 1), eps);
  const b = simplifyOpen([...loop.slice(far), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

/* ---------- Nesting: even depth = outer shape, odd depth = hole of its parent ---------- */
export const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function inside(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export function nest(loops) {
  const meta = loops.map((l, i) => {
    const containers = loops.map((o, j) => (j !== i && inside(l[0], o) ? j : -1)).filter((j) => j >= 0);
    return { depth: containers.length, containers };
  });
  const shapes = [];
  loops.forEach((l, i) => {
    if (meta[i].depth % 2 !== 0) return;
    const holes = loops.filter((_, j) => meta[j].depth === meta[i].depth + 1 && meta[j].containers.includes(i));
    shapes.push({ outer: l, holes });
  });
  return shapes;
}
