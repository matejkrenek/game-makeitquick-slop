// Cars of the city outside of the hospital: the shapes and drawings of duel/maps/cars.js with fewer triangles and a smaller drawing. All cars of one shape are drawn at once.
// Every kind is there three times: `fine` for those within some 30 m, with glass one can see through, seats, a door that stands open and things on the roof, `near`, and `far`. look() says before every picture which car gets which one, so from high up all of them are simple. Until it is asked all are `near`
//   const skins = carSkins();   the drawings of all of them in one picture: colours on its left half, on the right one red = share of the paint, green = roughness
//   const { list, look } = carSheets(cars)      list = [{ shape, what: 'cars' | 'carGlass' | 'carShadows' }]    look(camera, high, m): high = of the picture in pixels, m = how many m the floor is over the street
import * as THREE from 'three';
import { carShape } from '../../../duel/maps/cars.js';
import { createPile } from './pile.js';

const { PI, abs, sign, min, max, cos, sin } = Math, KINDS = ['sedan', 'hatch', 'van', 'ambulance'];
const PIXELS = 190, FEW = {   // per metre
  fine: { pixels: PIXELS, along: 44, end: 4, side: 9, glass: 4, roof: 7 }, near: { pixels: PIXELS, along: 22, end: 2, side: 5, glass: 2, roof: 4 }, far: { pixels: PIXELS, along: 11, end: 1, side: 3, glass: 1, roof: 2 }
};
const TIERS = [['fine', 0.036], ['near', 0.066], ['far', Infinity]], SHADOWS = 0.12;   // m of a car in one pixel of the picture up to which it is used: 0.036 = 34 m on a monitor with 1440 lines
const TYRE = '#0b0b0c', RIM = '#54585b', DARK = '#050506', TRIM = '#121315', SEAT = '#4a463f', PANEL = '#33312e', SHUT = 98, OPEN = 99, WIDE = 1.02;   // how far a door is open, in radians

