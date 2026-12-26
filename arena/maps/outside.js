// The night city around the hospital, what is seen from its windows: grounds with a car park, ambulances and tents, streets, houses, smoke and fires, and those who walk down there. Nobody gets there, bullets fly through.
// The city is made once for the page and only lies lower under every next floor: heightOf(floor). Houses and all that stands are one shape, cars and those who walk are one more for each kind of them. None of their materials knows the lamps of the map, the light of the moon and of street lamps is painted, so it costs next to nothing. What burns and shines is another one
// Its parts: outside/pile.js, houses.js, cars.js, passers.js
//   surfaces: () => ({ ...materials, ...outsideMaterials() });   const world = await createOutside(scene, plan, m, rest);   world.update(dt)
import * as THREE from 'three';
import { OUTSIDE, layered } from 'engine';
import { canvasTexture, dice, sky } from '../../duel/maps/large/kit.js';
import { DARK, HIGH, T } from './plan.js';
import { carSheets, carSkins } from './outside/cars.js';
import { EDGE, SHOP, STYLES, heightWith, house } from './outside/houses.js';
import { WING, hospital } from './outside/hospital.js';
import { passerSheets } from './outside/passers.js';
import { createGlows, createPile } from './outside/pile.js';
import { bareTree } from './things.js';

const { PI, sin, cos, abs, min, max, floor, hypot } = Math;
export const MOON = [0.42, 0.62, -0.66];
const FIRST = 9.5, STOREYS = 2, STOREY = 3.6, MOST = 56;   // m over the ground of the first floor, how many storeys the lift goes up, m of one, m at most: from higher up the edge of the city would be seen
export const heightOf = n => min(MOST, FIRST + (n - 1) * STOREYS * STOREY);
const PIECES = 24;   // parts of the city around the hospital, only those in sight are drawn
const SIDE = 170, NEAR = 58;   // m from the middle to the edge of the city, to where the ground is drawn finely
const AIR = [0.052, 0.074, 0.115];   // the colour of haze, the sky has the same at the horizon
// Middles of streets. Between them are houses, in the middle the grounds of the hospital
const XS = [-163, -109, -55, 55, 109, 163], ZS = [-155, -103, -51, 51, 103, 155], ROAD = 4.2, WALK = 6.4;   // m from the middle to the kerb and to the houses
const PARK = [-44, -43, 26, -25], DRIVE = [-44, -25, -31, 40];   // [x0, z0, x1, z1]: the car park, the way to it

