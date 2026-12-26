// Cement of the skyscraper: floors, walls, columns and ceilings that were poured there, and what was left on them. Whatever is new on the map and of cement is made with these, then it looks like the rest
//   cast(kit, w, h, d, at, { tint, rnd })   a wall or a column: joints and holes of its formwork fit to its middle, its corners are chipped
//   worn(kit, rnd, w, high, z)              what is on one side of it that looks to +z: gravel at the foot, iron that shows through, cracks, stains
//   trodden(kit, rnd, [x0, z0, x1, z1], taken)   the same for a floor, as much of it as the floor is large
// Materials: 'slab' = floor, 'cast' = walls, 'soffit' = ceilings and beams, 'marks' = the picture from tools/cement-marks.py. slab and soffit go by the place in the world, so a larger floor needs nothing
import * as THREE from 'three';
import { photo } from '../../../duel/maps/surfaces/photo.js';
import { NOISE } from '../../../duel/maps/large/kit.js';
import { BOX, POSTS } from './plan.js';

const { PI, abs, max, min, floor, ceil, sin, cos } = Math, { ShaderChunk } = THREE;
const PANEL = [1.2, 1.25], BAY = (POSTS.x[1] - POSTS.x[0]) / 2;   // m: one board of the formwork; what is between two cuts in the floor, they go through the columns

