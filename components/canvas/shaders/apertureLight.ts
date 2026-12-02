/** Soft warm light behind the aperture: what we glimpse through the opening iris before passing through. */
export const apertureLightVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const apertureLightFragment = /* glsl */ `
uniform float uIntensity;
uniform vec3 uCore;
uniform vec3 uHalo;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  vec3 col = uCore * exp(-r * r * 9.0) + uHalo * exp(-r * r * 2.2) * 0.5;
  gl_FragColor = vec4(col * uIntensity * smoothstep(1.0, 0.7, r), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
