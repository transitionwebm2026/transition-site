import { simplex3 } from './noise';
import { MAX_ORIGINS } from '../space/explosionOrigins';

/**
 * The dust the icons crumble into. Each grain belongs to one icon (uOrigins): it blows out of that icon as it comes
 * apart (aBurst: direction × distance — far, so the dust fills the screen) and drifts on a slow current. Most grains
 * then fly a quadratic bezier into their target on the mark (position), timed by their own delay; the "free" share
 * never joins — it keeps drifting and thins out as the logo forms. No flashes, no sparkle: soft, warm dust.
 * Pure function of uExplode / uAssemble (plus the slow drift clock), so scrolling back reverses it.
 */
export const logoParticlesVertex = /* glsl */ `
attribute vec4 aBurst;   // xyz direction, w distance
attribute vec4 aCtrl;    // xyz bezier control offset, w origin slot (0…1)
attribute float aDelay;
attribute float aSize;
attribute float aRegion;
attribute float aSeed;
uniform vec3 uOrigins[${MAX_ORIGINS}];
uniform float uOriginDelay[${MAX_ORIGINS}];
uniform float uOriginCount;
uniform float uExplode;
uniform float uBurstDur;
uniform float uAssemble;
uniform float uDur;
uniform float uTime;
uniform float uBreath;
uniform float uPixelRatio;
uniform float uScale;
uniform float uFree;      // share of grains that never join the mark
uniform float uTurbulence;
uniform vec3 uColorFlight;
uniform vec3 uColorLogo;
uniform vec3 uColorLens;
uniform float uMaxSize;
varying vec3 vColor;
varying float vAlpha;

${simplex3}

void main() {
  float t = clamp((uAssemble - aDelay) / uDur, 0.0, 1.0);
  float e = 1.0 - pow(1.0 - t, 3.0); // fast in, settles into place
  vec3 target = position;
  float free = step(fract(aSeed * 7.13), uFree);

  // Blow out of this grain's icon as it crumbles.
  int slot = int(min(floor(aCtrl.w * uOriginCount), uOriginCount - 1.0));
  vec3 origin = uOrigins[slot];
  float eb = clamp((uExplode - uOriginDelay[slot]) / uBurstDur, 0.0, 1.0);
  // Explosive: most of the distance in the first instants, then it hangs.
  vec3 B = origin + aBurst.xyz * aBurst.w * (1.0 - exp(-eb * 7.0)) / (1.0 - exp(-7.0));
  // A slow current while it hangs in the air (per-grain phases; sines, not noise).
  float k = uTime * 0.35;
  vec3 drift = vec3(sin(k * 1.3 + aSeed * 40.0), cos(k * 1.1 + aSeed * 57.0), sin(k * 0.9 + aSeed * 23.0) * 0.5) * 0.7;
  drift *= smoothstep(0.0, 0.3, eb);

  // Gathering grains swirl into the mark. Free grains blow on toward the camera, spreading as they come — they
  // pass on every side of the lens, so the screen fills with dust, then thin out as the logo forms.
  vec3 C = (B + target) * 0.5 + aCtrl.xyz;
  vec3 gather = mix(mix(B, C, e), mix(C, target, e), e) + drift * (1.0 - e);
  float flow = uAssemble * (28.0 + 46.0 * fract(aSeed * 5.3));
  vec3 loose = B + aBurst.xyz * uAssemble * 9.0 + vec3(0.0, 0.0, flow) + drift * (1.0 + uAssemble * 2.0);
  vec3 p = mix(gather, loose, free);

  // Static in the air: every grain shakes on its own fast path until it settles on the mark.
  vec3 jitter = vec3(
    sin(uTime * (3.1 + 4.0 * fract(aSeed * 9.7)) + aSeed * 91.0),
    sin(uTime * (2.7 + 4.0 * fract(aSeed * 11.3)) + aSeed * 47.0),
    cos(uTime * (2.3 + 3.0 * fract(aSeed * 3.1)) + aSeed * 13.0)
  );
  float airborne = mix(1.0 - smoothstep(0.55, 1.0, t), 1.0, free);
  p += jitter * uTurbulence * airborne * smoothstep(0.0, 0.35, eb) * uBreath;

  // Locked: slow breathing (mostly depth, a hair of xy) — noise only for grains that have arrived.
  float lock = smoothstep(0.82, 1.0, t) * (1.0 - free);
  if (lock > 0.0) {
    float n = snoise(position * 0.85 + vec3(0.0, 0.0, uTime * 0.16));
    p += vec3(n * 0.012, n * 0.012, n * 0.09) * lock * uBreath;
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  // Airborne dust reads larger; it settles to fine grain on the mark.
  float flightK = mix(2.2, 1.0, smoothstep(0.6, 1.0, t) * (1.0 - free));
  float size = aSize * uScale * flightK / max(-mv.z, 0.001) * uPixelRatio;
  gl_PointSize = clamp(size, 1.0, uMaxSize * uPixelRatio);

  // Warm dust, settling to the logo's colours with a slow shimmer.
  float shimmer = 0.88 + 0.12 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0);
  vec3 settled = mix(uColorLogo, uColorLens, aRegion);
  vColor = mix(uColorFlight * (0.75 + 0.5 * fract(aSeed * 3.7)), settled * shimmer, lock);
  // Born as its icon crumbles (no hot white burst — client: dust, not sparks).
  float born = smoothstep(0.0, 0.2, eb);
  float freeFade = 1.0 - smoothstep(0.65, 1.0, uAssemble);
  vAlpha = born * clamp(size, 0.0, 1.0) * mix(1.0, freeFade, free) * step(mv.z, -0.05);
  gl_Position = projectionMatrix * mv;
}
`;

export const logoParticlesFragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = exp(-d * d * 2.4) * smoothstep(1.0, 0.6, d) * vAlpha * uOpacity;
  gl_FragColor = vec4(vColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
