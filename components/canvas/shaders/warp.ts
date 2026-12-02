/**
 * Warp streaks: thin stretched light lines on a cylinder around the camera's dive path — the logo's speed lines,
 * turned into a tunnel. One instanced draw call; each instance is a camera-facing ribbon aligned with the path.
 */
export const warpVertex = /* glsl */ `
attribute vec2 aCorner;   // x: 0…1 along the streak, y: −1…1 across
attribute vec4 aStreak;   // s0 (0…1 along the path), angle, radius, seed
attribute vec4 aLook;     // rgb colour, brightness
uniform vec3 uFrom;
uniform vec3 uTo;
uniform float uWarp;      // 0…1 intensity
uniform float uFlow;      // accumulated flow (moves streaks toward the camera)
uniform vec2 uLength;     // min / max length
uniform vec2 uWidth;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 axis = normalize(uTo - uFrom);
  vec3 up = abs(axis.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 bx = normalize(cross(axis, up));
  vec3 by = cross(bx, axis);

  float seed = aStreak.w;
  // The camera travels uFrom → uTo (s 0 → 1); streaks flow the other way, toward it.
  float s = fract(aStreak.x - uFlow * (0.6 + 0.8 * seed));
  vec3 centre = mix(uFrom, uTo, s) + (bx * cos(aStreak.y) + by * sin(aStreak.y)) * aStreak.z;
  float len = mix(uLength.x, uLength.y, uWarp) * (0.55 + 0.9 * seed);

  vec4 mvC = viewMatrix * vec4(centre, 1.0);
  vec3 dirV = normalize((viewMatrix * vec4(axis, 0.0)).xyz);
  vec3 side = normalize(cross(dirV, normalize(-mvC.xyz)));
  float w = mix(uWidth.x, uWidth.y, seed);
  vec3 mv = mvC.xyz + dirV * (aCorner.x - 0.5) * len + side * aCorner.y * w;

  vUv = vec2(aCorner.x, aCorner.y * 0.5 + 0.5);
  vColor = aLook.rgb * aLook.a;
  // Fade at the ends of the tunnel and very close to the lens.
  vAlpha = uWarp * smoothstep(0.0, 0.08, s) * smoothstep(1.0, 0.85, s) * smoothstep(0.3, 2.0, -mvC.z);
  gl_Position = projectionMatrix * vec4(mv, 1.0);
}
`;

export const warpFragment = /* glsl */ `
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  // max(…, 0): interpolation can push sin(π·x) a hair below zero, and pow() of a negative is NaN —
  // a single NaN pixel is enough for the bloom chain to black out the whole frame.
  float along = max(sin(vUv.x * 3.14159265), 0.0);
  float across = max(1.0 - abs(vUv.y * 2.0 - 1.0), 0.0);
  float a = pow(along, 1.5) * across * across * vAlpha;
  gl_FragColor = vec4(vColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
