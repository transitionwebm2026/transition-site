import { AdditiveBlending, Color, ShaderMaterial } from 'three';
import { FLASH } from '@/lib/dive';
import { flashFragment, flashVertex } from '../shaders/flash';

export type FlashMaterial = ShaderMaterial & {
  uniforms: {
    uExpand: { value: number };
    uIntensity: { value: number };
    uAspect: { value: number };
    uTime: { value: number };
  };
};

export function createFlashMaterial(): FlashMaterial {
  return new ShaderMaterial({
    vertexShader: flashVertex,
    fragmentShader: flashFragment,
    uniforms: {
      uExpand: { value: 0 },
      uIntensity: { value: 0 },
      uAspect: { value: 1 },
      uTime: { value: 0 },
      uEdgeNoise: { value: FLASH.edgeNoise },
      uColor: { value: new Color(FLASH.color).multiplyScalar(FLASH.intensity) },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  }) as FlashMaterial;
}