// kind of a corner: 0 = a plain thing, data.x = how much it shines. 1 = a wall with windows, data = [m along it, m up, number of the house, its style (4 = the hospital where its windows are real, see hospital.js) + (m of a window with its wall - 1) / 4]. 2 = the ground, data.x = 1: something keeps the moon off. 3 = gives light, data = [power, how it blinks, phase]. 4 = somebody who walks. 5 = the skin of a car, data = [its place in the drawings, how far along its front door, how high: 1 = the lower edge of the windows, 2 = the upper one], tint = [2 = the inner side of a door, -1 or 1 = the side of the car, 1 = its windows are open to the inside]. 6 = its door that stands open
// CARS: place = [x, z, turn, a number of its own + (1 = its door is open)], look = [paint, 1 = burnt], data.y of kind 0 = who has it: a number of a thing on the roof, 98 = with the door shut, 99 = with it open. GLASS = only their windows. PASSERS: place = [x, z, radius, phase] of the circle they walk, gait = [first row in poses, rounds in a second, m/s, size]. flat_ = 1: the same shape lies on the ground as its shadow
const VERTEX = `
uniform float time, flat_; uniform vec3 way;
varying vec3 vAt, vN, vTint; varying vec4 vData; varying float vKind;
#ifdef PASSERS
attribute vec3 tint, bones, tone; attribute vec4 place, gait;
uniform highp sampler2D poses; uniform float frames;
mat4 boneAt(float bone, float row) { ivec2 i = ivec2(int(bone + 0.5) * 3, int(row + 0.5)); vec4 a = texelFetch(poses, i, 0), b = texelFetch(poses, i + ivec2(1, 0), 0), c = texelFetch(poses, i + ivec2(2, 0), 0); return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }
mat4 bentAt(float row) { float k = bones.z / 255.0; return boneAt(bones.x, row) * k + boneAt(bones.y, row) * (1.0 - k); }
#else
attribute vec4 data, tint;
#endif
#ifdef CARS
attribute vec4 place, look;
varying vec4 vLook; varying float vOwn;
#endif
void main() {
  vec3 p = position, n = normal;
#ifdef PASSERS
  float t = fract(time * gait.y + place.w * 3.7) * frames, i = floor(t);
  mat4 bent = bentAt(gait.x + i) * (1.0 - t + i) + bentAt(gait.x + mod(i + 1.0, frames)) * (t - i);
  p = (bent * vec4(p, 1.0)).xyz * gait.w; n = mat3(bent) * n;
  float a = place.w + time * gait.z / place.z; vec2 f = vec2(-sin(a), cos(a)), r = vec2(-f.y, f.x);
  p.xz = place.xy + place.z * vec2(cos(a), sin(a)) + r * p.x - f * p.z; n.xz = r * n.x - f * n.z;
  vTint = tint * tint * tone * 1.7; vKind = 4.0; vData = vec4(0.0);
#else
  vTint = tint.rgb; vKind = tint.a; vData = data;
#endif
#ifdef CARS
  float own = fract(place.w), opened = step(1.0, place.w);
  // What this car does not have falls into one point: a door that stands open, things on the roof of some of them
  bool less = vKind > 5.5 && opened < 0.5;
  if (vKind < 0.5 && data.y > 0.5) less = data.y > 98.5 ? opened < 0.5 : data.y > 97.5 ? opened > 0.5 : look.a > 0.5 || abs(floor(own * 9.0) + 1.0 - data.y) > 0.5;
  if (less) p = vec3(0.0, -9.0, 0.0);
  // Some ran into something: a corner of the bonnet is crushed
  if (own > 0.72 && vKind > 4.5) {
    float k = smoothstep(-1.45, -2.25, p.z) * smoothstep(-0.7, 0.6, own > 0.86 ? p.x : -p.x), w = sin(p.x * 9.0 + own * 40.0) * sin(p.y * 13.0 + p.x * 4.0);
    p.z += k * (0.24 + 0.10 * w); p.y += k * 0.07 * w; p.x *= 1.0 - 0.05 * k; n = normalize(n + k * vec3(0.5 * w, 0.35 * cos(p.x * 14.0 + own * 9.0), 0.0));
  }
  vOwn = place.w;
  float c = cos(place.z), s = sin(place.z);
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s) + place.xy; n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  vLook = look;
#endif
  if (flat_ > 0.5) { p.xz -= way.xz / way.y * p.y; p.y = 0.03; n = vec3(0.0, 1.0, 0.0); vKind = 2.0; vData = vec4(1.0, 0.0, 0.0, 0.0); }
  vec4 w = modelMatrix * vec4(p, 1.0);
  vAt = vec3(w.x, p.y, w.z); vN = n;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const list4 = a => `vec4(${a.map(x => x.toFixed(3)).join(', ')})`, byStyle = fn => STYLES.slice(0, -1).map((o, i) => `style < ${i}.5 ? ${fn(o)} : `).join('') + fn(STYLES.at(-1));
const COMMON = `
float dice1(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float cloud1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice1(i), dice1(i + vec2(1.0, 0.0)), f.x), mix(dice1(i + vec2(0.0, 1.0)), dice1(i + vec2(1.0)), f.x), f.y); }
float blinks(float how, float phase, float time) {
  if (how < 0.5) return 1.0;
  if (how < 1.5) return smoothstep(0.55, 0.8, sin(time * 2.6 + phase));
  if (how < 2.5) { float k = fract(time * 1.5 + phase); return k < 0.42 ? step(0.5, fract(k * 9.0)) : 0.0; }
  return 0.25 + 0.75 * step(0.25, cloud1(vec2(time * 7.0, phase * 17.0)));
}`;
const FRAGMENT = `
varying vec3 vAt, vN, vTint; varying vec4 vData; varying float vKind;
uniform float time, lift; uniform vec3 way, air; uniform sampler2D wide, fine, lamps, shade;
#ifdef CARS
uniform sampler2D skins; varying vec4 vLook; varying float vOwn;
#endif
${COMMON}
// 0 outside of a to b, 1 inside, soft over e
float inside(float v, float a, float b, float e) { return clamp((v - a) / e + 0.5, 0.0, 1.0) * clamp((b - v) / e + 0.5, 0.0, 1.0); }
void main() {
  vec3 eye = vec3(cameraPosition.x, cameraPosition.y + lift, cameraPosition.z), look = vAt - eye;
  float far = length(look); look /= far;
  vec3 n = normalize(vN), base = vTint, glow = vec3(0.0);
  vec2 map = vAt.xz / ${(2 * SIDE).toFixed(1)} + 0.5;
  // Everything that has to look the same on both sides of an \`if\` is read before it
  vec4 near_ = texture2D(fine, vAt.xz / ${(2 * NEAR).toFixed(1)} + 0.5), far_ = texture2D(wide, map);
  vec3 lit = textureLod(lamps, map, 0.0).rgb; lit *= lit;
  float dark = textureLod(shade, map, 0.0).r;
  vec2 e2 = fwidth(vData.xy) + 1e-4;
  float shine = 0.0, wet = 0.0, opaque = 1.0, moon = max(dot(n, way), 0.0);
  if (vKind > 2.5 && vKind < 3.5) {
    vec3 c = vTint * vData.x * blinks(vData.y, vData.z, time);
    float fog = 1.0 - exp(-pow(far / 190.0, 1.5));
    gl_FragColor = vec4(mix(c, air, fog), 1.0);
    return;
  }
  float ground = 0.0, spread = 0.35 + 0.65 * max(n.y, 0.0);
  if (vKind > 1.5 && vKind < 2.5) {
    ground = 1.0;
    vec2 m = abs(vAt.xz) / ${NEAR.toFixed(1)};
    base = max(m.x, m.y) < 0.995 ? near_.rgb : far_.rgb;
    float grit = cloud1(vAt.xz * 5.0) * 0.5 + cloud1(vAt.xz * 1.3) * 0.5, pool = cloud1(vAt.xz * 0.23 + 4.0) * 0.65 + cloud1(vAt.xz * 0.9) * 0.35;
    base *= mix(1.0, 0.6 + 0.8 * grit, exp(-far / 60.0));
    wet = smoothstep(0.52, 0.62, pool) * step(base.g, max(base.r, base.b) * 1.06);   // puddles, not on grass
    base *= 1.0 - 0.4 * wet; moon *= dark * (1.0 - vData.x);
  } else if (vKind > 0.5 && vKind < 1.5) {
    float id = floor(vData.z + 0.5), style = floor(vData.w), h2 = dice1(vec2(id, 9.1)), shop = step(vData.y, 3.3) * step(0.5, style) * step(style, 2.5);
    vec2 cell = vec2(1.0 + 4.0 * (vData.w - style), ${byStyle(o => o.high.toFixed(2))});
    vec4 hole = shop > 0.5 ? ${list4(SHOP.hole)} : ${byStyle(o => list4(o.hole))};
    float deep = shop > 0.5 ? ${SHOP.deep.toFixed(2)} : ${byStyle(o => o.deep.toFixed(2))};
    vec2 u = vData.xy / cell, i = floor(u), f = u - i, e = e2 / cell;
    // How far to the side the eye gets for every metre behind the wall
    vec2 slope = vec2(dot(look, vec3(n.z, 0.0, -n.x)), look.y) / max(-dot(look, n), 0.06), g = f + slope * deep / cell;
    float clear = smoothstep(1.4, 0.5, max(e.x, e.y)), front = inside(f.x, hole.x, hole.y, e.x) * inside(f.y, hole.z, hole.w, e.y) * clear;
    float pane = front * inside(g.x, hole.x, hole.y, e.x) * inside(g.y, hole.z, hole.w, e.y), rim = front - pane;
    float r = dice1(i + vec2(id * 7.3, id * 1.9)), q = dice1(i.yx + vec2(id * 3.1, 5.0));
    // Frames of the windows, those of shops have a few large panes
    vec2 thin = vec2(0.035) / cell; float half_ = shop > 0.5 ? 0.34 : 0.5;
    float bar = max(1.0 - inside(g.x, hole.x + thin.x, hole.y - thin.x, e.x), 1.0 - inside(g.y, hole.z + thin.y, hole.w - thin.y, e.y));
    bar = max(bar, inside(g.x, half_ - thin.x * 0.7, half_ + thin.x * 0.7, e.x)); if (style < 1.5 && shop < 0.5) bar = max(bar, inside(g.y, 0.53, 0.53 + thin.y * 1.3, e.y));
    // Walls: bricks or panels, rain ran down from the windows
    float run = cloud1(vec2(vData.x * 2.2, vData.y * 0.12 + id)), spot = cloud1(vData.xy * 0.35 + id), grain = cloud1(vData.xy * 7.0);
    base *= 0.72 + 0.35 * spot; base *= 1.0 - 0.35 * smoothstep(0.5, 0.85, run); base *= 0.88 + 0.24 * grain;
    float under = inside(f.x, hole.x, hole.y, 0.12) * smoothstep(hole.z - 0.28, hole.z, f.y) * step(f.y, hole.z);
    base *= 1.0 - 0.32 * under * cloud1(vec2(vData.x * 6.0, id));
    if (style < 0.5) base *= 1.0 - 0.45 * max(inside(f.y, 0.0, 0.05 / cell.y, e.y), inside(f.x, 0.0, 0.05 / cell.x, e.x));
    if (style > 0.5 && style < 1.5) {
      vec2 b = vData.xy * vec2(4.0, 12.0); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 t = fract(b);
      float sharp = smoothstep(0.5, 0.1, e2.y * 12.0), joint = max(1.0 - inside(t.x, 0.03, 0.97, e2.x * 4.0), 1.0 - inside(t.y, 0.09, 0.91, e2.y * 12.0));
      base *= mix(1.0, (0.72 + 0.5 * dice1(floor(b) + id)) * (1.0 - 0.45 * joint), sharp);
    }
    if (style > 2.5) {   // the hospital: plates with joints, some were changed, its ground floor is tiled
      float tiles = step(vData.y, 3.45); vec2 b = vData.xy / mix(vec2(1.1, 0.6), vec2(0.3, 0.1), tiles); b.x += 0.5 * mod(floor(b.y), 2.0) * tiles;
      vec2 t = fract(b), w = e2 / mix(vec2(1.1, 0.6), vec2(0.3, 0.1), tiles); float sharp = smoothstep(0.6, 0.15, max(w.x, w.y)), joint = 1.0 - inside(t.x, 0.012 + 0.03 * tiles, 0.988 - 0.03 * tiles, w.x) * inside(t.y, 0.02 + 0.04 * tiles, 0.98 - 0.04 * tiles, w.y), one = dice1(floor(b) + id);
      base = mix(base, base * vec3(0.62, 0.50, 0.42), tiles);
      base *= mix(1.0, (0.84 + 0.26 * one) * (1.0 - 0.5 * joint) * (one > 0.965 ? 0.55 : 1.0), sharp);
      base *= 1.0 - 0.5 * smoothstep(0.62, 0.9, cloud1(vec2(vData.x * 5.0, vData.y * 0.22 + 7.0))) * (1.0 - tiles);
    }
    // Some houses burned: soot over windows
    float burned = step(0.86, h2) * step(style, 2.5), soot = burned * smoothstep(0.35, 0.75, cloud1(i * 0.5 + id));
    base *= 1.0 - 0.8 * soot * smoothstep(0.3, 1.0, f.y);
    // The wall is thick: its cut around the glass, light from below falls on the upper one
    base = mix(base, base * (g.y < hole.z ? 1.25 : g.y > hole.w ? 0.3 : 0.55), rim); moon *= 1.0 - 0.75 * rim * step(hole.z, g.y);
    // Glass: the sky in it, curtains, blinds, here and there somebody forgot the light and the room is seen
    float share = shop > 0.5 ? 0.05 : style > 3.5 ? 0.0 : style > 2.5 ? 0.16 : style > 1.5 ? 0.035 : 0.055;
    vec3 c = vec3(0.006, 0.008, 0.012) + air * (0.10 + 0.25 * r + 1.4 * pow(1.0 - abs(dot(look, n)), 3.0));
    float curtain = shop > 0.5 ? 0.0 : step(0.5, q) * (1.0 - inside(g.x, mix(hole.x, hole.y, 0.12 + 0.3 * fract(q * 7.0)), mix(hole.y, hole.x, 0.12 + 0.3 * fract(q * 13.0)), e.x)), fold = 0.6 + 0.4 * sin(g.x * cell.x * 42.0 + 3.0 * sin(g.y * 5.0 + r * 9.0));
    float blind = shop > 0.5 ? 0.0 : step(q, 0.2) * step(hole.w - (hole.w - hole.z) * (0.2 + 4.0 * q), g.y), slat = 0.55 + 0.45 * inside(fract(g.y * cell.y * 14.0), 0.0, 0.7, min(e2.y * 14.0, 1.0));
    float shut = shop * step(0.45, q), cover = max(max(curtain, blind), shut);
    vec3 cloth = shut > 0.5 ? vec3(0.09, 0.095, 0.10) * (0.55 + 0.45 * sin(g.y * cell.y * 52.0)) : curtain > 0.5 ? mix(vec3(0.16, 0.15, 0.13), vec3(0.13, 0.08, 0.07), step(0.8, q)) * fold : vec3(0.15) * slat;
    if (r < share && shut < 0.5) {
      vec3 tone = style > 1.5 ? vec3(0.62, 0.85, 0.8) : q < 0.7 ? vec3(1.0, 0.62, 0.28) : q < 0.85 ? vec3(1.0, 0.82, 0.55) : vec3(0.4, 0.6, 1.0) * (0.6 + 0.6 * cloud1(vec2(time * 3.0, id)));
      // Where the look ends in a room as large as this piece of the house
      vec2 at = g * cell, room = vec2((slope.x > 0.0 ? cell.x - at.x : at.x) / max(abs(slope.x), 1e-3), (slope.y > 0.0 ? cell.y - at.y : at.y) / max(abs(slope.y), 1e-3));
      float back = 3.4, t = min(back, min(room.x, room.y)); vec2 hit = at + slope * t;
      float k = t >= back ? 0.62 + 0.25 * cloud1(hit * 3.0 + id) : room.x < room.y ? 0.45 : slope.y > 0.0 ? 1.0 : 0.22;
      if (t >= back) { vec2 h = hit / cell; float thing = step(h.y, 0.22 + 0.4 * dice1(vec2(floor(h.x * 4.0), r * 31.0))); k *= 1.0 - 0.75 * thing; k *= 1.0 - 0.6 * inside(h.x, 0.3 + 0.3 * q, 0.5 + 0.3 * q, 0.02) * inside(h.y, 0.55, 0.75, 0.02); }
      float lamp = slope.y > 0.0 && room.y < room.x && t < back ? smoothstep(0.75, 0.2, length(vec2(hit.x - cell.x * 0.5, t - 1.5))) : 0.0;
      k *= 1.15 - 0.17 * t; if (q > 0.93) k *= blinks(3.0, r * 60.0, time);
      float power = 0.55 + 0.7 * fract(r * 91.0);
      glow = mix(tone * k * power + tone * lamp * 1.6, tone * cloth * 3.2 * power, max(curtain, blind)) * pane * (1.0 - bar);
    } else if (soot > 0.5 && r > 0.8) glow = vec3(1.0, 0.32, 0.06) * (0.35 + 0.9 * cloud1(vec2(time * 4.0 + r * 40.0, f.y * 3.0 - time * 3.0))) * pane;
    base = mix(base, style > 1.5 ? vec3(0.05) : vec3(0.16, 0.155, 0.145), bar * pane); base = mix(base, cloth * 0.7, pane * (1.0 - bar) * cover);
    base = mix(base, c, pane * (1.0 - bar) * (1.0 - cover)); moon *= 1.0 - 0.85 * pane * (1.0 - bar);
    glow += c * pane * (1.0 - bar) * (cover > 0.5 ? 0.4 : 0.8);
  }
#ifdef CARS
  else if (vKind > 4.5) {
    vec3 more = texture2D(skins, vData.xy + vec2(0.5, 0.0)).rgb; base = texture2D(skins, vData.xy).rgb; base *= base;
    float dirt = cloud1(vAt.xz * 3.0 + vAt.y * 2.0) * 0.6 + cloud1(vAt.xz * 11.0 + vAt.y * 7.0) * 0.4, along = vData.z, up = vData.w;
    bool burnt = vLook.a > 0.5, door = vTint.g < -0.5 && along > 0.0 && along < 1.0 && up > 0.0 && up < 2.0, inner = vTint.r > 1.5;
    if (vKind > 5.5 ? !door : door && vOwn >= 1.0 && vTint.b > 0.5) discard;
    // Near ones have real windows: holes in the skin, the glass is drawn over them
    bool glass = up > 1.0 && vTint.b > 0.5 && more.g < 0.075 && more.r < 0.15 && more.b < 0.2;
#ifdef GLASS
    if (!glass || burnt || inner) discard;
    float which = vTint.g * (along < 1.0 ? 1.0 : 2.0) + (abs(vTint.g) < 0.5 ? along < 0.5 ? 5.0 : 6.0 : 0.0), luck = dice1(vec2(which * 3.7, fract(vOwn) * 91.0)), web = 0.0;
    if (luck < 0.3) {
      if (abs(which) > 4.5) {   // the one in front only cracks
        vec2 d = vData.xy * vec2(9.6, 25.0); d = fract(d * 0.5 + luck * 7.0) - 0.5; float a = atan(d.y, d.x), r = length(d);
        web = smoothstep(0.86, 1.0, abs(sin(a * 8.0 + 2.0 * cloud1(d * 14.0)))) * smoothstep(0.5, 0.05, r) + smoothstep(0.75, 1.0, sin(r * 70.0 + 4.0 * cloud1(d * 9.0))) * smoothstep(0.24, 0.02, r) * 0.8;
      } else if (textureLod(skins, vData.xy + vec2(0.5, 0.0), 4.0).g < 0.11 + 0.34 * cloud1(vData.xy * vec2(70.0, 160.0) + luck * 50.0)) discard;   // only splinters around the frame are left
    }
    float film = 0.10 + 0.34 * smoothstep(0.35, 0.9, dirt) + 0.7 * web; opaque = clamp(film + 0.12, 0.0, 1.0);
    base = mix(vec3(0.05, 0.05, 0.045), vec3(0.75, 0.8, 0.82), web) * film; shine = 1.0;
#else
    if (glass) discard;
    float paint = smoothstep(0.0, 0.3, more.r);
    base = mix(base, base * vLook.rgb, paint) * (0.7 + 0.45 * dirt); base = mix(base, vec3(0.05, 0.045, 0.036), 0.5 * smoothstep(0.9, 0.2, vAt.y) * dirt);
    shine = mix(1.0 - smoothstep(0.02, 0.5, more.g), 0.9, paint) * (1.0 - 0.35 * dirt);
    if (vTint.b > 0.5 && !burnt) {   // rust, scratches, leaves and dust on what lies flat
      float spot = cloud1(vData.xy * vec2(260.0, 600.0) + vOwn * 9.0) * 0.6 + cloud1(vData.xy * vec2(700.0, 1600.0)) * 0.4, rust = 0.85 * smoothstep(0.66, 0.86, spot * 0.75 + 0.42 * (1.0 - smoothstep(0.2, 0.75, vAt.y)) + 0.12 * fract(vOwn * 7.0)) * paint, scratch = smoothstep(0.90, 0.97, cloud1(vData.xy * vec2(30.0, 1500.0) + vOwn * 31.0)) * paint;
      base = mix(base, vec3(0.13, 0.05, 0.022) * (0.6 + 0.8 * dirt), rust); base = mix(base, vec3(0.30), 0.45 * scratch); base = mix(base, vec3(0.13, 0.12, 0.10), 0.35 * smoothstep(0.5, 1.0, n.y) * dirt); shine *= 1.0 - 0.9 * rust;
    }
    if (inner) { base = vec3(0.045, 0.044, 0.042); shine = 0.1; }
    if (burnt) { base = mix(vec3(0.012), mix(vec3(0.03, 0.026, 0.024), vec3(0.085, 0.04, 0.022), smoothstep(0.35, 0.8, dirt)), max(paint, 0.15)); shine = 0.0; }
#endif
  }
#endif
  else { shine = vKind > 3.5 ? 0.0 : vData.x; base *= vKind > 3.5 ? 1.0 : 0.85 + 0.3 * cloud1(vAt.xz * 2.0 + vAt.y * 1.7); }
#ifdef CARS
  if (vKind < 0.5 && vLook.a > 0.5) { base = base * 0.12 + vec3(0.012, 0.009, 0.007); shine = 0.0; }
#endif
  // Light: the moon, the sky, lamps of streets that fades with the height over the ground
  float high_ = vAt.y / 5.5;
  vec3 light = vec3(0.60, 0.74, 1.0) * moon * 0.5 + mix(vec3(0.035, 0.04, 0.05), vec3(0.10, 0.135, 0.20), n.y * 0.5 + 0.5) + lit * 3.6 * spread * exp(-high_ * high_);
  vec3 c = base * light + glow;
  vec3 back = reflect(look, n);
  float spec = pow(max(dot(back, way), 0.0), 60.0), skyward = pow(1.0 - max(dot(-look, n), 0.0), 4.0);
  c += shine * (vec3(0.6, 0.74, 1.0) * spec * 1.6 + air * (0.35 + skyward) * max(0.0, back.y + 0.25) + lit * 0.12);
  c += wet * (air * (0.12 + 0.9 * skyward) + vec3(0.6, 0.74, 1.0) * spec * spec * spec * spec * 0.3 * dark + lit * (0.10 + 0.5 * skyward));
  // Haze, thicker near the ground
  float low = exp(-max(vAt.y, 0.0) / 14.0), fog = 1.0 - exp(-pow(far / 125.0, 1.7) * (1.0 + 0.7 * low));
  fog = max(fog, smoothstep(${(SIDE - 45).toFixed(1)}, ${(SIDE - 2).toFixed(1)}, length(vAt.xz)));
  gl_FragColor = vec4(mix(c, (air + lit * 0.05) * opaque, fog), opaque);
}`;
// What shines, burns and smokes: squares turned to the eye. data = [kind, half of its width, phase, how it blinks], kind 0 = a glow, 1 = a flame, 2 = smoke going up, corner = -1 to 1
const GLOWS = `
attribute vec4 data; attribute vec3 tint; attribute vec3 corner;
uniform float time;
varying vec2 vUv; varying vec3 vTint; varying vec4 vData; varying float vFar;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec3 to = cameraPosition - w.xyz, side = normalize(vec3(to.z, 0.0, -to.x)), up = data.x < 0.5 ? normalize(cross(to, side)) : vec3(0.0, 1.0, 0.0);
  if (data.x < 0.5) w.xyz += normalize(to) * min(0.6, data.y * 0.5);
  w.xyz += side * corner.x * data.y + up * corner.y * corner.z;
  vUv = corner.xy; vTint = tint; vData = data; vFar = length(to);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const GLOWING = `
varying vec2 vUv; varying vec3 vTint; varying vec4 vData; varying float vFar;
uniform float time; uniform vec3 air;
${COMMON}
void main() {
  float fog = exp(-pow(vFar / 210.0, 1.4)), t = time + vData.z * 13.0;
  if (vData.x < 0.5) {
    float r = length(vUv), k = max(0.0, 1.0 - r); k = k * k * 0.35 + pow(k, 7.0);
    gl_FragColor = vec4(vTint * k * blinks(vData.w, vData.z, time) * fog, 0.0);
  } else if (vData.x < 1.5) {
    float y = vUv.y * 0.5 + 0.5, n = cloud1(vec2(vUv.x * 2.6 + vData.z * 9.0, y * 2.4 - t * 2.1)) * 0.6 + cloud1(vec2(vUv.x * 6.0, y * 6.0 - t * 3.6)) * 0.4;
    float k = smoothstep(0.08, 0.5, (1.0 - abs(vUv.x) * (1.0 + y)) * (1.15 - y) * (0.35 + n) - y * 0.32);
    gl_FragColor = vec4(mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.62, 0.2), k) * k * 2.6 * fog, k * 0.4);
  } else {
    float y = vUv.y * 0.5 + 0.5, bend = y * y * 0.5, wide = 0.16 + 0.75 * y, x = (vUv.x + 0.45 - bend * 1.8) / wide;
    float n = cloud1(vec2(x * 1.7 + vData.z * 5.0, y * 5.0 - t * 0.16)) * 0.55 + cloud1(vec2(x * 4.0, y * 12.0 - t * 0.3)) * 0.3 + cloud1(vec2(x * 9.0, y * 26.0 - t * 0.5)) * 0.15;
    float k = smoothstep(1.0, 0.1, abs(x)) * smoothstep(0.22, 0.75, n) * smoothstep(1.0, 0.45, y) * smoothstep(0.0, 0.04, y) * 0.85;
    vec3 c = mix(vec3(0.5, 0.17, 0.05) * 0.16, vec3(0.030, 0.036, 0.048), smoothstep(0.0, 0.22, y));
    gl_FragColor = vec4(mix(air, c, fog) * k, k);
  }
}`;

