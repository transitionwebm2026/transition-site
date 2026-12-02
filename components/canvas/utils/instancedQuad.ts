import { Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry } from 'three';

/**
 * A quad drawn once per instance. `corners` are the four corner values handed to the shader as `aCorner`
 * (the shader decides what they mean); `attributes` are per-instance arrays.
 */
export function instancedQuad(
  corners: readonly [number, number][],
  count: number,
  attributes: Record<string, { array: Float32Array; size: number }>,
) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('aCorner', new Float32BufferAttribute(corners.flat(), 2));
  // three needs a position attribute to size the draw; the shaders ignore it.
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(corners.length * 3), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, { array, size }] of Object.entries(attributes)) {
    g.setAttribute(name, new InstancedBufferAttribute(array, size));
  }
  g.instanceCount = count;
  return g;
}

/** Centred quad, corners −1…1. */
export const CENTERED: readonly [number, number][] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
