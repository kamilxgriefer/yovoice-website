import { BODY, BODY_WIDTH, SCREEN_RADIUS } from "./device";
import { LIGHT_STOPS, rgb } from "./light";

/**
 * Every shader of the scene: the phone (metal, glass with the app on it,
 * back, lenses), the light round its edge and what that throws on the dark,
 * its shadow, and the ribbon of eleven strands. No environment map: a small
 * photo studio is written out in `studio()`.
 */

const f = (n: number) => n.toFixed(5);
const vec3 = (c: readonly number[]) => `vec3(${c.map(f).join(", ")})`;
/** How many places on the screen can be emptied when a part leaves the phone. */
export const HOLES = 4;

export const DEVICE_VERTEX = `#version 300 es
in vec3 position;
in vec3 normal;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uLocal;
uniform vec3 cameraPosition;
centroid out vec3 vN, vV, vP;
void main() {
  vec4 local = uLocal * vec4(position, 1.);
  vec4 world = modelMatrix * local;
  vP = local.xyz;
  vN = mat3(modelMatrix) * mat3(uLocal) * normal;
  vV = cameraPosition - world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** The strip of light, by position from its cyan tail (0) to its magenta head (1). */
const LIGHT = `
vec4 light(float x) {
  vec4 c = vec4(0.);
  if (x <= 0. || x >= 1.) return c;
${LIGHT_STOPS.slice(1)
  .map(([hex, at, alpha], i) => {
    const [from, start, before] = LIGHT_STOPS[i];
    return `  if (x >= ${f(start)}) c = mix(vec4(${vec3(rgb(from))}, ${f(before)}), vec4(${vec3(rgb(hex))}, ${f(alpha)}), (x - ${f(start)}) / ${f(at - start)});`;
  })
  .join("\n")}
  return c;
}
/** Where a point is along the phone's edge, clockwise from the lower left, 0 to 1. */
float around(vec2 p) {
  const float w = ${f(BODY_WIDTH)};
  vec2 d = abs(p) - vec2(w * .5, .5);
  float s = d.x > d.y
    ? (p.x < 0. ? p.y + .5 : 1. + w + .5 - p.y)
    : (p.y > 0. ? 1. + p.x + w * .5 : 2. + w + w * .5 - p.x);
  return s / (2. * (1. + w));
}
/** The light at a point of the edge while its head is at \`run\`. */
vec4 lightAt(vec2 p, float run) { return light(1. - fract(run - around(p)) / .46); }
`;

const ROUNDED_BOX = `
float rbox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r, m = max(q, 0.);
  return pow(pow(m.x, ${f(BODY.exponent)}) + pow(m.y, ${f(BODY.exponent)}), ${f(1 / BODY.exponent)}) + min(max(q.x, q.y), 0.) - r;
}`;

const DEVICE_COMMON = `#version 300 es
precision highp float;
centroid in vec3 vN, vV, vP;
out vec4 o;
uniform vec3 uGround;            // the colour of the room on a colour field
uniform float uFlood;            // 0 in the dark, 1 on a colour field
uniform float uHeat;             // the glow of a loud message
uniform float uRun, uLight;      // the strip of light on the edge
const vec3 MAG = vec3(1., .047, .323), ORA = vec3(1., .323, .047), CYA = vec3(.047, .745, 1.);
${ROUNDED_BOX}
${LIGHT}
/** A soft box light: direction \`c\`, half size \`h\`, softness \`s\`. */
float box(vec3 d, vec3 c, vec2 h, float s) {
  float k = dot(d, c);
  if (k <= .02) return 0.;
  vec3 u = normalize(cross(vec3(0., 1., 0.), c)), v = cross(c, u), p = d / k;
  vec2 e = smoothstep(h + s, h - s, abs(vec2(dot(p, u), dot(p, v))));
  return e.x * e.y;
}
vec3 kinetic(float t) { return t < .5 ? mix(MAG, ORA, t * 2.) : mix(ORA, CYA, t * 2. - 1.); }
/** The photo studio: a tall softbox on the left, a strip above, a slim fill on
 *  the right and the kinetic colours from behind. On a colour field the room
 *  itself is that colour. */
