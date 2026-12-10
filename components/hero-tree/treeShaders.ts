/**
 * GLSL for the hero tree. Colours stay in the image's own sRGB values from texture to screen, so the idle tree
 * looks exactly like the supplied PNG. All output is premultiplied (the canvas composites over the forest).
 */

/** The erosion field the solid tree, its reflection and the particles all share, evaluated at each rest position. */
export const EROSION = /* glsl */ `
uniform vec2 uBrush;
uniform float uAmount;
float erosion(vec2 p) {
  float grain = .045 * sin(dot(p, vec2(23.1, 17.3))) + .03 * cos(dot(p, vec2(-19.7, 31.9)))
              + .025 * sin(dot(p, vec2(61.3, -47.1)));
  return .05 + distance(p, uBrush) * .62 + grain;
}
`;

const HASH = /* glsl */ `
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;

/** Tree plane (world units). uTree = (width, height, centreY). */
export const SOLID_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;

export const SOLID_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTree;
uniform float uTime, uSway, uFlower, uLight, uAmbient, uLightTheme, uWater;
varying vec2 vUv;
${EROSION}
${HASH}
vec2 sway(vec2 uv) {
  // Only the upper canopy moves; the trunk, roots and stone stay put.
  float canopy = smoothstep(.42, .95, uv.y) * (.55 + abs(uv.x - .5) * 1.4);
  float t = uTime * uAmbient;
  vec2 o = vec2(sin(t * .62 + uv.y * 3.1 + uv.x * 1.7) * .75 + sin(t * 1.27 + uv.y * 8.3) * .25,
                cos(t * .81 + uv.x * 4.9) * .35);
  return uv + o * uSway * canopy;
}
void main() {
  vec2 uv = sway(vUv);
  vec4 tex = texture2D(uMap, uv);
  if (tex.a < .004) discard;
  vec3 c = tex.rgb;
  float t = uTime * uAmbient;
  // Flowers (saturated blue/purple, bright) glow and dim on their own 6–12 s cycles.
  float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  // Blue/purple blossoms (dark tone) or violet ones (light tone): saturated, with blue clearly above green.
  float flower = smoothstep(.18, .42, sat) * smoothstep(.35, .7, c.b) * step(c.g * 1.1, c.b);
  vec2 cell = floor(uv * vec2(26., 34.));
  float h = hash12(cell), period = mix(6., 12., hash12(cell + 7.1));
  float pulse = .5 + .5 * sin(6.2832 * (t / period + h));
  vec3 tint = mix(vec3(.42, .38, 1.), vec3(.66, .42, 1.), uLightTheme);
  c += flower * pulse * uFlower * tint * (.45 + c.b) * (1. - .35 * uLightTheme);
  // Slow moonlight from the upper left and a gentle sweep of light across the tree.
  float sweep = sin(6.2832 * t / 12.5 + uv.x * 2.4 - uv.y * 1.6);
  c *= 1. + uLight * sweep + .06 * smoothstep(.2, 1., (1. - uv.x) * .6 + uv.y * .7);
  // Dissolve: the solid gives way where the shared erosion front has passed.
  vec2 p = vec2((vUv.x - .5) * uTree.x, uTree.z + (vUv.y - .5) * uTree.y);
  float e = erosion(p);
  float keep = 1. - smoothstep(e - .02, e + .045, uAmount);
  // The bottom of the stone sits just under the river: hidden below a gently rippling waterline.
  float wl = uWater + .004 * sin(vUv.x * 38. + t * 1.6) + .002 * sin(vUv.x * 91. - t * 2.3);
  float above = smoothstep(wl - .006, wl + .008, vUv.y);
  c = mix(c, c * .72 + vec3(.05, .05, .1) * (1. - uLightTheme) + vec3(.1, .09, .11) * uLightTheme, 1. - smoothstep(wl, wl + .03, vUv.y));
  float a = tex.a * keep * above;
  if (a < .004) discard;
  gl_FragColor = vec4(c * a, a);
}
`;

