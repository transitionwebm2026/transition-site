import { AdditiveBlending, DoubleSide, ShaderMaterial, Vector2, Vector3 } from 'three';
import { TUNNEL, WARP } from '@/lib/dive';
import { warpFragment, warpVertex } from '../shaders/warp';

export type WarpMaterial = ShaderMaterial & {
  uniforms: { uWarp: { value: number }; uFlow: { value: number } };
};

export function createWarpMaterial(): WarpMaterial {
  return new ShaderMaterial({
    vertexShader: warpVertex,
    fragmentShader: warpFragment,
    uniforms: {
      uFrom: { value: new Vector3(...TUNNEL.from) },
      uTo: { value: new Vector3(...TUNNEL.to) },
      uWarp: { value: 0 },
      uFlow: { value: 0 },
      uLength: { value: new Vector2(...WARP.length) },
      uWidth: { value: new Vector2(...WARP.width) },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  }) as WarpMaterial;
}
