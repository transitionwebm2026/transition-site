/**
 * Flying icons (social platforms + the agency's craft), one instanced draw call. Each instance has:
 *   part 0 — trail ribbon (points back into the depth), part 1 — icon head, part 2 — its debris grains.
 * Free flight: each icon loops along its lane toward the camera (uFlight is a clock that brakes to a stop when the
 * explosion starts, so positions never jump).
 * The explosion (uExplode: a real-time clock, see METEORS.clock) crumbles every icon into dust, all together: the
 * glyph breaks off bit by bit (chunky bits, in blotches, sweeping across it from a random side) and every bit leaves
 * as a grain in the icon's own colour, thrown out from the icon's heart, fast then dragging to a hang, fading as it
 * cools. The grains start exactly on the icon's ink (sampled from the atlas, uInk) and leave exactly when the bit
 * under them breaks off (same crumbleAt() in both shaders). No white burn, no flash, no rings, no cut pieces.
 */
const crumble = /* glsl */ `
uniform vec2 uCrumble;   // when (in e) the first and the last bits of an icon break off
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
// When the bit of the icon at iuv (0…1 over its atlas cell) breaks off.
float crumbleAt(vec2 iuv, float seed) {
  vec2 dir = vec2(cos(seed * 6.2832), sin(seed * 6.2832));
  float n = vnoise(iuv * 4.0 + seed * 37.0) * 0.45
          + hash12(floor(iuv * 40.0) + seed * 91.0) * 0.25
          + (dot(iuv - 0.5, dir) * 0.7 + 0.5) * 0.3;
  // The sum bunches around 0.5: stretch it so the first bits go right at the blast, the last ones at the end.
  return uCrumble.x + clamp((n - 0.2) / 0.6, 0.0, 1.0) * (uCrumble.y - uCrumble.x);
}
`;

export const meteorsVertex = /* glsl */ `
attribute vec3 aVert;     // xy = corner, z = part (0 trail, 1 head, 2 debris grain)
attribute vec4 aDebris;   // grain index (column in uInk), three randoms
attribute vec3 aStart;
attribute vec3 aDir;
attribute vec3 aColor;
attribute vec4 aMotion;   // speed, size, phase, trail
attribute vec4 aBurst;    // delay, duration, seed, icon index
uniform float uFlight;
uniform float uLoop;
uniform float uExplode;
uniform sampler2D uInk;   // per icon (row), grain start points on its ink (column): RG = position in its cell
uniform vec2 uInkSize;    // grains per icon, icons
uniform float uBlast;     // how far the grains are thrown, × icon size
uniform float uLife;      // how long a grain flies before it has faded, in e
uniform float uIconInset;
varying vec2 vUv;
varying float vPart;
varying vec3 vColor;
varying float vIcon;
varying float vAlpha;
varying float vE;
varying float vSeed;
varying float vHeat;

${crumble}

void main() {
  vec2 corner = aVert.xy;
  float part = aVert.z;
  float size = aMotion.y;

  float s = mod(aMotion.z + uFlight * aMotion.x, uLoop) - uLoop * 0.5;
  vec3 F = aStart + aDir * s;
  float e = clamp((uExplode - aBurst.x) / aBurst.y, 0.0, 1.0);

  vec4 mvHead = viewMatrix * vec4(F, 1.0);
  // Fade in far away, out just before the camera (never a huge icon filling the lens).
  float seam = smoothstep(0.5, 0.36, abs(s) / uLoop);
  float near = smoothstep(-1.5, -10.0, mvHead.z);
  float alpha = seam * near;
  float heat = 0.0;
  bool cull = false;
  vec3 mv = mvHead.xyz;

  if (part < 0.5) {
    vec3 dirV = normalize((viewMatrix * vec4(aDir, 0.0)).xyz);
    vec3 side = normalize(cross(dirV, normalize(-mvHead.xyz)));
    float len = aMotion.w * (1.0 - e);
    mv = mvHead.xyz - dirV * len * corner.x + side * corner.y * size * 0.24 * (1.0 - corner.x * 0.85);
    vUv = vec2(corner.x, corner.y * 0.5 + 0.5);
    alpha *= 1.0 - smoothstep(0.0, 0.1, e);
    cull = e >= 0.1;
  } else if (part < 1.5) {
    // The icon itself; it crumbles away in the fragment shader.
    mv = mvHead.xyz + vec3(corner * size, 0.0);
    vUv = corner * 0.5 + 0.5;
    cull = e > uCrumble.y + 0.01;
  } else if (e <= 0.0) {
    cull = true;
  } else {
    vec2 iuv = texture2D(uInk, vec2((aDebris.x + 0.5) / uInkSize.x, (aBurst.w + 0.5) / uInkSize.y)).xy;
    float t = (e - crumbleAt(iuv, aBurst.z)) / uLife;
    cull = t <= 0.0 || t >= 1.0;
    t = clamp(t, 0.0, 1.0);
    vec2 home = (iuv * 2.0 - 1.0) * size * uIconInset;
    vec2 scatter = vec2(fract(aDebris.z * 17.3 + aDebris.w * 3.7), fract(aDebris.w * 11.9 + aDebris.y * 5.3)) - 0.5;
    float r = fract(aDebris.y * 13.7 + aDebris.z * 7.1);
    // Blown out from the icon's heart: most of the way at once, then it drags to a hang — an explosion, then dust.
    vec2 away = normalize(home + scatter * size * 0.9 + 1e-4);
    float reach = uBlast * size * (0.3 + r * r * 1.1);
    float k = (1.0 - exp(-t * 5.0)) / (1.0 - exp(-5.0));
    vec3 off = vec3(home + away * reach * k, (aDebris.w - 0.5) * reach * 1.2 * k);
    // A slow curl while it hangs in the air.
    off.xy += vec2(sin(t * 4.0 + aDebris.z * 6.2832), cos(t * 3.3 + aDebris.y * 6.2832)) * size * 0.12 * t;
    float grain = size * 0.05 * (0.6 + aDebris.z * 0.8) * (1.0 - 0.45 * t);
    mv = mvHead.xyz + off + vec3(corner * grain, 0.0);
    vUv = corner * 0.5 + 0.5;
    alpha *= smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.35, 1.0, t));
    heat = 1.0 - smoothstep(0.0, 0.5, t);
  }

  vPart = part;
  vColor = aColor;
  vIcon = aBurst.w;
  vAlpha = alpha;
  vE = e;
  vSeed = aBurst.z;
  vHeat = heat;
  // Culled quads collapse beyond the far plane: nothing to rasterise (the grains are idle until the explosion).
  gl_Position = cull ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mv, 1.0);
}
`;