/** Mirror of the tree in the water: same texture flipped, rippled, darkened, purple-tinted and eroded in step. */
export const REFLECT_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTree;
uniform float uTime, uOpacity, uLength, uRipple, uAmbient, uLightTheme, uWater;
varying vec2 vUv;
${EROSION}
void main() {
  // vUv.y = 1 at the waterline, 0 at the far end of the reflection.
  float depth = 1. - vUv.y;
  float t = uTime * uAmbient;
  // The waterline mirrors the bottom of the stone (v = 0); further down shows higher up the tree.
  vec2 uv = vec2(vUv.x, uWater + depth * uLength);
  uv.x += uRipple * (sin(depth * 70. - t * 1.9) * .6 + sin(depth * 23. + vUv.x * 9. - t * 1.1) * .4) * (.3 + depth);
  uv.y += uRipple * .5 * sin(vUv.x * 40. + t * 1.4);
  vec4 tex = texture2D(uMap, uv);
  vec2 p = vec2((uv.x - .5) * uTree.x, uTree.z + (uv.y - .5) * uTree.y);
  float e = erosion(p);
  float keep = 1. - smoothstep(e - .02, e + .045, uAmount);
  float fade = (1. - smoothstep(.0, 1., depth)) * uOpacity;
  float a = tex.a * keep * fade;
  if (a < .004) discard;
  vec3 c = mix(tex.rgb * .55 + vec3(.10, .06, .22) * .5, tex.rgb * .8 + vec3(.95, .94, .99) * .2, uLightTheme);
  gl_FragColor = vec4(c * a, a);
}
`;

/** Particles: one per sampled pixel of the tree. */
export const PARTICLE_VERT = /* glsl */ `
attribute vec3 aColor;
attribute vec4 aSeed; // x: random, y: group spread, z: size px, w: brightness
uniform float uTime, uDpr, uHover, uScroll;
uniform vec2 uPointer;
uniform vec3 uTree;
uniform float uRepelR, uRepelS;
varying vec3 vColor;
varying float vAlpha, vGlow;
${EROSION}
void main() {
  vec3 home = position;
  float e = erosion(home.xy);
  float freed = smoothstep(e - .05, e + .12, uAmount);
  float s = aSeed.x, t = uTime;
  vec2 centre = vec2(0., uTree.z + uTree.y * .12);
  vec2 out2 = home.xy - centre;
  vec3 outward = vec3(out2 / (length(out2) + .25), (s - .5) * 1.2);
  vec3 flow = vec3(sin(home.y * 3.1 + t * .9 + s * 6.28), cos(home.x * 2.7 + t * .7 + s * 4.),
                   sin(home.x * 1.9 + home.y * 2.3 - t * .6)) * .6;
  float H = uTree.y;
  vec3 p = home + freed * aSeed.y * H * (outward * .8 + flow + vec3(.04, .1, 0.));
  // Scrolling away lifts the grains up and out, as if they rise off the page into the cells below.
  p += freed * uScroll * uScroll * H * vec3(out2 * .35, .2) + freed * uScroll * H * vec3(0., .18 + .25 * s, 0.);
  // Cursor repulsion: freed particles slide away from the pointer.
  vec2 d = p.xy - uPointer;
  float r = length(d);
  float push = exp(-(r * r) / (uRepelR * uRepelR * H * H)) * uRepelS * H * uHover;
  p.xy += freed * push * d / (r + .001);
  p.z += freed * push * .6;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSeed.z * uDpr * (1. + .25 * freed);
  vColor = aColor;
  vGlow = step(2.3, aSeed.z);
  // Grains that wander far read as faint dust, so the close ones carry the silhouette.
  vAlpha = freed * aSeed.w * smoothstep(0., .06, uAmount) * mix(1., .55, smoothstep(.01, .05, aSeed.y)) * (1. - smoothstep(.7, 1., uScroll));
}
`;

export const PARTICLE_FRAG = /* glsl */ `
uniform float uLightTheme;
varying vec3 vColor;
varying float vAlpha, vGlow;
void main() {
  float r = length(gl_PointCoord - .5);
  if (r > .5 || vAlpha < .01) discard;
  // Keep the original pixel colour, lifted toward luminous purple/blue/white energy.
  vec3 energy = mix(vec3(.55, .45, 1.), vec3(.62, .78, 1.), vColor.b);
  vec3 c = mix(vColor * 1.6, energy, .5);
  c = mix(c, vec3(.96, .94, 1.), vGlow * .55);
  // Fine grains draw solid (a soft edge would fade a 1–2 px point away); larger glowing grains get a soft edge.
  float soft = vGlow > .5 ? 1. - smoothstep(.2, .5, r) : 1.;
  float a = vAlpha * soft * (vGlow > .5 ? 1. : .9);
  if (uLightTheme > .5) {
    // On the white morning forest the grains read as purple dust (normal blending, not additive light).
    vec3 rose = mix(vec3(.43, .16, .85), vec3(.66, .52, .98), vColor.b * vGlow + .3 * vColor.b);
    vec3 lc = mix(vColor * .95, rose, .62);
    gl_FragColor = vec4(lc * min(1., a * 1.25), min(1., a * 1.25));
    return;
  }
  gl_FragColor = vec4(c * a * 1.5, a * .85);
}
`;

/** Petals that detach from flowers and drift down, turning as they go. aSeed: x random, y fall s, z size, w delay */
export const PETAL_VERT = /* glsl */ `
attribute vec3 aColor;
attribute vec4 aSeed;
uniform float uTime, uDpr, uAmbient;
uniform vec3 uTree;
varying vec3 vColor;
varying float vAlpha, vSpin;
void main() {
  float s = aSeed.x;
  float ph = fract((uTime * uAmbient + aSeed.w) / aSeed.y);
  vec3 p = position;
  float H = uTree.y;
  p.y -= ph * H * (.55 + .35 * s);
  p.x += ph * H * (.18 + .2 * s) + sin(ph * 9. + s * 6.28) * .05 * H;
  p.z += sin(ph * 5. + s * 3.) * .08;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  gl_PointSize = aSeed.z * uDpr;
  vColor = aColor;
  vAlpha = smoothstep(0., .08, ph) * (1. - smoothstep(.62, 1., ph));
  vSpin = uTime * (.6 + s) * uAmbient + s * 6.28;
}
`;

export const PETAL_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha, vSpin;
void main() {
  vec2 q = gl_PointCoord - .5;
  float cs = cos(vSpin), sn = sin(vSpin);
  q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
  // A soft petal: an ellipse that flips edge-on as it turns.
  float w = .18 + .16 * abs(sin(vSpin * .7));
  float d = length(vec2(q.x / w, q.y / .42));
  if (d > 1.) discard;
  float a = vAlpha * (1. - smoothstep(.55, 1., d)) * .9;
  vec3 c = vColor * (1.1 + .25 * (1. - d));
  gl_FragColor = vec4(c * a, a);
}
`;

