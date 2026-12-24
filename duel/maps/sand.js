// The sand map of the duel: a market yard of a desert town, 26 x 22 m, in the low sun. Half of the yard is the other half turned around, so nobody starts in a better place.
// Two houses to walk through, two broken walls with an arch, a well under a sail in the middle, stalls, carts and sandbags. Behind the walls there are only things to look at
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, pace, makeSurface, random, rough, tiled, turned } from 'engine';

const HALF = [13, 11];   // of the yard, x and z
const SUN = new THREE.Vector3(0.56, 0.7, 0.4).normalize(), HAZE = [0.86, 0.72, 0.54], THICK = 0.34;
const HOUSE = { x: [-9.2, -4.4], z: [-6.8, -2.4], high: 2.9 };
const { PI, sin, cos, abs, min, max, hypot } = Math;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = v => max(0, min(1, v)), step = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---- Materials ----
// Everything outside is worn: large spots of colour so that the picture does not repeat, sand blown on the ground of walls and on what looks up, and less light from the sky inside the houses
const WORN = `
varying vec3 vPlace;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0)), f.x), f.y); }
float indoors(vec3 p) {
  vec2 a = vec2(${((HOUSE.x[0] + HOUSE.x[1]) / 2).toFixed(2)}, ${((HOUSE.z[0] + HOUSE.z[1]) / 2).toFixed(2)}), h = vec2(${((HOUSE.x[1] - HOUSE.x[0]) / 2).toFixed(2)}, ${((HOUSE.z[1] - HOUSE.z[0]) / 2).toFixed(2)});
  vec2 e = abs(p.xz - a) - h, f = abs(p.xz + a) - h;
  float out_ = min(max(e.x, e.y), max(f.x, f.y));
  return (1.0 - smoothstep(-0.12, 0.0, out_)) * (1.0 - smoothstep(${(HOUSE.high - 0.02).toFixed(2)}, ${(HOUSE.high + 0.08).toFixed(2)}, p.y));
}`;
function worn(material, { sand = 0, spots = 0.22 } = {}) {
  material.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vPlace;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WORN)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 at = vPlace.xz + vPlace.y * vec2(0.37, 0.81);
  float n = cloud(at * 0.43) * 0.6 + cloud(at * 1.7) * 0.4;
  diffuseColor.rgb *= 1.0 + (n - 0.5) * ${(2 * spots).toFixed(3)};
  float up = inverseTransformDirection(normalize(vNormal), viewMatrix).y;
  float dust = max(smoothstep(0.75, 0.0, vPlace.y + (n - 0.5) * 0.7), smoothstep(0.6, 0.95, up) * 0.8) * ${sand.toFixed(2)};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.375, 0.23) * (0.85 + 0.3 * n), dust);
}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float k = 1.0 - 0.72 * indoors(vPlace); reflectedLight.indirectDiffuse *= k; reflectedLight.indirectSpecular *= k; }');
  };
  material.customProgramCacheKey = () => `worn ${sand} ${spots}`;
  return material;
}

function createMaterials() {
  const cloud = rough('sand-cloud', 3, 3, 5), grit = rough('sand-grit', 64, 64, 3), bend = rough('sand-bend', 3, 3, 3), patch = rough('sand-patch', 2, 2, 3), fine = tiled('sand-fine', 256), hair = tiled('sand-hair', 5, 210), pore = tiled('sand-pore', 90), cracks = rough('sand-crack', 7, 7, 4), slits = tiled('sand-slit', 3, 60);
  const surface = (o, wear) => worn(makeSurface(o), wear), plain = (color, more, wear) => worn(new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...more }), wear);
  const m = {};
  // Ripples made by the wind, trodden flat in places, and small stones
  m.sand = surface({ metres: 3, size: 1024, sharp: 16, paint(p, x, y) {
    const b = bend(x, y), k = step(0.4, 0.62, patch(y, x)), wave = sin((y * 26 + b * 9 + x * 3) * 2 * PI) * 0.5 + 0.5, g = grit(x, y), f = fine(x, y), stone = step(0.955, 0.985, pore(x, y));
    p.color = mix(mix([0.69, 0.575, 0.43], [0.81, 0.7, 0.545], wave * k * 0.55 + g * 0.45), [0.52, 0.42, 0.32], stone * 0.6);
    p.height = wave ** 1.6 * k * 0.0065 + g * 0.0035 + f * 0.0007 + cloud(x, y) * 0.012 + stone * 0.004;
    p.rough = 0.93 + f * 0.07;
  } }, { spots: 0.2 });
  // Clay and straw over bricks that are seen where it has fallen off
  const bricks = (x, y) => { const row = Math.floor(y * 46), u = (x * 16 + (row % 2) * 0.5) % 1, v = y * 46 % 1; return min(step(0, 0.07, u) * step(1, 0.93, u), step(0, 0.16, v) * step(1, 0.84, v)); };
  m.clay = surface({ metres: 4.4, size: 1024, paint(p, x, y) {
    const c = cloud(x, y), g = grit(x, y), off = step(0.705, 0.72, patch(y, x) * 0.8 + c * 0.2 + g * 0.05), b = off ? bricks(x, y) : 0, crack = (1 - step(0.001, 0.007, abs(cracks(x, y) - 0.5))) * step(0.52, 0.62, bend(x, y)), straw = step(0.86, 0.95, hair(x, y)) * step(0.5, 0.7, g);
    p.color = mix(mix(mix([0.72, 0.62, 0.5], [0.85, 0.76, 0.64], c * 0.7 + g * 0.3), [0.55, 0.42, 0.29], crack * 0.35), mix([0.5, 0.38, 0.27], [0.69, 0.48, 0.33], b * (0.7 + g * 0.3)), off);
    p.color = p.color.map(v => v + straw * 0.05);
    p.height = c * 0.022 + g * 0.0035 + straw * 0.001 - crack * 0.002 - off * (0.016 - b * 0.008);
    p.rough = 0.88 + g * 0.1;
  } }, { sand: 0.75 });
  for (const [name, color] of [['ochre', '#f0dabb'], ['white', '#fffaf2'], ['rose', '#efcfb8']]) { const one = m[name] = m.clay.clone(); one.color.set(color); if (name === 'white') one.color.multiplyScalar(1.22); worn(one, { sand: 0.75 }); }
  m.stone = surface({ metres: 1.6, size: 512, paint(p, x, y) {
    const c = cloud(x, y), g = grit(x, y), bed = sin((y * 11 + bend(x, y) * 3) * 2 * PI) * 0.5 + 0.5;
    p.color = mix([0.66, 0.54, 0.39], [0.82, 0.71, 0.54], c * 0.5 + bed * 0.2 + g * 0.3);
    p.height = c * 0.01 + bed * 0.0015 + g * 0.003;
    p.rough = 0.85 + g * 0.1;
  } }, { sand: 0.4 });
  // Boards bleached by the sun. The grain goes along u
  m.wood = surface({ metres: 1.2, size: 512, paint(p, x, y) {
    const h = hair(x, y), ring = sin((y * 15 + bend(x, y) * 6) * 2 * PI) * 0.5 + 0.5, gap = step(0.86, 0.97, slits(x, y));
    p.color = mix(mix([0.4, 0.29, 0.2], [0.6, 0.47, 0.34], h * 0.6 + ring * 0.4), [0.2, 0.14, 0.1], gap * 0.8);
    p.height = h * 0.0009 + ring * 0.0004 - gap * 0.002;
    p.rough = 0.75 + h * 0.2;
  } }, { sand: 0.25, spots: 0.3 });
  m.door = worn(Object.assign(m.wood.clone(), { color: new THREE.Color('#7fc0c4').multiplyScalar(1.9) }), { sand: 0.3, spots: 0.3 });   // painted long ago
  m.jar = surface({ metres: 0.8, size: 512, paint(p, x, y) {
    const c = cloud(x, y), g = grit(x, y), line = sin(y * 40 * 2 * PI) * 0.5 + 0.5;
    p.color = mix([0.52, 0.31, 0.21], [0.71, 0.48, 0.34], c * 0.7 + g * 0.3);
    p.height = line * 0.0006 + g * 0.0006 + c * 0.002;
    p.rough = 0.7 + g * 0.2;
  } }, { sand: 0.45 });
  m.sack = surface({ metres: 0.3, size: 256, paint(p, x, y) {
    const a = sin(x * 40 * 2 * PI), b = sin(y * 40 * 2 * PI), w = (Math.floor(x * 40) + Math.floor(y * 40)) % 2 ? abs(a) : abs(b), g = grit(x, y);
    p.color = mix([0.45, 0.36, 0.24], [0.68, 0.57, 0.4], w * 0.7 + g * 0.3);
    p.height = w * 0.0012; p.rough = 0.95;
  } }, { sand: 0.35, spots: 0.35 });
  // Cloth lets a part of the light through, so its lower side is not black
  const cloth = (stripe, k = 0.3) => {
    const one = surface({ metres: 1.2, size: 256, side: THREE.DoubleSide, paint(p, x, y) {
      const w = (abs(sin(x * 90 * PI)) + abs(sin(y * 90 * PI))) / 2;
      p.color = stripe(x).map(v => v * (0.86 + 0.14 * w) * (0.92 + 0.16 * cloud(x, y)));
      p.height = w * 0.0006; p.rough = 0.92;
    } }, { spots: 0.14 });
    one.emissive.set('#ffffff'); one.emissiveMap = one.map; one.emissiveIntensity = k;
    return one;
  };
  m.red = cloth(x => x * 4 % 1 < 0.5 ? [0.66, 0.17, 0.12] : [0.88, 0.8, 0.66]);
  m.blue = cloth(x => x * 4 % 1 < 0.5 ? [0.15, 0.29, 0.42] : [0.88, 0.8, 0.66]);
  m.sail = cloth(x => x % 1 < 0.08 ? [0.7, 0.56, 0.38] : [0.88, 0.77, 0.6], 0.42);
  m.carpet = worn(new THREE.MeshStandardMaterial({ map: carpet(), roughness: 0.95 }), { spots: 0.12 });
  m.iron = plain('#2d2926', { metalness: 0.7, roughness: 0.6 }, { sand: 0.2 });
  m.rope = plain('#8d7350', { roughness: 0.95 });
  m.dark = plain('#15100c', { roughness: 1 }, { spots: 0 });
  m.water = new THREE.MeshStandardMaterial({ color: '#0d2a2a', roughness: 0.06, metalness: 0.1 });
  m.trunk = surface({ metres: 0.6, size: 256, paint(p, x, y) {
    const k = y * 6 % 1, g = grit(x, y), h = hair(y, x);
    p.color = mix([0.3, 0.22, 0.15], [0.56, 0.44, 0.32], k * 0.6 + g * 0.2 + h * 0.2);
    p.height = k * 0.016 + h * 0.003; p.rough = 0.95;
  } });
  m.leaf = plain('#6c7f3a', { side: THREE.DoubleSide, roughness: 0.6, emissive: '#5b7020', emissiveIntensity: 0.12 }, { spots: 0.4 });
  m.dry = plain('#9c8350', { side: THREE.DoubleSide, roughness: 0.9 }, { spots: 0.4 });
  m.fruit = plain('#d9772a', { roughness: 0.55 }, { spots: 0.3 });
  m.spice = plain('#b8431c', { roughness: 1 }, { spots: 0.1 });
  m.gold = plain('#d9a32b', { roughness: 1 }, { spots: 0.1 });
  for (const name in m) { m[name].name = name; m[name].shadowSide = THREE.DoubleSide; }   // both sides cast, otherwise light gets in under the walls
  return m;
}
// What bullets and cases know each of them as. Those that are not here are only looked at
const SURFACE = { sand: 'sand', clay: 'clay', ochre: 'clay', white: 'clay', rose: 'clay', stone: 'clay', jar: 'clay', wood: 'wood', door: 'wood', trunk: 'wood', iron: 'metal', sack: 'sand', red: 'cloth', blue: 'cloth', sail: 'cloth', carpet: 'cloth', fruit: 'wood', spice: 'sand', gold: 'sand', dark: 'clay', water: 'clay' };