// ---- What is where, only numbers. The pictures of the ground and the shapes are both made from it
let city = null;
const cityOf = () => city ??= (() => {
  const rnd = dice(90210), houses = [], lamps = [], cars = [], fires = [], trees = [], tents = [], people = [];
  const spans = lines => lines.slice(1).map((b, i) => [lines[i] + WALK, b - WALK]), away = (x, z) => hypot(x, z);
  spans(XS).forEach(([x0, x1], i) => spans(ZS).forEach(([z0, z1], j) => {
    if (i === 2 && j === 2) return;
    // Houses stand around a yard, along the streets
    const deep = 12, w = x1 - x0, d = z1 - z0, tall = rnd.of(10, 22);
    const row = (a, b, put) => { for (let u = a; u < b - 5;) { let long = rnd.of(11, 21); if (b - u - long < 9) long = b - u; put(u, long); u += long; } };
    const add = (cx, cz, w, d) => {
      if (away(cx, cz) > SIDE - 8) return;
      if (rnd() < 0.09) return;   // an empty place between houses
      const style = rnd() < 0.4 ? 1 : rnd() < 0.62 ? 0 : 2, tower = away(cx, cz) > 82 && rnd() < 0.24, h = tower ? rnd.of(32, 62) : max(7, tall + rnd.of(-5, 6)) * (away(cx, cz) < 80 ? 0.85 : 1);
      houses.push({ x: cx, z: cz, w: w - 0.05, d: d - 0.05, h: heightWith(h, tower ? 2 : style), style: tower ? 2 : style, id: houses.length + 1, tower });
    };
    row(x0, x1, (u, long) => { add(u + long / 2, z0 + deep / 2, long, deep); add(u + long / 2, z1 - deep / 2, long, deep); });
    if (d > 34) row(z0 + deep, z1 - deep, (u, long) => { add(x0 + deep / 2, u + long / 2, deep, long); add(x1 - deep / 2, u + long / 2, deep, long); });
  }));
  // Far behind the haze only their tops
  for (let i = 0; i < 46; i++) { const a = (i + rnd() * 0.8) / 46 * 2 * PI, r = rnd.of(140, 157); houses.push({ x: cos(a) * r, z: sin(a) * r, w: rnd.of(12, 22), d: rnd.of(12, 22), h: rnd() < 0.3 ? rnd.of(58, 84) : rnd.of(24, 52), style: 2, id: 500 + i, tower: true, far: true }); }
  // Street lamps on both sides, most of them are dead
  const lamp = (x, z, turn, alive) => lamps.push({ x, z, turn, alive, flicker: alive && rnd() < 0.2, color: rnd() < 0.8 ? '#ff9a45' : '#cfe0ff' });
  const cross = (v, lines) => lines.some(l => abs(l - v) < 8);
  for (const x of XS) for (let z = -142; z <= 142; z += 25) for (const s of [-1, 1]) if (!cross(z + s * 6, ZS) && away(x, z) < 150) lamp(x + s * 5.2, z + s * 6, s > 0 ? PI : 0, rnd() < 0.5);
  for (const z of ZS) for (let x = -142; x <= 142; x += 25) for (const s of [-1, 1]) if (!cross(x + s * 6, XS) && away(x, z) < 150) lamp(x + s * 6, z + s * 5.2, s > 0 ? PI / 2 : -PI / 2, rnd() < 0.5);
  for (const [x, z, on] of [[-32, -34, 1], [-14, -34, 0], [4, -34, 1], [21, -34, 1], [-29.6, -12, 1], [-29.6, 10, 1], [-29.6, 30, 0], [31, -10, 1], [38, -30, 1], [10, 36, 1], [-14, 36, 1]]) lamp(x, z, z === -34 ? PI / 2 : 0, !!on);
  // Cars: two rows of the car park, streets, some of them left across
  const car = (x, z, turn, more = {}) => cars.push({ x, z, turn: turn + rnd.of(-0.05, 0.05), tint: rnd.pick(['#5d6266', '#8d9294', '#2a2d31', '#5a1c19', '#1f3350', '#6d6a5e', '#24382f', '#a4a6a4']), ...more });
  for (let i = 0; i < 26; i++) { const x = PARK[0] + 2.3 + i * 2.65; if (rnd() < 0.62) car(x, PARK[1] + 2.9, rnd() < 0.5 ? 0 : PI, { burnt: i === 17 }); if (rnd() < 0.55 && x < 24) car(x, PARK[3] - 2.9, rnd() < 0.5 ? 0 : PI); }
  car(-8, -33.4, 1.25); car(12.5, -35.2, 2.2, { burnt: true }); car(-37, 34, 0.4); car(-36.4, 7, 2.9);
  for (const x of XS) for (let z = -136; z < 136; z += 7) if (away(x, z) < 135 && !cross(z, ZS)) { if (rnd() < 0.3) car(x - 3.1, z, 0); if (rnd() < 0.3) car(x + 3.1, z, PI); if (rnd() < 0.09) car(x + rnd.of(-1, 1), z, rnd() * 6, { burnt: rnd() < 0.4 }); }
  for (const z of ZS) for (let x = -136; x < 136; x += 7) if (away(x, z) < 135 && !cross(x, XS)) { if (rnd() < 0.3) car(x, z - 3.1, PI / 2); if (rnd() < 0.3) car(x, z + 3.1, -PI / 2); if (rnd() < 0.09) car(x, z + rnd.of(-1, 1), rnd() * 6, { burnt: rnd() < 0.4 }); }
  for (const [x, z, turn, on] of [[-34.4, -4, 0.12, true], [-40.6, 3.5, 0, false], [-35, 18, 3.3, true]]) cars.push({ x, z, turn, ambulance: true, on, tint: '#868a87' });
  cars.push({ x: 29.6, z: 31.5, turn: 0.04, ambulance: true, on: true, tint: '#868a87' });   // at the emergency entrance
  for (const [i, o] of cars.entries()) { o.own = o.ambulance ? 0.05 + i % 5 * 0.1 : (i * 0.618034 + 0.11) % 1; o.open = i % 5 === 3 || !!o.ambulance && i % 2 === 0; }
  // Fires: burning cars and, further away, houses
  for (const [i, o] of cars.entries()) o.kind = o.ambulance ? 'ambulance' : ['sedan', 'hatch', 'sedan', 'van', 'hatch', 'sedan', 'hatch'][i * 5 % 7];
  for (const o of cars) if (o.burnt && away(o.x, o.z) < 90) fires.push({ x: o.x, y: 0.9, z: o.z, half: [1.3, 1.5], smoke: away(o.x, o.z) < 45 ? 9 : 14 });
  const roofs = houses.filter(o => !o.far && o.h < 24 && away(o.x, o.z) > 66);
  for (const [x, z] of [[-90, -75], [85, -80], [75, 45], [-20, 78], [20, -120], [-125, 20], [128, -20]]) { const o = roofs.reduce((a, b) => hypot(a.x - x, a.z - z) < hypot(b.x - x, b.z - z) ? a : b); fires.push({ x: o.x, y: o.h + 1.4, z: o.z, half: [3.4, 2.8], smoke: 34 }); }
  fires.push({ x: 25.5, y: 1.3, z: -45.6, half: [0.5, 0.7] }, { x: -28, y: 1.3, z: 37, half: [0.5, 0.7] });   // in barrels
  // The lawn: trees, tents where the sick waited
  for (const [x, z] of [[31, -20], [40, -16], [45, -26], [32, -38], [44, -38], [30, 1], [44, -4], [47.4, 4.6], [30, 43], [14, 30], [16, 42], [2, 40], [-10, 41], [-24, 30], [-22, 42], [-47, -20], [-47, 14], [-47, 28]]) trees.push({ x, z, high: rnd.of(9, 13.5) });
  for (const [x, z, on] of [[36, 3, 1], [-20, 25, 1], [-11, 25, 0], [36, -28.5, 1]]) tents.push({ x, z, on: !!on });
  for (const [x, z, r] of [[-18, -34, 3], [-2, -34, 4], [17, -33, 2], [-34, -14, 2], [-38, 12, 3], [-36, 27, 2], [36, -9, 3], [40, -20, 2], [29, 9, 1.4], [22, 33, 3], [6, 34, 2.5], [-4, 32, 2], [-16, 33, 2], [-55, -30, 3], [-55, 6, 3], [55, -20, 3], [55, 22, 3], [-28, -51, 3], [14, -51, 3], [36, -51, 2.6], [-20, 51, 3], [24, 51, 3], [0, -51, 2], [-55, 34, 2.2], [48, -34, 1.6]]) for (let k = 0, n = rnd() < 0.4 ? 3 : rnd() < 0.6 ? 2 : 1; k < n; k++) people.push({ x: x + rnd.of(-1, 1), z: z + rnd.of(-1, 1), radius: r * rnd.of(0.6, 1.1), phase: rnd() * 6.3, speed: rnd.of(0.25, 0.6), color: rnd.pick([1, 0.85, 1.1, 0.7]) });
  // One in four stands, all have their size and a shade of their own
  people.forEach((o, i) => { if (i % 4 === 3) o.speed = 0; o.size = 0.95 + (i * 7 % 10) / 80; o.tone = [o.color * (0.92 + i % 3 * 0.08), o.color, o.color * (0.92 + i % 5 * 0.04)]; });
  return { houses, lamps, cars, fires, trees, tents, people };
})();

