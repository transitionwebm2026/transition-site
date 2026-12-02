import { ShaderMaterial } from 'three';
import { earthBakeFragment, earthBakeVertex } from '../shaders/moon';

/** Earth surface + clouds — used only for the one-off equirectangular bake. */
export function createEarthBakeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: earthBakeVertex,
    fragmentShader: earthBakeFragment,
    uniforms: { uOctaves: { value: 5 } },
    depthTest: false,
  });
}