function carpet() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 512, H = c.height = 768, dice = random('sand', 'carpet');
  const fill = (color, d) => { g.fillStyle = color; g.fillRect(d, d, W - 2 * d, H - 2 * d); }, rhomb = (x, y, w, h, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.fill(); };
  fill('#d8c39a', 0); fill('#6d1a18', 14); fill('#1f2f4a', 62); fill('#d2b583', 70); fill('#84231c', 78);
  for (let i = 0; i < 12; i++) for (const y of [38, H - 38]) rhomb(50 + i * 37.5, y, 13, 15, i % 2 ? '#d2b583' : '#c0762c');
  for (let i = 0; i < 18; i++) for (const x of [38, W - 38]) rhomb(x, 60 + i * 38, 13, 15, i % 2 ? '#d2b583' : '#c0762c');
  for (const y of [210, 384, 558]) [[130, 105, '#1f2f4a'], [108, 86, '#d2b583'], [92, 72, '#84231c'], [58, 46, '#c0762c'], [30, 24, '#1f2f4a']].forEach(([w, h, color]) => rhomb(W / 2, y, w, h, color));
  for (const y of [122, 297, 471, 646]) for (const x of [118, W - 118]) { rhomb(x, y, 30, 34, '#d2b583'); rhomb(x, y, 20, 23, '#1f2f4a'); }
  for (let i = 0; i < 5200; i++) { g.globalAlpha = 0.05 + dice() * 0.1; g.fillStyle = dice() < 0.5 ? '#000' : '#e6cfa4'; g.fillRect(dice() * W, dice() * H, 1 + dice() * 9, 1); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---- Building ----
// Everything of one material in one quarter of the map becomes one mesh. `base` turns whole parts of the map around, `far` = nobody gets there: no shadow, no bullets
function createBuilder(m) {
  const groups = new Map(), solids = [], p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const builder = {
    solids, base: new THREE.Matrix4(), far: false,
    solid(x0, y0, z0, x1, y1, z1, surface = 'clay') { const s = new THREE.Box3(new THREE.Vector3(min(x0, x1), y0, min(z0, z1)), new THREE.Vector3(max(x0, x1), y1, max(z0, z1))).applyMatrix4(builder.base); s.surface = surface; solids.push(s); },
    // at = place, turn = [x, y, z] or only y. uv: 'metres' by the direction of each triangle, 'grain' along the longest side, 'own' as it is
    put(geo, name, at = [0, 0, 0], turn = 0, { uv = /wood|door/.test(name) ? 'grain' : 'metres', solid = false } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(), place = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(Array.isArray(turn) ? turn : [0, turn, 0]), 'YXZ')), new THREE.Vector3(1, 1, 1)).premultiply(builder.base);
      for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k);
      g.clearGroups();
      if (uv === 'grain') map(g, true);
      g.applyMatrix4(place);
      if (uv === 'metres') map(g, false);
      g.computeBoundingBox();
      if (solid) { const s = g.boundingBox.clone(); s.surface = SURFACE[name]; solids.push(s); }
      g.boundingBox.getCenter(p);
      const key = [name, builder.far ? 'far' : p.x < 0 ? 0 : 1, builder.far ? '' : p.z < 0 ? 0 : 1].join();
      if (!groups.has(key)) groups.set(key, { name, far: builder.far, list: [] });
      groups.get(key).list.push(g);
    },
    // Does the same with everything turned around the middle
    twice(fn) { const old = builder.base; fn(1); builder.base = new THREE.Matrix4().makeRotationY(PI).multiply(old); fn(-1); builder.base = old; },
    turned(angle, fn) { const old = builder.base; builder.base = new THREE.Matrix4().makeRotationY(angle).multiply(old); fn(); builder.base = old; },
    async finish(scene) {
      const things = [], rest = pace();
      for (const { name, far, list } of groups.values()) {
        await rest();
        const o = new THREE.Mesh(mergeGeometries(list), m[name]);
        o.castShadow = !far && name !== 'dark'; o.receiveShadow = true; o.userData.surface = far ? null : SURFACE[name];
        o.matrixAutoUpdate = false;
        scene.add(o);
        things.push(o);
      }
      return things;
    }
  };
  function map(g, grain) {
    const pos = g.attributes.position, uv = g.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    g.setAttribute('uv', uv);
    let long = 0, shift = 0;
    if (grain) { g.computeBoundingBox(); const s = g.boundingBox.getSize(p).toArray(); long = s.indexOf(max(...s)); shift = (pos.count * 0.37 + s[0] * 7.3 + groups.size * 0.19) % 1 + dice(); }
    for (let i = 0; i < pos.count; i += 3) {
      p.fromBufferAttribute(pos, i); a.fromBufferAttribute(pos, i + 1).sub(p); b.fromBufferAttribute(pos, i + 2).sub(p);
      const [nx, ny, nz] = n.crossVectors(a, b).toArray().map(abs), side = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2;
      let u = side === 0 ? 2 : 0, v = side === 1 ? 2 : 1;
      if (grain && v === long) [u, v] = [v, u];
      for (let k = i; k < i + 3; k++) uv.setXY(k, pos.getComponent(k, u) + shift, pos.getComponent(k, v) + shift * 1.7);
    }
  }
  const dice = random('sand', 'grain');
  return builder;
}
const upright = (profile, seg = 28, bevel = 0.004) => turned(profile, { seg, bevel }).rotateX(-PI / 2);   // turned around the vertical axis

