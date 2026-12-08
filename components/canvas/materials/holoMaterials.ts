import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, type Texture } from 'three';
import { PALETTE } from '@/lib/palette';
import { HOLO } from '@/lib/ring';
import {
  beamFragment,
  beamVertex,
  discFragment,
  discVertex,
  holoLineFragment,
  holoLineVertex,
  holoPanelFragment,
  holoPanelVertex,
  holoSurfaceFragment,
  holoSurfaceVertex,
} from '../shaders/holo';

type U<T> = { value: T };
const additive = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;
const hdr = (hex: string, k: number) => new Color(hex).multiplyScalar(k);

/** One hologram's materials. They share time/glitch/scan uniforms so the whole hologram glitches together. */
export type HoloSet = {
  surface: ShaderMaterial;
  lines: ShaderMaterial;
  panel: ShaderMaterial;
  beam: ShaderMaterial;
  disc: ShaderMaterial;
  shared: { uTime: U<number>; uGlitch: U<number>; uScan: U<number>; uSeed: U<number>; uFlat: U<number> };
  intensity: { surface: U<number>; lines: U<number>; panel: U<number>; beam: U<number>; disc: U<number> };
  panelOpacity: U<number>;
  dispose: () => void;
};

export function createHoloSet(seed: number, titleMap: Texture): HoloSet {
  const shared = { uTime: { value: 0 }, uGlitch: { value: 0.2 }, uScan: { value: 1 }, uSeed: { value: seed }, uFlat: { value: 0 } };
  const intensity = {
    surface: { value: 1 },
    lines: { value: 1 },
    panel: { value: 1 },
    beam: { value: 1 },
    disc: { value: 1 },
  };
  const panelOpacity = { value: 1 };

  const surface = new ShaderMaterial({
    vertexShader: holoSurfaceVertex,
    fragmentShader: holoSurfaceFragment,
    uniforms: {
      ...shared,
      uIntensity: intensity.surface,
      uColor: { value: hdr(PALETTE.holo, 0.9) },
      uRim: { value: hdr(PALETTE.holoRim, 1.5) },
    },
    side: DoubleSide,
    ...additive,
  });

  const lines = new ShaderMaterial({
    vertexShader: holoLineVertex,
    fragmentShader: holoLineFragment,
    uniforms: { ...shared, uIntensity: intensity.lines, uColor: { value: hdr(PALETTE.holoRim, 1.1) } },
    ...additive,
  });

  const panel = new ShaderMaterial({
    vertexShader: holoPanelVertex,
    fragmentShader: holoPanelFragment,
    uniforms: {
      ...shared,
      uMap: { value: titleMap },
      uIntensity: intensity.panel,
      uOpacity: panelOpacity,
      uColor: { value: hdr(PALETTE.holoRim, 1.25) },
    },
    side: DoubleSide,
    ...additive,
  });

  const beam = new ShaderMaterial({
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    uniforms: { uTime: shared.uTime, uIntensity: intensity.beam, uColor: { value: hdr(PALETTE.holo, 0.55) } },
    side: DoubleSide,
    ...additive,
  });

  const disc = new ShaderMaterial({
    vertexShader: discVertex,
    fragmentShader: discFragment,
    uniforms: {
      uTime: shared.uTime,
      uIntensity: intensity.disc,
      uDiscR: { value: HOLO.discRadius / (HOLO.discRadius * 2.6) },
      uColor: { value: hdr(PALETTE.amber, 0.6) },
      uCore: { value: hdr(PALETTE.holoRim, 1.4) },
    },
    ...additive,
  });

  return {
    surface,
    lines,
    panel,
    beam,
    disc,
    shared,
    intensity,
    panelOpacity,
    dispose: () => [surface, lines, panel, beam, disc].forEach((m) => m.dispose()),
  };
}
