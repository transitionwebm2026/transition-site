import { BufferAttribute, ExtrudeGeometry, Path, Shape, Vector2, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { APERTURE_WORLD, LOGO3D } from './logo';
import { LOGO } from './timeline';

/** Output of scripts/trace-logo.mjs: loops as flat [x, y, x, y, …] in PNG pixel coordinates. */
export type MarkShapes = { width: number; height: number; shapes: { outer: number[]; holes: number[][] }[] };

export async function loadMarkShapes(): Promise<MarkShapes> {
  const res = await fetch(LOGO3D.shapes);
  if (!res.ok) throw new Error(`Could not load ${LOGO3D.shapes}`);
  return res.json();
}

/**
 * Extruded, bevelled mark in world units, centred on the origin (front face toward +z), same size as the particle
 * logo. One geometry; `aBlade` marks the eight aperture blades (x = 1) with their outward direction from the
 * aperture centre (yz), so the shader can open the iris.
 */
export function buildLogoGeometry(data: MarkShapes) {
  const toWorld = (arr: number[]) => {
    const pts: Vector2[] = [];
    for (let i = 0; i < arr.length; i += 2) {
      pts.push(new Vector2((arr[i] / data.width - 0.5) * LOGO.width, (0.5 - arr[i + 1] / data.height) * LOGO.height));
    }
    return pts;
  };
  const { depth, bevel, iris } = LOGO3D;
  const extrude = (shapes: Shape[]) =>
    new ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel.thickness,
      bevelSize: bevel.size,
      bevelSegments: bevel.segments,
      curveSegments: 1,
      steps: 1,
    });
  const tag = (g: BufferGeometry, blade: number, dx: number, dy: number) => {
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([blade, dx, dy], i * 3);
    g.setAttribute('aBlade', new BufferAttribute(a, 3));
    return g;
  };

  const body: Shape[] = [];
  const parts: BufferGeometry[] = [];
  const blades = new Set<number>(iris.blades);
  data.shapes.forEach((s, i) => {
    const outer = toWorld(s.outer);
    const shape = new Shape(outer);
    shape.holes = s.holes.map((h) => new Path(toWorld(h)));
    if (!blades.has(i)) {
      body.push(shape);
      return;
    }
    const cx = outer.reduce((sum, p) => sum + p.x, 0) / outer.length - APERTURE_WORLD.x;
    const cy = outer.reduce((sum, p) => sum + p.y, 0) / outer.length - APERTURE_WORLD.y;
    const len = Math.hypot(cx, cy) || 1;
    parts.push(tag(extrude([shape]), 1, cx / len, cy / len));
  });
  parts.unshift(tag(extrude(body), 0, 0, 0));

  const geometry = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  geometry.translate(0, 0, -depth / 2);
  geometry.computeBoundingBox();
  return geometry;
}
