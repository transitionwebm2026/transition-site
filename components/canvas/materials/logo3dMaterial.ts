import { CanvasTexture, Color, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import { PALETTE } from '@/lib/palette';
import { APERTURE_WORLD, LOGO3D } from '@/lib/logo';
import { LOGO } from '@/lib/timeline';
import { logo3dFragment, logo3dVertex } from '../shaders/logo3d';

/**
 * Procedural matcap: warm ivory-gold metal lit by the distant sun (upper right in the scene), with a cooler,
 * darker underside and an amber rim. Drawn once on a canvas — no texture download.
 */
export function createMatcap(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const R = size / 2;
  const circle = (fill: CanvasGradient | string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(R, R, R, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.fillStyle = '#0d0a10';
  ctx.fillRect(0, 0, size, size);
  // Body: warm metal, lit from the upper right.
  const body = ctx.createRadialGradient(R * 1.25, R * 0.75, R * 0.05, R, R, R);
  body.addColorStop(0, '#fff1d6');
  body.addColorStop(0.28, '#e6c08a');
  body.addColorStop(0.62, '#9a6a3c');
  body.addColorStop(0.9, '#3a2618');
  body.addColorStop(1, '#1a1210');
  circle(body);
  // Rim light (amber) around the silhouette.
  const rim = ctx.createRadialGradient(R, R, R * 0.78, R, R, R);
  rim.addColorStop(0, 'rgba(255,180,92,0)');
  rim.addColorStop(0.85, 'rgba(255,180,92,0.55)');
  rim.addColorStop(1, 'rgba(255,180,92,0)');
  circle(rim);
  // A small hot specular spot.
  const spec = ctx.createRadialGradient(R * 1.3, R * 0.62, 0, R * 1.3, R * 0.62, R * 0.22);
  spec.addColorStop(0, 'rgba(255,250,240,0.95)');
  spec.addColorStop(1, 'rgba(255,250,240,0)');
  circle(spec);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export type Logo3DMaterial = ShaderMaterial & {
  uniforms: { uReveal: { value: number }; uSweep: { value: number }; uIris: { value: number } };
};

export function createLogo3DMaterial(matcap: CanvasTexture): Logo3DMaterial {
  return new ShaderMaterial({
    vertexShader: logo3dVertex,
    fragmentShader: logo3dFragment,
    uniforms: {
      uMatcap: { value: matcap },
      uReveal: { value: 0 },
      uSweep: { value: -2 },
      uHeight: { value: LOGO.height },
      uRim: { value: new Color(PALETTE.amber).multiplyScalar(0.9) },
      uEdge: { value: new Color(PALETTE.holoRim).multiplyScalar(1.6) },
      // The far end of the speed lines is ~9.2 units from the aperture centre.
      uAperture: { value: new Vector3(APERTURE_WORLD.x, APERTURE_WORLD.y, Math.hypot(APERTURE_WORLD.x + LOGO.width / 2, LOGO.height)) },
      uIris: { value: 0 },
      uIrisShape: { value: new Vector3(LOGO3D.iris.twist, LOGO3D.iris.slide, LOGO3D.iris.clip) },
    },
  }) as Logo3DMaterial;
}
