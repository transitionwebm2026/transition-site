import { AdditiveBlending, Color, ShaderMaterial, type Texture } from 'three';
import { cloudBakeFragment, cloudBakeVertex, cloudFragment, cloudVertex } from '../shaders/clouds';

/** Procedural cloud noise — used only for the one-off 2D bake. */
export function createCloudBakeMaterial(opts: { colorA: string; colorB: string; seed: number }): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: cloudBakeVertex,
    fragmentShader: cloudBakeFragment,
    uniforms: {
      uSeed: { value: opts.seed },
      uColorA: { value: new Color(opts.colorA) },
      uColorB: { value: new Color(opts.colorB) },
    },
    depthTest: false,
    depthWrite: false,
  });
}

export type CloudMaterial = ShaderMaterial & {
  uniforms: { uMap: { value: Texture | null }; uTime: { value: number }; uOpacity: { value: number } };
};

export function createCloudMaterial(opts: { intensity: number; seed: number }): CloudMaterial {
  return new ShaderMaterial({
    vertexShader: cloudVertex,
    fragmentShader: cloudFragment,
    uniforms: {
      uMap: { value: null },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uIntensity: { value: opts.intensity },
      uSeed: { value: opts.seed },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }) as CloudMaterial;
}
