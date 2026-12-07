import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  EdgesGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SERVICES, type SymbolKind } from '@/lib/content';

/**
 * Procedural service symbols, each fitting roughly inside a radius of 0.8. Returned as one merged surface plus
 * merged feature edges (the edges give the hologram its crisp drawn-light look).
 */

type Part = { geo: BufferGeometry; edges?: boolean };

/** mergeGeometries needs matching attributes: keep position + normal + uv, non-indexed. */
const norm = (g: BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(name)) n.deleteAttribute(name);
  return n;
};

function build(parts: Part[]) {
  const surface = mergeGeometries(parts.map((p) => norm(p.geo)))!;
  const edges = mergeGeometries(parts.filter((p) => p.edges !== false).map((p) => new EdgesGeometry(p.geo, 20)))!;
  parts.forEach((p) => p.geo.dispose());
  return { surface, edges };
}

function prism() {
  const outer = new OctahedronGeometry(0.78, 0);
  outer.scale(0.85, 1.15, 0.85);
  const inner = new OctahedronGeometry(0.36, 0);
  inner.rotateY(Math.PI / 4);
  return build([{ geo: outer }, { geo: inner }]);
}

function orbit() {
  const core = new IcosahedronGeometry(0.28, 1);
  const parts: Part[] = [{ geo: core, edges: false }];
  [
    [0.25, 0.0],
    [-0.9, 0.6],
    [1.1, -0.5],
  ].forEach(([tiltX, tiltZ], i) => {
    const ring = new TorusGeometry(0.62 + i * 0.07, 0.008, 6, 96);
    ring.rotateX(Math.PI / 2 + tiltX);
    ring.rotateZ(tiltZ);
    parts.push({ geo: ring, edges: false });
    const moon = new IcosahedronGeometry(0.075, 0);
    const a = i * 2.1 + 0.6;
    moon.translate(Math.cos(a) * (0.62 + i * 0.07), 0, Math.sin(a) * (0.62 + i * 0.07));
    moon.rotateX(tiltX);
    moon.rotateZ(tiltZ);
    parts.push({ geo: moon });
  });
  const shell = new IcosahedronGeometry(0.3, 0);
  parts.push({ geo: shell });
  return build(parts);
}

function lens() {
  const barrel = new CylinderGeometry(0.52, 0.52, 0.42, 48, 1, true);
  barrel.rotateX(Math.PI / 2);
  const front = new TorusGeometry(0.62, 0.05, 10, 64);
  front.translate(0, 0, 0.24);
  const back = new TorusGeometry(0.5, 0.03, 8, 64);
  back.translate(0, 0, -0.24);
  // Seven-sided aperture — the same lens as the logo.
  const iris = new CircleGeometry(0.24, 7);
  iris.translate(0, 0, 0.18);
  const glass = new CircleGeometry(0.5, 48);
  glass.translate(0, 0, 0.12);
  return build([{ geo: barrel }, { geo: front, edges: false }, { geo: back, edges: false }, { geo: iris }, { geo: glass, edges: false }]);
}

function pulse() {
  const parts: Part[] = [];
  [0.32, 0.55, 0.8, 1.08].forEach((h, i) => {
    const bar = new BoxGeometry(0.2, h, 0.2);
    bar.translate(-0.48 + i * 0.32, -0.55 + h / 2, 0);
    parts.push({ geo: bar });
  });
  const arrow = new ConeGeometry(0.11, 0.24, 4);
  arrow.rotateZ(-Math.PI / 4);
  arrow.translate(0.62, 0.66, 0);
  parts.push({ geo: arrow });
  const shaft = new CylinderGeometry(0.015, 0.015, 1.35, 6);
  shaft.rotateZ(-Math.atan2(1.0, 1.15));
  shaft.translate(0.05, 0.08, 0);
  parts.push({ geo: shaft, edges: false });
  return build(parts);
}

function grid() {
  const parts: Part[] = [];
  const frame = new BoxGeometry(1.36, 0.94, 0.05);
  parts.push({ geo: frame });
  const bar = new BoxGeometry(1.36, 0.12, 0.07);
  bar.translate(0, 0.41, 0.02);
  parts.push({ geo: bar });
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const tile = new BoxGeometry(0.34, 0.26, 0.09);
      tile.translate(-0.42 + c * 0.42, 0.12 - r * 0.34, 0.06);
      parts.push({ geo: tile });
    }
  }
  return build(parts);
}

const BUILDERS: Record<SymbolKind, () => { surface: BufferGeometry; edges: BufferGeometry }> = {
  prism,
  orbit,
  lens,
  pulse,
  grid,
};

export function buildSymbol(kind: SymbolKind) {
  return BUILDERS[kind]();
}

/** Every service's symbol, one per step (so the ring's preparation can spread them over several tasks). */
export function* serviceSymbolSteps(): Generator<void, ReturnType<typeof buildSymbol>[]> {
  const out: ReturnType<typeof buildSymbol>[] = [];
  for (const s of SERVICES) {
    out.push(buildSymbol(s.symbol));
    yield;
  }
  return out;
}

/** Build-cache key of the service symbols (utils/buildCache.ts). */
export const SYMBOLS_KEY = 'ring-symbols';

/** Volumetric symbols spin; flat ones sway (a full turn would show them edge-on as a thin line). */
export const SYMBOL_MOTION: Record<SymbolKind, 'spin' | 'sway'> = {
  prism: 'spin',
  orbit: 'spin',
  lens: 'sway',
  pulse: 'sway',
  grid: 'sway',
};
