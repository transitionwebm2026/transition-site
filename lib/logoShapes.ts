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
 * A generator: it yields after each shape, so the build can be spread over several tasks (utils/slice.ts). Each shape
 * is extruded on its own: the same triangles, in the same order, as extruding the body's shapes together.
 */
export function* logoGeometrySteps(data: MarkShapes): Generator<void, BufferGeometry> {
  const toWorld = (arr: number[]) => {
    const pts: Vector2[] = [];
    for (let i = 0; i < arr.length; i += 2) {
      pts.push(new Vector2((arr[i] / data.width - 0.5) * LOGO.width, (0.5 - arr[i + 1] / data.height) * LOGO.height));
    }
    return pts;
  };
  const { depth, bevel, iris } = LOGO3D;
  const extrude = (shape: Shape) =>
    new ExtrudeGeometry(shape, {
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
    for (let i = 0; i < n; i++) {
      a[i * 3] = blade;
      a[i * 3 + 1] = dx;
      a[i * 3 + 2] = dy;
    }
    g.setAttribute('aBlade', new BufferAttribute(a, 3));
    return g;
  };

  // The body (every shape but the blades) first, then the blades, each list in file order.
  const body: BufferGeometry[] = [];
  const blades: BufferGeometry[] = [];
  const isBlade = new Set<number>(iris.blades);
  for (let i = 0; i < data.shapes.length; i++) {
    const s = data.shapes[i];
    const outer = toWorld(s.outer);
    const shape = new Shape(outer);
    shape.holes = s.holes.map((h) => new Path(toWorld(h)));
    if (!isBlade.has(i)) body.push(tag(extrude(shape), 0, 0, 0));
    else {
      const cx = outer.reduce((sum, p) => sum + p.x, 0) / outer.length - APERTURE_WORLD.x;
      const cy = outer.reduce((sum, p) => sum + p.y, 0) / outer.length - APERTURE_WORLD.y;
      const len = Math.hypot(cx, cy) || 1;
      blades.push(tag(extrude(shape), 1, cx / len, cy / len));
    }
    yield;
  }

  const parts = [...body, ...blades];
  const geometry = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  geometry.translate(0, 0, -depth / 2);
  geometry.computeBoundingBox();
  return geometry;
}

/** The same, at once. */
export function buildLogoGeometry(data: MarkShapes) {
  const steps = logoGeometrySteps(data);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