// A wall with doors, windows and arches in it, along x from x0 to x1, its middle at z. holes = [{ at, w, y0, y1, arch }], top = [[x, y], ...] of a broken one
function wall(q, mat, { x0, x1, z = 0, high, thick = THICK, holes = [], top = null, solid = true }) {
  const s = new THREE.Shape(), low = -0.1, doors = holes.filter(h => !h.y0).sort((a, b) => a.at - b.at);
  const over = (path, h, back) => {   // the upper side of a hole, from the left to the right
    const l = h.at - h.w / 2, r = h.at + h.w / 2, rise = h.arch ? h.w / 2 : 0, list = [];
    if (rise) for (let i = 0; i <= 18; i++) list.push([h.at - cos(i / 18 * PI) * h.w / 2, h.y1 - rise + sin(i / 18 * PI) * rise]); else list.push([l, h.y1], [r, h.y1]);
    for (const [x, y] of back ? list.reverse() : list) path.lineTo(x, y);
  };
  s.moveTo(x0, low);
  for (const h of doors) { s.lineTo(h.at - h.w / 2, low); over(s, h); s.lineTo(h.at + h.w / 2, low); }
  s.lineTo(x1, low);
  for (const [x, y] of [...(top ?? [[x0, high], [x1, high]])].reverse()) s.lineTo(x, y);
  s.closePath();
  for (const h of holes) if (h.y0) { const hole = new THREE.Path(); hole.moveTo(h.at - h.w / 2, h.y0); over(hole, h); hole.lineTo(h.at + h.w / 2, h.y0); hole.closePath(); s.holes.push(hole); }
  const e = 0.025;
  q.put(new THREE.ExtrudeGeometry(s, { depth: thick - 2 * e, bevelEnabled: true, bevelSize: e, bevelOffset: -e, bevelThickness: e, bevelSegments: 2, curveSegments: 1 }), mat, [0, 0, z - thick / 2 + e]);
  if (!solid) return;
  const at = x => { if (!top) return high; for (let i = 1; i < top.length; i++) if (x <= top[i][0]) return top[i - 1][1] + (top[i][1] - top[i - 1][1]) * (x - top[i - 1][0]) / (top[i][0] - top[i - 1][0] || 1); return top.at(-1)[1]; };
  const piece = (a, b, y0 = 0) => { const parts = top ? Math.ceil((b - a) / 0.6) : 1; for (let i = 0; i < parts; i++) { const u = a + (b - a) * i / parts, v = a + (b - a) * (i + 1) / parts, y = at((u + v) / 2); if (y > y0) q.solid(u, y0, z - thick / 2, v, y, z + thick / 2); } };
  let x = x0;
  for (const h of [...holes].sort((a, b) => a.at - b.at)) {
    piece(x, h.at - h.w / 2);
    if (h.y0) q.solid(h.at - h.w / 2, 0, z - thick / 2, h.at + h.w / 2, h.y0, z + thick / 2);
    piece(h.at - h.w / 2, h.at + h.w / 2, h.y1);
    x = h.at + h.w / 2;
  }
  piece(x, x1);
}
// The same along z
const wallZ = (q, mat, o) => { const old = q.base; q.base = old.clone().multiply(new THREE.Matrix4().makeRotationY(-PI / 2)); wall(q, mat, { ...o, x0: o.z0, x1: o.z1, z: -o.x }); q.base = old; };   // local x is z, local z is -x

// Cloth between four corners [x, y, z], hanging down by sag in the middle and waving at the edges
function sheet(a, b, c, d, sag, { nu = 20, nv = 14, waves = 0 } = {}) {
  const pos = [], uv = [], index = [], wide = hypot(...a.map((v, i) => v - b[i])), long = hypot(...a.map((v, i) => v - d[i]));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = [0, 1, 2].map(k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v);
    p[1] -= sag * (4 * u * (1 - u) * 0.5 + 4 * v * (1 - v) * 0.5) + waves * sin(u * wide * 5.2 + v) * v;
    pos.push(...p); uv.push(u * wide, v * long);
    if (i < nu && j < nv) { const k = j * (nu + 1) + i; index.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const line = (a, b, sag = 0, r = 0.01) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(k => new THREE.Vector3(...a.map((v, i) => v + (b[i] - v) * k - (i === 1 ? sag * 4 * k * (1 - k) : 0))))), 10, r, 5);

