import { AdditiveBlending, ShaderMaterial } from 'three';
import { starsFragment, starsVertex } from '../shaders/stars';

export type StarMaterial = ShaderMaterial & {
  uniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
    uPixelRatio: { value: number };
    uTwinkle: { value: number };
  };
};

/** Shared by the star layers and the near dust (softness and scale differ). */
export function createStarMaterial(opts: { scale: number; softness: number; twinkle: number }): StarMaterial {
  return new ShaderMaterial({
    vertexShader: starsVertex,
    fragmentShader: starsFragment,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uPixelRatio: { value: 1 },
      uScale: { value: opts.scale },
      uTwinkle: { value: opts.twinkle },
      uSoftness: { value: opts.softness },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }) as StarMaterial;
}