// ---- Pictures of the ground, drawn in metres
function drawGround(g, size, half) {
  const rnd = dice(5150), k = size / (2 * half), { cars } = cityOf(), rect = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(x0, z0, x1 - x0, z1 - z0); };
  g.setTransform(k, 0, 0, k, size / 2, size / 2);
  rect(-half, -half, half, half, '#5c5d58');   // pavements and yards
  for (const x of XS) rect(x - ROAD, -half, x + ROAD, half, '#3b3c3e'); for (const z of ZS) rect(-half, z - ROAD, half, z + ROAD, '#3b3c3e');
  g.strokeStyle = '#8c8c86'; g.lineWidth = 0.16;
  const line = (x0, z0, x1, z1, dash = []) => { g.setLineDash(dash); g.beginPath(); g.moveTo(x0, z0); g.lineTo(x1, z1); g.stroke(); };
  const pieces = lines => { const all = [-half, ...lines.filter(v => abs(v) < half), half]; return all.slice(1).map((b, i) => [all[i] + 7, b - 7]); };
  for (const x of XS) for (const [a, b] of pieces(ZS)) { line(x, a, x, b, [2, 3]); for (const s of [-1, 1]) line(x + s * ROAD, a, x + s * ROAD, b); }
  for (const z of ZS) for (const [a, b] of pieces(XS)) { line(a, z, b, z, [2, 3]); for (const s of [-1, 1]) line(a, z + s * ROAD, b, z + s * ROAD); }
  for (const x of XS) for (const z of ZS) for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { rect(x + i * 1.1 - 0.28, z + s * 5.6 - 1, x + i * 1.1 + 0.28, z + s * 5.6 + 1, '#85867f'); rect(x + s * 5.6 - 1, z + i * 1.1 - 0.28, x + s * 5.6 + 1, z + i * 1.1 + 0.28, '#85867f'); }
  // The grounds of the hospital
  rect(-48, -44.6, 48, 44.6, '#2f3626');
  for (let i = 0; i < 260; i++) { const x = rnd.of(-48, 48), z = rnd.of(-44, 44), r = rnd.of(0.8, 4); g.fillStyle = rnd() < 0.5 ? 'rgba(74,70,44,0.22)' : 'rgba(30,40,22,0.25)'; g.beginPath(); g.ellipse(x, z, r, r * rnd.of(0.4, 1), rnd() * 3, 0, 7); g.fill(); }
  rect(-29, -23.5, 27, 21, '#4b4c49'); rect(-29, 21, 29, 23, '#4b4c49'); rect(-3, 21, 3, 46, '#4b4c49'); rect(27, 6, 33, 8.5, '#4b4c49'); rect(27.4, 9, 33, 41, '#46474a'); rect(33, 7, 48, 10, '#4b4c49'); g.fillStyle = '#a3863a'; for (let z = 20.4; z < 30; z += 1.1) g.fillRect(28.2, z, 0.9, 0.35); rect(27, -21, 46, -19, '#4b4c49');
  g.strokeStyle = 'rgba(40,40,38,0.5)'; g.lineWidth = 0.05; for (let v = -28; v < 28; v += 1.5) { line(v, -23.5, v, 23); if (abs(v) < 23) line(-29, v, 27, v); }
  rect(...PARK, '#3f4042'); rect(...DRIVE, '#3f4042'); rect(-48, 34, -31, 40, '#3f4042'); rect(-55, 34, -44, 40, '#3f4042');
  g.strokeStyle = '#9a9a92'; g.lineWidth = 0.13;
  for (let x = PARK[0] + 1; x < PARK[2] - 1; x += 2.65) { line(x, PARK[1] + 0.4, x, PARK[1] + 5.2); line(x, PARK[3] - 5.2, x, PARK[3] - 0.4); }
  for (let z = -8; z < 10; z += 1.2) { g.strokeStyle = '#a3863a'; line(-43, z, -39, z + 1.6); }
  g.fillStyle = '#a3863a'; g.font = '700 2.2px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.save(); g.translate(-35.5, 25.5); g.rotate(-PI / 2); g.fillText('AMBULANCE', 0, 0); g.restore();
  // Wear: repairs, oil, tyre marks, where somebody was dragged
  for (let i = 0; i < 520; i++) { const x = rnd.of(-half, half), z = rnd.of(-half, half); g.fillStyle = `rgba(${rnd() < 0.6 ? '20,20,22' : '120,118,110'},${rnd.of(0.05, 0.2)})`; g.save(); g.translate(x, z); g.rotate(rnd.pick([0, PI / 2])); g.fillRect(0, 0, rnd.of(0.8, 7), rnd.of(0.6, 3)); g.restore(); }
  for (const o of cars) { g.fillStyle = 'rgba(8,8,10,0.5)'; g.save(); g.translate(o.x, o.z); g.rotate(-o.turn); const w = o.ambulance ? 2.4 : 2, d = o.ambulance ? 6 : 4.5; g.fillRect(-w / 2, -d / 2, w, d); if (o.burnt) { g.fillStyle = 'rgba(5,4,4,0.55)'; g.beginPath(); g.ellipse(0, 0, 3, 4, 0, 0, 7); g.fill(); } g.restore(); }
  g.fillStyle = 'rgba(34,7,6,0.6)'; for (const [x, z, w, d, a] of [[-33, -1, 0.35, 7, 0.3], [-31, 3, 0.8, 1, 0], [3, -31, 0.3, 9, 1.2], [-8, -30, 0.9, 1, 0], [0, 27, 0.35, 8, 0.1]]) { g.beginPath(); g.ellipse(x, z, w, d / 2, a, 0, 7); g.fill(); }
  for (let i = 0; i < 700; i++) { g.fillStyle = rnd.pick(['#8d8c82', '#6f6a5c', '#2a2a2a']); const s = rnd.of(0.12, 0.4); g.save(); g.translate(rnd.of(-half, half), rnd.of(-half, half)); g.rotate(rnd() * 3); g.fillRect(0, 0, s, s * 0.7); g.restore(); }   // papers and rubbish
}
// Light of the lamps, as strong as its root, so that dim places have enough steps
function drawLamps(g, size) {
  const k = size / (2 * SIDE), { lamps, fires, tents, cars } = cityOf();
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.setTransform(k, 0, 0, k, size / 2, size / 2); g.globalCompositeOperation = 'lighter';
  const pool = (x, z, r, [a, b, c]) => { const s = g.createRadialGradient(x, z, 0, x, z, r); for (const v of [0, 0.15, 0.3, 0.5, 0.75, 1]) { const q = (1 - v) ** 1.5; s.addColorStop(v, `rgb(${floor(a * q)},${floor(b * q)},${floor(c * q)})`); } g.fillStyle = s; g.fillRect(x - r, z - r, 2 * r, 2 * r); };
  for (const o of lamps) if (o.alive) pool(o.x + 1.6 * cos(o.turn), o.z - 1.6 * sin(o.turn), 13, o.color === '#ff9a45' ? [200, 138, 76] : [80, 96, 118]);
  for (const o of fires) if (o.y < 3) pool(o.x, o.z, o.half[0] > 1 ? 13 : 6, [190, 90, 30]);
  for (const o of tents) if (o.on) pool(o.x, o.z, 7, [140, 118, 80]);
  for (const o of cars) if (o.on) pool(o.x, o.z, 9, [66, 22, 58]);
  pool(30, 25, 9, [176, 172, 160]); pool(31.5, 13, 6, [120, 112, 96]); pool(31.5, 37, 6, [120, 112, 96]); pool(39, 8, 6, [110, 104, 90]);   // the entrance and lamps on the walls of the hospital
  pool(-25, 3, 9, [84, 92, 86]);
}
// Where the moon does not shine
function drawShade(g, size) {
  const k = size / (2 * SIDE), { houses } = cityOf(), dx = -MOON[0] / MOON[1], dz = -MOON[2] / MOON[1];
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.setTransform(k, 0, 0, k, size / 2, size / 2); g.fillStyle = '#000';
  const drop = (x, z, w, d, h) => {   // its walls, one after another, and its roof
    const a = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u, z + v]), b = a.map(([u, v]) => [u + dx * h, v + dz * h]);
    const fill = p => { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill(); };
    fill(a); fill(b); a.forEach((_, i) => { const j = (i + 1) % 4; fill([a[i], a[j], b[j], b[i]]); });
  };
  for (const o of houses) if (!o.far) drop(o.x, o.z, o.w, o.d, o.h);
  drop(0, 2, 40, 30, 60); drop((WING[0] + WING[2]) / 2, (WING[1] + WING[3]) / 2, WING[2] - WING[0], WING[3] - WING[1], 13);
}