// ---- Materials ----
const glsl = v => v.toFixed(4), vec = (...v) => `vec${v.length}( ${v.map(glsl).join(', ')} )`;
// Every panel shows another piece of the photograph, so it never repeats, and between them is a joint. What years and water do goes by the place in the world.
// size = m of a panel, from = where the first one begins, joint = half of its width, deep = how steep its edges are, holes = of the rods that held the formwork, floor = dust, damp and rain that blows in over the edges
function cured(material, metres, { size, from = [0, 0], joint, deep, holes = false, ground = false }) {
  for (const t of [material.map, material.normalMap, material.roughnessMap]) t.repeat.set(1 / metres[0], 1 / metres[1]);
  const moved = name => ShaderChunk[name].replace(/v(Map|NormalMap|RoughnessMap)Uv/g, '( v$1Uv + castMove )');
  const old = material.onBeforeCompile;
  material.onBeforeCompile = (s, renderer) => {
    old?.call(material, s, renderer);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}\nvec2 castMove, castTilt; float castWet;`).replace('#include <map_fragment>', `
vec2 castAt = vMapUv * ${vec(...metres)} - ${vec(...from)}, castSize = ${vec(...size)}, castCell = floor( castAt / castSize ), castIn = castAt - castCell * castSize;
vec2 castLuck = vec2( dice2( castCell + 3.1 ), dice2( castCell.yx + 17.7 ) );
castMove = floor( castLuck * 61.0 ) / 61.0;
${moved('map_fragment')}
{
  vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz;
  vec2 q = ${ground ? 'at.xz' : 'vec2( at.x + at.z, at.y + 0.17 * ( at.x - at.z ) )'}, wide = fwidth( castAt ) + 1e-5;
  float cloud = cloud2( q * 0.37 + 5.3 ), mid = cloud2( q * 1.7 ), fine = cloud2( q * 9.0 ), pixel = max( wide.x, wide.y );
  vec2 far = min( castIn, castSize - castIn ), way = sign( castIn - castSize * 0.5 );
  vec2 line = ( 1.0 - smoothstep( vec2( ${glsl(joint)} ), ${glsl(joint)} + wide, far ) ) * min( vec2( 1.0 ), ${glsl(joint * 2.5)} / wide + 0.12 );
  float near = 1.0 - smoothstep( 0.004, 0.02, pixel ), seam = max( line.x, line.y );
  castTilt = way * ( 1.0 - smoothstep( ${glsl(joint)}, ${glsl(joint * 3)}, far ) ) * near * ${glsl(deep)};
  diffuseColor.rgb *= 0.90 + 0.20 * castLuck.x;
${ground ? `
  // Dust lies where nobody walks, water where it was blown in and in what is lower
  float brink = 1.0 - smoothstep( 0.2, 4.5, min( min( at.x - ${glsl(BOX[0])}, ${glsl(BOX[2])} - at.x ), at.z - ${glsl(BOX[1])} ) );
  float low = cloud * 0.62 + mid * 0.28 + fine * 0.10 + 0.17 * brink, damp = smoothstep( 0.54, 0.66, low );
  castWet = smoothstep( 0.70, 0.76, low );
  float dust = smoothstep( 0.50, 0.75, cloud2( q * 0.61 + 41.0 ) * 0.6 + fine * 0.4 ) * ( 1.0 - damp );
  diffuseColor.rgb *= ( 0.92 + 0.16 * mid ) * mix( 1.0, 0.60, damp ) * mix( 1.0, 0.82, castWet );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.36, 0.34, 0.30 ) * vColor, dust * 0.38 );
  castWet = damp * 0.45 + castWet * 0.55;` : `
  // Damp that has not dried yet, and at the feet what splashed up from the floor
  float damp = smoothstep( 0.52, 0.70, cloud * 0.6 + mid * 0.3 + fine * 0.1 ), foot = ( 1.0 - smoothstep( 0.0, 0.42, at.y - 0.30 * fine * mid ) ) * step( 0.0, at.y );
  diffuseColor.rgb *= ( 0.93 + 0.14 * mid ) * mix( vec3( 1.0 ), vec3( 0.70, 0.70, 0.69 ), damp ) * mix( vec3( 1.0 ), vec3( 0.62, 0.57, 0.49 ), foot * 0.8 );
  castWet = damp * 0.25;
  // Water of the cement ran out along some of the joints: pale beside them
  float leak = step( 0.55, castLuck.y ) * ( 1.0 - smoothstep( 0.0, 0.03 + 0.05 * fine, min( far.x, far.y ) ) );
  diffuseColor.rgb *= 1.0 + 0.30 * leak * mid;`}
${holes ? `
  // Four holes in each board, some of them were filled
  vec2 side = step( castSize * 0.5, castIn ), h = abs( castIn - castSize * 0.5 ) - vec2( 0.3, 0.325 ), own = ( castCell * 2.0 + side ) * 1.37;
  h *= side * 2.0 - 1.0;
  float r = length( h ), luck = dice2( own + 9.4 ), full = step( luck, 0.38 ), hole = 1.0 - smoothstep( 0.0135, 0.0135 + pixel, r );
  float run = ( 1.0 - full ) * step( 0.78, luck ) * step( h.y, 0.0 ) * ( 1.0 - smoothstep( 0.03, 0.08 + 2.2 * ( luck - 0.78 ), - h.y ) ) * ( 1.0 - smoothstep( 0.004, 0.017, abs( h.x + 0.012 * ( fine - 0.5 ) ) ) );
  diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.50, 0.36, 0.25 ), run * 0.75 );
  diffuseColor.rgb *= 1.0 + 0.16 * ( 1.0 - smoothstep( 0.024, 0.036, r ) );
  diffuseColor.rgb *= mix( 1.0, mix( 0.07, 1.12, full ), hole * min( 1.0, 0.03 / pixel ) );
  castTilt += h / max( r, 1e-4 ) * smoothstep( 0.010, 0.017, r ) * ( 1.0 - smoothstep( 0.022, 0.028, r ) ) * near * mix( -0.9, 0.5, full );` : ''}
  diffuseColor.rgb *= 1.0 - ${ground ? '0.70' : '( 0.42 + 0.40 * mid )'} * seam;
}`).replace('#include <roughnessmap_fragment>', `${moved('roughnessmap_fragment')}\nroughnessFactor = mix( clamp( roughnessFactor, 0.3, 0.95 ), 0.09, castWet );`)
      .replace('#include <normal_fragment_maps>', `vec3 castPlain = normal;\n${moved('normal_fragment_maps')}\nnormal = normalize( mix( normal, castPlain, castWet * 0.9 ) + tbn * vec3( castTilt, 0.0 ) );`);
  };
  material.customProgramCacheKey = () => ['cured', size, from, joint, deep, holes, ground, metres].join();
  return material;
}
export function cementMaterials() {
  const cement = (name, tone, o) => photo(name, { vertexColors: true, tone, ...o });
  const marks = photo('cement', { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.88 });
  marks.alphaMap = marks.roughnessMap; marks.roughnessMap = null;   // the third part of that picture is how much of a mark there is
  return {
    slab: cured(cement('screed', [0.47, 0.46, 0.435], { roughness: 1.35 }), [4, 2], { size: [BAY, BAY], from: [POSTS.x[0], POSTS.z[1]], joint: 0.0035, deep: 0.5, ground: true }),
    cast: cured(cement('cast', [0.67, 0.66, 0.63], { roughness: 2.1, relief: 0.6 }), [3.4, 2], { size: PANEL, joint: 0.004, deep: 0.7, holes: true }),
    soffit: cured(cement('cast', [0.67, 0.66, 0.63], { roughness: 2.1, relief: 0.6 }), [3.4, 2], { size: [2.5, 1.25], joint: 0.003, deep: 0.5 }),
    marks
  };
}

// ---- Shapes ----
// `at` = the middle of its bottom. free = which corners stand in the open and are chipped: [++, +-, --, -+] by the sides of x and z. from = [x, z] of its middle where joints are counted from, so parts of one wall fit together. hit = 'concrete': bullets meet it as it is drawn, see put() of the kit
export function cast(kit, w, h, d, [x, y, z], { tint, rnd = kit.rnd, free = [1, 1, 1, 1], from = null, foot = false, hit = null } = {}) {
  const pos = [], nor = [], uv = [], col = [], move = from ? [0.6 + 60, 0.6 + 60] : [0.6 + PANEL[0] * floor(rnd.of(20, 70)), 0.6 + PANEL[0] * floor(rnd.of(20, 70))], [ox, oz] = from ?? [0, 0], up = from ? y : PANEL[1] * floor(rnd.of(0, 40)) + y;
  const chips = [], levels = new Set([0, h]);
  free.forEach((open, i) => { if (open) for (let u = rnd.of(0.1, 1.6); u < h - 0.2; u += rnd.of(0.5, 2.2)) { const long = rnd.of(0.04, 0.16), deep = rnd.of(0.012, 0.045); if (u - long < 0.01 || u + long > h - 0.01) continue; const cut = [-1, -0.72, -0.3, 0.1, 0.55, 1].map((t, k) => { levels.add(u + t * long); return k % 5 ? deep * rnd.of(0.55, 1) : 0; }); chips.push({ i, u, long, cut, lean: rnd.of(0.6, 1.5) }); } });
  const T = [-1, -0.72, -0.3, 0.1, 0.55, 1], ys = [...levels].sort((a, b) => a - b), base = 0.007, S = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const cutAt = (i, v) => { if (!free[i]) return [0, 0]; for (const c of chips) if (c.i === i) { const t = (v - c.u) / c.long; if (t > -1 && t < 1) { const k = T.findIndex(q => q >= t), a = (t - T[k - 1]) / (T[k] - T[k - 1]), deep = base + c.cut[k - 1] + (c.cut[k] - c.cut[k - 1]) * a; return [deep * c.lean, deep / c.lean]; } } return [base, base]; };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  const tri = (a, b, c, out, light) => {
    N.crossVectors(A.fromArray(b).sub(B.fromArray(a)), new THREE.Vector3(...c).sub(B)).normalize();
    if (N.dot(out) < 0) { [b, c] = [c, b]; N.negate(); }
    const side = abs(N.x) > abs(N.z);
    for (const p of [a, b, c]) { pos.push(...p); nor.push(N.x, N.y, N.z); col.push(light, light, light * 0.97); if (N.y > 0.9) uv.push(p[0] + ox + move[0], p[2] + oz + 0.3); else uv.push(side ? p[2] + oz + move[1] : p[0] + ox + move[0], p[1] + up); }
  };
  const quad = (a, b, c, d, out, light = 1) => { tri(a, b, c, out, light); tri(a, c, d, out, light); }, O = new THREE.Vector3();
  for (let k = 0; k + 1 < ys.length; k++) {
    const at = [ys[k], ys[k + 1]].map(v => S.map(([sx, sz], i) => { const [a, b] = cutAt(i, v); return { onZ: [sx * (w / 2 - a), v, sz * d / 2], onX: [sx * w / 2, v, sz * (d / 2 - b)], deep: a + b }; })), [p, q] = at;
    if (ys[k + 1] - ys[k] < 1e-4) continue;
    quad(p[0].onX, p[1].onX, q[1].onX, q[0].onX, O.set(1, 0, 0)); quad(p[2].onX, p[3].onX, q[3].onX, q[2].onX, O.set(-1, 0, 0));
    quad(p[1].onZ, p[2].onZ, q[2].onZ, q[1].onZ, O.set(0, 0, -1)); quad(p[3].onZ, p[0].onZ, q[0].onZ, q[3].onZ, O.set(0, 0, 1));
    S.forEach(([sx, sz], i) => { if (free[i]) quad(p[i].onZ, p[i].onX, q[i].onX, q[i].onZ, O.set(sx, 0, sz), p[i].deep + q[i].deep > 4.5 * base ? 1.3 : 1.05); });
  }
  quad([w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], [-w / 2, h, d / 2], O.set(0, 1, 0));
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  kit.put('cast', g, [x, y, z], { tint, uv: 'own', hit });
  if (foot) kit.box('soffit', w + 0.05, 0.035, d + 0.05, [x, y, z], { tint, edge: 0.016 });   // what ran out under the formwork
}

// ---- What is left on it ----
export const MARKS = ['iron', 'iron2', 'iron3', 'iron4', 'gravel', 'gravel2', 'gravel3', 'gravel4', 'crack', 'crack2', 'patch', 'splash', 'rust', 'lime', 'level', 'tyre'];
const LEVEL = 300 / 512 - 0.5;   // where the line of the mark `level` is under its middle
// One mark, w x h m, flat: it looks to +z
export function marked(name, w, h = w) { const g = new THREE.PlaneGeometry(w, h), { uv } = g.attributes, i = MARKS.indexOf(name); for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i % 4) / 4, (uv.getY(k) + 3 - floor(i / 4)) / 4); return g; }
const many = (rnd, n) => floor(n + rnd());   // 0.4 = every other time or less
// keep = [[x0, y0, x1, y1]] where nothing may be, such as a door
export function worn(kit, rnd, w, high, z, { keep = [], tint = '#d8d5cc', wet = 1 } = {}) {
  const full = [...keep];   // two marks never lie over each other, only water runs over them
  const lay = (name, s, y0, y1, { h = s, over = false, roll = 0, color = tint } = {}) => {
    for (let i = 0; i < 5; i++) {
      const room = w / 2 - s / 2 - 0.02, x = room > 0 ? rnd.of(-room, room) : 0, y = rnd.of(y0, max(y0, y1));
      if (s > w || y + h / 2 > high || (over ? keep : full).some(([a, b, c, d]) => x + s * 0.45 > a && x - s * 0.45 < c && y + h * 0.45 > b && y - h * 0.45 < d)) continue;
      if (!over) full.push([x - s * 0.45, y - h * 0.45, x + s * 0.45, y + h * 0.45]);
      return kit.put('marks', marked(name, s, h), [x, y, z + 0.002], { uv: 'own', tint: color, turn: [0, 0, roll] });
    }
  };
  for (let i = many(rnd, w * 0.3 * wet); i--;) { const h = rnd.of(1.1, 2.2); lay('lime', rnd.of(0.6, 1.3), high - h / 2, high - h / 2, { h, over: true, color: '#a5a39b' }); }
  for (let i = many(rnd, w * 0.16 * wet); i--;) { const h = rnd.of(0.8, 1.7); lay('rust', rnd.of(0.4, 0.9), high - h / 2, high - h / 2, { h, over: true, color: '#ffffff' }); }
  for (let i = many(rnd, w * 0.14); i--;) lay('patch', rnd.of(0.45, 0.9), 0.5, 2.4, { roll: rnd.of(-0.08, 0.08) });
  for (let i = many(rnd, w * 0.28); i--;) lay(rnd() < 0.5 ? 'crack' : 'crack2', rnd.of(0.6, 1.2), 0.5, high - 0.8, { roll: rnd() * 6 });
  for (let i = many(rnd, w * 0.24); i--;) lay('gravel' + rnd.pick(['', 2, 3, 4]), rnd.of(0.35, 0.8), 0.06, 0.3, { color: '#c4c1b8' });
  for (let i = many(rnd, w * 0.12); i--;) lay('gravel' + rnd.pick([2, 3, 4]), rnd.of(0.2, 0.42), 0.8, high - 0.5, { roll: rnd() * 6, color: '#c4c1b8' });
  for (let i = many(rnd, w * 0.13); i--;) lay('iron' + rnd.pick(['', 2, 3, 4]), rnd.of(0.5, 0.95), 0.6, 2.7, { roll: floor(rnd() * 4) * PI / 2 });
  for (let i = many(rnd, w * 0.05); i--;) { const s = rnd.of(0.36, 0.46); lay('level', s, 1 + LEVEL * s, 1 + LEVEL * s, { color: '#ffffff' }); }
}
// taken(x, z, r) = nothing is to lie there. under = it is a ceiling y m high instead
export function trodden(kit, rnd, [x0, z0, x1, z1], taken = () => false, { under = 0, tint = '#a9a69d' } = {}) {
  const area = (x1 - x0) * (z1 - z0), flat = (name, x, z, w, h, turn, color = tint) => kit.put('marks', marked(name, w, h).rotateX(under ? PI / 2 : -PI / 2), [x, under ? under - 0.002 : 0.0035, z], { uv: 'own', tint: color, turn });
  const lay = (name, share, a, b, color) => { for (let i = many(rnd, area * share); i--;) { const s = rnd.of(a, b), x = rnd.of(x0 + s / 2, x1 - s / 2), z = rnd.of(z0 + s / 2, z1 - s / 2); if (!taken(x, z, s / 2)) flat(typeof name === 'string' ? name : rnd.pick(name), x, z, s, s, rnd() * 6, color); } };
  if (under) { lay(['crack', 'crack2'], 0.03, 1, 2.2); lay(['iron', 'iron2', 'iron3', 'iron4'], 0.016, 0.6, 1.3); lay(['gravel2', 'gravel3', 'gravel4'], 0.02, 0.4, 0.9); return; }
  // Two wheels side by side came with something heavy
  for (let i = many(rnd, area / 330); i--;) {
    let x = rnd.of(x0 + 3, x1 - 3), z = rnd.of(z0 + 3, z1 - 3), a = rnd() * 6.28; const bend = rnd.of(-0.07, 0.07);
    for (let k = ceil(rnd.of(6, 13)); k--; a += bend, x += sin(a) * 0.86, z += cos(a) * 0.86) for (const s of [-0.48, 0.48]) { const u = x + s * cos(a), v = z - s * sin(a); if (min(u - x0, x1 - u, v - z0, z1 - v) > 0.6 && !taken(u, v, 0.5)) flat('tyre', u, v, 0.4, 1, a, '#ffffff'); }
  }
  lay('patch', 0.016, 0.8, 1.7, '#8f8c84'); lay(['crack', 'crack2'], 0.05, 1, 2.4); lay(['gravel', 'gravel2', 'gravel3', 'gravel4'], 0.022, 0.4, 1, '#8d8a82'); lay('splash', 0.045, 0.4, 1.3, '#b5b2a8');
}
