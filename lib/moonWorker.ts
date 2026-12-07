/**
 * Web Worker: builds the Moon's ground and crater map off the main thread (lib/moonTerrain.ts), so they cost the page
 * nothing while it loads: ~0.8 s of a phone's main thread otherwise. Returns plain arrays (transferred, not copied);
 * components/canvas/ring/MoonSurface.tsx wraps them back into a geometry and a texture.
 */
import type { BufferAttribute } from 'three';
import { detailSteps, terrainSteps } from './moonTerrain';

export type MoonRequest = { segments: number; size: number };
export type MoonResult = {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  shade: Float32Array;
  index: Uint16Array | Uint32Array;
  detail: Uint8Array;
};

function run<T>(steps: Generator<unknown, T>): T {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

const scope = self as unknown as { onmessage: ((e: MessageEvent<MoonRequest>) => void) | null; postMessage: (m: unknown, t: Transferable[]) => void };

scope.onmessage = (e) => {
  const ground = run(terrainSteps(e.data.segments));
  const craters = run(detailSteps(e.data.size));
  const array = (name: string) => (ground.getAttribute(name) as BufferAttribute).array as Float32Array;
  const result: MoonResult = {
    position: array('position'),
    normal: array('normal'),
    uv: array('uv'),
    shade: array('aShade'),
    index: ground.index!.array as Uint16Array | Uint32Array,
    detail: craters.image.data as Uint8Array,
  };
  scope.postMessage(result, [result.position, result.normal, result.uv, result.shade, result.index, result.detail].map((a) => a.buffer));
};
