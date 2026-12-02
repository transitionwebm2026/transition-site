import { simplex3 } from './noise';

/**
 * Deep-space sky: a black void crossed by the galactic band (clumpy unresolved starlight with fine grain, dark
 * filamentary dust lanes, emission nebulae with a cool haze). The expensive noise is baked ONCE into a cube
 * render target at load (skyBake*), then displayed every frame with a single cube lookup (skyDome*).
 * Values stay small on purpose: AgX lifts the darks, and the void must stay black between the structures.
 */

export const skyBakeVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const skyBakeFragment = /* glsl */ `
uniform vec3 uVoid;
uniform vec3 uIndigo;
uniform vec3 uRose;
uniform vec3 uOrange;
uniform vec3 uAmber;
uniform vec3 uSunDir;
uniform vec3 uBandNormal;
uniform float uBandOffset;
uniform float uBandWidth;
uniform vec3 uStarlight;
uniform vec3 uHaze;
uniform float uGrain;
uniform int uOctaves;
varying vec3 vDir;

${simplex3}

// Octave counts are runtime values on purpose: a constant bound gets unrolled, and on ANGLE/D3D11 compiling the
// unrolled shader cost far more than running it.
float fbm(vec3 p, int octaves) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < octaves; i++) {
    f += a * snoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 4.1);
    a *= 0.5;
  }
  return f;
}

// Ridged multifractal: thin bright creases — filaments of gas and lanes of dust.
float ridged(vec3 p, int octaves) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < octaves; i++) {
    float n = 1.0 - abs(snoise(p));
    f += a * n * n;
    p = p * 2.07 + vec3(4.3, 1.1, 7.7);
    a *= 0.5;
  }
  return f;
}

void main() {
  vec3 d = normalize(vDir);
  // The camera never looks back during the space scene (it flies down −z, ±55° at most on the widest screens), so
  // directions more than ~75° from −z skip the noise: well over half of the one-off bake.
  if (d.z > -0.26) {
    gl_FragColor = vec4(uVoid * 0.5, 1.0);
    return;
  }
  vec3 n = uBandNormal;
  float h = dot(d, n);

  // Slightly anisotropic domain (squashed across the band) so structures lean along it without turning to streaks.
  vec3 q = d + n * h * 1.3;
  float warp = fbm(q * 1.6 + 2.0, 3);
  float lat = (h - uBandOffset) / uBandWidth + warp * 0.55;   // wavy band edges
  float band = exp(-lat * lat) + exp(-lat * lat / 9.0) * 0.18;  // body + a faint wide skirt
  float core = exp(-lat * lat * 4.0);

  // Unresolved starlight: clumpy star clouds with a fine grain.
  float clumps = smoothstep(-0.35, 0.75, fbm(q * 5.0 + warp, uOctaves));
  float grain = 0.5 + 0.5 * (snoise(d * uGrain) * 0.5 + 0.5);
  float light = band * (0.25 + 0.75 * clumps) * grain;

  // Dark dust lanes: thin filaments in the core of the band, absorbing the starlight behind them.
  float dust = smoothstep(0.5, 0.88, ridged(q * 4.0 + 7.0, uOctaves - 1)) * smoothstep(1.4, 0.1, abs(lat));
  float absorb = 1.0 - dust * 0.9;

  vec3 col = uVoid * 0.5;
  col += uStarlight * (light * 0.04 + core * clumps * grain * 0.05) * absorb;

  // Emission nebulae: a few regions along the band (low-frequency mask), built from filaments.
  float region = smoothstep(0.6, 0.82, snoise(q * 1.15 + 11.0) * 0.5 + 0.5) * smoothstep(2.4, 0.3, abs(lat));
  float fil = ridged(q * 5.5 + warp * 1.4, uOctaves);
  float neb = region * smoothstep(0.35, 0.95, fil);
  col += mix(uRose, uOrange, clumps * 0.6) * neb * 0.19 * (1.0 - dust * 0.55);
  col += uAmber * neb * neb * 0.1;
  // Cool haze of young hot stars around the nebulae.
  col += uHaze * region * (0.4 + 0.6 * clumps) * 0.022;

  // Distant warm sun just off-frame: tight glow only (a wide term would read as haze through AgX).
  float sun = max(dot(d, uSunDir), 0.0);
  col += uAmber * pow(sun, 60.0) * 2.2;
  col += uOrange * pow(sun, 9.0) * 0.06 + uRose * pow(sun, 3.0) * 0.008;

  gl_FragColor = vec4(col, 1.0);
}
`;

export const skyDomeVertex = skyBakeVertex;

export const skyDomeFragment = /* glsl */ `
uniform samplerCube uSky;
uniform float uOpacity;
varying vec3 vDir;
void main() {
  vec3 col = textureCube(uSky, normalize(vDir)).rgb;
  gl_FragColor = vec4(col * uOpacity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