vec3 studio(vec3 d, float s) {
  vec3 c = mix(vec3(.012, .008, .026) * (1. + .8 * d.y), uGround * (.20 + .16 * d.y), uFlood);
  c += vec3(1., .97, 1.) * 3.1 * box(d, normalize(vec3(-.86, .22, .46)), vec2(.17, .95), .05 + s);
  c += vec3(1., .98, .97) * 2.0 * box(d, normalize(vec3(.12, .95, .3)), vec2(.75, .16), .07 + s);
  c += vec3(1., .95, .98) * .75 * box(d, normalize(vec3(.78, -.05, .62)), vec2(.05, .8), .04 + s);
  float night = 1. - .55 * uFlood;
  c += kinetic(clamp(d.y * .62 + .5, 0., 1.)) * (3.4 + uHeat * 3.) * night * box(d, normalize(vec3(.93, .02, -.36)), vec2(.34, 1.35), .22 + s);
  c += mix(MAG, ORA, .25 + .3 * d.y) * (1.9 + uHeat * 2.) * night * box(d, normalize(vec3(-.9, -.1, -.42)), vec2(.2, 1.2), .2 + s);
  return c;
}
vec3 tone(vec3 c) {
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

/** Brushed titanium: walls, keys, camera plate. \`uKind\` 1 is a small part. */
export const FRAME_FRAGMENT = `${DEVICE_COMMON}
uniform float uKind;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float grain = hash(vec2(floor(vP.y * 900.), floor(vP.z * 500.))) - .5;
  n = normalize(n + vec3(0., grain * .03 * step(uKind, .5), 0.));
  vec3 r = reflect(-v, n);
  float facing = max(dot(n, v), 0.);
  vec3 F0 = mix(vec3(.30, .27, .33), vec3(.24, .21, .27), uFlood);
  vec3 F = F0 + (1. - F0) * pow(1. - facing, 5.);
  float curve = length(fwidth(n));
  vec3 c = studio(r, .06 + min(.45, curve * .55) + .16 * step(.5, uKind)) * F * (1. - .35 * min(1., curve)) + vec3(.010, .008, .014);
  if (uKind < .5) { // the antenna breaks
    float gap = min(abs(abs(vP.y) - .405), abs(abs(vP.x) - .155) + step(abs(vP.y), .45));
    c *= mix(.35, 1., smoothstep(.0016, .0026, gap));
  }
  vec3 col = tone(c);
  if (uKind < .5 && uLight > .001) {
    vec4 l = lightAt(vP.xy, uRun);
    col = mix(col, l.rgb, l.a * uLight * (.72 + .28 * facing));
  }
  o = vec4(col, 1.);
}`;

/** The glass with the app on it. */
export const FRONT_FRAGMENT = `${DEVICE_COMMON}
uniform sampler2D tA, tB;        // the screen now, and the one a circle opens
uniform vec4 uCircle;            // that circle: x, y from the lower left, radius, on
uniform float uPixels;           // device pixels per CSS pixel
uniform vec4 uHole[${HOLES}];        // centre and half size of a place a part has left
uniform vec3 uFill[${HOLES}];        // how empty, and the two columns its ground comes from
uniform float uHolesIn;          // 1 when the parts have left the screen inside the circle
uniform vec2 uGap;               // rows of tA that are left out: from where on, and how many
uniform float uPress;
uniform vec2 uButton;
const vec2 ASPECT = vec2(1., ${f(2532 / 1170)});
vec3 app(sampler2D t, vec2 uv) { return texture(t, uv, -.75).rgb; }
// Both are read everywhere, so the pictures stay sharp where one becomes the other.
vec3 shownA(vec2 uv) { return uGap.y > 0. ? mix(app(tA, uv), app(tA, uv + vec2(0., uGap.y)), smoothstep(uGap.x, uGap.x + .025, uv.y)) : app(tA, uv); }
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  vec2 p = vP.xy, half_ = vec2(${f(BODY.screenWidth / 2)}, ${f(BODY.screenHeight / 2)});
  float d = rbox(p, half_, ${f(SCREEN_RADIUS)});
  float aa = fwidth(d) * .75;
  // The last millimetre of the glass rolls over.
  float edge = smoothstep(${f(-BODY.bezel * 0.15)}, ${f(BODY.bezel * 0.42)}, d);
  vec2 g = normalize(vec2(dFdx(d), dFdy(d)) + 1e-6);
  vec3 roll = normalize(vN + vec3(g, 0.) * edge * .9);
  vec3 r0 = reflect(-v, n), r1 = reflect(-v, roll);
  float fresnel = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.);
  vec3 black = tone(vec3(.0025, .002, .004) + studio(r1, .03) * (.045 + .16 * edge));

  // Rows of a picture start at the top, so v runs down.
  vec2 uv = vec2(p.x, -p.y) / (half_ * 2.) + .5;
  vec3 a = shownA(uv);
  float kept = 1.;               // how much of this point shows the screen the parts have left
  // The circle that opens the colour field behind the phone also changes the
  // screen: both are measured in the viewport's pixels.
  if (uCircle.w > .5) {
    vec2 at = gl_FragCoord.xy / uPixels - uCircle.xy;
    float c = length(at) - uCircle.z;
    float outside = smoothstep(-1., 1., c);
    a = mix(app(tB, uv), a, outside);
    kept = mix(outside, 1. - outside, uHolesIn);
    float ring = exp(-abs(c) / 5.) + .45 * exp(-abs(c) / 34.);
    float turn = atan(at.y, at.x) / 6.28318 + .5;
    a += pow(kinetic(abs(turn * 2. - 1.)), vec3(.4545)) * ring * smoothstep(0., 40., uCircle.z);
  }
  // A place a part has left shows the app's own ground.
  for (int i = 0; i < ${HOLES}; i++) {
    if (uFill[i].x <= 0.) continue;
    vec2 b = uHole[i].zw * ASPECT, q = abs(uv - uHole[i].xy) * ASPECT;
    float corner = min(.05, min(b.x, b.y)), away = length(max(q - b + corner, 0.)) - corner;
    vec2 left = vec2(uFill[i].y, uv.y), right = vec2(uFill[i].z, uv.y);
    float across = smoothstep(uHole[i].x - uHole[i].z, uHole[i].x + uHole[i].z, uv.x);
    vec3 ground = uHolesIn > .5 ? mix(texture(tB, left, 2.5).rgb, texture(tB, right, 2.5).rgb, across)
      : mix(texture(tA, left + vec2(0., uGap.y), 2.5).rgb, texture(tA, right + vec2(0., uGap.y), 2.5).rgb, across);
    a = mix(a, ground, kept * uFill[i].x * smoothstep(.014, -.010, away));
  }
  // Pressed: the button answers with light.
  vec2 fromButton = (uv - uButton) * ASPECT;
  a += vec3(1., .55, .5) * uPress * exp(-dot(fromButton, fromButton) * 26.) * .55;
  // The room in the glass: one broad soft band that slides when it turns.
  float s = r0.x * .92 + r0.y * .42 + p.x * .22 + p.y * .10;
  float band = smoothstep(.16, .30, s) * smoothstep(.62, .34, s);
  a += vec3(.92, .90, 1.) * band * .045 + tone(studio(r0, .1)) * fresnel * .55;
  a += uHeat * vec3(1., .35, .3) * .05 * smoothstep(-.4, .5, p.x);

  // The camera's island.
  float top = ${f(BODY.screenHeight / 2 - 0.0292)};
  float island = rbox(p - vec2(0., top), vec2(.0585, .0166), .0166);
  vec3 lens = vec3(.004) + vec3(.05, .06, .14) * smoothstep(.0095, .003, length(p - vec2(.040, top)))
    + vec3(.5, .55, .8) * smoothstep(.0022, .0008, length(p - vec2(.037, top + .003)));
  a = mix(lens, a, smoothstep(-aa, aa, island));

  vec3 col = mix(a, black, smoothstep(-aa, aa, d));
  if (uLight > .001) { // the strip spills onto the glass beside it
    vec4 l = lightAt(p, uRun);
    float from = ${f(BODY.bezel)} - d;
    col += l.rgb * l.a * uLight * (.55 * exp(-from / .0065) + .10 * exp(-from / .05));
  }
  o = vec4(col, 1.);
}`;

/** The back: satin glass with the YO mark. \`uKind\` 3 is a lens. */
export const BACK_FRAGMENT = `${DEVICE_COMMON}
uniform sampler2D tLogo;
uniform float uKind;
uniform vec2 uLens;
void main() {
  vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n);
  float facing = max(dot(n, v), 0.);
  if (uKind > 2.5) {
    vec2 l = vP.xy - uLens;
    float q = length(l) / .0265;
    vec3 c = vec3(.002, .002, .006) + studio(normalize(r + vec3(l * 22., 0.)), .02) * .10;
    c += vec3(.05, .03, .16) * smoothstep(.62, .50, q) * smoothstep(.20, .46, q);
    c += vec3(.10, .24, .5) * smoothstep(.34, 0., length(l / .0265 - vec2(.22, .24))) * .5;
    c += vec3(1.) * smoothstep(.12, .05, length(l / .0265 - vec2(.26, .30))) * .6;
    o = vec4(tone(c * (1. - .7 * smoothstep(.86, .98, q))), 1.);
    return;
  }
  float fresnel = .05 + .95 * pow(1. - facing, 5.);
  vec3 base = mix(vec3(.007, .003, .022), vec3(.030, .010, .070), smoothstep(-.5, .55, vP.y - vP.x * .5));
  base = mix(base, uGround * .035 + base * .8, uFlood * .7);
  vec3 c = base * (.7 + .35 * studio(n, .5)) + studio(r, .24) * (fresnel * .55 + .006);
  // Seen from behind, and rows start at the top.
  vec2 q = vec2(-vP.x, .015 - vP.y) / vec2(.19, .197) + .5;
  vec4 mark = all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.))) ? texture(tLogo, q, -.5) : vec4(0.);
  c = mix(c, pow(mark.rgb, vec3(2.2)) * (.95 + .5 * studio(r, .3)), mark.a);
  vec2 middle = vP.xy - vec2(0., .015);
  c += vec3(.55, .05, .75) * .045 * exp(-dot(middle, middle) * 26.);
  float d = rbox(vP.xy, vec2(${f(BODY_WIDTH / 2 - BODY.bevel)}, ${f(0.5 - BODY.bevel)}), ${f(BODY.radius - BODY.bevel)});
  c *= mix(1., .4, smoothstep(-.002, 0., d));
  vec3 col = tone(c);
  if (uLight > .001) {
    vec4 l = lightAt(vP.xy, uRun);
    col += l.rgb * l.a * uLight * (.6 * exp(d / .008) + .16 * exp(d / .06));
  }
  o = vec4(col, 1.);
}`;

/** What the strip throws on the dark behind the phone: a plate in the phone's own plane. */
export const HALO_VERTEX = `#version 300 es
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec2 vP;
void main() {
  vP = position.xy * vec2(${f(BODY_WIDTH / 2 + 0.34)}, .84);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vP, ${f(-BODY.thickness * 0.3)}, 1.);
}`;
export const HALO_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vP;
out vec4 o;
uniform float uRun, uLight;
${ROUNDED_BOX}
${LIGHT}
void main() {
  float d = max(rbox(vP, vec2(${f(BODY_WIDTH / 2)}, .5), ${f(BODY.radius)}), 0.);
  // No light reaches this far, and it is most of the window.
  if (d >= .25) { o = vec4(0.); return; }
  // Lit from the nearest point of the edge. Light spreads as it leaves it, so
  // its colours run into each other.
  vec2 b = vec2(${f(BODY_WIDTH / 2)}, .5), nearest = clamp(vP, -b, b);
  vec4 l = vec4(0.);
  for (int i = -3; i <= 3; i++) l += lightAt(nearest, uRun + float(i) * (.010 + d * .16)) / 7.;
  float fall = .40 * exp(-d / .018) + .34 * exp(-d / .075) + .10 * exp(-d / .16);
  fall *= smoothstep(.25, .12, d);
  vec3 c = l.rgb * l.a * fall * uLight;
  o = vec4(c, max(c.r, max(c.g, c.b)) * .6);
}`;

export const SHADOW_VERTEX = `#version 300 es
in vec3 position;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec4 uRect;
uniform float uBlur, uDepth, uTurn;
out vec2 vQ;
void main() {
  vQ = position.xy * (uRect.zw * .5 + uBlur * 2.2);
  float c = cos(uTurn), s = sin(uTurn);
  gl_Position = projectionMatrix * viewMatrix * vec4(uRect.xy + mat2(c, s, -s, c) * vQ, uDepth, 1.);
}`;
export const SHADOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vQ;
out vec4 o;
uniform vec4 uRect;
uniform float uBlur, uAlpha;
uniform vec3 uColor;
void main() {
  vec2 b = uRect.zw * .5;
  float r = min(b.x, b.y) * .4;
  vec2 q = abs(vQ) - b + r;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  float a = smoothstep(uBlur, -uBlur, d);
  a = a * a * (3. - 2. * a) * uAlpha;
  o = vec4(uColor * a, a);
}`;

/** The ribbon: eleven strands with real bodies around one curve, moved by the voice. */
export const RIBBON_VERTEX = `#version 300 es
in vec3 position;                // along the strand 0 to 1, side -1 or 1, which strand -5 to 5
uniform mat4 viewMatrix, projectionMatrix;
uniform vec2 uCurve[4], uSpread[4];
uniform float uTime, uSwing, uWidth, uDepth, uWaves;
out float vAlong, vSide, vStrand;
out vec2 vXY;
vec2 at(float t, float o) {
  float i = 1. - t;
  vec2 a = uCurve[0] + uSpread[0] * o, b = uCurve[1] + uSpread[1] * o, c = uCurve[2] + uSpread[2] * o, d = uCurve[3] + uSpread[3] * o;
  vec2 p = i * i * i * a + 3. * i * i * t * b + 3. * i * t * t * c + t * t * t * d;
  vec2 along = normalize(3. * i * i * (b - a) + 6. * i * t * (c - b) + 3. * t * t * (d - c));
  float loud = smoothstep(0., .16, t) * (.55 + .45 * smoothstep(1., .55, t));
  float w = sin(t * uWaves - uTime * 1.5 + o * .20) * .62 + sin(t * uWaves * 2.3 - uTime * 2.4 + o * .46) * .26 + sin(t * uWaves * .55 + uTime * .7 - o * .3) * .5;
  return p + vec2(-along.y, along.x) * w * uSwing * loud * (1. + .10 * o);
}
void main() {
  float t = position.x, o = position.z;
  vec2 p = at(t, o), q = at(min(t + .004, 1.004), o), n = normalize(vec2(p.y - q.y, q.x - p.x));
  float major = mod(abs(o), 3.) < .5 ? 1. : .42;
  float w = uWidth * major * (.62 + .38 * sin(t * 7. + o * 1.7 - uTime * .6)) * (.35 + .65 * smoothstep(0., .22, t));
  p += n * position.y * (w + 1.2);
  vAlong = t;
  vSide = position.y * (w + 1.2) / w;
  vStrand = o;
  vXY = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, uDepth + o * 3., 1.);
}`;
export const RIBBON_FRAGMENT = `#version 300 es
precision highp float;
in float vAlong, vSide, vStrand;
in vec2 vXY;
out vec4 o;
uniform float uAlpha, uDrawn, uTone;
uniform vec4 uFade;              // comes in from x to y, leaves from z to w
uniform vec2 uSpan;              // where the colours start and end
uniform vec4 uHush;              // a place it must not cross: text
uniform float uHushed;
uniform vec3 uTint;
vec3 kinetic(float t) {
  const vec3 M = vec3(1., .239, .604), O = vec3(1., .604, .239), C = vec3(.239, .878, 1.);
  return t < .5 ? mix(M, O, smoothstep(0., 1., t * 2.)) : mix(O, C, smoothstep(0., 1., t * 2. - 1.));
}
void main() {
  float s = clamp(vSide, -1., 1.), aa = fwidth(vSide);
  float h = sqrt(max(0., 1. - s * s));
  vec3 c = kinetic(clamp((vXY.x - uSpan.x) / (uSpan.y - uSpan.x), 0., 1.));
  // A silk tube: dark belly, lit shoulder, thin wet highlight.
  vec3 body = c * (.56 + .50 * h) + c * .16 * smoothstep(-.2, .8, s);
  body += vec3(1., .93, .95) * .42 * smoothstep(.30, 0., abs(s - .42)) * (.6 + .4 * sin(vAlong * 9. + vStrand));
  body = mix(body, uTint * (.72 + .34 * h), uTone);
  float a = smoothstep(1. + aa, 1. - aa, abs(vSide)) * (1. - abs(vStrand) * .105) * smoothstep(uDrawn + .02, uDrawn - .06, vAlong);
  a *= smoothstep(uFade.x, uFade.y, vXY.x) * smoothstep(uFade.w, uFade.z, vXY.x);
  vec2 q = abs(vXY - uHush.xy) - uHush.zw;
  a *= 1. - uHushed * smoothstep(90., -10., length(max(q, 0.)) + min(max(q.x, q.y), 0.));
  a *= uAlpha;
  o = vec4(clamp(body, 0., 1.) * a, a);
}`;