let made = null;
const clock = { value: 0 }, lift = { value: 0 }, poses = { value: null }, frames = { value: 1 };
export function outsideMaterials() {
  if (made) return made;
  const way = { value: new THREE.Vector3(...MOON).normalize() }, air = { value: new THREE.Vector3(...AIR) }, picture = (size, draw, o) => { const t = canvasTexture(size, size, draw, o); t.flipY = false; return t; };
  const wide = picture(2048, (g, n) => drawGround(g, n, SIDE)), fine = picture(2048, (g, n) => drawGround(g, n, NEAR)), lamps = picture(1024, drawLamps, { srgb: false }), shade = picture(1024, drawShade, { srgb: false });
  const shared = { time: clock, lift, way, air, wide: { value: wide }, fine: { value: fine }, lamps: { value: lamps }, shade: { value: shade }, skins: { value: carSkins() }, poses, frames };
  const of = (what, flat = 0, more = {}) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: Object.fromEntries(what.split(' ').filter(Boolean).map(w => [w, 1])), uniforms: { ...shared, flat_: { value: flat } }, ...more }), world = of('');
  const glows = new THREE.ShaderMaterial({ vertexShader: GLOWS, fragmentShader: GLOWING, transparent: true, forceSinglePass: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { time: clock, air } });
  return made = { world, glows, cars: of('CARS'), carGlass: of('CARS GLASS', 0, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), carShadows: of('CARS', 1), passers: of('PASSERS'), passerShadows: of('PASSERS', 1) };
}

