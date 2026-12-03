import { AdditiveBlending, Color, ShaderMaterial, Vector3 } from 'three';
import { PALETTE } from '@/lib/palette';
import { ASSEMBLY } from '@/lib/logo';
import { METEORS } from '@/lib/space';
import { logoParticlesFragment, logoParticlesVertex } from '../shaders/logoParticles';
import { MAX_ORIGINS } from '../space/explosionOrigins';

export type LogoParticlesMaterial = ShaderMaterial & {
  uniforms: {
    uAssemble: { value: number };
    uExplode: { value: number };
    uOrigins: { value: Vector3[] };
    uOriginDelay: { value: number[] };
    uOriginCount: { value: number };
    uTime: { value: number };
    uBreath: { value: number };
    uPixelRatio: { value: number };
    uOpacity: { value: number };
  };
};

export function createLogoParticlesMaterial(): LogoParticlesMaterial {
  return new ShaderMaterial({
    vertexShader: logoParticlesVertex,
    fragmentShader: logoParticlesFragment,
    uniforms: {
      uAssemble: { value: 0 },
      uExplode: { value: 0 },
      uOrigins: { value: Array.from({ length: MAX_ORIGINS }, () => new Vector3(0, 0, -40)) },
      uOriginDelay: { value: new Array<number>(MAX_ORIGINS).fill(0) },
      uOriginCount: { value: 1 },
      // Same duration as the icons coming apart, so the dust leaves with its icon.
      uBurstDur: { value: METEORS.burst.dur },
      uDur: { value: ASSEMBLY.particleDur },
      uTime: { value: 0 },
      uBreath: { value: 1 },
      uPixelRatio: { value: 1 },
      uScale: { value: ASSEMBLY.particleScale },
      uFree: { value: ASSEMBLY.freeDust },
      uTurbulence: { value: ASSEMBLY.turbulence },
      uOpacity: { value: 1 },
      // Warm ivory dust (not amber sparks).
      uColorFlight: { value: new Color(PALETTE.ink).lerp(new Color(PALETTE.amber), 0.35).multiplyScalar(0.75) },
      uColorLogo: { value: new Color(PALETTE.ink).lerp(new Color(PALETTE.amber), 0.3).multiplyScalar(0.85) },
      uColorLens: { value: new Color(PALETTE.ink).lerp(new Color(PALETTE.rose), 0.32).multiplyScalar(0.95) },
      // Points that fly past the camera would otherwise become huge blobs (and cost fill rate).
      uMaxSize: { value: 14 },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }) as LogoParticlesMaterial;
}
