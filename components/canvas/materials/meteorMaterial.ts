import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector2, type Texture } from 'three';
import { PALETTE } from '@/lib/palette';
import { METEORS } from '@/lib/space';
import { meteorsFragment, meteorsVertex } from '../shaders/meteors';

export type MeteorMaterial = ShaderMaterial & {
  uniforms: {
    uFlight: { value: number };
    uExplode: { value: number };
    uOpacity: { value: number };
    uBlast: { value: number };
  };
};

export function createMeteorMaterial(atlas: Texture, grid: [number, number], ink: Texture, icons: number): MeteorMaterial {
  const { debris } = METEORS;
  return new ShaderMaterial({
    vertexShader: meteorsVertex,
    fragmentShader: meteorsFragment,
    uniforms: {
      uFlight: { value: 0 },
      uExplode: { value: 0 },
      uOpacity: { value: 1 },
      uLoop: { value: METEORS.loop },
      uAtlas: { value: atlas },
      uGrid: { value: new Vector2(...grid) },
      uInk: { value: ink },
      uInkSize: { value: new Vector2(debris.count, icons) },
      uBlast: { value: debris.blast },
      uLife: { value: debris.life },
      uCrumble: { value: new Vector2(...debris.crumble) },
      uIconInset: { value: 0.78 },
      uIconTint: { value: new Color(PALETTE.ink) },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    // Ribbons are oriented per frame and can face either way.
    side: DoubleSide,
  }) as MeteorMaterial;
}
