import { AdditiveBlending, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { SHOOTING_STARS } from '@/lib/space';
import {
  brightStarFragment,
  brightStarVertex,
  galaxyFragment,
  galaxyVertex,
  shootingStarFragment,
  shootingStarVertex,
} from '../shaders/deepSpace';

type U<T> = { value: T };
const additive = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;

export type ScreenSizedMaterial = ShaderMaterial & {
  uniforms: { uTime: U<number>; uOpacity: U<number>; uPixelRatio: U<number>; uResolution: U<Vector2> };
};

export type ShootingStarMaterial = ScreenSizedMaterial & { uniforms: { uArea: U<Vector4>; uTravel: U<Vector4> } };

export function createBrightStarMaterial(): ScreenSizedMaterial {
  return new ShaderMaterial({
    vertexShader: brightStarVertex,
    fragmentShader: brightStarFragment,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uPixelRatio: { value: 1 }, uResolution: { value: new Vector2(1, 1) } },
    ...additive,
  }) as ScreenSizedMaterial;
}

export function createShootingStarMaterial(): ShootingStarMaterial {
  const S = SHOOTING_STARS;
  return new ShaderMaterial({
    vertexShader: shootingStarVertex,
    fragmentShader: shootingStarFragment,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uPixelRatio: { value: 1 },
      uResolution: { value: new Vector2(1, 1) },
      uRadius: { value: S.radius },
      // Area and travel are set per frame from the camera's frame size (see <ShootingStars />).
      uArea: { value: new Vector4() },
      uHeading: { value: new Vector3(S.heading, S.headingJitter, S.fireChance) },
      uTravel: { value: new Vector4() },
      uShape: { value: new Vector4(S.duration[0], S.duration[1], S.width[0], S.width[1]) },
      uFireball: { value: new Vector2(S.fireball.chance, S.fireball.boost) },
    },
    // Depth-tested at the far plane: always behind the logo and the icons.
    ...additive,
  }) as ShootingStarMaterial;
}

export type GalaxyMaterial = ShaderMaterial & { uniforms: { uOpacity: U<number> } };

export function createGalaxyMaterial(): GalaxyMaterial {
  return new ShaderMaterial({
    vertexShader: galaxyVertex,
    fragmentShader: galaxyFragment,
    uniforms: { uOpacity: { value: 1 } },
    ...additive,
  }) as GalaxyMaterial;
}