// ---- Things ----
function palm(q, x, z, high, dice, { solid = false } = {}) {
  const lean = dice() * 2 * PI, far = high * (0.06 + dice() * 0.12), way = [cos(lean) * far, sin(lean) * far], up = [0, 0.3, 0.65, 1].map(k => new THREE.Vector3(way[0] * k * k, high * k - 0.1, way[1] * k * k));
  const trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(up), 18, 0.15, 10), pos = trunk.attributes.position, uv = trunk.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.95, uv.getX(i) * high);
  for (let i = 0; i < pos.count; i++) { const k = 1.35 - 0.6 * pos.getY(i) / high, c = way.map(v => v * (pos.getY(i) / high) ** 2); pos.setX(i, c[0] + (pos.getX(i) - c[0]) * k); pos.setZ(i, c[1] + (pos.getZ(i) - c[1]) * k); }
  q.put(trunk, 'trunk', [x, 0, z], 0, { uv: 'own' });
  if (solid) q.solid(x - 0.2, 0, z - 0.2, x + 0.2, high, z + 0.2, 'wood');
  // A frond: a bent rib with narrow leaves on both sides
  const frond = (long, rise, fall) => {
    const pts = [], nor = [], n = 24, at = k => [long * k * (1 - 0.18 * k * fall), rise * sin(k * 1.9) - fall * long * 0.62 * k * k];
    const tri = (...v) => { const [a, b, c] = v.map(p => new THREE.Vector3(...p)), m = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (m.y < 0) m.negate(); for (const p of v) { pts.push(...p); nor.push(m.x * 0.6, m.y * 0.6 + 0.4, m.z * 0.6); } };
    for (let i = 0; i < n; i++) {
      const k = 0.1 + 0.9 * i / n, [u, v] = at(k), [u2, v2] = at(k + 0.035), leaf = 0.62 * sin(min(1, k * 1.25 + 0.12) * PI * 0.86) + 0.1;
      for (const s of [-1, 1]) { const tip = [u + leaf * 0.55, v - leaf * (0.28 + 0.2 * dice()), s * leaf * 0.86]; tri([u, v, 0], [u2, v2, 0], tip); }
      const [u3, v3] = at(0.1 + 0.9 * (i + 1) / n); tri([u, v, -0.012], [u3, v3, 0], [u, v, 0.012]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pts.length / 3 * 2), 2));
    return g;
  };
  const top = [x + way[0], high - 0.12, z + way[1]];
  for (let i = 0; i < 17; i++) q.put(frond(1.9 + dice() * 0.7, 0.25 + dice() * 0.8, 0.45 + dice() * 0.75), 'leaf', top, [0, i * 2.4 + dice() * 0.4, 0], { uv: 'own' });
  for (let i = 0; i < 6; i++) q.put(frond(1.2 + dice() * 0.4, 0.05, 1.5), 'dry', top, [0, i * 1.05 + dice(), 0], { uv: 'own' });
}
const JARS = {
  tall: [[0, 0], [0, 0.13], [0.1, 0.19], [0.35, 0.27], [0.58, 0.27], [0.76, 0.17], [0.86, 0.11], [0.95, 0.12], [0.98, 0.15], [1, 0.15], [1, 0.12], [0.86, 0.09], [0.8, 0]],
  wide: [[0, 0], [0, 0.16], [0.12, 0.27], [0.3, 0.34], [0.46, 0.31], [0.56, 0.22], [0.6, 0.22], [0.63, 0.25], [0.65, 0.25], [0.65, 0.21], [0.55, 0.19], [0.5, 0]],
  small: [[0, 0], [0, 0.08], [0.08, 0.14], [0.2, 0.16], [0.3, 0.12], [0.36, 0.08], [0.41, 0.1], [0.42, 0.1], [0.42, 0.08], [0.34, 0.06], [0.3, 0]]
};
function jar(q, kind, x, z, { y = 0, size = 1, solid = !y } = {}) {
  const profile = JARS[kind].map(p => p.map(v => v * size)), r = max(...profile.map(p => p[1])) * 0.9;
  q.put(new THREE.LatheGeometry(new THREE.CatmullRomCurve3(profile.map(([h, w]) => new THREE.Vector3(w, h, 0)), false, 'centripetal').getPoints(34).map(p => new THREE.Vector2(max(0, p.x), p.y)), 26), 'jar', [x, y - 0.01, z]);
  if (solid) q.solid(x - r, 0, z - r, x + r, profile.at(-3)[0], z + r);
}
function crate(q, x, z, s, turn, y = 0) {
  const old = q.base;
  q.base = old.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
  q.put(box(s - 0.04, s - 0.03, s - 0.04, 0), 'dark', [0, s / 2, 0]);
  const n = 5, w = s / n, t = 0.022;
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
    q.put(box(s - 0.01, w - 0.008, t, 0), 'wood', [0, (i + 0.5) * w, k * (s / 2 - t)]);
    q.put(box(t, w - 0.008, s - 0.01, 0), 'wood', [k * (s / 2 - t), (i + 0.5) * w, 0]);
    if (k > 0) q.put(box(s, t, w - 0.008, 0), 'wood', [0, s - t / 2, (i + 0.5) * w - s / 2]);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { q.put(box(0.08, s, 0.02, 0), 'wood', [a * (s / 2 - 0.05), s / 2, b * s / 2]); q.put(box(0.02, s, 0.08, 0), 'wood', [a * s / 2, s / 2, b * (s / 2 - 0.05)]); }
  const r = s / 2 * (abs(cos(turn)) + abs(sin(turn)));
  q.base = old;
  q.solid(x - r, y, z - r, x + r, y + s, z + r, 'wood');
}
// Sandbags in rows like bricks, along x
function bags(q, x, z, count, rows, dice) {
  const bag = box(0.56, 0.2, 0.3, 0.09, 2), w = 0.52, h = 0.165;
  for (let j = 0; j < rows; j++) for (let i = 0; i < count - j % 2; i++) q.put(bag, 'sack', [x + (i - (count - 1) / 2 + (j % 2) / 2) * w, 0.09 + j * h, z + (dice() - 0.5) * 0.05], [(dice() - 0.5) * 0.1, (dice() - 0.5) * 0.2, (dice() - 0.5) * 0.09]);
  q.solid(x - count * w / 2, 0, z - 0.15, x + count * w / 2, rows * h + 0.02, z + 0.15, 'sand');
}
function cart(q, x, z, turn, dice) {
  const old = q.base;
  q.base = old.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z));
  for (let i = 0; i < 6; i++) q.put(box(2.0, 0.035, 0.175, 0), 'wood', [0, 0.72, -0.45 + i * 0.18]);
  for (const s of [-1, 1]) {
    for (const y of [0.86, 1.04]) q.put(box(2.0, 0.13, 0.03, 0), 'wood', [0, y, s * 0.53]);
    for (const u of [-0.95, 0, 0.95]) q.put(box(0.05, 0.44, 0.05, 0), 'wood', [u, 0.9, s * 0.56]);
    q.put(box(1.5, 0.07, 0.07, 0.006, 1), 'wood', [1.6, 0.6, s * 0.36], [0, 0, -0.16]);   // shafts
    const wheel = [-0.15, 0.5, s * 0.68];
    q.put(new THREE.TorusGeometry(0.46, 0.04, 6, 32), 'wood', wheel); q.put(new THREE.TorusGeometry(0.495, 0.014, 4, 32), 'iron', wheel);
    for (let i = 0; i < 5; i++) q.put(box(0.9, 0.045, 0.035, 0), 'wood', wheel, [0, 0, i * PI / 5 + 0.2]);
    q.put(turned([[-0.09, 0], [-0.09, 0.07], [0.09, 0.07], [0.09, 0]], { seg: 14, bevel: 0.01 }), 'wood', wheel);
  }
  for (const u of [-1, 1]) q.put(box(0.03, 0.3, 1.05, 0), 'wood', [u, 0.9, 0]);
  q.put(box(0.08, 0.08, 1.4, 0.005, 1), 'wood', [-0.15, 0.5, 0]);
  const bag = box(0.62, 0.26, 0.36, 0.11, 2);
  for (const [u, y, w] of [[-0.6, 0.86, 0.2], [-0.55, 0.86, -0.22], [0.1, 0.86, 0.02], [-0.5, 1.07, 0], [0.62, 0.87, -0.2]]) q.put(bag, 'sack', [u, y, w], [0, dice() - 0.5, (dice() - 0.5) * 0.2]);
  const c = abs(cos(turn)), s = abs(sin(turn)), rx = 1.02 * c + 0.68 * s, rz = 1.02 * s + 0.68 * c;
  q.base = old;
  q.solid(x - rx, 0, z - rz, x + rx, 1.1, z + rz, 'wood');   // under it nobody crawls
}
function stall(q, x, z, cloth, dice) {   // its longer side is along x, the front looks to +z
  for (let i = 0; i < 4; i++) q.put(box(2.4, 0.04, 0.2, 0), 'wood', [x, 0.92, z - 0.32 + i * 0.21]);
  for (let i = 0; i < 4; i++) q.put(box(2.36, 0.19, 0.025, 0), 'wood', [x, 0.12 + i * 0.22, z + 0.36]);
  for (const s of [-1, 1]) {
    q.put(box(0.07, 2.62, 0.07, 0.008, 1), 'wood', [x + s * 1.2, 1.3, z - 0.55]); q.put(box(0.07, 2.2, 0.07, 0.008, 1), 'wood', [x + s * 1.2, 1.1, z + 0.6]);
    for (let i = 0; i < 4; i++) q.put(box(0.025, 0.19, 0.74, 0), 'wood', [x + s * 1.17, 0.12 + i * 0.22, z]);
    q.put(line([x + s * 1.2, 2.6, z - 0.55], [x + s * 1.2, 2.2, z + 0.6]), 'rope');
  }
  q.put(sheet([x - 1.38, 2.68, z - 0.72], [x + 1.38, 2.68, z - 0.72], [x + 1.38, 2.14, z + 0.86], [x - 1.38, 2.14, z + 0.86], 0.1), cloth, undefined, 0, { uv: 'own' });
  q.put(sheet([x - 1.38, 2.14, z + 0.86], [x + 1.38, 2.14, z + 0.86], [x + 1.38, 1.92, z + 0.9], [x - 1.38, 1.92, z + 0.9], 0, { nu: 40, nv: 3, waves: 0.03 }), cloth, undefined, 0, { uv: 'own' });
  q.solid(x - 1.2, 0, z - 0.42, x + 1.2, 0.94, z + 0.38, 'wood');
  for (const s of [-1, 1]) q.solid(x + s * 1.2 - 0.05, 0, z - 0.6, x + s * 1.2 + 0.05, 2.3, z - 0.5, 'wood'), q.solid(x + s * 1.2 - 0.05, 0, z + 0.55, x + s * 1.2 + 0.05, 2.2, z + 0.65, 'wood');
  // Bowls of spices and a box of oranges
  const bowl = upright([[0, 0], [0, 0.07], [0.09, 0.17], [0.1, 0.17], [0.1, 0.15], [0.05, 0]], 24), heap = upright([[0.08, 0.15], [0.13, 0.1], [0.19, 0.01], [0.19, 0]], 20);
  [['spice', -0.92], ['gold', -0.5], ['spice', -0.08]].forEach(([name, u]) => { q.put(bowl, 'jar', [x + u, 0.94, z + 0.08]); q.put(heap, name, [x + u, 0.94, z + 0.08]); });
  for (const [u, w, a, b] of [[0.3, 0, 0.02, 0.44], [0.98, 0, 0.02, 0.44], [0.64, 0.21, 0.7, 0.02], [0.64, -0.21, 0.7, 0.02]]) q.put(box(a, 0.13, b, 0), 'wood', [x + u, 1.0, z + w]);
  const orange = new THREE.SphereGeometry(0.047, 8, 6);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) q.put(orange, 'fruit', [x + 0.36 + i * 0.093, 0.99 + dice() * 0.03, z - 0.14 + j * 0.094]);
}
// The front of a house at the edge of the yard, along x, its face at z, looking to +z. more: door, windows [[x, y]], cloth over the door
function front(q, dice, mat, x0, x1, z, high, { door = null, windows = [], cloth = null, beams = true, rug = null } = {}) {
  const holes = windows.map(([at, y, w = 0.7, h = 0.95]) => ({ at, w, y0: y, y1: y + h, arch: true })), deep = 0.3;
  if (door !== null) holes.push({ at: door, w: 1.2, y0: 0, y1: 2.3, arch: true });
  wall(q, mat, { x0, x1, z: z - deep / 2, thick: deep, high, holes, solid: false });
  q.solid(x0, 0, z - deep, x1, high, z);
  q.put(box(x1 - x0 - 0.04, high - 0.35, 3.4, 0.03), mat, [(x0 + x1) / 2, (high - 0.35) / 2, z - deep - 1.75]);
  for (const s of [x0 + 0.13, x1 - 0.13]) q.put(box(0.26, 0.5, 3.4, 0.04), mat, [s, high - 0.25, z - deep - 1.72]);
  for (const h of holes) {
    q.put(box(h.w + 0.1, h.y1 - h.y0 + 0.1, 0.02, 0), 'dark', [h.at, (h.y0 + h.y1) / 2, z - deep + 0.02]);
    if (!h.y0) {
      for (let i = 0; i < 6; i++) q.put(box(0.192, 2.28, 0.05, 0.006, 1), 'door', [h.at + (i - 2.5) * 0.2, 1.14, z - 0.2]);
      for (const y of [0.4, 1.15, 1.8]) { q.put(box(1.16, 0.09, 0.02, 0), 'iron', [h.at, y, z - 0.167]); }
      q.put(new THREE.TorusGeometry(0.06, 0.011, 6, 20), 'iron', [h.at + 0.13, 1.1, z - 0.14]);
      // Stones around the arch
      for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * PI; q.put(box(0.2, 0.23, 0.12, 0.02, 1), 'stone', [h.at + cos(a) * 0.71, 1.7 + sin(a) * 0.71, z + 0.01], [0, 0, a - PI / 2]); }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) q.put(box(0.22 + (i % 2) * 0.07, 0.32, 0.12, 0.02, 1), 'stone', [h.at + s * (0.71 + (i % 2) * 0.03), 0.17 + i * 0.335, z + 0.01]);
    } else {
      // A lattice of turned wood
      for (let i = 0; i < 5; i++) q.put(box(0.025, h.y1 - h.y0, 0.025, 0), 'wood', [h.at + (i - 2) * h.w / 5, (h.y0 + h.y1) / 2, z - 0.13]);
      for (let i = 0; i < 6; i++) q.put(box(h.w, 0.025, 0.025, 0), 'wood', [h.at, h.y0 + (i + 0.5) * (h.y1 - h.y0) / 6, z - 0.12]);
      q.put(box(h.w + 0.24, 0.09, 0.2, 0.02), 'stone', [h.at, h.y0 - 0.04, z + 0.02]);
    }
  }
  // Ends of the beams that carry the roof
  if (beams) for (let x = x0 + 0.45; x < x1 - 0.3; x += 0.62) q.put(turned([[0, 0], [0, 0.065], [0.36 + dice() * 0.12, 0.06], [0.48, 0]], { seg: 9, bevel: 0.01 }), 'wood', [x, high - 0.62 + (dice() - 0.5) * 0.03, z - 0.08]);
  if (cloth) {
    const at = cloth.at ?? door, w = cloth.w ?? 2;
    q.put(sheet([at - w / 2, 2.95, z + 0.02], [at + w / 2, 2.95, z + 0.02], [at + w / 2, 2.45, z + 1.25], [at - w / 2, 2.45, z + 1.25], 0.07), cloth.of, undefined, 0, { uv: 'own' });
    for (const s of [-1, 1]) q.put(line([at + s * w / 2, 2.45, z + 1.25], [at + s * w / 2, 1.9, z], 0, 0.016), 'wood', undefined, 0, { uv: 'metres' });
    q.put(line([at - w / 2, 2.45, z + 1.25], [at + w / 2, 2.45, z + 1.25], 0, 0.018), 'wood', undefined, 0, { uv: 'metres' });
  }
  if (rug !== null) { q.put(rugGeo(1.3, 1.95), 'carpet', [rug, 1.75, z + 0.03], [PI / 2, 0, 0], { uv: 'own' }); q.put(line([rug - 0.8, 2.74, z + 0.05], [rug + 0.8, 2.74, z + 0.05], 0, 0.02), 'wood', undefined, 0, { uv: 'metres' }); }
}
function rugGeo(w, d) { const g = new THREE.BoxGeometry(w, 0.016, d, 1, 1, 1); return g; }

