/**
 * Star field points. aAtten = 0: fixed pixel size (far layer, "at infinity"); 1: size attenuates with distance.
 * Brightness can exceed 1 so the brightest stars catch the bloom.
 */
export const starsVertex = /* glsl */ `
attribute float aSize;
attribute float aBright;
attribute float aAtten;
attribute vec2 aTwinkle;
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
uniform float uScale;
uniform float uTwinkle;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float size = mix(aSize, aSize * uScale / max(-mv.z, 0.001), aAtten) * uPixelRatio;
  // Sub-pixel points flicker; clamp the size and fade the brightness instead.
  float fade = clamp(size, 0.0, 1.0);
  gl_PointSize = max(size, 1.0);
  float tw = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * aTwinkle.x + aTwinkle.y));
  vColor = aColor * aBright * tw;
  vAlpha = fade;
  gl_Position = projectionMatrix * mv;
}
`;

export const starsFragment = /* glsl */ `
uniform float uOpacity;
uniform float uSoftness;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = exp(-d * d * uSoftness);
  float a = core * smoothstep(1.0, 0.6, d) * vAlpha * uOpacity;
  gl_FragColor = vec4(vColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