/** Small floating motes around the canopy and the odd luminous particle rising from the tree. aSeed as petals. */
export const MOTE_VERT = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime, uDpr, uAmbient;
uniform vec3 uTree;
varying float vAlpha, vWarm;
void main() {
  float s = aSeed.x;
  float H = uTree.y;
  float ph = fract((uTime * uAmbient + aSeed.w) / aSeed.y);
  vec3 p = position;
  bool riser = s > .82;
  p.y += riser ? ph * H * .55 : sin(ph * 6.2832 + s * 9.) * .03 * H;
  p.x += sin(ph * 6.2832 * (riser ? 1. : 2.) + s * 7.) * .03 * H;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  gl_PointSize = aSeed.z * uDpr;
  vAlpha = (riser ? smoothstep(0., .15, ph) * (1. - smoothstep(.55, 1., ph)) : .35 + .45 * sin(ph * 6.2832 + s * 3.)) ;
  vAlpha = clamp(vAlpha, 0., 1.) * (riser ? .9 : .55);
  vWarm = step(.93, s);
}
`;

export const MOTE_FRAG = /* glsl */ `
uniform float uLightTheme;
varying float vAlpha, vWarm;
void main() {
  float r = length(gl_PointCoord - .5);
  if (r > .5) discard;
  vec3 c = mix(vec3(.72, .66, 1.), vec3(1., .92, .98), vWarm);
  if (uLightTheme > .5) { c = mix(vec3(.55, .36, .93), vec3(.77, .7, 1.), vWarm); float a = vAlpha * (1. - smoothstep(.0, .5, r)); gl_FragColor = vec4(c * a, a); return; }
  float a = vAlpha * (1. - smoothstep(.0, .5, r));
  gl_FragColor = vec4(c * a, a * .5);
}
`;
