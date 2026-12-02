import {
  BackSide,
  CubeCamera,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  WebGLCubeRenderTarget,
  WebGLRenderTarget,
  type ShaderMaterial,
  type WebGLRenderer,
} from 'three';
import { profiling, timed } from './profile';

/**
 * One-off GPU bakes: run an expensive procedural shader once into a render target and reuse the result.
 * The renderer's current target is restored, so this is safe to call outside the frame loop.
 */

/** `?profile` only: wait for the GPU so the surrounding measure covers compile + execution. */
function syncForProfile(gl: WebGLRenderer) {
  if (!profiling) return;
  const ctx = gl.getContext();
  ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, new Uint8Array(4));
}

export function bakeCube(gl: WebGLRenderer, material: ShaderMaterial, size: number, name = 'bake-cube'): WebGLCubeRenderTarget {
  return timed(name, () => {
    const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: false });
    const scene = new Scene();
    const geometry = new SphereGeometry(1, 64, 32);
    material.side = BackSide;
    scene.add(new Mesh(geometry, material));
    const camera = new CubeCamera(0.05, 10, target);
    const prev = gl.getRenderTarget();
    camera.update(gl, scene);
    gl.setRenderTarget(prev);
    syncForProfile(gl);
    geometry.dispose();
    material.dispose();
    return target;
  });
}

export function bake2D(
  gl: WebGLRenderer,
  material: ShaderMaterial,
  width: number,
  height: number,
  name = 'bake-2d',
): WebGLRenderTarget {
  return timed(name, () => {
    const target = new WebGLRenderTarget(width, height, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      generateMipmaps: false,
      depthBuffer: false,
    });
    const scene = new Scene();
    const geometry = new PlaneGeometry(2, 2);
    scene.add(new Mesh(geometry, material));
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    gl.setRenderTarget(prev);
    syncForProfile(gl);
    geometry.dispose();
    material.dispose();
    return target;
  });
}
