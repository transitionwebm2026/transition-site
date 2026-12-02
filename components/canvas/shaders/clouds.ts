import { simplex3 } from './noise';

/**
 * Nebula cloud billboards. The noise is baked once per layer into a small texture (cloudBake*);
 * the billboard shader only samples it twice with a slow drift so the cloud keeps breathing.
 */

export const cloudBakeVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const cloudBakeFragment = /* glsl */ `
uniform float uSeed;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying vec2 vUv;

${simplex3}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float mask = smoothstep(1.0, 0.15, length(p * vec2(1.0, 1.15)));

  vec3 q = vec3(vUv * vec2(2.4, 1.6) + uSeed, uSeed * 0.37);
  float warp = snoise(q * 0.8 + 5.0);
  float n = snoise(q + warp * 0.5) * 0.55 + snoise(q * 2.3 + 3.1 + warp * 0.3) * 0.3 + snoise(q * 5.1 + 7.3) * 0.15;
  // Gas sits in filaments and sheets (ridges), not in smooth smoke…
  float r1 = 1.0 - abs(snoise(q * 1.7 + warp));
  float r2 = 1.0 - abs(snoise(q * 3.9 + 2.0 + warp * 0.6));
  float fil = pow(r1, 4.0) * 0.75 + pow(r2, 6.0) * 0.5;
  float dens = smoothstep(-0.1, 0.8, n) * mask;
  float glow = dens * (0.25 + fil * 1.3);
  // …and dark dust eats into it.
  glow *= 1.0 - 0.75 * smoothstep(0.15, 0.7, snoise(q * 2.8 + 13.0));
  float w = snoise(q * 0.6 + n * 0.6 + uSeed * 1.7) * 0.5 + 0.5;

  gl_FragColor = vec4(mix(uColorA, uColorB, clamp(w * 0.6 + glow * 0.5, 0.0, 1.0)) * glow, 1.0);
}
`;

export const cloudVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const cloudFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uOpacity;
uniform float uIntensity;
uniform float uSeed;
varying vec2 vUv;

void main() {
  // Two lookups drifting against each other read as slow internal motion.
  vec2 o = vec2(sin(uTime * 0.031 + uSeed), cos(uTime * 0.027 + uSeed * 1.3)) * 0.012;
  vec3 a = texture2D(uMap, vUv + o).rgb;
  vec3 b = texture2D(uMap, (vUv - 0.5) * 0.985 + 0.5 - o).rgb;
  vec3 col = mix(a, b, 0.5 + 0.5 * sin(uTime * 0.05 + uSeed)) * uIntensity * uOpacity;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