// ---- Building it ----
// What blinks on the roof of an ambulance, all the rest of it is in outside/cars.js
function lightBar(p, glows, { x, z, turn, on }) {
  p.within([x, 0, z], turn, () => {
    p.box(1.5, 0.07, 0.36, [0, 2.57, 0.72], '#20262c');
    for (const s of [-1, 1]) p.box(0.56, 0.15, 0.32, [s * 0.42, 2.64, 0.72], s > 0 ? '#ff2010' : '#2a4dff', { kind: 3, data: [on ? 7 : 0.03, on ? 2 : 0, s > 0 ? 0 : 0.5], small: 0.88 });
    p.box(0.26, 0.13, 0.3, [0, 2.64, 0.72], '#6a6f73', { data: [0.5], small: 0.9 });
  });
  if (on) for (const s of [-1, 1]) glows.add(0, [x + s * 0.5 * cos(turn), 2.8, z - s * 0.5 * sin(turn)], 5.5, s > 0 ? '#ff2010' : '#2348ff', { power: 0.9, blinks: 2, phase: s > 0 ? 0 : 0.5 });
}
let ready = null;
const still = rest => ready ??= (async () => {
  const { houses, lamps, cars, fires, trees, tents, people } = cityOf(), p = createPile(), around = Array.from({ length: PIECES }, createPile), pieceOf = o => around[floor((Math.atan2(o.z, o.x) / (2 * PI) + 1) * PIECES) % PIECES], glows = createGlows(), rnd = dice(777), up = '#fff';
  p.quad([[-SIDE, 0, SIDE], [SIDE, 0, SIDE], [SIDE, 0, -SIDE], [-SIDE, 0, -SIDE]], up, 2);
  for (const [i, o] of houses.entries()) { house(pieceOf(o), glows, o, rnd); if (i % 6 === 0) await rest(); }
  await rest();
  for (const o of cars) if (o.ambulance) lightBar(p, glows, o);
  await rest();
  for (const o of lamps) { const p = pieceOf(o); p.within([o.x, 0, o.z], o.turn, () => { const near = hypot(o.x, o.z) < 75, c = '#3c4043'; if (near) { p.round(0.17, 0.7, [0, 0, 0], c, { top: 0.14, seg: 10 }); p.round(0.09, 5.4, [0, 0.7, 0], c, { top: 0.06, seg: 8 }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI / 2, b = (i + 1) / 5 * PI / 2, u = [0.9 * (1 - cos(a)), 6.1 + 0.3 * sin(a)], v = [0.9 * (1 - cos(b)), 6.1 + 0.3 * sin(b)]; p.put('', new THREE.CylinderGeometry(0.05, 0.05, hypot(v[0] - u[0], v[1] - u[1]) + 0.04, 6), [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, 0], { tint: c, turn: [0, 0, -Math.atan2(v[0] - u[0], v[1] - u[1])] }); } p.box(0.5, 0.06, 0.06, [1.1, 6.37, 0], c); p.box(0.8, 0.13, 0.3, [1.6, 6.24, 0], c, { small: 0.8 }); } else { p.box(0.14, 6.4, 0.14, [0, 0, 0], c); p.box(1.7, 0.1, 0.1, [0.8, 6.35, 0], c); p.box(0.62, 0.12, 0.26, [1.6, 6.24, 0], c); } if (!o.alive) return; if (near) p.box(0.5, 0.04, 0.2, [1.6, 6.2, 0], o.color, { kind: 3, data: [6, o.flicker ? 3 : 0, o.x] }); }); }
  for (const o of lamps) if (o.alive) glows.add(0, [o.x + 1.6 * cos(o.turn), 6.15, o.z - 1.6 * sin(o.turn)], 2.6, o.color, { power: o.color === '#ff9a45' ? 1.1 : 0.55, blinks: o.flicker ? 3 : 0, phase: o.x });
  for (const o of fires) { glows.add(1, [o.x, o.y + o.half[1] * 0.9, o.z], o.half, up, { phase: o.x * 0.1 }); glows.add(0, [o.x, o.y + 1, o.z], o.half[0] * 3.4, '#ff6a1e', { power: 0.42 }); if (o.smoke) glows.add(2, [o.x, o.y + o.smoke, o.z], [o.smoke * 0.55, o.smoke], up, { phase: o.z * 0.1 }); }
  await rest();
  for (const [i, o] of trees.entries()) { const p = pieceOf(o); p.within([o.x, 0, o.z], i, () => bareTree(p, '', { high: o.high, thick: 0.24, seed: 11 + i, far: true, tint: '#4a4038' })); await rest(); }
  // Tents of a field hospital, lit from inside, those who did not live to see a doctor beside them
  for (const o of tents) p.within([o.x, 0, o.z], 0, () => {
    const w = 3.2, d = 2.4;
    // Its walls glow from a lamp that stands in the middle
    for (const [ax, az, bx, bz] of [[-w, d, w, d], [w, d, w, -d], [w, -d, -w, -d], [-w, -d, -w, d]]) for (let i = 0; i < 4; i++) { const at = k => [ax + (bx - ax) * k, az + (bz - az) * k], [x0, z0] = at(i / 4), [x1, z1] = at((i + 1) / 4), k0 = 1 - abs(i / 4 - 0.5) * 1.7, k1 = 1 - abs((i + 1) / 4 - 0.5) * 1.7; p.quad([[x0, 0, z0], [x1, 0, z1], [x1, 1.9, z1], [x0, 1.9, z0]], o.on ? '#ffc98a' : '#77796f', o.on ? 3 : 0, o.on ? [[0.05 * k0], [0.05 * k1], [0.17 * k1], [0.17 * k0]] : []); }
    for (const s of [-1, 1]) p.quad(s > 0 ? [[-w - 0.2, 1.8, d + 0.2], [w + 0.2, 1.8, d + 0.2], [w + 0.2, 3.2, 0], [-w - 0.2, 3.2, 0]] : [[w + 0.2, 1.8, -d - 0.2], [-w - 0.2, 1.8, -d - 0.2], [-w - 0.2, 3.2, 0], [w + 0.2, 3.2, 0]], '#77786c');
    for (const [a, b] of [[1.3, 0.4], [0.4, 1.3]]) p.within([0, 2.53, 1.24], [-1.06, 0, 0], () => p.box(a, b, 0.03, [0, -b / 2, 0], '#a01a14'));
    for (let i = 0; i < 5; i++) p.box(0.5, 0.26, 1.8, [-w + 0.6 + i * 0.95, 0, d + 2.2], '#1c1f22', { data: [0.4], small: 0.7 });
  });
  // The fence, blocks across the drive
  for (const [x0, z0, x1, z1] of [[-48, -44.6, 48, -44.6], [48, -44.6, 48, 44.6], [-48, -44.6, -48, 33], [-48, 41, -48, 44.6], [-48, 44.6, -4, 44.6], [4, 44.6, 48, 44.6]]) {
    const long = hypot(x1 - x0, z1 - z0), turn = x0 === x1 ? PI / 2 : 0;
    p.within([(x0 + x1) / 2, 0, (z0 + z1) / 2], turn, () => { p.box(long, 0.5, 0.3, [0, 0, 0], '#6d6a62'); for (const y of [0.75, 1.9]) p.box(long, 0.05, 0.05, [0, y, 0], '#2b2e31'); for (let u = -long / 2; u < long / 2; u += 0.42) p.box(0.035, 1.6, 0.035, [u, 0.5, 0], '#2b2e31'); });
  }
  for (const [x, z, t] of [[-49.5, 35, 1.5], [-49.3, 37.2, 1.7], [-49.6, 39.2, 1.4], [-32, -24, 0.1], [-35, -24.4, -0.1], [-55, -47, 0], [-52.6, -46.6, 0.2]]) p.within([x, 0, z], t, () => p.box(1.9, 0.85, 0.6, [0, 0, 0], '#8d8b82', { small: 0.6 }));
  for (const [x, z] of [[25.5, -45.6], [-28, 37]]) p.put('', new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12), [x, 0.45, z], { tint: '#3d2a20' });
  await rest();
  const making = carSheets(cars); let driven; for (;;) { const o = making.next(); if (o.done) { driven = o.value; break; } await rest(); }
  const walked = await passerSheets(people);
  poses.value = walked.poses; frames.value = walked.frames;
  await rest();
  const ward = createPile();
  for (const _ of hospital(ward, glows, rnd)) await rest();
  const shapes = [p.shape(), ward.shape()];
  for (const o of around) { shapes.push(o.shape()); await rest(); }
  return { shapes, glows: glows.shape(), driven, walked: walked.sheets };
})().catch(e => { ready = null; throw e; });

