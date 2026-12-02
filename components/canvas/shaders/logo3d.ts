import { simplex3 } from './noise';

/**
 * The extruded 3D logo: warm metal from a procedural matcap (unlit, cheap, consistent on every GPU), a fresnel rim,
 * a light sweep that crosses it every few seconds, and a noise dissolve with a glowing edge used to materialise it
 * out of the dust. At the dive its own aperture opens like a real iris: each blade twists and slides outward and
 * is clipped at the ring's inner edge, so it disappears under the ring — the hole grows until the camera fits.
 */
export const logo3dVertex = /* glsl */ `
attribute vec3 aBlade;     // x = 1 on an aperture blade; yz = its outward direction from the aperture centre
uniform vec3 uAperture;    // xy aperture centre
uniform float uIris;       // 0 closed … 1 open
uniform vec3 uIrisShape;   // twist (rad), slide (world), clip radius
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vWorld;
varying vec3 vLocal;
varying float vBlade;
varying vec2 vApRel;
void main() {
  vec3 pos = position;
  vec3 nrm = normal;
  if (aBlade.x > 0.5) {
    float a = uIris * uIrisShape.x;
    float c = cos(a), s = sin(a);
    vec2 rel = pos.xy - uAperture.xy;
    rel = vec2(c * rel.x - s * rel.y, s * rel.x + c * rel.y) + aBlade.yz * uIris * uIrisShape.y;
    pos.xy = uAperture.xy + rel;
    nrm.xy = vec2(c * nrm.x - s * nrm.y, s * nrm.x + c * nrm.y);
  }
  vBlade = aBlade.x;
  vApRel = pos.xy - uAperture.xy;
  vLocal = pos;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorld = world.xyz;
  vec4 mv = viewMatrix * world;
  vViewPos = mv.xyz;
  vNormalV = normalize(normalMatrix * nrm);
  gl_Position = projectionMatrix * mv;
}
`;

export const logo3dFragment = /* glsl */ `
uniform sampler2D uMatcap;
uniform float uReveal;
uniform float uSweep;
uniform float uHeight;
uniform vec3 uRim;
uniform vec3 uEdge;
uniform vec3 uAperture;   // xy centre, z = distance to the farthest point of the mark
uniform vec3 uIrisShape;  // twist, slide, clip radius
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vWorld;
varying vec3 vLocal;
varying float vBlade;
varying vec2 vApRel;

${simplex3}

void main() {
  // Opening blades vanish under the aperture ring.
  if (vBlade > 0.5 && length(vApRel) > uIrisShape.z) discard;
  // Directional dissolve: the logo grows out of the lens (fine noise on the front edge).
  float dist = clamp(length(vLocal.xy - uAperture.xy) / uAperture.z, 0.0, 1.0);
  float field = dist * 0.72 + (snoise(vLocal * 4.0) * 0.5 + 0.5) * 0.28;
  float edgeW = 0.05;
  float th = uReveal * (1.0 + edgeW);
  if (field > th) discard;
  float edge = 1.0 - smoothstep(th - edgeW, th, field);

  vec3 n = normalize(vNormalV);
  vec3 v = normalize(-vViewPos);
  // Matcap lookup (same construction as three's MeshMatcapMaterial).
  vec3 x = normalize(vec3(v.z, 0.0, -v.x));
  vec3 y = cross(v, x);
  vec2 muv = vec2(dot(x, n), dot(y, n)) * 0.495 + 0.5;
  vec3 col = texture2D(uMatcap, muv).rgb;

  // Faces that look straight at the camera would be one flat colour: a soft top-to-bottom falloff keeps them alive.
  col *= mix(0.8, 1.12, clamp(vLocal.y / uHeight + 0.5, 0.0, 1.0));

  float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
  float band = vWorld.x * 0.11 + vWorld.y * 0.05 - uSweep;
  float sweep = exp(-band * band * 110.0);
  col += uRim * (fres * 0.8 + sweep * 1.3);
  col += uEdge * (1.0 - edge) * 3.0;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