let sheet = null;
// Where the drawing of each shape lies: one under another
function layout() {
  if (sheet) return sheet;
  const all = KINDS.map(k => carShape(k, FEW.near)), wide = max(...all.map(c => c.map.image.width)), places = {};
  let y = 0;
  for (const c of all) { places[c.kind] = y; y += c.map.image.height; }
  return sheet = { all, wide, high: y, places };
}
export function carSkins() {
  const { all, wide, high, places } = layout(), canvas = Object.assign(document.createElement('canvas'), { width: wide * 2, height: high }), g = canvas.getContext('2d');
  g.fillStyle = '#050505'; g.fillRect(0, 0, wide, high);   // the holes for wheels
  for (const c of all) { g.drawImage(c.map.image, 0, places[c.kind]); g.drawImage(c.mixed.image, wide, places[c.kind]); }
  const t = new THREE.CanvasTexture(canvas);
  t.flipY = false; t.anisotropy = 8;
  return t;
}
function wheel(p, R, side, tier) {
  const wide = 0.21, x = side * wide / 2, turn = [0, 0, -side * PI / 2], round = (r0, r1, h, at, tint, o = {}, seg = tier === 'far' ? 8 : 14, open = false) => p.put('', new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), [at, 0, 0], { tint, turn, ...o });
  if (tier === 'far') { round(R, R, wide, 0, TYRE); round(R * 0.6, R * 0.55, 0.02, x, RIM, { shine: 0.4 }); return; }
  if (tier === 'fine') {
    const lathe = (points, tint, shine) => p.put('', new THREE.LatheGeometry(points.map(([y, r]) => new THREE.Vector2(r * R, y)), 24), [0, 0, 0], { tint, turn, shine });
    lathe([[-0.1, 0.68], [-0.105, 0.9], [-0.08, 0.985], [-0.03, 1], [0.03, 1], [0.08, 0.985], [0.105, 0.9], [0.1, 0.68]], TYRE, 0.05);
    lathe([[0.1, 0.69], [0.106, 0.66], [0.09, 0.62], [0.02, 0.6], [-0.06, 0.6], [-0.06, 0]].reverse(), '#25282a', 0.3); lathe([[0.106, 0.66], [0.104, 0.7], [0.098, 0.7]].reverse(), RIM, 0.6);
    round(R * 0.5, R * 0.5, 0.02, side * 0.02, '#3b3632', { shine: 0.4 }, 18); round(R * 0.2, R * 0.14, 0.035, side * 0.085, RIM, { shine: 0.6 }, 12);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.within([side * 0.075, 0, 0], [i / 5 * 2 * PI + s * 0.13, 0, 0], () => p.box(0.03, R * 0.56, R * 0.1, [0, R * 0.1, s * R * 0.03], RIM, { data: [0.6], small: 0.8 }));
    for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * 2 * PI; p.put('', new THREE.CylinderGeometry(0.011, 0.011, 0.02, 6), [side * 0.1, cos(a) * R * 0.13, sin(a) * R * 0.13], { tint: '#1a1c1d', turn, shine: 0.4 }); }
    return;
  }
  round(R, R, wide - 0.05, 0, TYRE, {}, 14, true); for (const s of [-1, 1]) round(s > 0 ? R : R * 0.9, s > 0 ? R * 0.9 : R, 0.03, side * s * (wide / 2 - 0.01), TYRE);
  round(R * 0.68, R * 0.68, 0.012, x + side * 0.004, DARK);
  round(R * 0.7, R * 0.66, 0.02, x, RIM, { shine: 0.5 }, 14, true); round(R * 0.2, R * 0.16, 0.03, x + side * 0.012, RIM, { shine: 0.5 }, 8);
  for (let i = 0; i < 5; i++) p.within([x + side * 0.012, 0, 0], [i / 5 * 2 * PI, 0, 0], () => p.box(0.022, R * 0.62, R * 0.2, [0, R * 0.08, 0], RIM, { data: [0.5], small: 0.75 }));
}
// What is seen through the windows and the open door
function inside(p, c) {
  const K = c.plan, half = K.wide / 2, y0 = K.low + 0.07, [d0, d1, d2] = K.doors, end = K.tall ? d1 + 0.12 : K.cabin[1] - 0.12, front = d0 + 0.05, tall = K.tall ? 0.28 : 0, at = K.tall ? d1 - 0.42 : d1 - 0.38;
  p.box(2 * half - 0.24, 0.04, end - front, [0, y0 - 0.04, (front + end) / 2], '#1d1c1b');
  // Inner sides of the doors, where one is open there is none
  for (const s of [-1, 1]) for (const [a, b, who] of [[front, d1, s < 0 ? SHUT : 0], [d1, end, 0]]) { const x = s * (half - 0.1), up = [c.belt(a) - 0.01, c.belt(b) - 0.01], q = [[x, y0, a], [x, y0, b], [x, up[1], b], [x, up[0], a]]; p.quad(s > 0 ? q : q.reverse(), PANEL, 0, [[0, who]]); p.box(0.07, 0.05, (b - a) * 0.5, [s * (half - 0.13), (y0 + up[0]) / 2 + 0.12, (a + b) / 2], TRIM, { data: [0, who] }); }
  p.box(2 * half - 0.26, c.belt(front) - y0 - 0.02, 0.3, [0, y0, front - 0.05], '#1b1b1c'); p.box(2 * half - 0.3, 0.14, 0.34, [0, c.belt(front) - 0.16, front + 0.12], '#262627', { small: 0.94 }); p.box(0.3, 0.13, 0.03, [0.02, c.belt(front) - 0.19, front + 0.3], '#0b1114', { data: [0.9] });
  const seat = (x, z) => { p.box(0.5, 0.2, 0.5, [x, y0 + 0.1 + tall, z], SEAT, { small: 0.94 }); p.within([x, y0 + 0.24 + tall, z + 0.23], [0.24, 0, 0], () => { p.box(0.48, 0.56, 0.13, [0, 0, 0], SEAT, { small: 0.9 }); p.box(0.27, 0.17, 0.09, [0, 0.62, 0], SEAT, { small: 0.88 }); for (const s of [-1, 1]) p.box(0.015, 0.1, 0.015, [s * 0.07, 0.54, 0], RIM); }); };
  for (const s of [-1, 1]) seat(s * 0.37, at);
  p.box(0.2, 0.26 + tall, 0.7, [0, y0, at - 0.05], TRIM); p.box(0.03, 0.12, 0.03, [0, y0 + 0.26 + tall, at - 0.25], RIM);
  p.put('', new THREE.TorusGeometry(0.185, 0.016, 6, 18), [-0.37, c.belt(front) - 0.02, front + 0.42], { tint: '#0e0e0f', turn: [-0.45, 0, 0] }); p.within([-0.37, c.belt(front) - 0.02, front + 0.42], [-0.45, 0, 0], () => { p.box(0.34, 0.05, 0.02, [0, -0.03, 0], '#161617'); p.box(0.05, 0.05, 0.3, [0, -0.03, -0.17], '#161617'); });
  p.box(0.22, 0.06, 0.03, [0, c.belt(front) + (c.top(-0.1) - c.belt(front)) * 0.72, K.screen[1] - 0.04], TRIM);   // the mirror
  if (K.tall) { p.box(2 * half - 0.28, c.high - 0.2 - y0, 0.05, [0, y0, end], '#55575a', { small: 0.86 }); return; }
  const z = min(d2 + 0.02, end - 0.4);
  p.box(1.3, 0.2, 0.5, [0, y0 + 0.1, z - 0.05], SEAT, { small: 0.95 }); p.within([0, y0 + 0.24, z + 0.2], [0.3, 0, 0], () => { p.box(1.28, 0.52, 0.14, [0, 0, 0], SEAT, { small: 0.94 }); for (const s of [-1, 1]) p.box(0.26, 0.13, 0.08, [s * 0.36, 0.53, 0], SEAT, { small: 0.88 }); });
  p.box(1.3, 0.03, max(0.1, end - z - 0.4), [0, c.belt(end) - 0.08, (z + 0.4 + end) / 2], '#23211f');
}
// Things on the roof, which car has which one is in the shader: data.y = 1 to 9
function roof(p, c, fine) {
  const K = c.plan, y = c.high, a = K.tall ? 0.2 : -0.05, b = K.tall ? 1.9 : 0.95, mid = (a + b) / 2, long = b - a, who = n => ({ data: [0.1, n] });
  const rack = n => { if (fine) for (const z of [a + 0.1, b - 0.1]) { p.box(1.2, 0.03, 0.04, [0, y + 0.05, z], TRIM, who(n)); for (const s of [-1, 1]) p.box(0.04, 0.11, 0.06, [s * 0.58, y - 0.05, z], TRIM, who(n)); } };
  rack(2); for (const [w, h, d, x, z, tint] of [[0.62, 0.24, 0.85, -0.28, -0.05, '#5b3a2a'], [0.5, 0.2, 0.72, 0.33, -0.1, '#2f4252'], [0.46, 0.18, 0.4, 0.3, 0.42, '#6d6a4a']]) { p.box(w, h, min(d, long), [x, y + 0.08, mid + z], tint, { ...who(2), small: 0.95 }); if (fine) for (const s of [-1, 1]) p.box(w + 0.01, h + 0.006, 0.03, [x, y + 0.08, mid + z + s * d * 0.28], '#1a1512', who(2)); }
  rack(5); p.box(0.78, 0.17, min(1.5, long + 0.3), [0.12, y + 0.08, mid], '#7c7566', { ...who(5), small: 0.97 }); if (fine) for (const s of [-1, 0, 1]) p.box(0.8, 0.18, 0.025, [0.12, y + 0.08, mid + s * 0.4], '#7a5a1e', who(5));   // a mattress
  rack(8); p.box(0.68, 0.3, min(1.5, long + 0.4), [0, y + 0.08, mid], '#191b1d', { data: [0.7, 8], small: 0.8 });
}
// The skin of a car. kind = 5, or 6 = only its open front door
function skinOf(c, tier) {
  const { places, wide, high } = layout(), { width, height } = c.map.image, P = c.body.attributes.position, N = c.body.attributes.normal, U = c.body.attributes.uv, K = c.plan, low = K.low + 0.09, [d0, d1] = K.doors, sideV = 1 - (c.high + 0.1) * PIXELS / height;
  const seen = new Map(), at = [], normal = [], data = [], tint = [], index = [], rows = new Map();
  const edge = z => { const k = Math.round(z * 1e4); if (!rows.has(k)) rows.set(k, [c.belt(z), c.section(z)[c.pane][1]]); return rows.get(k); };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), side = U.getY(i) > sideV ? sign(P.getX(i - i % 3) + P.getX(i - i % 3 + 1) + P.getX(i - i % 3 + 2)) : 0, u = U.getX(i) * width / (2 * wide), v = (places[c.kind] + (1 - U.getY(i)) * height) / high, key = [x, y, z, u * 9, v * 9, side].map(x => Math.round(x * 2000)).join();
    if (!seen.has(key)) { const [b, t] = edge(z); seen.set(key, data.length); at.push(x, y, z); normal.push(N.getX(i), N.getY(i), N.getZ(i)); data.push([u, v, (z - d0) / (d1 - d0), y < b ? (y - low) / (b - low) : 1 + (y - b) / max(0.02, t - b)]); tint.push([0, side, tier === 'fine' ? 1 : 0]); }
    index.push(seen.get(key));
  }
  return { at, normal, data, tint, index };
}
const put = (p, { at, normal, data, tint, index }, kind) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index); p.put('', g, [0, 0, 0], { kind, each: data, tints: tint }); };
// The front door of the driver, turned around its hinges: the same skin, its inner side and the edge between them
function door(p, c, skin) {
  const K = c.plan, [d0, d1] = K.doors, index = [], half = K.wide / 2, y0 = K.low + 0.09;
  for (let i = 0; i < skin.index.length; i += 3) { const t = skin.index.slice(i, i + 3); if (t.every(j => skin.tint[j][1] < 0) && t.some(j => skin.data[j][2] > -0.1) && t.some(j => skin.data[j][2] < 1.1) && t.some(j => skin.data[j][3] > -0.1) && t.some(j => skin.data[j][3] < 2.1)) index.push(...t); }
  const hinge = [-half + 0.03, 0, d0], move = (list, x = 0) => list.map((v, i) => v - hinge[i % 3] + (i % 3 ? 0 : x)), outer = { ...skin, at: move(skin.at), index }, inner = { at: move(skin.at, 0.07), normal: skin.normal.map(v => -v), data: skin.data, tint: skin.tint.map(([, s, f]) => [2, s, f]), index: index.map((_, i) => index[i - i % 3 + 2 - i % 3]) };
  p.within(hinge, -WIDE, () => {
    put(p, inner, 6);
    const who = { data: [0.1, OPEN] };
    for (const z of [d0, d1]) { const up = c.belt(z) - y0, x = -c.section(z)[4][0] - hinge[0]; p.box(0.075, up, 0.02, [x + 0.035, y0, z - d0 + (z === d0 ? 0.012 : -0.012)], '#3c3d3f', who); }
    p.box(0.08, 0.02, d1 - d0, [-c.section((d0 + d1) / 2)[2][0] - hinge[0] + 0.035, y0, (d1 - d0) / 2], '#3c3d3f', who);
    p.box(0.06, 0.05, 0.4, [0.13, c.belt(0) - 0.28, (d1 - d0) * 0.55], TRIM, who); p.box(0.05, 0.14, 0.6, [0.11, y0 + 0.08, (d1 - d0) * 0.5], TRIM, who);
  });
  return () => p.within(hinge, -WIDE, () => put(p, outer, 6));
}
function shapeOf(p, kind, tier) {
  const c = carShape(kind, FEW[tier]), fine = tier === 'fine', wheels = [], K = c.plan;
  c.parts.forEach(([, material, x, y, z]) => { if (material === 'tyre') wheels.push([x, y, z]); });
  for (const [x, y, z] of wheels) p.within([x + sign(x) * 0.035, y, z], 0, () => wheel(p, y, sign(x), tier));
  if (tier !== 'far' && kind !== 'ambulance') roof(p, c, fine);
  if (tier === 'near') for (const [, material, x, y, z] of c.parts) if (material === 'trim' && y > 0.8 && abs(x) > c.wide / 2 + 0.05) p.box(0.17, K.tall ? 0.24 : 0.13, 0.09, [x, y - 0.07, z], TRIM, { data: [0.5], small: 0.86 });
  if (!fine) { put(p, skinOf(c, tier), 5); return null; }
  for (const [g, material, x, y, z] of c.parts) if (material === 'trim') { g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); p.box(s.x, s.y, s.z, [x, y - s.y / 2, z], TRIM, { data: [0.4], small: 0.9 }); if (s.y > 0.1) p.box(s.x * 0.8, s.y * 0.75, 0.005, [x, y - s.y * 0.37, z + s.z / 2], '#2b3338', { data: [1] }); }
  inside(p, c);
  p.within([0.42, 0.27, c.back - 0.05], [PI / 2, 0, 0], () => p.round(0.032, 0.18, [0, -0.09, 0], RIM, { seg: 10, shine: 0.4 }));
  if (kind !== 'ambulance') p.within([0.3, c.high - 0.03, K.tall ? -0.6 : 0.75], [0.5, 0, 0], () => p.round(0.006, 0.42, [0, 0, 0], TRIM, { seg: 5, top: 0.003 }));
  const skin = skinOf(c, tier), last = door(p, c, skin), from = p.size * 3;
  put(p, skin, 5); last();
  return from;
}