// The house itself under this floor: its walls down to the ground, the dark rooms behind the gates as bays of it, stairs under the windows they climb through
function ownWalls({ box: [x0, z0, x1, z1], gates, broken }, high) {
  const p = createPile(), wall = '#a19f92', t = T / 2, w = x1 - x0 + 2 * t, d = z1 - z0 + 2 * t, base = STOREY - high % STOREY + STOREY;
  p.box(w, high - 0.16, d, [(x0 + x1) / 2, 0, (z0 + z1) / 2], wall, { walls: [77, 3, STYLES[3].wide], base });
  for (const g of gates) p.within([g.at[0], 0, g.at[1]], g.turn + PI, () => { const deep = DARK.deep + 0.36; p.flat = true; p.box(DARK.wide + 0.68, high + HIGH + 4, deep, [0, 0, t + deep / 2], wall, { walls: [78, 3, STYLES[3].wide], base }); p.flat = false; });   // open to the hall, it would shut the way there
  const iron = '#30353a';
  for (const o of broken) p.within([o.at[0], 0, o.at[1]], o.turn, () => {
    for (let y = high - STOREY, k = 0; y > 1; y -= STOREY, k++) {
      p.box(3.4, 0.07, 1.1, [0, y, -0.68], iron); for (const v of [0.5, 0.95]) p.box(3.4, 0.04, 0.04, [0, y + v, -1.2], iron); for (const u of [-1.66, 0, 1.66]) p.box(0.05, 0.95, 0.05, [u, y, -1.2], iron);
      if (k < 9) for (const v of [-0.45, -0.95]) p.within([0, y + STOREY / 2, v], [0, 0, k % 2 ? 0.93 : -0.93], () => p.box(4.4, 0.12, 0.05, [0, 0, 0], iron));
      if (k < 9) for (let i = 1; i < 14; i++) { const q = i / 14; p.box(0.24, 0.03, 0.5, [(k % 2 ? -1 : 1) * (1.3 - 2.6 * q), y + STOREY * q, -0.7], iron); }
    }
  });
  return p.shape();
}

