/**
 * Hologram shaders: symbol surface (fresnel rim), symbol edges (lines) and the title panel share one look —
 * fine scanlines, a slow bright band travelling up, rare flicker and a micro-glitch that shifts horizontal slices.
 * Everything is additive light, so overlapping faces read as volume.
 */

/** Shared: hash + the glitch offset for a world-space height (same for every part of one hologram). */
const holoCommon = /* glsl */ `
uniform float uTime;
uniform float uGlitch;     // 0…1 chance/strength of micro-glitches
uniform float uSeed;
float hash11(float n) { return fract(sin(n * 127.1 + uSeed * 31.7) * 43758.5453); }
// A glitch "event" fires a few times a second with probability ~uGlitch; it shifts thin horizontal slices.
float glitchShift(float worldY) {
  float tick = floor(uTime * 12.0);
  float firing = step(1.0 - uGlitch * 0.35, hash11(tick)); // ('active' is a reserved word in GLSL ES)
  float slice = floor(worldY * 14.0);
  float hit = step(0.7, hash11(slice + tick * 3.1));
  return firing * hit * (hash11(slice * 1.7 + tick) - 0.5) * 0.16;
}
// Rare flicker. Off whenever glitches are off (uGlitch = 0 under reduced motion).
float flickerAt() {
  float tick = floor(uTime * 9.0);
  return 1.0 - 0.45 * sign(uGlitch) * step(0.965, hash11(tick + 5.0)) * (0.5 + 0.5 * sin(uTime * 90.0));
}
`;

const scanCommon = /* glsl */ `
uniform float uScan;   // scan speed multiplier
uniform float uFlat;   // 0…1: how far the stripes are evened out (small screens read them as blur)
float scanlines(float y) {
  float fine = 0.62 + 0.38 * sin(y * 120.0 - uTime * uScan * 7.0);
  float band = smoothstep(0.0, 0.12, fract(y * 0.35 - uTime * uScan * 0.18)) *
               (1.0 - smoothstep(0.12, 0.2, fract(y * 0.35 - uTime * uScan * 0.18)));
  return mix(fine + band * 0.9, 1.0, uFlat);
}
`;

export const holoSurfaceVertex = /* glsl */ `
${holoCommon}
varying vec3 vNormalV;
varying vec3 vViewDir;
varying float vWorldY;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  world.x += glitchShift(world.y);
  vWorldY = world.y;
  vec4 mv = viewMatrix * world;
  vNormalV = normalize(normalMatrix * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const holoSurfaceFragment = /* glsl */ `
${holoCommon}
${scanCommon}
uniform vec3 uColor;
uniform vec3 uRim;
uniform float uIntensity;
varying vec3 vNormalV;
varying vec3 vViewDir;
varying float vWorldY;
void main() {
  float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.4);
  vec3 col = (uColor * (0.12 + 0.5 * fres) + uRim * fres * 1.1) * scanlines(vWorldY);
  gl_FragColor = vec4(col * uIntensity * flickerAt(), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const holoLineVertex = /* glsl */ `
${holoCommon}
varying float vWorldY;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  world.x += glitchShift(world.y);
  vWorldY = world.y;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const holoLineFragment = /* glsl */ `
${holoCommon}
${scanCommon}
uniform vec3 uColor;
uniform float uIntensity;
varying float vWorldY;
void main() {
  gl_FragColor = vec4(uColor * scanlines(vWorldY) * uIntensity * flickerAt(), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const holoPanelVertex = /* glsl */ `
${holoCommon}
varying vec2 vUv;
varying float vWorldY;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldY = world.y;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const holoPanelFragment = /* glsl */ `
${holoCommon}
${scanCommon}
uniform sampler2D uMap;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uOpacity;
varying vec2 vUv;
varying float vWorldY;
void main() {
  // Glitch shifts slices of the text sideways, with a slight chromatic split.
  float shift = glitchShift(vWorldY) * 0.25;
  vec2 uv = vUv + vec2(shift, 0.0);
  float a = texture2D(uMap, uv).a;
  float r = texture2D(uMap, uv + vec2(shift * 0.6 + 0.0015, 0.0)).a;
  float b = texture2D(uMap, uv - vec2(shift * 0.6 + 0.0015, 0.0)).a;
  vec3 col = vec3(r, a, b) * uColor * (0.55 + 0.45 * scanlines(vWorldY));
  gl_FragColor = vec4(col * uIntensity * uOpacity * flickerAt(), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Projector beam: open cone, bright at the emitter, brighter at the silhouette, streaks drifting upward. */
export const beamVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewDir;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const beamFragment = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColor;
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewDir;
void main() {
  float h = vUv.y;                       // 0 at the emitter, 1 at the top
  float fade = pow(max(1.0 - h, 0.0), 1.7);
  float edge = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.4);
  float streak = 0.55 + 0.45 * sin(vUv.x * 6.2831 * 9.0 + sin(h * 3.0 + uTime * 0.6) * 1.5);
  float rise = 0.75 + 0.25 * sin(h * 22.0 - uTime * 2.2);
  vec3 col = uColor * fade * (0.18 + 0.82 * edge) * streak * rise;
  gl_FragColor = vec4(col * uIntensity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Emitter disc + floor light pool under each hologram (one quad). */
export const discVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const discFragment = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform float uDiscR;       // emitter radius as a fraction of the quad half-size
uniform vec3 uColor;
uniform vec3 uCore;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float ring = exp(-pow((r - uDiscR) * 34.0, 2.0));
  float inner = smoothstep(uDiscR, 0.0, r) * 0.35;
  // The lunar terrain shader lights the ground around each emitter; keep only a faint glow on the quad itself.
  float pool = exp(-r * r * 5.0) * 0.12;
  float pulse = 0.85 + 0.15 * sin(uTime * 1.3);
  vec3 col = uCore * (ring * 1.6 + inner) * pulse + uColor * pool;
  gl_FragColor = vec4(col * uIntensity * smoothstep(1.0, 0.8, r), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
