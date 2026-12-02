import { simplex3 } from './noise';

/**
 * Deep-space details of scene 1: bright stars with diffraction spikes, shooting stars, distant galaxies.
 * All are instanced quads (one draw call each). Quads, not points: spikes and streaks are longer than the
 * point-size limit of many mobile GPUs.
 */

/* ------------------------------------------------------------------ */
/* Bright stars: pinpoint core, soft halo, four spikes. Sized in screen pixels. */

export const brightStarVertex = /* glsl */ `
attribute vec2 aCorner;      // quad corner, −1…1
attribute vec3 aCenter;      // world position on the far sphere
attribute vec4 aStar;        // size (CSS px, tip to tip), brightness, spike angle, twinkle phase
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
uniform vec2 uResolution;    // drawing-buffer pixels
varying vec2 vUv;
varying vec3 vColor;
varying float vHalfPx;
void main() {
  vec4 clip = projectionMatrix * viewMatrix * vec4(aCenter, 1.0);
  float a = aStar.z;
  vec2 c = mat2(cos(a), sin(a), -sin(a), cos(a)) * aCorner;
  clip.xy += c * (aStar.x * uPixelRatio / uResolution) * clip.w;
  gl_Position = clip;
  vUv = aCorner;
  vHalfPx = aStar.x * 0.5 * uPixelRatio;
  // Space has no air, so no real twinkle — only a slow, faint shimmer to keep the frame alive.
  float tw = 1.0 - 0.1 * (0.5 + 0.5 * sin(uTime * (0.7 + fract(aStar.w) * 0.8) + aStar.w * 6.2831));
  vColor = aColor * aStar.y * tw;
}
`;