// Seen from an open house: all of the city is one shape, and every PLOT metres of it are simpler by themselves or left out, see afar.js of the engine
const PLOT = 12;
let whole = null;
const wholeOf = (shapes, rest) => whole ??= (async () => {
  const plots = new Map(), names = Object.keys(shapes[0].attributes);
  let corners = 0;
  for (const g of shapes) {
    const { index, attributes: { position } } = g;
    for (let i = 0; i < index.count; i += 3) {
      const at = [0, 1, 2].map(k => index.getX(i + k)), key = [0, 2].map(axis => Math.floor(at.reduce((n, c) => n + position.getComponent(c, axis), 0) / 3 / PLOT)).join();
      if (!plots.has(key)) plots.set(key, []);
      plots.get(key).push([g, at]);
      if (i % 30000 === 0) await rest();
    }
    corners += index.count;
  }
  const all = new THREE.BufferGeometry(), parts = [];
  for (const name of names) all.setAttribute(name, new THREE.BufferAttribute(new Float32Array(corners * shapes[0].attributes[name].itemSize), shapes[0].attributes[name].itemSize));
  let to = 0;
  for (const list of plots.values()) {
    parts.push({ from: to, count: list.length * 3 });
    for (const [{ attributes }, at] of list) for (const c of at) { for (const name of names) { const { array, itemSize } = attributes[name]; for (let k = 0; k < itemSize; k++) all.attributes[name].array[to * itemSize + k] = array[c * itemSize + k]; } to++; }
    await rest();
  }
  const making = layered(all, parts);
  for (;;) { const o = making.next(); if (o.done) return o.value; await rest(); }
})().catch(e => { whole = null; throw e; });

// own = false: another house stands there and builds its walls itself. It is open, so the city is always drawn, and rise(m) says how high it is now
export async function createOutside(scene, plan, m, rest, n = 1, rooms = null, afar = null, { own = true } = {}) {
  const { shapes, glows, driven, walked } = await still(rest);
  let high = heightOf(n);
  const put = (g, material, order) => { const o = new THREE.Mesh(g, material); o.position.y = -high; o.updateMatrix(); o.matrixAutoUpdate = false; o.raycast = () => {}; o.renderOrder = order; o.name = 'outside'; o.frustumCulled = !g.isInstancedBufferGeometry; scene.add(o); return o; };
  const all = [...(own ? shapes : [await wholeOf(shapes, rest)]).map(g => put(g, m.world, 0)), ...own ? [put(ownWalls(plan, high), m.world, 0)] : [], put(glows, m.glows, 1), ...driven.list.map(o => put(o.shape, m[o.what], o.what === 'carGlass' ? 0.5 : 0)), ...walked.flatMap(g => [put(g, m.passers, 0), put(g, m.passerShadows, 0)])];
  // Cars and those who walk are drawn many times from one shape, a simpler one would forget where they are
  for (const o of all) { rooms?.add(o, OUTSIDE); await rest(); if (afar && !o.isInstancedMesh && !o.geometry.isInstancedBufferGeometry) for (const _ of afar.add(o)) await rest(); }
  // Before every picture: which cars are near enough for their finest shape
  if (afar) { const { look } = afar; afar.look = (camera, pixels, ...how) => { driven.look(camera, pixels, high); look(camera, pixels, ...how); }; }
  // Where no window is seen nothing of it is drawn, whatever camera looks. From outside of the walls, as in the Maps view, all of it is
  const holes = !own ? [] : plan.edges.flatMap(e => e.holes.filter(h => h.kind === 'window').map(h => { const a = h.w / 2 + 0.1, [x, z] = e.turn ? [e.z, h.at] : [h.at, e.z], dx = e.turn ? T : a, dz = e.turn ? a : T; return new THREE.Box3(new THREE.Vector3(x - dx, h.y0 - 0.1, z - dz), new THREE.Vector3(x + dx, h.y1 + 0.1, z + dz)); }));
  const sight = new THREE.Frustum(), both = new THREE.Matrix4(), [x0, z0, x1, z1] = plan.box;
  for (const o of all) o.onBeforeRender = (r, s, camera) => {
    lift.value = high;
    if (!own) { o.geometry.setDrawRange(0, o.geometry.runs?.whole ?? Infinity); return; }   // the hospital may have left it empty, the shapes are the same ones
    const e = camera.matrixWorld.elements, indoors = e[12] > x0 && e[12] < x1 && e[14] > z0 && e[14] < z1 && e[13] < HIGH;
    if (indoors) sight.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    o.geometry.setDrawRange(0, !indoors || holes.some(b => sight.intersectsBox(b)) ? Infinity : 0);
  };
  scene.add(sky({ low: AIR, high: [0.012, 0.024, 0.055], sun: [0.8, 0.9, 1], way: MOON, clouds: 0.62, cloud: [0.05, 0.066, 0.1], stars: 1.2, radius: 172 }));
  return { high, rise(h) { if (h === high) return; high = h; for (const o of all) { o.position.y = -h; o.updateMatrix(); o.matrixWorldNeedsUpdate = true; } }, update(dt) { clock.value = (clock.value + dt) % 3600; } };
}
