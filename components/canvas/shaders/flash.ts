import { simplex3 } from './noise';

/**
 * Light flash: a disc of warm light that grows from the centre of the lens with a noisy (dissolving) edge,
 * fills the frame, then fades to reveal the inner world. Drawn on a camera-facing quad just past the near plane.
 */
export const flashVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const flashFragment = /* glsl */ `
uniform float uExpand;     // 0…1 disc growth
uniform float uIntensity;  // 0…1 overall (fades out at the end)
uniform float uAspect;
uniform float uTime;
uniform float uEdgeNoise;
uniform vec3 uColor;
varying vec2 vUv;

${simplex3}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float r = length(p);
  // Radius grows past the frame corners (max r ≈ 0.5 * sqrt(aspect² + 1)).
  float radius = uExpand * (0.6 * sqrt(uAspect * uAspect + 1.0) + 0.2);
  // Noise only matters in the band around the edge; skipping it elsewhere saves a full-screen snoise
  // (the branch is spatially coherent, so whole pixel blocks skip together).
  float n = 0.0;
  if (abs(r - radius) < 0.36) n = snoise(vec3(p * 3.2, uTime * 0.6)) * uEdgeNoise;
  float disc = 1.0 - smoothstep(radius - 0.32, radius + 0.02, r + n);
  // Hot centre, softer field: reads as light blooming through a lens, not a white page.
  float core = exp(-r * r * 5.0) * smoothstep(0.0, 0.35, uExpand);
  float field = disc * mix(0.3, 1.0, exp(-r * r * 3.0));
  float k = max(field, core) * uIntensity;
  gl_FragColor = vec4(uColor * k, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
