import { BufferAttribute, BufferGeometry, Material, Mesh, OrthographicCamera, Scene, type WebGLRenderer, type WebGLRenderTarget } from 'three';
import type { EffectComposer } from 'postprocessing';

/** The post-processing stack of the moment (set by Effects), so loading can compile its programs too. */
export const post: { composer: EffectComposer | null } = { composer: null };

/** Every material a pass or its effects hold, however deep (bloom keeps its own passes inside the effect). */
function materialsOf(root: unknown, found = new Set<Material>(), seen = new Set<unknown>(), depth = 0): Set<Material> {
  if (!root || typeof root !== 'object' || seen.has(root) || depth > 5) return found;
  seen.add(root);
  if (root instanceof Material) {
    found.add(root);
    return found;
  }
  // Scenes, cameras and render targets lead nowhere useful (and are big).
  const o = root as { isScene?: boolean; isCamera?: boolean; isTexture?: boolean; isRenderTarget?: boolean };
  if (o.isScene || o.isCamera || o.isTexture || o.isRenderTarget) return found;
  for (const value of Object.values(root)) materialsOf(value, found, seen, depth + 1);
  return found;
}

/**
 * Compiles the composer's full-screen programs in the background, so the first frame does not wait on them.
 * The last pass draws to the screen, the others into `offscreen`: programs differ between the two.
 */
export function compilePasses(gl: WebGLRenderer, offscreen: WebGLRenderTarget): Promise<unknown> {
  const passes = post.composer?.passes ?? [];
  // Like the composer's own triangle, positions only: other attributes would compile different programs.
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const jobs = passes.map((pass, i) => {
    const scene = new Scene();
    for (const material of materialsOf(pass)) scene.add(new Mesh(geometry, material));
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(i === passes.length - 1 ? null : offscreen);
    const job = gl.compileAsync(scene, camera);
    gl.setRenderTarget(prev);
    return job;
  });
  return Promise.all(jobs).finally(() => geometry.dispose());
}