export const brightStarFragment = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
varying vec3 vColor;
varying float vHalfPx;
void main() {
  vec2 p = vUv;
  vec2 px = p * vHalfPx;                 // offset from the centre in pixels
  float r = length(p);
  float rp = length(px);
  // Pinpoint core (≈1.2 px) and a tight glow (≈4 px): bloom takes it from there.
  float core = exp(-rp * rp * 0.35) * 3.0 + exp(-rp * rp * 0.03) * 0.45;
  float halo = exp(-r * r * 28.0) * 0.1;
  // Spikes: ~1 px wide whatever the star size, tapering to the tips.
  float sx = exp(-abs(px.y) * 1.3) * pow(max(1.0 - abs(p.x), 0.0), 2.2);
  float sy = exp(-abs(px.x) * 1.3) * pow(max(1.0 - abs(p.y), 0.0), 2.2);
  float spikes = (sx + sy) * 0.75;
  float a = (core + halo + spikes) * uOpacity;
  gl_FragColor = vec4(vColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------ */
/*
 * Shooting stars: each instance is an emitter that fires once per period (some cycles skipped). Everything about a
 * shot — where, heading, length, speed, brightness — is hashed from (emitter, cycle), so no CPU work per frame.
 * The streak lives on a sphere around the camera (at infinity, like the sky) and is drawn as a screen-space ribbon.
 */

export const shootingStarVertex = /* glsl */ `
attribute vec2 aCorner;      // x: 0 tail → 1 head; y: −1…1 across
attribute vec3 aEmitter;     // period (s), time offset (s), seed
uniform float uTime;
uniform float uRadius;
uniform float uPixelRatio;
uniform vec2 uResolution;
uniform vec4 uArea;          // x0, x1, y0, y1 (tan units around −z)
uniform vec3 uHeading;       // heading (rad), jitter (rad), fire chance
uniform vec4 uTravel;        // travel min/max, tail min/max (tan units)
uniform vec4 uShape;         // duration min/max (s), width min/max (CSS px)
uniform vec2 uFireball;      // chance, brightness boost
varying vec2 vCorner;
varying float vBright;
varying float vHot;

float hash(float n) { return fract(sin(n) * 43758.5453123); }

void main() {
  float tt = uTime + aEmitter.y;
  float cycle = floor(tt / aEmitter.x);
  float local = tt - cycle * aEmitter.x;
  float s = aEmitter.z * 17.13 + cycle * 3.71;

  float dur = mix(uShape.x, uShape.y, hash(s + 1.0));
  float life = local / dur;
  float on = step(life, 1.0) * step(hash(s + 2.0), uHeading.z);

  vec3 c = vec3(mix(uArea.x, uArea.y, hash(s + 3.0)), mix(uArea.z, uArea.w, hash(s + 4.0)), -1.0);
  float ang = uHeading.x + (hash(s + 5.0) - 0.5) * 2.0 * uHeading.y;
  vec3 m = vec3(cos(ang), sin(ang), 0.0);
  float travel = mix(uTravel.x, uTravel.y, hash(s + 6.0));
  float tail = mix(uTravel.z, uTravel.w, hash(s + 7.0)) * smoothstep(0.0, 0.3, life);
  float head = (life - 0.5) * travel;

  vec3 H = cameraPosition + normalize(c + m * head) * uRadius;
  vec3 T = cameraPosition + normalize(c + m * (head - tail)) * uRadius;
  vec4 hc = projectionMatrix * viewMatrix * vec4(H, 1.0);
  vec4 tc = projectionMatrix * viewMatrix * vec4(T, 1.0);

  // Screen-space ribbon from tail to head, tapering toward the tail.
  vec2 hs = hc.xy / hc.w;
  vec2 ts = tc.xy / tc.w;
  vec2 dir = (hs - ts) * uResolution;
  vec2 nrm = normalize(vec2(-dir.y, dir.x) + 1e-6);
  float width = mix(uShape.z, uShape.w, hash(s + 8.0)) * uPixelRatio * mix(0.35, 1.0, aCorner.x);
  vec2 ndc = mix(ts, hs, aCorner.x) + nrm * aCorner.y * width / uResolution * 2.0;

  float fireball = step(1.0 - uFireball.x, hash(s + 9.0));
  float env = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.62, life);
  vBright = on * env * mix(1.0, uFireball.y, fireball) * mix(0.8, 1.4, hash(s + 10.0));
  vHot = fireball;
  vCorner = aCorner;
  // At infinity (behind everything, like the sky); off-screen when idle.
  gl_Position = on > 0.5 && hc.w > 0.0 && tc.w > 0.0 ? vec4(ndc, 0.9999, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

export const shootingStarFragment = /* glsl */ `
uniform float uOpacity;
varying vec2 vCorner;
varying float vBright;
varying float vHot;
void main() {
  float across = exp(-vCorner.y * vCorner.y * 3.5);
  float along = pow(clamp(vCorner.x, 0.0, 1.0), 2.4);
  float head = exp(-pow((1.0 - vCorner.x) * 9.0, 2.0)) * 1.6;
  // White-hot head, a warm tail; fireballs burn a little green-gold.
  vec3 tailCol = mix(vec3(1.0, 0.78, 0.52), vec3(0.8, 1.0, 0.7), vHot * 0.5);
  vec3 col = mix(tailCol, vec3(1.0, 0.97, 0.92), vCorner.x) * (along + head) * across;
  gl_FragColor = vec4(col * vBright * 2.2 * uOpacity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------ */
/* Distant galaxies: billboards with a procedural spiral or elliptical profile. */

export const galaxyVertex = /* glsl */ `
attribute vec2 aCorner;
attribute vec3 aCenter;
attribute vec4 aShape;       // rotation, inclination, type (0 spiral, 1 elliptical), seed
attribute vec2 aSizeBright;  // half-size (world), brightness
varying vec2 vUv;
varying vec4 vShape;
varying float vBright;
void main() {
  vec4 mv = viewMatrix * vec4(aCenter, 1.0);
  mv.xy += aCorner * aSizeBright.x;
  gl_Position = projectionMatrix * mv;
  vUv = aCorner;
  vShape = aShape;
  vBright = aSizeBright.y;
}
`;

export const galaxyFragment = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
varying vec4 vShape;
varying float vBright;
${simplex3}
void main() {
  float ca = cos(vShape.x), sa = sin(vShape.x);
  vec2 p = mat2(ca, -sa, sa, ca) * vUv;
  float ci = max(cos(vShape.y), 0.1);
  vec2 q = vec2(p.x, p.y / ci) * 1.35;     // de-projected disk: back to a circle
  float r = length(q);
  float th = atan(q.y, q.x);
  float I;
  vec3 col;
  if (vShape.z < 0.5) {
    // Two logarithmic arms, clumpy with star-forming knots; a warm bulge; a dust lane when seen near edge-on.
    float arms = pow(0.5 + 0.5 * cos(2.0 * th - log(max(r, 0.03)) * 4.2 + vShape.w), 2.5);
    float clumps = 0.6 + 0.4 * snoise(vec3(q * 7.0, vShape.w));
    float disk = exp(-r * 3.4);
    float bulge = exp(-r * r * 40.0);
    float edgeOn = smoothstep(0.6, 1.25, vShape.y);
    float lane = 1.0 - 0.8 * edgeOn * exp(-pow(p.y * 26.0, 2.0)) * smoothstep(0.75, 0.15, abs(p.x));
    I = (bulge * 1.5 + disk * (0.16 + arms * clumps * 0.85)) * lane;
    col = mix(vec3(1.0, 0.86, 0.66), vec3(0.76, 0.84, 1.0), smoothstep(0.08, 0.45, r) * arms);
  } else {
    I = exp(-sqrt(r) * 4.6) * 1.7;           // elliptical: smooth, old and warm
    col = vec3(1.0, 0.84, 0.66);
  }
  I *= smoothstep(1.0, 0.7, length(vUv));    // dark at the quad edges
  gl_FragColor = vec4(col * I * vBright * 0.6 * uOpacity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
