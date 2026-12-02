import { simplex3 } from './noise';

/**
 * Lunar surface: macro craters come from the geometry, small craters and grain from a tiled detail map at two
 * scales. Lighting is a blend of Lambert and Lommel–Seeliger (the reason the real Moon looks evenly bright, not
 * shaded like a ball), under a low, intense, warm-white sun. The hologram emitters pool warm light around them.
 */
export const terrainVertex = /* glsl */ `
attribute float aShade;
varying vec3 vWorld;
varying vec3 vNormalW;
varying float vShade;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vShade = aShade;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const terrainFragment = /* glsl */ `
uniform sampler2D uDetail;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uAlbedo;
uniform vec3 uAmbient;
uniform float uMare;
uniform vec2 uScale;
uniform vec2 uWeight;        // contribution of the fine (A) and small-crater (B) detail layers
uniform float uStrength;
uniform float uOpacity;
uniform vec3 uDiscs[5];      // xz positions (y unused) of the hologram emitters
uniform float uDiscK[5];     // their brightness
uniform vec3 uDiscColor;
uniform float uDiscRadius;
varying vec3 vWorld;
varying vec3 vNormalW;
varying float vShade;

void main() {
  vec4 a = texture2D(uDetail, vWorld.xz * uScale.x);
  vec4 b = texture2D(uDetail, vWorld.xz * uScale.y);
  vec2 slope = (a.rg * 2.0 - 1.0) * uWeight.x + (b.rg * 2.0 - 1.0) * uWeight.y;
  vec3 n = normalize(normalize(vNormalW) + vec3(slope.x, 0.0, slope.y) * uStrength);

  vec3 V = normalize(cameraPosition - vWorld);
  float mu0 = max(dot(n, uSunDir), 0.0);
  float mu = max(dot(n, V), 0.05);
  float lommel = 2.0 * mu0 / (mu0 + mu);
  float light = mix(mu0, lommel, 0.45);

  vec3 albedo = uAlbedo * (1.0 - uMare * vShade) * (0.86 + 0.14 * (a.b - 0.5) + 0.3 * (b.b - 0.5));
  vec3 col = albedo * (uSunColor * uSunIntensity * light + uAmbient);

  for (int i = 0; i < 5; i++) {
    float d = distance(vWorld.xz, uDiscs[i].xz);
    col += uDiscColor * uDiscK[i] * exp(-d * d / (uDiscRadius * uDiscRadius)) * (0.35 + 0.65 * max(n.y, 0.0));
  }

  gl_FragColor = vec4(col * uOpacity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * Black lunar sky (no atmosphere, so no haze even next to the Sun): a blinding oversized disc, a tight glare
 * that bloom spreads further, and a short horizontal lens streak through the Sun.
 */
export const moonSkyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const moonSkyFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uDisc;
uniform float uGlow;
uniform float uStreak;
uniform float uOpacity;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float s = dot(d, uSunDir);
  float sp = max(s, 0.0);
  float disc = smoothstep(uDisc - 0.00006, uDisc, s) * 16.0;
  // Only tight lobes (~1° and ~3°): AgX lifts even tiny values, so any wide term reads as haze in a sky that must
  // stay black. Bloom supplies the soft spread around the disc (kept moderate so the core stays crisp).
  float glow = (pow(sp, 2500.0) * 3.0 + pow(sp, 300.0) * 0.4) * uGlow;

  // Camera glare in screen space (so it stays horizontal and compact): an anamorphic streak and six thin rays.
  float glare = 0.0;
  vec3 dv = mat3(viewMatrix) * d;
  vec3 sv = mat3(viewMatrix) * uSunDir;
  if (dv.z < 0.0 && sv.z < 0.0) {
    vec2 q = dv.xy / -dv.z - sv.xy / -sv.z;    // offset from the Sun on the image plane (1 = one focal length)
    float r = length(q);
    float streak = exp(-abs(q.y) * 600.0) * exp(-q.x * q.x * 60.0);
    float ang = atan(q.y, q.x);
    float rays = pow(abs(cos(ang * 3.0 + 0.5)), 240.0) * exp(-r * 22.0)
               + pow(abs(cos(ang * 3.0 + 2.07)), 300.0) * exp(-r * 36.0) * 0.6;
    glare = streak * uStreak + rays * 0.35 * smoothstep(0.0, 0.01, r);
  }
  gl_FragColor = vec4(uSunColor * (disc + glow + glare) * uOpacity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Earth surface, baked once into an equirectangular map: oceans, continents, ice caps; clouds in alpha. */
export const earthBakeVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const earthBakeFragment = /* glsl */ `
uniform int uOctaves;          // runtime bound: keeps the loop from being unrolled (much faster compile on ANGLE)
varying vec2 vUv;
${simplex3}
float fbm(vec3 p) {
  float f = 0.0, a = 0.5;
  for (int i = 0; i < uOctaves; i++) { f += a * snoise(p); p = p * 2.07 + 3.1; a *= 0.5; }
  return f;
}
void main() {
  float lon = (vUv.x - 0.5) * 6.2831853;
  float lat = (vUv.y - 0.5) * 3.1415927;
  vec3 p = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
  float c = fbm(p * 1.5 + vec3(1.3, 0.0, 2.1));
  float land = smoothstep(0.06, 0.11, c);
  vec3 ocean = mix(vec3(0.02, 0.07, 0.2), vec3(0.06, 0.2, 0.42), smoothstep(-0.25, 0.08, c));
  float dry = smoothstep(-0.2, 0.35, fbm(p * 3.0 + 9.0)) * smoothstep(0.85, 0.2, abs(sin(lat)));
  vec3 ground = mix(vec3(0.16, 0.24, 0.09), vec3(0.55, 0.45, 0.28), dry);
  vec3 col = mix(ocean, ground, land);
  col = mix(col, vec3(0.92), smoothstep(0.78, 0.9, abs(sin(lat))));
  // About two thirds cloud cover, as on the real Earth: it is what makes the crescent read white, not blue.
  float clouds = smoothstep(-0.12, 0.32, fbm(p * 2.6 + vec3(7.0, 2.0, 5.0)) + 0.18 * snoise(p * 9.0));
  gl_FragColor = vec4(col, clouds * 0.9);
}
`;

export const earthVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const earthFragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uSunDir;
uniform vec3 uAtmosphere;
uniform float uOpacity;
uniform float uHalo;        // 0 = surface, 1 = atmosphere shell (back faces, additive)
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float ndl = dot(n, uSunDir);
  float lit = smoothstep(-0.1, 0.3, ndl);
  if (uHalo > 0.5) {
    // Thin glowing shell on the sunlit limb.
    float rim = pow(1.0 - abs(dot(n, V)), 4.0);
    gl_FragColor = vec4(uAtmosphere * rim * lit * 1.6 * uOpacity, 1.0);
  } else {
    vec4 t = texture2D(uMap, vUv);
    vec3 surface = mix(t.rgb, vec3(1.0), t.a);
    float day = smoothstep(-0.02, 0.22, ndl);
    float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    vec3 col = surface * day * 2.2 + uAtmosphere * fres * lit * 0.45;
    // A whisper of a night side so the full disc reads against the black sky (AgX lifts it; keep it tiny).
    col += vec3(0.0012, 0.0018, 0.0032) * (1.0 - day);
    gl_FragColor = vec4(col * uOpacity, 1.0);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