export const meteorsFragment = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec2 uGrid;
uniform float uOpacity;
uniform float uIconInset;
uniform vec3 uIconTint;
varying vec2 vUv;
varying float vPart;
varying vec3 vColor;
varying float vIcon;
varying float vAlpha;
varying float vE;
varying float vSeed;
varying float vHeat;

${crumble}

void main() {
  vec3 hot = mix(vColor, uIconTint, 0.55);
  vec3 col;
  if (vPart < 0.5) {
    // Trail: bright at the head, fading to the tail and to the edges.
    // (clamp before pow — a negative base is NaN, and one NaN pixel blacks out the frame through bloom)
    float along = clamp(1.0 - vUv.x, 0.0, 1.0);
    float across = abs(vUv.y * 2.0 - 1.0);
    col = vColor * 0.9 * pow(along, 1.6) * exp(-across * across * 3.2);
  } else if (vPart < 1.5) {
    // Head: soft halo + the whole icon from the atlas (never clipped: the glyph sits well inside the quad).
    vec2 c = vUv * 2.0 - 1.0;
    float r2 = dot(c, c);
    float halo = exp(-r2 * 5.0) * 0.32 + exp(-r2 * 30.0) * 0.12;
    vec2 iuv = (vUv - 0.5) / uIconInset + 0.5;
    float inside = step(0.0, iuv.x) * step(iuv.x, 1.0) * step(0.0, iuv.y) * step(iuv.y, 1.0);
    vec2 cell = vec2(mod(vIcon, uGrid.x), floor(vIcon / uGrid.x));
    vec2 auv = vec2((cell.x + iuv.x) / uGrid.x, 1.0 - (cell.y + 1.0 - iuv.y) / uGrid.y);
    float icon = texture2D(uAtlas, auv).a * inside;
    // Crumbling: each bit is gone once its grain has left; the bits about to go glow a little warmer (not white).
    // Before the explosion nothing is gone or glowing (every bit breaks off at e >= uCrumble.x > 0), so the noise
    // is only worked out on the glyph, once it has begun: most frames, on a phone, skip it.
    float ember = 0.0;
    if (vE >= 0.0001 && icon > 0.0) {
      float td = crumbleAt(clamp(iuv, 0.0, 1.0), vSeed);
      ember = smoothstep(td - 0.09, td - 0.015, vE);
      icon *= 1.0 - smoothstep(td - 0.015, td, vE);
    }
    // Round window for the halo only — the icon itself is never faded at its corners (that clipped square glyphs).
    col = vColor * halo * (1.0 - smoothstep(0.0, 0.2, vE)) * smoothstep(1.0, 0.72, sqrt(r2))
        + mix(hot, vColor * 1.2, ember) * icon * (1.5 + ember * 0.6);
  } else {
    // A grain of the icon: a soft dot in its colour, a touch brighter as it breaks off, cooling as it hangs.
    vec2 c = vUv * 2.0 - 1.0;
    float r2 = dot(c, c);
    col = mix(vColor, hot, 0.5) * (exp(-r2 * 3.5) * smoothstep(1.0, 0.55, sqrt(r2))) * (1.4 + vHeat * 0.8);
  }
  col *= vAlpha * uOpacity;
  // Nothing to add here (a head's corners lie outside its halo's round window, an icon fading in): skip the blend.
  // Icons close to the lens cover much of the screen, and blending is most of what they cost.
  if (max(col.r, max(col.g, col.b)) < 1e-4) discard;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
