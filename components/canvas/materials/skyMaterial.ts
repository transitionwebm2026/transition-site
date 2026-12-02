import { BackSide, Color, ShaderMaterial, Vector3, type Texture } from 'three';
import { PALETTE } from '@/lib/palette';
import { NEBULA_BAND, SKY, SUN_DIR } from '@/lib/space';
import { skyBakeFragment, skyBakeVertex, skyDomeFragment, skyDomeVertex } from '../shaders/sky';

/** Procedural galaxy band and nebulae — used only for the one-off cube bake. */
export function createSkyBakeMaterial(octaves: number, grain: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: skyBakeVertex,
    fragmentShader: skyBakeFragment,
    uniforms: {
      uOctaves: { value: octaves },
      uVoid: { value: new Color(PALETTE.void) },
      uIndigo: { value: new Color(PALETTE.indigo) },
      uRose: { value: new Color(PALETTE.rose) },
      uOrange: { value: new Color(PALETTE.orange) },
      uAmber: { value: new Color(PALETTE.amber) },
      uSunDir: { value: new Vector3(...SUN_DIR).normalize() },
      uBandNormal: { value: new Vector3(...NEBULA_BAND.normal).normalize() },
      uBandOffset: { value: NEBULA_BAND.offset },
      uBandWidth: { value: NEBULA_BAND.width },
      uStarlight: { value: new Color(SKY.starlight) },
      uHaze: { value: new Color(SKY.haze) },
      uGrain: { value: grain },
    },
    side: BackSide,
    depthWrite: false,
  });
}

export type SkyDomeMaterial = ShaderMaterial & {
  uniforms: { uSky: { value: Texture | null }; uOpacity: { value: number } };
};

/** Cheap per-frame display of the baked sky. */
export function createSkyDomeMaterial(): SkyDomeMaterial {
  return new ShaderMaterial({
    vertexShader: skyDomeVertex,
    fragmentShader: skyDomeFragment,
    uniforms: { uSky: { value: null }, uOpacity: { value: 1 } },
    side: BackSide,
    depthWrite: false,
    depthTest: false,
  }) as SkyDomeMaterial;
}
