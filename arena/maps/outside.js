// The night city around the hospital, what is seen from its windows: grounds with a car park, ambulances and tents, streets, houses, smoke and fires, and those who walk down there. Nobody gets there, bullets fly through.
// The city is made once for the page and only lies lower under every next floor: heightOf(floor). All of it is one shape with one material that knows no lamps of the map, the light of the moon and of street lamps is painted, so it costs next to nothing. What burns and shines is a second one
//   surfaces: () => ({ ...materials, ...outsideMaterials() });   const world = await createOutside(scene, plan, m, rest);   world.update(dt)
import * as THREE from 'three';
import { canvasTexture, dice, sky } from '../../duel/maps/large/kit.js';
import { DARK, HIGH, T } from './plan.js';
import { bareTree } from './things.js';

const { PI, sin, cos, abs, min, max, floor, hypot } = Math;
export const MOON = [0.42, 0.62, -0.66];
const FIRST = 9.5, STOREYS = 2, STOREY = 3.6, MOST = 56;   // m over the ground of the first floor, how many storeys the lift goes up, m of one, m at most: from higher up the edge of the city would be seen
export const heightOf = n => min(MOST, FIRST + (n - 1) * STOREYS * STOREY);
const SIDE = 170, NEAR = 58;   // m from the middle to the edge of the city, to where the ground is drawn finely
const AIR = [0.052, 0.074, 0.115];   // the colour of haze, the sky has the same at the horizon
// Middles of streets. Between them are houses, in the middle the grounds of the hospital
const XS = [-163, -109, -55, 55, 109, 163], ZS = [-155, -103, -51, 51, 103, 155], ROAD = 4.2, WALK = 6.4;   // m from the middle to the kerb and to the houses
const PARK = [-44, -43, 26, -25], DRIVE = [-44, -25, -31, 40], WING = [33, 10, 47, 40];   // [x0, z0, x1, z1]: the car park, the way to it, a lower house of the hospital

