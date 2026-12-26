// Cars of the city outside of the hospital: the shapes and drawings of duel/maps/cars.js with fewer triangles and a smaller drawing. All cars of one shape are drawn at once.
//   const skins = carSkins();   the drawings of all of them in one picture: colours on its left half, on the right one red = share of the paint, green = roughness
//   carSheets(cars) => [{ shape, shadow }]: for near ones and for far ones, which have no shadow
import * as THREE from 'three';
import { carShape } from '../../../duel/maps/cars.js';
import { createPile } from './pile.js';

const { PI, hypot } = Math, KINDS = ['sedan', 'hatch', 'van', 'ambulance'];
const NEAR = 66, PIXELS = 150, FEW = { near: { pixels: PIXELS, along: 22, end: 2, side: 5, glass: 2, roof: 4 }, far: { pixels: PIXELS, along: 11, end: 1, side: 3, glass: 1, roof: 2 } };   // m from the hospital, per metre
const TYRE = '#0b0b0c', RIM = '#54585b', DARK = '#050506';

let sheet = null;
// Where the drawing of each shape lies: one under another
function layout() {
  if (sheet) return sheet;
  const all = KINDS.map(k => carShape(k, FEW.near)), wide = Math.max(...all.map(c => c.map.image.width)), places = {};
  let y = 0;
  for (const c of all) { places[c.kind] = y; y += c.map.image.height; }
  return sheet = { all, wide, high: y, places };
}
export function carSkins() {
  const { all, wide, high, places } = layout(), canvas = Object.assign(document.createElement('canvas'), { width: wide * 2, height: high }), g = canvas.getContext('2d');
  g.fillStyle = '#050505'; g.fillRect(0, 0, wide, high);   // the holes for wheels
  for (const c of all) { g.drawImage(c.map.image, 0, places[c.kind]); g.drawImage(c.mixed.image, wide, places[c.kind]); }
  const t = new THREE.CanvasTexture(canvas);
  t.flipY = false; t.anisotropy = 4;
  return t;
}
function wheel(p, R, side, near) {
  const wide = 0.21, x = side * wide / 2, turn = [0, 0, -side * PI / 2], round = (r0, r1, h, at, tint, o = {}, seg = near ? 14 : 8, open = false) => p.put('', new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), [at, 0, 0], { tint, turn, ...o });
  if (!near) { round(R, R, wide, 0, TYRE); round(R * 0.6, R * 0.55, 0.02, x, RIM, { shine: 0.4 }); return; }
  round(R, R, wide - 0.05, 0, TYRE, {}, 14, true); for (const s of [-1, 1]) round(s > 0 ? R : R * 0.9, s > 0 ? R * 0.9 : R, 0.03, side * s * (wide / 2 - 0.01), TYRE);
  round(R * 0.68, R * 0.68, 0.012, x + side * 0.004, DARK);
  round(R * 0.7, R * 0.66, 0.02, x, RIM, { shine: 0.5 }, 14, true); round(R * 0.2, R * 0.16, 0.03, x + side * 0.012, RIM, { shine: 0.5 }, 8);
  for (let i = 0; i < 5; i++) p.within([x + side * 0.012, 0, 0], [i / 5 * 2 * PI, 0, 0], () => p.box(0.022, R * 0.62, R * 0.2, [0, R * 0.08, 0], RIM, { data: [0.5], small: 0.75 }));
}
function shapeOf(kind, near) {
  const p = createPile(), { places, wide, high } = layout(), c = carShape(kind, near ? FEW.near : FEW.far), { width, height } = c.map.image, P = c.body.attributes.position, N = c.body.attributes.normal, U = c.body.attributes.uv;
  // The skin, corners that are the same are one
  const seen = new Map(), skin = new THREE.BufferGeometry(), at = [], normal = [], data = [], index = [];
  for (let i = 0; i < P.count; i++) {
    const u = U.getX(i) * width / (2 * wide), v = (places[kind] + (1 - U.getY(i)) * height) / high, key = [P.getX(i), P.getY(i), P.getZ(i), u * 9, v * 9].map(x => Math.round(x * 2000)).join();
    if (!seen.has(key)) { seen.set(key, data.length); at.push(P.getX(i), P.getY(i), P.getZ(i)); normal.push(N.getX(i), N.getY(i), N.getZ(i)); data.push([u, v]); }
    index.push(seen.get(key));
  }
  for (const [name, list] of [['position', at], ['normal', normal]]) skin.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  skin.setIndex(index);
  p.put('', skin, [0, 0, 0], { kind: 5, each: data });
  const wheels = [];
  c.parts.forEach(([, material, x, y, z]) => { if (material === 'tyre') wheels.push([x, y, z]); });
  for (const [x, y, z] of wheels) p.within([x + Math.sign(x) * 0.035, y, z], 0, () => wheel(p, y, Math.sign(x), near));
  if (near) for (const [, material, x, y, z] of c.parts) if (material === 'trim' && y > 0.8 && Math.abs(x) > c.wide / 2 + 0.05) p.box(0.17, kind === 'van' || kind === 'ambulance' ? 0.24 : 0.13, 0.09, [x, y - 0.07, z], '#121315', { data: [0.5], small: 0.86 });
  return p.shape();
}

// cars = [{ x, z, turn, tint, burnt, ambulance, kind }]
export function carSheets(cars) {
  const c = new THREE.Color(), list = [];
  for (const kind of KINDS) for (const near of [true, false]) {
    const all = cars.filter(o => o.kind === kind && hypot(o.x, o.z) < NEAR === near);
    if (!all.length) continue;
    const place = new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(o => [o.x, o.z, o.turn + PI, 0])), 4);   // these look to the other side
    const look = new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(o => { c.set(o.burnt ? '#2a2320' : o.tint); return [c.r, c.g, c.b, o.burnt ? 1 : 0]; })), 4);
    const sheet = near => { const from = shapeOf(kind, near), g = new THREE.InstancedBufferGeometry(); for (const n in from.attributes) g.setAttribute(n, from.attributes[n]); g.setIndex(from.index); g.instanceCount = all.length; g.setAttribute('place', place); g.setAttribute('look', look); return g; };
    list.push({ shape: sheet(near), shadow: near ? sheet(false) : null });
  }
  return list;
}