function sky() {
  const o = new THREE.Mesh(new THREE.SphereGeometry(185, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { sun: { value: SUN }, haze: { value: new THREE.Vector3(...HAZE) } },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vWay; uniform vec3 sun, haze;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0)), f.x), f.y); }
void main() {
  vec3 d = normalize(vWay);
  float up = max(d.y, 0.0), near = max(dot(d, sun), 0.0);
  vec3 c = mix(haze, vec3(0.17, 0.38, 0.82), pow(smoothstep(0.0, 0.75, up), 0.62));
  c += vec3(1.0, 0.72, 0.42) * (0.35 * pow(near, 8.0) + 0.9 * pow(near, 90.0));
  vec2 p = d.xz / (up + 0.12) * vec2(0.9, 2.3);
  float veil = cloud(p) * 0.5 + cloud(p * 2.1 + 7.0) * 0.27 + cloud(p * 4.3 + 3.0) * 0.15 + cloud(p * 9.0) * 0.08;
  c = mix(c, vec3(1.05, 0.98, 0.9), smoothstep(0.52, 0.85, veil) * smoothstep(0.03, 0.3, up) * 0.55);
  c += vec3(30.0, 25.0, 18.0) * smoothstep(0.99972, 0.99985, dot(d, sun));
  gl_FragColor = vec4(c, 1.0);
}` }));
  o.frustumCulled = false; o.renderOrder = -10;
  return o;
}

// Sand in the air, carried by the wind
function createWind(scene) {
  const N = 340, R = [14, 3.2, 12], dice = random('sand', 'wind'), at = new Float32Array(N * 3), pace = Float32Array.from({ length: N }, () => 0.5 + dice()), geo = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) { at[i * 3] = (dice() * 2 - 1) * R[0]; at[i * 3 + 1] = dice() ** 2 * R[1]; at[i * 3 + 2] = (dice() * 2 - 1) * R[2]; }
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const dots = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffe0ae', size: 0.013, transparent: true, opacity: 0.5, depthWrite: false }));
  dots.frustumCulled = false; dots.raycast = () => {};
  scene.add(dots);
  let time = 0;
  return dt => {
    time += dt;
    const gust = 0.7 + 0.5 * sin(time * 0.37) + 0.3 * sin(time * 1.13);
    for (let i = 0, k = 0; i < N; i++, k += 3) {
      at[k] += dt * gust * pace[i] * 1.1; at[k + 1] += dt * 0.16 * sin(time * 1.7 * pace[i] + i); at[k + 2] += dt * 0.35 * sin(time * 0.6 + i * 0.7);
      if (at[k] > R[0]) at[k] = -R[0];
      if (at[k + 1] < 0.02) at[k + 1] = 0.02;
      if (abs(at[k + 2]) > R[2]) at[k + 2] *= -0.99;
    }
    geo.attributes.position.needsUpdate = true;
  };
}

// ---- The map ----
async function layout(q) {
  const [X, Z] = HALF, dice = random('sand', 'yard'), rest = pace(), spin = () => (dice() - 0.5) * 0.5;
  q.put(new THREE.PlaneGeometry(2 * X + 0.6, 2 * Z + 0.6).rotateX(-PI / 2), 'sand');
  q.solid(-X - 1, -1, -Z - 1, X + 1, 0, Z + 1, 'sand');

  q.twice(side => {
    // A house to walk through
    const { x: [x0, x1], z: [z0, z1], high } = HOUSE, t = THICK / 2, mat = side > 0 ? 'ochre' : 'white', top = high + 0.42;
    wall(q, mat, { x0, x1, z: z1 - t, high: top, holes: [{ at: -5.75, w: 1.25, y0: 0, y1: 2.35, arch: true }, { at: -7.9, w: 0.95, y0: 1.0, y1: 2.05 }] });
    wall(q, mat, { x0, x1, z: z0 + t, high: top, holes: [{ at: -6.6, w: 0.8, y0: 1.15, y1: 2.0 }] });
    wallZ(q, mat, { z0: z0 + 0.1, z1: z1 - 0.1, x: x0 + t, high: top, holes: [{ at: -5.5, w: 1.25, y0: 0, y1: 2.35, arch: true }] });
    wallZ(q, mat, { z0: z0 + 0.1, z1: z1 - 0.1, x: x1 - t, high: top, holes: [{ at: -4.6, w: 1.0, y0: 1.0, y1: 2.05 }] });
    q.put(box(x1 - x0 - 0.5, 0.16, z1 - z0 - 0.5, 0), mat, [(x0 + x1) / 2, high + 0.08, (z0 + z1) / 2]);
    for (let x = x0 + 0.65; x < x1 - 0.3; x += 0.7) q.put(turned([[0, 0], [0, 0.07], [z1 - z0 + 0.7, 0.065], [z1 - z0 + 0.72, 0]], { seg: 9, bevel: 0.01 }), 'wood', [x, high - 0.08, z0 - 0.34]);
    for (const [x, z, w, turn] of [[-7.9, z1 - t, 1.35, 0], [-6.6, z0 + t, 1.2, 0], [x1 - t, -4.6, 1.4, PI / 2]]) { const y = z === z0 + t ? 2.0 : 2.05; q.put(box(w, 0.13, THICK + 0.05, 0.01, 1), 'wood', [x, y + 0.06, z], turn); q.put(box(w - 0.15, 0.06, THICK + 0.16, 0.015), 'stone', [x, z === z0 + t ? 1.14 : 0.99, z], turn); }
    q.put(rugGeo(1.7, 2.5), 'carpet', [-6.7, 0.009, -4.5], 0.12, { uv: 'own' });
    jar(q, 'wide', -5.15, -6.0); jar(q, 'small', -5.6, -6.28, { solid: false });
    crate(q, -8.42, -3.18, 0.72, 0.12);
    // Shelf with jars
    q.put(box(1.3, 0.04, 0.26, 0), 'wood', [-8.0, 1.55, z0 + THICK + 0.13]);
    [-8.45, -8.05, -7.62].forEach((x, i) => jar(q, 'small', x, z0 + THICK + 0.13, { y: 1.58, size: 0.7 + i % 2 * 0.15 }));
    // By the house
    jar(q, 'tall', -9.62, -3.25); jar(q, 'tall', -9.6, -3.9, { size: 0.85 }); jar(q, 'wide', -4.0, -6.35);
    // Awning over its door
    q.put(sheet([-6.9, 2.75, z1 + 0.01], [-4.6, 2.75, z1 + 0.01], [-4.6, 2.4, z1 + 1.15], [-6.9, 2.4, z1 + 1.15], 0.07), side > 0 ? 'blue' : 'red', undefined, 0, { uv: 'own' });
    for (const x of [-6.9, -4.6]) q.put(line([x, 2.4, z1 + 1.15], [x, 1.85, z1], 0, 0.016), 'wood', undefined, 0, { uv: 'metres' });

    // What is left of a wall, with an arch
    wall(q, 'clay', { x0: 1.1, x1: 7.4, z: -5.6, thick: 0.45, high: 3.2, holes: [{ at: 4.5, w: 1.75, y0: 0, y1: 2.55, arch: true }], top: [[1.1, 0.95], [1.5, 1.15], [1.9, 1.75], [2.4, 1.9], [2.7, 2.6], [3.3, 3.05], [4.2, 3.15], [5.2, 3.2], [5.9, 3.0], [6.3, 3.12], [6.9, 2.7], [7.4, 2.55]] });
    wallZ(q, 'clay', { z0: -5.5, z1: -2.9, x: 7.17, thick: 0.45, high: 2.6, top: [[-5.5, 2.55], [-4.8, 2.35], [-4.4, 1.75], [-3.9, 1.6], [-3.5, 1.05], [-2.9, 0.75]] });
    for (let i = 0; i < 13; i++) { const a = (i + 0.5) / 13 * PI; for (const s of [-1, 1]) q.put(box(0.24, 0.25, 0.14, 0.02, 1), 'stone', [4.5 + cos(a) * 1.0, 1.675 + sin(a) * 1.0, -5.6 + s * 0.2], [0, 0, a - PI / 2]); }
    for (let i = 0; i < 16; i++) { const s = 0.07 + dice() * 0.17; q.put(box(s * 1.6, s, s, s * 0.2, 1), i % 3 ? 'clay' : 'stone', [0.9 + dice() * 1.6, s * 0.3, -5.6 + (dice() - 0.5) * 1.5], [spin(), dice() * 3, spin()]); }
    for (let i = 0; i < 10; i++) { const s = 0.06 + dice() * 0.14; q.put(box(s * 1.6, s, s, s * 0.2, 1), 'clay', [7.17 + (dice() - 0.5) * 1.2, s * 0.3, -2.9 + dice() * 0.9], [spin(), dice() * 3, spin()]); }
    jar(q, 'tall', 6.55, -5.0); jar(q, 'wide', 6.5, -4.35);

    // Between them
    crate(q, -1.5, -4.7, 1.05, 0.2); crate(q, -1.45, -4.72, 0.7, -0.25, 1.05); crate(q, -0.55, -4.95, 0.75, -0.1);
    bags(q, -0.3, -8.3, 5, 6, dice);
    bags(q, -3.1, -0.4, 3, 5, dice);
    stall(q, 9.6, -9.6, side > 0 ? 'red' : 'blue', dice);
    cart(q, 10.7, -3.2, 1.35, dice);
    crate(q, 12.3, -6.6, 0.95, 0.08); crate(q, 12.4, -5.75, 0.65, -0.2);
    palm(q, -11.9, -9.9, side > 0 ? 6.4 : 5.6, dice, { solid: true });
    palm(q, 3.0, -9.9, side > 0 ? 5.2 : 6.1, dice, { solid: true });
    bags(q, -11.4, -0.9, 4, 5, dice);
    // Poles of the sail
    q.put(upright([[0, 0], [0, 0.06], [3.75, 0.05], [3.76, 0]], 12), 'wood', [3.1, 0, -3.5]);
    q.solid(3.04, 0, -3.56, 3.16, 3.7, -3.44, 'wood');
    q.put(line([3.1, 3.7, -3.5], [4.6, 3.0, -5.45], 0.05, 0.012), 'rope');
  });

  await rest();
  // The well in the middle
  const ring = 12;
  for (let j = 0; j < 4; j++) for (let i = 0; i < ring; i++) { const a = (i + (j % 2) / 2) / ring * 2 * PI; q.put(box(0.53 + dice() * 0.02, 0.2, 0.26, 0.025, 1), 'stone', [cos(a) * 0.98, 0.1 + j * 0.2, sin(a) * 0.98], [0, -a + PI / 2, 0]); }
  for (let i = 0; i < ring; i++) { const a = (i + 0.25) / ring * 2 * PI; q.put(box(0.57, 0.09, 0.36, 0.025, 1), 'stone', [cos(a) * 0.98, 0.84, sin(a) * 0.98], [0, -a + PI / 2, 0]); }
  q.put(new THREE.CircleGeometry(0.88, 32).rotateX(-PI / 2), 'water', [0, 0.45, 0]);
  q.solid(-0.82, 0, -1.12, 0.82, 0.88, 1.12); q.solid(-1.12, 0, -0.82, 1.12, 0.88, 0.82);
  for (const s of [-1, 1]) { q.put(box(0.12, 2.3, 0.12, 0.012, 1), 'wood', [s * 1.0, 1.15, 0]); q.solid(s * 1.0 - 0.06, 0.8, -0.06, s * 1.0 + 0.06, 2.3, 0.06, 'wood'); }
  q.put(box(2.5, 0.13, 0.13, 0.012, 1), 'wood', [0, 2.3, 0]);
  q.put(turned([[-0.92, 0], [-0.92, 0.07], [0.92, 0.07], [0.92, 0]], { seg: 14 }), 'wood', [0, 1.75, 0], PI / 2);
  for (let i = 0; i < 9; i++) q.put(new THREE.TorusGeometry(0.082, 0.013, 5, 16), 'rope', [-0.12 + i * 0.027, 1.75, 0], PI / 2);
  q.put(line([0.08, 1.7, 0.08], [0.08, 1.2, 0.08]), 'rope');
  q.put(upright([[0, 0], [0, 0.11], [0.26, 0.14], [0.26, 0.125], [0.03, 0.1], [0.03, 0]], 20), 'wood', [0.08, 0.94, 0.08], 0, { uv: 'metres' });

  // The sail above it, and small flags
  q.put(sheet([-4.45, 3.3, -2.45], [3.1, 3.68, -3.5], [4.45, 3.3, 2.45], [-3.1, 3.68, 3.5], 0.5, { nu: 28, nv: 24 }), 'sail', undefined, 0, { uv: 'own' });
  for (const [a, b] of [[[-9.1, 3.3, -6.7], [-13, 4.0, -9]], [[1.6, 4.1, -11], [5.0, 3.15, -5.6]], [[9.1, 3.3, 6.7], [13, 4.0, 9]], [[-1.6, 4.1, 11], [-5.0, 3.15, 5.6]]]) {
    q.put(line(a, b, 0.35, 0.007), 'rope');
    const wide = hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(wide / 0.42), turn = -Math.atan2(b[2] - a[2], b[0] - a[0]);
    for (let i = 1; i < n; i++) { const k = i / n, g = sheet([-0.13, 0, 0], [0.13, 0, 0], [0.01, -0.3, 0.03 + dice() * 0.06], [-0.01, -0.3, 0.03], 0, { nu: 2, nv: 4 }), shift = (i % 2) * 0.15 + 0.02; const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, shift + uv.getX(j) * 0.25); q.put(g, i % 3 ? 'red' : 'blue', a.map((v, j) => v + (b[j] - v) * k - (j === 1 ? 0.35 * 4 * k * (1 - k) : 0)), turn, { uv: 'own' }); }
  }

  await rest();
  // Houses around the yard. Each side is described as if it was the one at -Z
  front(q, dice, 'rose', -13.3, -7.6, -Z, 4.3, { door: -9.3, windows: [[-11.6, 2.35], [-8.2, 2.75, 0.5, 0.7]], cloth: { of: 'red' } });
  front(q, dice, 'clay', -7.6, -1.9, -Z, 3.5, { windows: [[-6.4, 1.7], [-3.1, 1.7]], rug: -4.75 });
  front(q, dice, 'white', -1.9, 4.6, -Z, 5.2, { door: 0.6, windows: [[-0.9, 3.2], [2.1, 3.2], [3.5, 3.2]] });
  front(q, dice, 'ochre', 4.6, 13.3, -Z, 3.8, { windows: [[5.8, 1.8], [7.3, 1.8]] });
  q.turned(PI, () => {
    front(q, dice, 'ochre', -13.3, -6.2, -Z, 3.6, { door: -9.6, windows: [[-12, 1.8], [-7.5, 1.8]], cloth: { of: 'blue' } });
    front(q, dice, 'rose', -6.2, 0.2, -Z, 4.9, { windows: [[-5, 2.9], [-3, 2.9], [-1, 2.9]], rug: -3 });
    front(q, dice, 'clay', 0.2, 6.6, -Z, 3.4, { door: 4.9, windows: [[1.6, 1.7]] });
    front(q, dice, 'white', 6.6, 13.3, -Z, 4.4, { windows: [[7.9, 2.6], [11.9, 2.6]] });
  });
  q.turned(PI / 2, () => {   // at -X
    front(q, dice, 'clay', -11, -4.4, -X, 3.7, { door: -6.2, windows: [[-8.2, 1.8]], cloth: { of: 'blue', w: 2.2 } });
    front(q, dice, 'white', -4.4, 1.4, -X, 5.4, { windows: [[-3.2, 3.3], [-0.2, 3.3], [-1.7, 1.3, 0.8, 1.1]] });
    front(q, dice, 'ochre', 1.4, 11, -X, 3.3, { windows: [[3, 1.6], [8.6, 1.6]], rug: 5.6 });
  });
  q.turned(-PI / 2, () => {  // at +X
    front(q, dice, 'rose', -11, -3.8, -X, 4.6, { windows: [[-9.6, 2.7], [-7.6, 2.7]], rug: -5.6 });
    front(q, dice, 'clay', -3.8, 2.6, -X, 3.4, { door: -0.6, windows: [[1.4, 1.7]], cloth: { of: 'red' } });
    front(q, dice, 'white', 2.6, 11, -X, 4.2, { windows: [[4.2, 2.4], [6.2, 2.4], [9.4, 2.4]] });
  });
  await rest();
  // Sand blown against them
  for (const [turn, long, at] of [[0, X, Z], [PI, X, Z], [PI / 2, Z, X], [-PI / 2, Z, X]]) q.turned(turn, () => {
    const n = 60, pos = [], index = [], shift = turn * 3 + 5;
    for (let i = 0; i <= n; i++) { const x = -long + 2 * long * i / n, k = 0.55 + 0.45 * sin(x * 0.9 + shift) * sin(x * 0.37 + shift * 2); for (let j = 0; j <= 4; j++) { const v = j / 4; pos.push(x, 0.17 * k * (1 - v) ** 2 + (v === 1 ? -0.004 : 0.002), -at + (0.25 + 0.5 * k) * v); if (i < n && j < 4) { const a = i * 5 + j; index.push(a, a + 1, a + 5, a + 5, a + 1, a + 6); } } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    q.put(g, 'sand');
  });

  await rest();
  // The town and the desert behind them
  q.far = true;
  const dune = (x, z) => { const r = hypot(x, z), k = step(26, 70, r); return -0.05 + k * (5.5 * (0.5 + 0.5 * sin(x * 0.075 + 1.6 * sin(z * 0.043))) ** 1.7 + 3 * (0.5 + 0.5 * sin(z * 0.061 + x * 0.03))); };
  const ground = new THREE.PlaneGeometry(340, 340, 90, 90).rotateX(-PI / 2), gp = ground.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, hypot(gp.getX(i), gp.getZ(i)) < 20 ? -0.3 : dune(gp.getX(i), gp.getZ(i)));
  ground.computeVertexNormals();
  q.put(ground, 'sand');
  const mats = ['clay', 'ochre', 'white', 'rose'];
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * 2 * PI + dice() * 0.12, r = 21 + dice() * 14, x = cos(a) * r * 1.08, z = sin(a) * r, w = 3.5 + dice() * 4, d = 3.5 + dice() * 4, h = 3.5 + dice() * 4.5, mat = dice.pick(mats), turn = dice.pick([0, 0.1, -0.12, 0.25]);
    q.put(box(w, h + 1, d, 0.06), mat, [x, h / 2 - 0.5, z], turn);
    if (dice() < 0.4) q.put(box(w * 0.5, 2.2, d * 0.55, 0.06), mat, [x + w * 0.15, h + 1.1, z], turn);
    if (dice() < 0.22) q.put(new THREE.SphereGeometry(w * 0.32, 24, 12, 0, 2 * PI, 0, PI / 2), 'white', [x, h, z]);
    for (let j = 0; j < 4; j++) q.put(box(0.6, 0.9, 0.6, 0), 'dark', [x - Math.sign(x) * (abs(z) > abs(x) ? 0 : w / 2 - 0.27) + (abs(z) > abs(x) ? (j - 1.5) * 1.1 : 0), h - 1.1, z - Math.sign(z) * (abs(z) > abs(x) ? d / 2 - 0.27 : 0) + (abs(z) > abs(x) ? 0 : (j - 1.5) * 1.1)], turn);
  }
  await rest();
  // A tower with a dome
  for (const [x, z, k] of [[-20, -30, 1], [33, 21, 0.8]]) {
    q.put(box(3 * k, 15 * k, 3 * k, 0.08), 'white', [x, 7.5 * k, z]);
    q.put(box(3.7 * k, 0.4, 3.7 * k, 0.05), 'stone', [x, 15 * k, z]); q.put(box(2 * k, 3.4 * k, 2 * k, 0.05), 'ochre', [x, 16.8 * k, z]);
    for (const s of [0, PI / 2]) q.put(box(0.7 * k, 1.9 * k, 2.04 * k, 0), 'dark', [x, 17 * k, z], s);
    q.put(upright([[0, 1.15], [0.5, 1.25], [1.1, 1.05], [1.7, 0.55], [2.1, 0.12], [2.9, 0.03], [2.9, 0]].map(p => p.map(v => v * k)), 24), 'door', [x, 18.5 * k, z], 0, { uv: 'metres' });
  }
  for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * PI + dice() * 0.3; palm(q, cos(a) * (19.5 + dice() * 5), sin(a) * (17.5 + dice() * 5), 6 + dice() * 3.5, dice); }
  // Table mountains at the horizon
  for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI + dice() * 0.3, r = 128 + dice() * 22, h = 9 + dice() * 15, w = 14 + dice() * 20; q.put(upright([[-2, w * 1.35], [h * 0.45, w * 1.02], [h * 0.5, w * 0.86], [h * 0.96, w * 0.8], [h, w * 0.76], [h, 0]], 9, 0.3), 'rose', [cos(a) * r, 0, sin(a) * r], dice() * 3); }
  q.far = false;
}

export default {
  room: 'yard', ground: 'sand',
  floors: [-1, 1].map(s => ({ ground: 'carpet', at: [s * 6.7, s * 4.5], r: [0.9, 1.3] })),   // the rugs in both houses
  area: { min: [0.4 - HALF[0], 0.4 - HALF[1]], max: [HALF[0] - 0.4, HALF[1] - 0.4] }, start: [0, -2.6], air: 34,
  light: [2.6, 2, -1.6],
  show: { at: [2.6, 7.2], yaw: 1.3, eye: [4.4, 1.35, 10], look: [1.75, 1, 7.72], fov: 38 },
  surfaces: createMaterials,
  async build({ scene, person }, _, surfaces) {   // stops for a breath now and then, the menu runs meanwhile
    const q = createBuilder(surfaces);
    await layout(q);
    const things = await q.finish(scene);
    scene.add(sky());
    scene.fog = new THREE.Fog(new THREE.Color(...HAZE), 40, 330);
    const sun = new THREE.DirectionalLight('#ffe6c4', 5.8), c = sun.shadow.camera;
    sun.position.copy(SUN).multiplyScalar(40);
    sun.castShadow = true; sun.userData.detail = 1; sun.shadow.radius = 1.6; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
    Object.assign(c, { left: -17.5, right: 17.5, top: 15, bottom: -15, near: 12, far: 64 }); c.updateProjectionMatrix();
    scene.add(sun, sun.target, new THREE.HemisphereLight('#9fc4ff', '#c9b397', 0.35));
    scene.environmentIntensity = 0.95;
    for (const s of q.solids) if (s.min.y >= 0) person.walls.push(s);   // all but the ground
    return {
      // Many things are one mesh here, so what stops bullets and what stops cases are two lists
      surround(gun) {
        for (const o of things) { const { surface } = o.userData; if (surface) gun.target(o, surface, surface === 'cloth' ? { through: 0.97 } : {}); }
        for (const s of q.solids) gun.solid(s, s.surface);
      },
      update: createWind(scene)
    };
  }
};