// kind of a corner: 0 = a plain thing, data.x = how much it shines. 1 = a wall with windows, data = [m along it, m up, number of the house, its style]. 2 = the ground. 3 = gives light, data = [power, how it blinks, phase]. 4 = somebody who walks: position = around where, normal = the point of the body, data = [phase, radius, leg, speed]
const VERTEX = `
attribute vec4 data; attribute vec4 tint;
uniform float time;
varying vec3 vAt, vN, vTint; varying vec4 vData; varying float vKind;
void main() {
  vec3 p = position, n = normal;
  if (tint.a > 3.5) {
    float a = data.x + time * data.w / data.y, step_ = sin(time * 4.0 * data.w + data.x * 9.0), y = normal.y;
    vec3 q = normal;
    q.z += data.z * step_ * 0.3 * max(0.0, 1.0 - y / 0.9) + 0.13 * y;
    q.x += 0.05 * step_ * y;
    vec2 f = vec2(-sin(a), cos(a)), r = vec2(cos(a), sin(a));
    p.xz += r * data.y + f * q.z + r * q.x; p.y += y;
    n = normalize(vec3(r.x * normal.x + f.x * normal.z, 0.15, r.y * normal.x + f.y * normal.z) + 1e-4);
  }
  vec4 w = modelMatrix * vec4(p, 1.0);
  vAt = vec3(w.x, p.y, w.z); vN = n; vTint = tint.rgb; vKind = tint.a; vData = data;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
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
  float shine = 0.0, wet = 0.0, moon = max(dot(n, way), 0.0);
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
    base *= 1.0 - 0.4 * wet; moon *= dark;
  } else if (vKind > 0.5 && vKind < 1.5) {
    float id = floor(vData.z + 0.5), style = floor(vData.w + 0.5), h1 = dice1(vec2(id, 3.7)), h2 = dice1(vec2(id, 9.1));
    vec2 cell = style < 0.5 ? vec2(2.5 + h1, 3.0) : style < 1.5 ? vec2(1.9 + 0.5 * h1, 3.3) : style < 2.5 ? vec2(1.5, 3.5) : vec2(3.3, ${STOREY.toFixed(1)});
    vec4 hole = style < 0.5 ? vec4(0.2, 0.8, 0.3, 0.8) : style < 1.5 ? vec4(0.24, 0.76, 0.22, 0.8) : style < 2.5 ? vec4(0.04, 0.96, 0.3, 0.92) : vec4(0.22, 0.78, 0.27, 0.72);
    vec2 u = vData.xy / cell, i = floor(u), f = u - i, e = e2 / cell;
    float pane = inside(f.x, hole.x, hole.y, e.x) * inside(f.y, hole.z, hole.w, e.y) * step(0.0, i.y) * smoothstep(1.4, 0.5, max(e.x, e.y));
    float bar = max(inside(f.x, 0.485, 0.515, e.x + 0.01), style < 1.5 ? inside(f.y, 0.54, 0.565, e.y + 0.01) : 0.0);
    float ledge = inside(f.y, hole.z - 0.045, hole.z, e.y) * inside(f.x, hole.x - 0.04, hole.y + 0.04, e.x);
    float r = dice1(i + vec2(id * 7.3, id * 1.9)), q = dice1(i.yx + vec2(id * 3.1, 5.0));
    // Walls: bricks or panels, rain ran down from the windows
    float run = cloud1(vec2(vData.x * 2.2, vData.y * 0.12 + id)), spot = cloud1(vData.xy * 0.35 + id);
    base *= 0.72 + 0.35 * spot; base *= 1.0 - 0.35 * smoothstep(0.5, 0.85, run);
    base *= 1.0 - (style < 0.5 ? 0.35 : 0.18) * inside(f.y, 0.0, 0.03, e.y);
    if (style < 0.5) base *= 1.0 - 0.3 * inside(f.x, 0.0, 0.02, e.x);
    if (style > 0.5 && style < 1.5) { vec2 b = vData.xy * vec2(4.0, 12.0); b.x += 0.5 * mod(floor(b.y), 2.0); base *= mix(1.0, 0.8 + 0.4 * dice1(floor(b) + id), smoothstep(0.5, 0.1, e2.y * 12.0)); }
    base = mix(base, base * 1.25 + 0.01, ledge * (1.0 - pane));
    // Some houses burned: soot over windows
    float burned = step(0.86, h2) * step(style, 2.5), soot = burned * smoothstep(0.35, 0.75, cloud1(i * 0.5 + id));
    base *= 1.0 - 0.8 * soot * smoothstep(0.3, 1.0, f.y);
    // Glass: the sky in it, curtains, here and there somebody forgot the light
    float share = style > 2.5 ? 0.16 : style > 1.5 ? 0.035 : 0.055;
    vec3 g = mix(vec3(0.006, 0.008, 0.012), air * 1.5, pow(1.0 - abs(dot(look, n)), 3.0) * 0.8 + 0.12 * r);
    float curtain = step(0.55, q) * inside(f.x, hole.x, mix(hole.x, hole.y, 0.2 + 0.5 * fract(q * 7.0)), e.x);
    g = mix(g, vec3(0.03, 0.03, 0.032), curtain * 0.7);
    if (r < share) {
      vec3 c = style > 1.5 ? vec3(0.62, 0.85, 0.8) : q < 0.7 ? vec3(1.0, 0.62, 0.28) : q < 0.85 ? vec3(1.0, 0.82, 0.55) : vec3(0.4, 0.6, 1.0) * (0.6 + 0.6 * cloud1(vec2(time * 3.0, id)));
      float k = 0.35 + 0.65 * smoothstep(hole.z, hole.w, f.y);
      if (q > 0.93) k *= blinks(3.0, r * 60.0, time);
      glow = c * k * (1.0 - 0.6 * curtain) * (0.5 + 0.7 * fract(r * 91.0)) * 0.95 * pane * (1.0 - 0.7 * bar);
    } else if (soot > 0.5 && r > 0.8) glow = vec3(1.0, 0.32, 0.06) * (0.35 + 0.9 * cloud1(vec2(time * 4.0 + r * 40.0, f.y * 3.0 - time * 3.0))) * pane;
    base = mix(base, base * 0.6, bar * pane);
    base = mix(base, g, pane * (1.0 - bar)); moon *= 1.0 - 0.9 * pane;
    shine = 0.0; glow += g * pane * (1.0 - bar) * 0.8;
  } else { shine = vKind > 3.5 ? 0.0 : vData.x; base *= vKind > 3.5 ? 1.0 : 0.85 + 0.3 * cloud1(vAt.xz * 2.0 + vAt.y * 1.7); }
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
  gl_FragColor = vec4(mix(c, air + lit * 0.05, fog), 1.0);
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

// ---- Shapes. All of them go into plain lists, merged as they come
function createPile() {
  const at = [], normal = [], tint = [], data = [], c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), turned = new THREE.Matrix3();
  let frame = new THREE.Matrix4();
  const corner = (x, y, z, a, b, d, color, kind, q) => { at.push(x, y, z); normal.push(a, b, d); tint.push(color.r, color.g, color.b, kind); data.push(q[0] ?? 0, q[1] ?? 0, q[2] ?? 0, q[3] ?? 0); };
  const pile = {
    get size() { return at.length / 9; },
    within(place, turn, fn) { const old = frame; frame = old.clone().multiply(new THREE.Matrix4().compose(v.set(...place).clone(), new THREE.Quaternion().setFromEuler(Array.isArray(turn) ? new THREE.Euler(...turn, 'YXZ') : new THREE.Euler(0, turn, 0)), new THREE.Vector3(1, 1, 1))); fn(); frame = old; },
    quad(points, color, kind = 0, datas = []) {   // four points against the clock, seen from outside
      c.set(color);
      const p = points.map(o => new THREE.Vector3(...o).applyMatrix4(frame));
      n.crossVectors(v.subVectors(p[1], p[0]), new THREE.Vector3().subVectors(p[2], p[0])).normalize();
      for (const i of [0, 1, 2, 0, 2, 3]) corner(p[i].x, p[i].y, p[i].z, n.x, n.y, n.z, c, kind, datas[i] ?? datas[0] ?? []);
    },
    // A box, at = the middle of its bottom. walls = [number, style] makes its sides walls with windows
    box(w, h, d, [x, y, z], color, { kind = 0, data = [], walls = null, top = color, small = 1, base = 0 } = {}) {   // small = how much of it is left at its top
      const a = w / 2, b = d / 2, k = a * small, q = b * small, y1 = y + h, sides = [[[-a, b], [a, b], [k, q], [-k, q], w], [[a, b], [a, -b], [k, -q], [k, q], d], [[a, -b], [-a, -b], [-k, -q], [k, -q], w], [[-a, -b], [-a, b], [-k, q], [-k, -q], d]];
      sides.forEach(([p0, p1, p2, p3, long], i) => {
        const points = [[x + p0[0], y, z + p0[1]], [x + p1[0], y, z + p1[1]], [x + p2[0], y1, z + p2[1]], [x + p3[0], y1, z + p3[1]]];
        if (walls) { const u = i * 40; pile.quad(points, color, 1, [[u, base, ...walls], [u + long, base, ...walls], [u + long, base + h, ...walls], [u, base + h, ...walls]]); } else pile.quad(points, color, kind, [data]);
      });
      pile.quad([[x - k, y1, z + q], [x + k, y1, z + q], [x + k, y1, z - q], [x - k, y1, z - q]], top, kind === 3 ? 3 : 0, [kind === 3 ? data : data.slice(0, 1)]);
    },
    // Any shape of three.js, `put` of a kit as far as bareTree() needs it
    put(_, geo, place, { tint: color = '#fff', shine = 0 } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, m = frame.clone().multiply(new THREE.Matrix4().makeTranslation(...place));
      turned.getNormalMatrix(m); c.set(color);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(turned).normalize(); corner(v.x, v.y, v.z, n.x, n.y, n.z, c, 0, [shine]); }
    },
    // Somebody who goes around in a circle. Six boxes, only a shadow from up there
    walker(x, z, { phase, radius, speed, color }) {
      c.set(color);
      const part = (w, h, d, [px, y, pz], leg = 0) => { const a = w / 2, b = d / 2, s = [[-a, y, b], [a, y, b], [a, y + h, b], [-a, y + h, b], [-a, y, -b], [a, y, -b], [a, y + h, -b], [-a, y + h, -b]].map(q => [q[0] + px, q[1], q[2] + pz]); for (const f of [[0, 1, 2, 3], [1, 5, 6, 2], [5, 4, 7, 6], [4, 0, 3, 7], [3, 2, 6, 7]]) for (const i of [0, 1, 2, 0, 2, 3]) corner(x, 0, z, ...s[f[i]], c, 4, [phase, radius, leg, speed]); };
      part(0.15, 0.85, 0.17, [-0.1, 0, 0], 1); part(0.15, 0.85, 0.17, [0.1, 0, 0], -1); part(0.4, 0.62, 0.23, [0, 0.84, 0]); part(0.19, 0.25, 0.21, [0.03, 1.5, 0.04]); part(0.1, 0.12, 0.6, [-0.22, 1.24, 0.3]); part(0.1, 0.6, 0.12, [0.25, 0.8, 0.05]);
    },
    shape() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['tint', tint, 4], ['data', data, 4]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), n));
      g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
  };
  return pile;
}
function createGlows() {
  const at = [], tint = [], data = [], corners = [], index = [], c = new THREE.Color();
  return {
    // half = [width, height]
    add(kind, [x, y, z], half, color, { phase = 0, blinks = 0, power = 1 } = {}) {
      const [w, h] = Array.isArray(half) ? half : [half, half], n = at.length / 3;
      c.set(color).multiplyScalar(power);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(x, y, z); tint.push(c.r, c.g, c.b); data.push(kind, w, phase, blinks); corners.push(a, b, h); }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    shape() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', at, 3], ['tint', tint, 3], ['data', data, 4], ['corner', corners, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      g.setIndex(index); g.computeBoundingSphere();
      return g;
    }
  };
}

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
      houses.push({ x: cx, z: cz, w: w - 0.05, d: d - 0.05, h, style: tower ? 2 : style, id: houses.length + 1, tower });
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
  // Fires: burning cars and, further away, houses
  for (const o of cars) if (o.burnt && away(o.x, o.z) < 90) fires.push({ x: o.x, y: 0.9, z: o.z, half: [1.3, 1.5], smoke: away(o.x, o.z) < 45 ? 9 : 14 });
  const roofs = houses.filter(o => !o.far && o.h < 24 && away(o.x, o.z) > 66);
  for (const [x, z] of [[-90, -75], [85, -80], [75, 45], [-20, 78], [20, -120], [-125, 20], [128, -20]]) { const o = roofs.reduce((a, b) => hypot(a.x - x, a.z - z) < hypot(b.x - x, b.z - z) ? a : b); fires.push({ x: o.x, y: o.h + 1.4, z: o.z, half: [3.4, 2.8], smoke: 34 }); }
  fires.push({ x: 25.5, y: 1.3, z: -45.6, half: [0.5, 0.7] }, { x: -28, y: 1.3, z: 37, half: [0.5, 0.7] });   // in barrels
  // The lawn: trees, tents where the sick waited
  for (const [x, z] of [[31, -20], [40, -16], [45, -26], [32, -38], [44, -38], [30, 1], [44, -4], [27, 24], [27, 38], [14, 30], [16, 42], [2, 40], [-10, 41], [-24, 30], [-22, 42], [-47, -20], [-47, 14], [-47, 28]]) trees.push({ x, z, high: rnd.of(9, 13.5) });
  for (const [x, z, on] of [[36, 3, 1], [-20, 25, 1], [-11, 25, 0], [36, -28.5, 1]]) tents.push({ x, z, on: !!on });
  for (const [x, z, r] of [[-18, -34, 3], [-2, -34, 4], [17, -33, 2], [-34, -14, 2], [-38, 12, 3], [-36, 27, 2], [36, -9, 3], [40, -20, 2], [29, 9, 1.4], [22, 33, 3], [6, 34, 2.5], [-4, 32, 2], [-16, 33, 2], [-55, -30, 3], [-55, 6, 3], [55, -20, 3], [55, 22, 3], [-28, -51, 3], [14, -51, 3], [36, -51, 2.6], [-20, 51, 3], [24, 51, 3], [0, -51, 2], [-55, 34, 2.2], [48, -34, 1.6]]) for (let k = 0, n = rnd() < 0.4 ? 3 : rnd() < 0.6 ? 2 : 1; k < n; k++) people.push({ x: x + rnd.of(-1, 1), z: z + rnd.of(-1, 1), radius: r * rnd.of(0.6, 1.1), phase: rnd() * 6.3, speed: rnd.of(0.25, 0.6), color: rnd.pick(['#4a4d4f', '#5a4a42', '#39424d', '#6b6a63']) });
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
  rect(-29, -23.5, 27, 21, '#4b4c49'); rect(-29, 21, 29, 23, '#4b4c49'); rect(-3, 21, 3, 46, '#4b4c49'); rect(27, 6, 33, 8.5, '#4b4c49'); rect(27, -21, 46, -19, '#4b4c49');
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
  pool(27.5, 26, 9, [150, 40, 34]); pool(-25, 3, 9, [84, 92, 86]);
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
const clock = { value: 0 }, lift = { value: 0 };
export function outsideMaterials() {
  if (made) return made;
  const way = { value: new THREE.Vector3(...MOON).normalize() }, air = { value: new THREE.Vector3(...AIR) }, picture = (size, draw, o) => { const t = canvasTexture(size, size, draw, o); t.flipY = false; return t; };
  const wide = picture(2048, (g, n) => drawGround(g, n, SIDE)), fine = picture(2048, (g, n) => drawGround(g, n, NEAR)), lamps = picture(1024, drawLamps, { srgb: false }), shade = picture(1024, drawShade, { srgb: false });
  const world = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { time: clock, lift, way, air, wide: { value: wide }, fine: { value: fine }, lamps: { value: lamps }, shade: { value: shade } } });
  const glows = new THREE.ShaderMaterial({ vertexShader: GLOWS, fragmentShader: GLOWING, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { time: clock, air } });
  return made = { world, glows };
}

// ---- Building it ----
const SKIN = [['#8f8c84', '#7d8286', '#948a78', '#6f7674'], ['#6b4436', '#5a3a30', '#7a5a48', '#544a44'], ['#5a6168', '#4a5258', '#6c6f70', '#3f484c']];
function house(p, glows, o, rnd) {
  const { x, z, w, d, h, style, id } = o, tint = rnd.pick(SKIN[style]), roof = '#4c4d50';
  p.box(w, h, d, [x, 0, z], tint, { walls: [id, style], top: roof });
  if (o.far) { if (h > 56) { p.box(0.5, 12, 0.5, [x, h, z], '#33363a'); glows.add(0, [x, h + 12, z], 2.6, '#ff2a1a', { power: 1.6, blinks: 1, phase: id }); } return; }
  // The edge of the roof and what stands there
  for (const s of [-1, 1]) { p.box(w + 0.3, 0.9, 0.35, [x, h - 0.1, z + s * (d / 2 - 0.05)], tint); p.box(0.35, 0.9, d + 0.3, [x + s * (w / 2 - 0.05), h - 0.1, z], tint); }
  p.box(3, 2.6, 3.4, [x + rnd.of(-0.25, 0.25) * w, h, z + rnd.of(-0.2, 0.2) * d], tint, { top: roof });
  for (let i = 0, n = 1 + floor(rnd() * 4); i < n; i++) { const s = rnd.of(0.8, 1.9); p.box(s, rnd.of(0.6, 1.3), s * rnd.of(0.6, 1.2), [x + rnd.of(-0.4, 0.4) * w, h, z + rnd.of(-0.36, 0.36) * d], '#84898b', { data: [0.3] }); }
  if (rnd() < 0.5) for (let i = 0; i < 2; i++) p.box(0.6, rnd.of(1.2, 2), 0.6, [x + rnd.of(-0.42, 0.42) * w, h, z + rnd.of(-0.42, 0.42) * d], '#5d4238');
  if (!o.tower && rnd() < 0.28) { const a = x + rnd.of(-0.25, 0.25) * w, b = z + rnd.of(-0.25, 0.25) * d; for (const [u, v] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]) p.box(0.14, 2.4, 0.14, [a + u, h, b + v], '#3a3d40'); p.within([a, h + 2.4, b], 0, () => { p.put('', new THREE.CylinderGeometry(1.4, 1.4, 2.4, 14), [0, 1.2, 0], { tint: '#59483c' }); p.put('', new THREE.ConeGeometry(1.55, 0.9, 14), [0, 2.85, 0], { tint: '#3f4246' }); }); }
  if (rnd() < 0.5) { const a = x + rnd.of(-0.3, 0.3) * w, b = z + rnd.of(-0.3, 0.3) * d, long = o.tower ? 9 : rnd.of(2.5, 4.5); p.box(0.09, long, 0.09, [a, h, b], '#2c2f33'); for (const k of [0.6, 0.75, 0.9]) p.box(1.3 * (1.3 - k), 0.05, 0.05, [a, h + long * k, b], '#2c2f33'); }
  if (o.tower) { p.box(w * 0.55, 3.4, d * 0.55, [x, h, z], tint, { top: roof }); glows.add(0, [x + w * 0.4, h + 2, z + d * 0.4], 2.2, '#ff2a1a', { power: 1.5, blinks: 1, phase: id }); }
  // A shop in the ground floor: an awning, a sign that may still be lit
  if (rnd() < 0.5 && style < 2) {
    const s = rnd.pick([-1, 1]), along = rnd() < 0.5, tone = rnd.pick(['#ff3a2a', '#35d0ff', '#ffb14a', '#7dff9a']), on = rnd() < 0.3;
    p.within([x + (along ? 0 : s * w / 2), 0, z + (along ? s * d / 2 : 0)], along ? s > 0 ? 0 : PI : s * PI / 2, () => { p.box(5.6, 0.12, 1.3, [0, 2.7, 0.65], '#57352c'); p.box(3.2, 0.6, 0.16, [0, 3.0, 0.1], on ? tone : '#6a6d6e', on ? { kind: 3, data: [1.3, rnd() < 0.5 ? 3 : 0, id] } : {}); });
    if (on) glows.add(0, [x + (along ? 0 : s * (w / 2 + 0.6)), 3.3, z + (along ? s * (d / 2 + 0.6) : 0)], 4, tone, { power: 0.35, blinks: 0 });
  }
}
function car(p, glows, o) {
  const { x, z, turn, burnt, ambulance } = o, tint = burnt ? '#1b1715' : o.tint, shine = [burnt ? 0 : 1];
  p.within([x, 0, z], turn, () => {
    const wheels = (a, b, r) => { for (const u of [-1, 1]) for (const v of [-1, 1]) p.box(0.22, 2 * r, 2 * r, [u * a, 0, v * b], '#0c0c0d'); };
    if (ambulance) {
      p.box(2.1, 2.1, 4.1, [0, 0.42, -0.9], tint, { data: [0.6] }); p.box(2, 1, 1.8, [0, 0.42, 1.95], tint, { data: [0.6] }); p.box(1.9, 0.9, 1.3, [0, 1.42, 1.5], '#14181c', { data: [1], small: 0.78 }); wheels(0.98, 1.7, 0.4);
      p.box(2.13, 0.32, 4.13, [0, 1.15, -0.9], '#a3231a', { data: [0.6] });
      p.box(1.5, 0.16, 0.34, [0, 2.52, 0.8], '#20262c');
      for (const s of [-1, 1]) p.box(0.5, 0.17, 0.36, [s * 0.5, 2.52, 0.8], s > 0 ? '#ff2010' : '#2a4dff', { kind: 3, data: [o.on ? 7 : 0.03, o.on ? 2 : 0, s > 0 ? 0 : 0.5] });
      return;
    }
    p.box(1.78, 0.52, 4.3, [0, 0.3, 0], tint, { data: shine, small: 0.97 }); p.box(1.62, 0.56, 2.3, [0, 0.82, -0.25], burnt ? '#0c0a0a' : '#11151a', { data: shine, small: 0.74, top: tint }); wheels(0.82, 1.35, 0.31);
    if (!burnt) for (const s of [-1, 1]) { p.box(0.34, 0.13, 0.05, [s * 0.62, 0.58, 2.13], '#b9bdbd', { data: [1] }); p.box(0.34, 0.12, 0.05, [s * 0.62, 0.6, -2.13], '#6a0f0c', { data: [1] }); }
  });
  if (ambulance && o.on) for (const s of [-1, 1]) glows.add(0, [x + s * 0.5 * cos(turn), 2.7, z - s * 0.5 * sin(turn)], 5.5, s > 0 ? '#ff2010' : '#2348ff', { power: 0.9, blinks: 2, phase: s > 0 ? 0 : 0.5 });
}
let ready = null;
const still = rest => ready ??= (async () => {
  const { houses, lamps, cars, fires, trees, tents, people } = cityOf(), p = createPile(), glows = createGlows(), rnd = dice(777), up = '#fff';
  p.quad([[-SIDE, 0, SIDE], [SIDE, 0, SIDE], [SIDE, 0, -SIDE], [-SIDE, 0, -SIDE]], up, 2);
  for (const [i, o] of houses.entries()) { house(p, glows, o, rnd); if (i % 12 === 0) await rest(); }
  await rest();
  for (const o of cars) car(p, glows, o);
  await rest();
  for (const o of lamps) p.within([o.x, 0, o.z], o.turn, () => { const near = hypot(o.x, o.z) < 75; p.box(0.14, 6.4, 0.14, [0, 0, 0], '#3c4043'); p.box(1.7, 0.1, 0.1, [0.8, 6.35, 0], '#3c4043'); p.box(0.62, 0.12, 0.26, [1.6, 6.24, 0], '#3c4043'); if (!o.alive) return; if (near) p.box(0.5, 0.04, 0.2, [1.6, 6.2, 0], o.color, { kind: 3, data: [6, o.flicker ? 3 : 0, o.x] }); });
  for (const o of lamps) if (o.alive) glows.add(0, [o.x + 1.6 * cos(o.turn), 6.15, o.z - 1.6 * sin(o.turn)], 2.6, o.color, { power: o.color === '#ff9a45' ? 1.1 : 0.55, blinks: o.flicker ? 3 : 0, phase: o.x });
  for (const o of fires) { glows.add(1, [o.x, o.y + o.half[1] * 0.9, o.z], o.half, up, { phase: o.x * 0.1 }); glows.add(0, [o.x, o.y + 1, o.z], o.half[0] * 3.4, '#ff6a1e', { power: 0.42 }); if (o.smoke) glows.add(2, [o.x, o.y + o.smoke, o.z], [o.smoke * 0.55, o.smoke], up, { phase: o.z * 0.1 }); }
  await rest();
  for (const [i, o] of trees.entries()) { p.within([o.x, 0, o.z], i, () => bareTree(p, '', { high: o.high, thick: 0.24, seed: 11 + i, far: true, tint: '#4a4038' })); await rest(); }
  // Tents of a field hospital, lit from inside, those who did not live to see a doctor beside them
  for (const o of tents) p.within([o.x, 0, o.z], 0, () => {
    const w = 3.2, d = 2.4;
    // Its walls glow from a lamp that stands in the middle
    for (const [ax, az, bx, bz] of [[-w, d, w, d], [w, d, w, -d], [w, -d, -w, -d], [-w, -d, -w, d]]) for (let i = 0; i < 4; i++) { const at = k => [ax + (bx - ax) * k, az + (bz - az) * k], [x0, z0] = at(i / 4), [x1, z1] = at((i + 1) / 4), k0 = 1 - abs(i / 4 - 0.5) * 1.7, k1 = 1 - abs((i + 1) / 4 - 0.5) * 1.7; p.quad([[x0, 0, z0], [x1, 0, z1], [x1, 1.9, z1], [x0, 1.9, z0]], o.on ? '#ffc98a' : '#77796f', o.on ? 3 : 0, o.on ? [[0.05 * k0], [0.05 * k1], [0.17 * k1], [0.17 * k0]] : []); }
    for (const s of [-1, 1]) p.quad(s > 0 ? [[-w - 0.2, 1.8, d + 0.2], [w + 0.2, 1.8, d + 0.2], [w + 0.2, 3.2, 0], [-w - 0.2, 3.2, 0]] : [[w + 0.2, 1.8, -d - 0.2], [-w - 0.2, 1.8, -d - 0.2], [-w - 0.2, 3.2, 0], [w + 0.2, 3.2, 0]], '#77786c');
    for (const [a, b] of [[1.3, 0.4], [0.4, 1.3]]) p.within([0, 2.53, 1.24], [-1.06, 0, 0], () => p.box(a, b, 0.03, [0, -b / 2, 0], '#a01a14'));
    for (let i = 0; i < 5; i++) p.box(0.5, 0.26, 1.8, [-w + 0.6 + i * 0.95, 0, d + 2.2], '#1c1f22', { data: [0.4], small: 0.7 });
  });
  // The lower house of the hospital with its red cross, the fence, blocks across the drive
  const [a, b, c2, d2] = WING, wx = (a + c2) / 2, wz = (b + d2) / 2, cross = (x, y, z, turn) => p.within([x, y, z], turn, () => { for (const [w, h] of [[2.4, 0.8], [0.8, 2.4]]) p.box(w, h, 0.18, [0, -h / 2, 0], '#ff2418', { kind: 3, data: [1.7, 3, 4] }); });
  p.box(c2 - a, 13, d2 - b, [wx, 0, wz], '#a19f92', { walls: [77, 3], top: '#4c4d50' });
  for (const s of [-1, 1]) { p.box(c2 - a + 0.4, 1, 0.35, [wx, 12.9, wz + s * (d2 - b) / 2], '#8b8a80'); p.box(0.35, 1, d2 - b + 0.4, [wx + s * (c2 - a) / 2, 12.9, wz], '#8b8a80'); }
  p.box(4, 2.6, 4, [wx, 13, wz + 6], '#8b8a80'); for (let i = 0; i < 4; i++) p.box(1.8, 1.2, 1.4, [wx - 4 + i * 2.6, 13, wz - 6], '#84898b', { data: [0.3] });
  cross(a - 0.12, 10.4, 26, -PI / 2); cross(wx, 10.4, b - 0.12, PI); glows.add(0, [a - 0.8, 10.4, 26], 5, '#ff2418', { power: 0.4 });
  for (const [x0, z0, x1, z1] of [[-48, -44.6, 48, -44.6], [48, -44.6, 48, 44.6], [-48, -44.6, -48, 33], [-48, 41, -48, 44.6], [-48, 44.6, -4, 44.6], [4, 44.6, 48, 44.6]]) {
    const long = hypot(x1 - x0, z1 - z0), turn = x0 === x1 ? PI / 2 : 0;
    p.within([(x0 + x1) / 2, 0, (z0 + z1) / 2], turn, () => { p.box(long, 0.5, 0.3, [0, 0, 0], '#6d6a62'); for (const y of [0.75, 1.9]) p.box(long, 0.05, 0.05, [0, y, 0], '#2b2e31'); for (let u = -long / 2; u < long / 2; u += 0.42) p.box(0.035, 1.6, 0.035, [u, 0.5, 0], '#2b2e31'); });
  }
  for (const [x, z, t] of [[-49.5, 35, 1.5], [-49.3, 37.2, 1.7], [-49.6, 39.2, 1.4], [-32, -24, 0.1], [-35, -24.4, -0.1], [-55, -47, 0], [-52.6, -46.6, 0.2]]) p.within([x, 0, z], t, () => p.box(1.9, 0.85, 0.6, [0, 0, 0], '#8d8b82', { small: 0.6 }));
  for (const [x, z] of [[25.5, -45.6], [-28, 37]]) p.put('', new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12), [x, 0.45, z], { tint: '#3d2a20' });
  for (const o of people) p.walker(o.x, o.z, o);
  await rest();
  return { shape: p.shape(), glows: glows.shape() };
})().catch(e => { ready = null; throw e; });

// The house itself under this floor: its walls down to the ground, the dark rooms behind the gates as bays of it, stairs under the windows they climb through
function ownWalls({ box: [x0, z0, x1, z1], gates, broken }, high) {
  const p = createPile(), wall = '#a19f92', t = T / 2, w = x1 - x0 + 2 * t, d = z1 - z0 + 2 * t, base = STOREY - high % STOREY + STOREY;
  p.box(w, high - 0.16, d, [(x0 + x1) / 2, 0, (z0 + z1) / 2], wall, { walls: [77, 3], base });
  for (const g of gates) p.within([g.at[0], 0, g.at[1]], g.turn, () => { const deep = DARK.deep + 0.36; p.box(DARK.wide + 0.68, high + HIGH + 4, deep, [0, 0, -t - deep / 2], wall, { walls: [78, 3], base }); });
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

export async function createOutside(scene, plan, m, rest, n = 1) {
  const { shape, glows } = await still(rest), high = heightOf(n);
  const put = (g, material, order) => { const o = new THREE.Mesh(g, material); o.position.y = -high; o.updateMatrix(); o.matrixAutoUpdate = false; o.raycast = () => {}; o.renderOrder = order; o.name = 'outside'; scene.add(o); return o; };
  const all = [put(shape, m.world, 0), put(ownWalls(plan, high), m.world, 0), put(glows, m.glows, 1)];
  // Where no window is seen nothing of it is drawn, whatever camera looks. From outside of the walls, as in the Maps view, all of it is
  const holes = plan.edges.flatMap(e => e.holes.filter(h => h.kind === 'window').map(h => { const a = h.w / 2 + 0.1, [x, z] = e.turn ? [e.z, h.at] : [h.at, e.z], dx = e.turn ? T : a, dz = e.turn ? a : T; return new THREE.Box3(new THREE.Vector3(x - dx, h.y0 - 0.1, z - dz), new THREE.Vector3(x + dx, h.y1 + 0.1, z + dz)); }));
  const sight = new THREE.Frustum(), both = new THREE.Matrix4(), [x0, z0, x1, z1] = plan.box;
  for (const o of all) o.onBeforeRender = (r, s, camera) => {
    lift.value = high;
    const e = camera.matrixWorld.elements, indoors = e[12] > x0 && e[12] < x1 && e[14] > z0 && e[14] < z1 && e[13] < HIGH;
    if (indoors) sight.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    o.geometry.setDrawRange(0, !indoors || holes.some(b => sight.intersectsBox(b)) ? Infinity : 0);
  };
  scene.add(sky({ low: AIR, high: [0.012, 0.024, 0.055], sun: [0.8, 0.9, 1], way: MOON, clouds: 0.62, cloud: [0.05, 0.066, 0.1], stars: 1.2, radius: 172 }));
  return { high, update(dt) { clock.value = (clock.value + dt) % 3600; } };
}