// cars = [{ x, z, turn, tint, burnt, ambulance, kind, own, open }]. A generator, it breathes between shapes
export function* carSheets(cars) {
  const c = new THREE.Color(), list = [], kinds = [];
  for (const kind of KINDS) {
    const all = cars.filter(o => o.kind === kind);
    if (!all.length) continue;
    const at = all.map(o => [o.x, o.z, o.turn + PI, o.own + (o.open ? 1 : 0)]), looks = all.map(o => { c.set(o.burnt ? '#2a2320' : o.tint); return [c.r, c.g, c.b, o.burnt ? 1 : 0]; });   // these look to the other side
    // One shape drawn for those who are in it now
    const crowd = (from, some = false) => {
      const g = new THREE.InstancedBufferGeometry(), place = new THREE.InstancedBufferAttribute(new Float32Array(all.length * 4), 4).setUsage(THREE.DynamicDrawUsage), look = new THREE.InstancedBufferAttribute(new Float32Array(all.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
      for (const n in from.attributes) g.setAttribute(n, from.attributes[n]);
      g.setIndex(from.index); g.setAttribute('place', place); g.setAttribute('look', look);
      let was = null;
      const fill = who => { const key = who.join(); if (key === was) return; was = key; who.forEach((i, n) => { place.array.set(at[i], n * 4); look.array.set(looks[i], n * 4); }); place.needsUpdate = look.needsUpdate = true; g.instanceCount = who.length; };
      fill(some ? all.map((_, i) => i) : []);
      return { shape: g, fill };
    };
    const tiers = {}, glass = [];
    for (const [tier] of TIERS) {
      const p = createPile(), from = shapeOf(p, kind, tier), shape = p.shape(), one = tiers[tier] = crowd(shape, tier === 'near');
      list.push({ shape: one.shape, what: 'cars' });
      if (from !== null) { const { index } = shape, pane = crowd({ attributes: shape.attributes, index: new THREE.BufferAttribute(index.array.slice(from), 1) }); glass.push(pane); list.push({ shape: pane.shape, what: 'carGlass' }); }
      if (tier === 'far') { const s = tiers.shadow = crowd(shape, true); list.push({ shape: s.shape, what: 'carShadows' }); }
      yield;
    }
    kinds.push({ at, tiers, glass });
  }
  const sight = new THREE.Frustum(), both = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 5), eye = new THREE.Vector3();
  function look(camera, high, m) {
    const pixel = 2 / (camera.projectionMatrix.elements[5] * high);   // m in one pixel for every m of distance
    eye.setFromMatrixPosition(camera.matrixWorld);
    sight.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, both.copy(camera.matrixWorld).invert()));
    for (const { at, tiers, glass } of kinds) {
      const who = { fine: [], near: [], far: [], shadow: [] };
      at.forEach(([x, z], i) => {
        ball.center.set(x, 1 - m, z);
        if (!sight.intersectsSphere(ball)) return;
        const size = ball.center.distanceTo(eye) * pixel;
        who[TIERS.find(t => size < t[1])[0]].push(i); if (size < SHADOWS) who.shadow.push(i);
      });
      for (const t in tiers) tiers[t].fill(who[t]);
      for (const g of glass) g.fill(who.fine);
    }
  }
  return { list, look };
}
