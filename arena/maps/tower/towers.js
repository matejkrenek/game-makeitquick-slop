// The two skyscrapers beside the one that is played in. Nobody finished them either: floors behind railings with what was left there, scaffolding behind tarpaulins, flats and offices behind glass, some with the light on, one floor burns
//   const towers = await createTowers(group, materials, person);   towers.update(dt)
// A tower is LOOP metres made once and drawn over and over. The loops the player can come near are FINE, the others the same without small things.
// Its light costs nothing in the game: what lamps, fire and the dark inside do is written into the colours of the vertices when it is made, see lighter()
import * as THREE from 'three';
import { createAfar, pace } from 'engine';
import { NOISE, canvasTexture, createKit, dice } from '../../../duel/maps/large/kit.js';
import { mark } from '../hospital-surfaces.js';
import { STOREY } from './hoist.js';
import { poster } from './posters.js';
import { cyl, shade } from './site.js';

const { PI, sin, cos, abs, max, min, floor, round, hypot } = Math, TIMES = 10, SLAB = 0.28, HIGH = STOREY - SLAB, FAR = 200;
export const LOOP = TIMES * STOREY;
const FINE = [-1, 0, 1], PLAIN = [-3, -2, 2, 3];
// at, size [x, z], floors = its ten storeys from below: o = open and dark, l = open with lamps, t = scaffolding behind tarpaulins, g = glass, b = glass where somebody left the light on, f = something burns.
// front = where the player mostly looks at it from, side = the other wall he sees, signs = posters on the front. The two walls behind are never seen, only their edges
const TOWERS = [
  { at: [-53, 3], size: [19, 26], floors: 'ltofgboltt', seed: 5, front: PI / 2, side: PI, signs: ['fashion', 'mayor'], frame: '#3d4447', fins: null, paint: '#b3861c' },
  { at: [-12, -52], size: [30, 17], floors: 'gbtlogfttl', seed: 9, front: 0, side: PI / 2, signs: ['hugs', 'flip'], frame: '#2c2a27', fins: '#8f6f3c', paint: '#a83c20' }
];
const STEEL = '#8d9598', YELLOW = '#c9a227', WOOD = '#a58c62', GLOWS = new Set(['lit', 'flood', 'flame', 'smoke', 'pane', 'warn']);

// ---- Materials ----
const BANNERS = { help: 0, alive: 1, ratos: 2, sold: 3 };
const banner = (w, h, name) => { const g = new THREE.PlaneGeometry(w, h, 14, 5), { uv, position: p } = g.attributes; for (let i = 0; i < uv.count; i++) { p.setZ(i, 0.05 * sin(uv.getX(i) * 17) * (1 - uv.getY(i) * 0.6)); p.setY(i, p.getY(i) - 0.09 * h * sin(uv.getX(i) * PI) * uv.getY(i)); uv.setY(i, (uv.getY(i) + 3 - BANNERS[name]) / 4); } g.computeVertexNormals(); return g; };
export function neighbourMaterials() {
  const clock = { value: 0 }, air = 'varying vec2 vUv; varying vec3 vTint; void main() { vUv = uv; vTint = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const moving = (fragmentShader, blending) => new THREE.ShaderMaterial({ uniforms: { time: clock }, vertexColors: true, vertexShader: air, fragmentShader: `varying vec2 vUv; varying vec3 vTint; uniform float time;\n${NOISE}\nvoid main() { ${fragmentShader} }`, transparent: true, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide, blending });
  const cloth = canvasTexture(1024, 1024, g => {
    const rnd = dice(613), write = (t, x, y, px, c, wide, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, 0, 0, wide); g.restore(); };
    for (const [i, c] of ['#d8d2c2', '#cfd2cd', '#a3170f', '#20382d'].entries()) { g.fillStyle = c; g.fillRect(0, i * 256, 1024, 256); }
    // Painted by hand with a wide brush, the paint ran down
    for (const [x, t] of [[190, 'H'], [400, 'E'], [600, 'L'], [800, 'P']]) { write(t, x, 122 + rnd.of(-12, 12), 250, '#7c120c', 200, rnd.of(-0.1, 0.1)); for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(124,18,12,0.8)'; g.fillRect(x + rnd.of(-50, 50), 170, rnd.of(3, 8), rnd.of(20, 80)); } }
    write('4 ALIVE', 430, 390, 210, '#1c1e20', 640, -0.03); g.strokeStyle = '#7c120c'; g.lineWidth = 20; g.beginPath(); g.moveTo(150, 440); g.lineTo(262, 330); g.stroke(); write('3', 850, 380, 220, '#7c120c', 200, 0.1);
    write('RATOS BUILDING CO.', 512, 612, 130, '#ece6d6', 940); write('WE NEVER FINISH LATE. WE NEVER FINISH.', 512, 712, 54, '#ece6d6', 900); write('LAST FLATS WITH A VIEW', 512, 860, 112, '#d8c58a', 940); write('NEIGHBOURS KEEP TO THEMSELVES', 512, 960, 60, '#d8c58a', 900);
    for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(52,44,32,${rnd.of(0.02, 0.09)})`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 1024, rnd.of(8, 110), rnd.of(5, 40), rnd() * 3, 0, 7); g.fill(); }
  });
  return {
    pane: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.5, transparent: true, opacity: 0.42, depthWrite: false }), cloth: new THREE.MeshStandardMaterial({ vertexColors: true, map: cloth, roughness: 0.9, side: THREE.DoubleSide }),
    flame: Object.assign(moving(`vec2 p = vec2(vUv.x - 0.5, vUv.y); float s = vTint.x * 40.0, t = time * (1.5 + vTint.y);
      p.x += (cloud2(vec2(p.y * 2.4 - t * 1.3, s)) - 0.5) * 0.55 * p.y; float n = cloud2(vec2(p.x * 5.0 + s, p.y * 3.2 - t * 2.0)) * 0.65 + cloud2(vec2(p.x * 12.0 - s, p.y * 7.0 - t * 3.4)) * 0.35;
      float body = 1.0 - abs(p.x) * (2.5 + p.y * 3.4) - p.y * 0.85, k = smoothstep(0.02, 0.5, body + (n - 0.5) * 0.95) * smoothstep(0.0, 0.05, vUv.y);
      gl_FragColor = vec4(mix(vec3(2.4, 0.42, 0.04), vec3(7.0, 3.4, 0.9), smoothstep(0.35, 1.0, k * (1.25 - p.y))) * k, 1.0);`, THREE.AdditiveBlending), { userData: { clock } }),
    smoke: moving(`float t = time * 0.32, s = vTint.x * 30.0, x = vUv.x - 0.5; x += (cloud2(vec2(vUv.y * 2.2 - t, s)) - 0.5) * 0.34 * vUv.y;
      float n = cloud2(vec2(x * 4.5 + s, vUv.y * 5.0 - t * 2.4)) * 0.6 + cloud2(vec2(x * 11.0, vUv.y * 12.0 - t * 4.0 + s)) * 0.4, wide = 0.16 + 0.32 * vUv.y;
      float k = smoothstep(wide, wide * 0.25, abs(x)) * smoothstep(0.22, 0.72, n) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
      gl_FragColor = vec4(mix(vec3(0.42, 0.13, 0.035), vec3(0.030, 0.034, 0.042), smoothstep(0.0, 0.28, vUv.y)) * (0.6 + 0.7 * n), k * 0.72);`, THREE.NormalBlending)
  };
}

// ---- Light ----
// A kit whose things take light where they are made: the deeper in the house the darker, and lamps = [{ at, color, power }] shine on what looks at them. `inside(lamps, dim, fn)` = other lamps for what fn makes, dim = how much of the sky comes there (null = by the depth)
function lighter(kit, [w, d]) {
  let lamps = [], dim = null;
  const lit = (name, g) => {
    if (GLOWS.has(name)) return g;
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] - FAR, y = p[i + 1], z = p[i + 2] - FAR, deep = max(0, min(w / 2 - abs(x), d / 2 - abs(z)) + 0.1);
      const sky = dim ?? (deep ? 0.05 + 0.85 * Math.exp(-deep * 0.5) : 1);
      let r = sky, e = sky, b = sky;
      for (const l of lamps) { const a = l.x - x, h = l.y - y, q = l.z - z, s = a * a + h * h + q * q, face = (a * n[i] + h * n[i + 1] + q * n[i + 2]) / Math.sqrt(s + 0.01); const k = l.power * (0.12 + 0.88 * max(0, face)) / (s + 0.7) * (face < -0.25 ? 0.2 : 1); r += l.r * k; e += l.g * k; b += l.b * k; }
      c[i] *= r; c[i + 1] *= e; c[i + 2] *= b;
    }
    return g;
  };
  const k = {
    ...kit, put: (name, geo, at, o) => lit(name, kit.put(name, geo, at, { far: true, ...o })),
    box: (name, w, h, d, [x, y, z], { seg = [1, 1, 1], ...o } = {}) => k.put(name, new THREE.BoxGeometry(w, h, d, ...seg), [x, y + h / 2, z], o),
    lamp: (at, color, power) => { const p = kit.place(...at), c = new THREE.Color(color); return { x: p.x - FAR, y: p.y, z: p.z - FAR, r: c.r, g: c.g, b: c.b, power }; },
    inside(more, dark, fn) { const old = [lamps, dim]; [lamps, dim] = [more, dark]; fn(); [lamps, dim] = old; }
  };
  return k;
}
const rod = (k, name, a, b, r, o = {}) => { const [x, y, z] = b.map((v, i) => v - a[i]), long = hypot(x, y, z); k.put(name, new THREE.CylinderGeometry(r, r, long, o.seg ?? 4, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x / long, y / long, z / long))), a.map((v, i) => (v + b[i]) / 2), o); };
// Cloth that hangs: folds down along it, blown out in the middle. loose = m its lower corner is blown up and out
function hanging(w, h, rnd, { fold = 0.05, blow = 0.12, loose = 0, nx = 10, ny = 5 } = {}) {
  const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, a = rnd() * 7, f = rnd.of(4, 6.5);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / h, l = loose * v * v * u * u; p.setXYZ(i, p.getX(i) - l * 0.5, p.getY(i) + l * 0.8, fold * sin(u * f * w + a + v) * (0.35 + v) + blow * sin(PI * u) * sin(PI * v) + l); }
  g.computeVertexNormals();
  return g;
}

// ---- What stands on open floors ----
// Each one around its middle, the wall is in +z. Few triangles: nobody gets nearer than some 15 m
const LEFT = {
  blocks(k, rnd) { k.box('ply', 1.2, 0.12, 1, [0, 0, 0], { tint: '#8f7a5a' }); const n = rnd.of(9, 28); for (let i = 0; i < n; i++) k.box('concrete', 0.38, 0.19, 0.46, [(i % 3 - 1) * 0.39, 0.12 + floor(i / 6) * 0.2, (floor(i / 3) % 2 - 0.5) * 0.48], { tint: shade(rnd, '#a9a59a', 0.14) }); },
  bags(k, rnd) { k.box('ply', 1.3, 0.12, 0.95, [0, 0, 0], { tint: '#8f7a5a' }); for (let i = 0; i < 12; i++) k.put('plastic', new THREE.SphereGeometry(1, 7, 5), [(i % 2 - 0.5) * 0.62, 0.21 + floor(i / 4) * 0.15, (floor(i / 2) % 2 - 0.5) * 0.44], { scale: [0.33, 0.1, 0.23], tint: shade(rnd, '#b9b3a2', 0.1), turn: rnd.of(-0.1, 0.1) }); },
  boards(k, rnd) { for (let i = 0; i < 9; i++) k.box('ply', rnd.of(2.4, 2.9), 0.06, 1.1, [rnd.of(-0.1, 0.1), i * 0.075, 0], { tint: shade(rnd, WOOD, 0.2), turn: rnd.of(-0.03, 0.03) }); },
  tubes(k, rnd) { for (const x of [-1, 1]) k.box('ply', 0.1, 0.1, 1.2, [x, 0, 0], { tint: WOOD }); for (let i = 0; i < 9; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2; cyl(k, 'plastic', 0.13, 3.2, [rnd.of(-0.1, 0.1), 0.23 + row * 0.225, ([0, 1, 2, 3, 0.5, 1.5, 2.5, 1, 2][i] - 1.5) * 0.265], { lie: 'x', seg: 9, tint: '#b0592c' }); } },
  drum(k, rnd) { for (const s of [-1, 1]) cyl(k, 'ply', 0.62, 0.06, [0, 0.62, s * 0.36], { lie: 'z', seg: 18, tint: '#8a7350' }); cyl(k, 'rubber', 0.45, 0.68, [0, 0.62, 0], { lie: 'z', seg: 16, tint: rnd.pick(['#22262a', '#7a2f1c', '#27404f']) }); },
  skip(k, rnd) { for (const s of [-1, 1]) { k.box('rust', 2.4, 1.1, 0.06, [0, 0.12, s * 0.7], { tint: '#c9b58f' }); k.box('rust', 0.06, 1.1, 1.4, [s * 1.2, 0.12, 0], { tint: '#c9b58f' }); for (let i = 0; i < 4; i++) k.box('rust', 0.08, 1, 0.07, [(i - 1.5) * 0.7, 0.14, s * 0.76], { tint: '#a8946e' }); } for (let i = 0; i < 9; i++) k.box(rnd() < 0.5 ? 'ply' : 'concrete', rnd.of(0.3, 1.3), rnd.of(0.05, 0.3), rnd.of(0.1, 0.4), [rnd.of(-0.7, 0.7), rnd.of(0.8, 1.15), rnd.of(-0.4, 0.4)], { tint: shade(rnd, '#968f80', 0.2), turn: [rnd.of(-0.3, 0.3), rnd() * 6, rnd.of(-0.4, 0.4)] }); },
  cabin(k, rnd) { const tint = rnd.pick(['#7a3322', '#33566b', '#5d6a3c']); k.box('painted', 3.4, 2.4, 2, [0, 0.1, 0], { tint, seg: [3, 2, 2] }); for (let i = 0; i < 15; i++) k.box('painted', 0.09, 2.1, 0.05, [(i - 7) * 0.23, 0.25, 1.01], { tint: shade(rnd, tint, 0.06) }); k.box('dark', 0.8, 0.7, 0.03, [0.8, 1.3, 1.05]); k.box('iron', 0.8, 1.95, 0.04, [-0.8, 0.15, 1.05], { tint: '#8b8f8c' }); for (const y of [0.05, 2.45]) k.box('painted', 3.5, 0.1, 2.1, [0, y, 0], { tint: shade(rnd, tint) }); },
  wall(k, rnd) { const n = 9, top = [0, 1, 2, 3, 4].map(() => floor(rnd.of(3, 14))); for (let y = 0; y < 14; y++) for (let x = 0; x < n; x++) if (y < top[floor(x / 2)] + x % 2) k.box('concrete', 0.485, 0.235, 0.2, [(x - 4 + (y % 2) / 2) * 0.5, y * 0.245, 0], { tint: shade(rnd, '#a08f7c', 0.12) }); },
  machine(k, rnd) { const c = rnd.pick(['#b8781a', '#8f3b26', '#c4a31c']); k.box('painted', 1.7, 0.8, 0.9, [0, 0.35, 0], { tint: c }); k.box('painted', 1.2, 0.25, 0.8, [-0.1, 1.15, 0], { tint: shade(rnd, c) }); k.box('dark', 0.7, 0.45, 0.02, [0.3, 0.5, 0.46]); for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) cyl(k, 'rubber', 0.24, 0.16, [x, 0.24, z], { lie: 'z', seg: 12, tint: '#1b1c1d' }); rod(k, 'iron', [0.8, 0.45, 0], [1.7, 0.15, 0], 0.03, { tint: STEEL }); cyl(k, 'iron', 0.05, 0.5, [-0.5, 1.6, 0.2], { seg: 7, tint: '#3a3d3f' }); }
};
// A lamp on three legs, it looks along -z
const flood = (k, [x, y, z], turn) => k.within([x, y, z], turn, () => { for (let i = 0; i < 3; i++) rod(k, 'iron', [0.6 * sin(i * 2.1), 0, 0.6 * cos(i * 2.1)], [0, 1.2, 0], 0.025, { tint: '#23272a' }); rod(k, 'iron', [0, 1.2, 0], [0, 2.1, 0], 0.025, { tint: '#23272a' }); for (const s of [-1, 1]) { k.box('painted', 0.42, 0.32, 0.12, [s * 0.26, 2, 0], { tint: YELLOW }); k.box('flood', 0.36, 0.26, 0.01, [s * 0.26, 2.03, -0.066], { uv: 'own' }); } });

// ---- Walls of a storey ----
// All of them: x along the wall, z = out of the house, 0 = the edge of the floor
function openWall(k, rnd, { long, fine, burnt, seen, paint, clear }) {
  const n = round(long / 2.4), step = long / n, tint = burnt ? '#6a5a30' : YELLOW, broken = seen ? floor(rnd() * n) : -1;
  for (let i = 0; i <= n; i++) k.box('painted', 0.05, 1.15, 0.05, [-long / 2 + min(max(i * step, 0.06), long - 0.06), 0, -0.1], { tint });
  for (let i = 0; i < n; i++) {
    const x = -long / 2 + (i + 0.5) * step;
    if (i === broken) { if (fine) { rod(k, 'painted', [x - step / 2, 1.08, -0.1], [x + 0.2, 0.35, 0.5], 0.022, { tint }); rod(k, 'painted', [x + step / 2, 0.55, -0.1], [x + 0.3, -0.4, 0.25], 0.022, { tint }); } continue; }
    for (const y of [0.55, 1.08]) rod(k, 'painted', [x - step / 2, y, -0.1], [x + step / 2, y, -0.1], 0.022, { tint, seg: 4 });
    k.box('ply', step, 0.16, 0.03, [x, 0, -0.07], { tint: shade(rnd, WOOD, 0.2) });
    if (seen && fine && !burnt && rnd() < 0.7) k.put('net', new THREE.PlaneGeometry(step - 0.06, 0.92), [x, 0.6, -0.06]);
  }
  if (!seen) return;
  // Props under beams of wood that hold the ceiling, foil against the wind
  if (fine) for (const [from, to] of [[-0.48, -0.1], [0.12, 0.46]]) if (rnd() < 0.75) for (const z of [-1.3, -3.2]) { k.box('ply', (to - from) * long, 0.16, 0.09, [(from + to) / 2 * long, HIGH - 0.16, z], { tint: '#b08a4a' }); for (let x = from * long + 0.3; x < to * long; x += 1.5) { rod(k, 'rust', [x, 0, z], [x, 1.8, z], 0.036, { tint: '#d8b9a0', seg: 6 }); rod(k, 'iron', [x, 1.8, z], [x, HIGH - 0.16, z], 0.026, { tint: STEEL }); k.box('iron', 0.14, 0.05, 0.1, [x, 1.76, z], { tint: '#7d6a2e' }); k.box('iron', 0.16, 0.012, 0.16, [x, 0, z], { tint: '#6d7477' }); } }
  const kinds = Object.keys(LEFT);
  let bag = [];
  for (let x = -long / 2 + 2.6; x < long / 2 - 2; x += rnd.of(3.4, 5)) { if (!bag.length) bag = kinds.map(name => [rnd(), name]).sort((a, b) => a[0] - b[0]).map(q => q[1]); const id = bag.pop(); if (fine) k.within([x, 0, id === 'cabin' ? -3.2 : rnd.of(-2.6, -1.5)], rnd.of(-0.2, 0.2), () => LEFT[id](k, rnd)); else k.box('painted', 1.4, 1, 1, [x, 0, -2], { tint: '#7d705c' }); }
  if (!fine) return;
  for (let i = 0; i < 2; i++) if (!burnt) { const x = rnd.of(-0.4, 0.4) * long; k.put('sheet', hanging(2.3, HIGH - 0.3, rnd, { loose: rnd.of(0, 1.3), blow: 0.25 }), [x, HIGH / 2, -0.35]); }
  for (let i = 0; i < 5; i++) { const x = rnd.of(-0.45, 0.45) * long, y = rnd.of(0.5, 1.8); rod(k, 'rubber', [x, HIGH, -0.4], [x + 0.1, HIGH - y, -0.36], 0.018, { tint: '#17191b' }); }
  // A platform for loads sticks out
  const x = rnd.pick([-0.22, 0.2]) * long;
  if (rnd() < 0.8 && !clear) k.within([x, 0, 0], 0, () => { k.box('iron', 3, 0.14, 2.6, [0, -0.15, 1.2], { tint: '#6d7578' }); for (const s of [-1, 1]) { rod(k, 'painted', [s * 1.45, 0, 2.4], [s * 1.45, HIGH, -0.2], 0.03, { tint: paint }); for (const y of [0.5, 1.05]) rod(k, 'painted', [s * 1.46, y, 0], [s * 1.46, y, 2.45], 0.025, { tint: paint }); for (const z of [0.1, 1.3, 2.45]) rod(k, 'painted', [s * 1.46, 0, z], [s * 1.46, 1.08, z], 0.025, { tint: paint }); } for (const y of [0.5, 1.05]) rod(k, 'painted', [-1.46, y, 2.45], [1.46, y, 2.45], 0.025, { tint: paint }); k.within([0, 0, 1.2], 0.1, () => LEFT[rnd.pick(['blocks', 'bags', 'boards'])](k, rnd)); });
}
// Scaffolding with its floors, ladders and braces, and what hangs before it
function scaffold(k, rnd, { long, fine, seen, up, calm }) {
  const n = round(long / 2.6), step = long / n, near = 0.3, off = 1.15, o = { tint: STEEL };
  if (!seen || !fine) { k.put('tarp', new THREE.PlaneGeometry(long, STOREY), [0, STOREY / 2, seen ? off + 0.1 : near], { tint: '#9aa6aa' }); if (seen) for (const s of [-1, 1]) k.put('tarp', new THREE.PlaneGeometry(off, STOREY), [s * long / 2, STOREY / 2, off / 2], { turn: s * PI / 2, tint: '#7f8b90' }); return; }
  for (let i = 0; i <= n; i++) { const x = (i - n / 2) * step; for (const z of [near, off]) rod(k, 'iron', [x, 0, z], [x, STOREY, z], 0.03, o); for (const y of [0.05, 1.85]) rod(k, 'iron', [x, y, near - 0.3], [x, y, off + 0.12], 0.025, o); }
  for (const y of [0.05, 1.05, 1.85, 2.85]) rod(k, 'iron', [-long / 2, y, off], [long / 2, y, off], 0.025, o);
  for (const y of [0.09, 1.89]) for (let i = 0; i < n; i++) for (const z of [0.46, 0.73, 1]) if (rnd() < 0.93) k.box('ply', step - 0.05, 0.045, 0.25, [(i - n / 2 + 0.5) * step, y, z], { tint: shade(rnd, '#9a835c', 0.2) });
  for (let i = 0; i < n; i += 3) { const x = (i - n / 2) * step, s = (up + i) % 2 ? 1 : 0; rod(k, 'iron', [x + s * step, 0, off + 0.04], [x + (1 - s) * step, STOREY, off + 0.04], 0.025, o); }
  const at = (floor(rnd() * n) - n / 2 + 0.5) * step; for (const s of [-1, 1]) rod(k, 'iron', [at + s * 0.2, 0.1, 0.5], [at + s * 0.2, 2.6, 0.95], 0.025, { tint: YELLOW }); for (let i = 1; i < 9; i++) rod(k, 'iron', [at - 0.2, 0.1 + i * 0.28, 0.5 + i * 0.05], [at + 0.2, 0.1 + i * 0.28, 0.5 + i * 0.05], 0.016, { tint: YELLOW });
  // The tarpaulins: one for every bay, some torn off, one is loose and shows what is behind it
  const gone = 1 + floor(rnd() * (n - 2)), loose = (gone + 2 + floor(rnd() * (n - 4))) % n;
  for (let i = 0; i < n; i++) { const x = (i - n / 2 + 0.5) * step, still = calm && abs(x) < calm; if (i === gone && !still) { for (const s of [-1, 1]) k.put('tarp', hanging(0.4, rnd.of(1.2, 2.6), rnd, { nx: 4, fold: 0.1 }), [x + s * (step / 2 - 0.2), STOREY - 0.8, off + 0.1], { tint: '#8b979b' }); continue; } k.put('tarp', hanging(step + 0.08, STOREY, rnd, { loose: still ? 0 : i === loose ? 1.6 : rnd() < 0.25 ? 0.35 : 0, fold: 0.045, blow: still ? 0.05 : rnd.of(0.06, 0.2) }), [x, STOREY / 2, off + 0.09 + (i % 2) * 0.02], { tint: shade(rnd, '#a3afb3', 0.1) }); }
  for (const s of [-1, 1]) k.put('tarp', hanging(off - 0.2, STOREY, rnd, { nx: 6 }), [s * long / 2, STOREY / 2, off / 2 + 0.12], { turn: s * PI / 2, tint: '#93a0a4' });
}
// Glass from floor to ceiling in a frame. on = share of rooms with the light on
function glassWall(k, rnd, { long, fine, seen, on, frame, fins }) {
  const n = round(long / 1.75), step = long / n, metal = { tint: frame }, x = i => (i - n / 2) * step;
  if (!seen) { k.box('sheen', long, STOREY - 0.1, 0.06, [0, -0.1, -0.05], { tint: '#1c262d' }); return; }
  // The band over the edge of the floor, then lower and upper panes
  for (let i = 0; i < n; i++) k.box('painted', step - 0.05, 0.72, 0.05, [x(i + 0.5), -0.42, 0.06], { tint: shade(rnd, fins ? '#4a4338' : '#39464d', 0.1) });
  for (let i = 0; i <= n; i++) { k.box('painted', 0.07, STOREY, 0.16, [x(i), -0.42, 0.05], metal); if (fins && fine) k.box('painted', 0.035, STOREY, 0.24, [x(i), -0.42, 0.22], { tint: fins }); }
  for (const y of [-0.45, 0.28, 1.05, HIGH - 0.17]) k.box('painted', long, 0.06, 0.12, [0, y, 0.05], metal);
  const states = [], rooms = [];
  for (let i = 0; i < n;) { const wide = min(rnd.pick([2, 3, 3, 4]), n - i), a = x(i), b = x(i + wide), free = a > -long / 2 + 4.4 && b < long / 2 - 4.4, lit = free && rnd() < on; if (free) rooms.push({ a, b, lit }); for (let j = 0; j < wide; j++) states.push({ lit, boarded: rnd() < 0.05, gone: rnd() < 0.05, blind: !lit && rnd() < 0.3 ? rnd.of(0.5, 2.4) : 0 }); i += wide; }
  states.forEach(({ lit, boarded, gone, blind }, i) => {
    const u = x(i + 0.5), w = step - 0.09;
    if (boarded) { for (let j = 0; j < 7; j++) k.box('ply', step + rnd.of(-0.1, 0.15), 0.3, 0.03, [u, 0.35 + j * 0.42, 0.13 + j % 2 * 0.02], { tint: shade(rnd, WOOD, 0.25), turn: [0, 0, rnd.of(-0.08, 0.08)] }); return; }
    if (!fine) { k.box(lit ? 'lit' : 'sheen', w, HIGH - 0.5, 0.03, [u, 0.3, -0.04], { tint: lit ? '#6b5334' : '#18222a' }); return; }
    if (blind) k.box('paper', w, blind, 0.02, [u, HIGH - 0.17 - blind, -0.12], { tint: shade(rnd, '#8f8b80', 0.12) });
    // No pane is quite straight, so each one mirrors another piece of the sky
    const pane = (h, y) => k.put('pane', new THREE.PlaneGeometry(w, h), [u, y + h / 2, 0.03], { turn: [rnd.of(-0.012, 0.012), rnd.of(-0.014, 0.014), 0], tint: shade(rnd, lit ? '#1c2a30' : '#31454f', 0.25) });
    pane(0.71, 0.34); if (!gone) pane(HIGH - 1.28, 1.11);
    else k.put('sheet', hanging(w, HIGH - 1.3, rnd, { loose: 0.7, nx: 7 }), [u, 1.1 + (HIGH - 1.3) / 2, 0.1]);
    if (!gone && !lit && rnd() < 0.14) for (const s of [-1, 1]) k.box('paper', 0.05, 1.9, 0.004, [u, 1.2, 0.045], { turn: [0, 0, s * 0.62], tint: '#b9b6a8' });   // tape on new glass
    if (!gone && rnd() < (lit ? 0.24 : 0.08)) k.put('blood', mark(new THREE.PlaneGeometry(0.9, 0.9), rnd.pick(['splash', 'hand', 'wiped'])), [u + rnd.of(-0.2, 0.2), rnd.of(1.3, 1.9), 0.05], { uv: 'own', turn: [0, 0, rnd() * 6] });
  });
  if (fine) for (const o of rooms) if (o.lit) room(k, rnd, o);
}
// A room behind the glass with the light on: a flat or an office somebody left in a hurry
const WALLS = ['#b9a884', '#8fa093', '#a88f80', '#9aa3aa', '#b5b0a2'], CLOTH = ['#6d2f28', '#3f5a52', '#8a7a55', '#4a5468'];
function room(k, rnd, { a, b }) {
  const w = b - a, D = 3.9, x = (a + b) / 2, cold = rnd() < 0.3, office = cold && rnd() < 0.8, wall = rnd.pick(WALLS), light = cold ? '#bcd4f0' : '#ffb868', bulb = k.lamp([x, HIGH - 0.6, -D / 2], light, cold ? 15 : 17);
  k.within([x, 0, 0], 0, () => k.inside([bulb], 0.05, () => {
    k.box('card', w, 0.02, D, [0, 0.005, -D / 2 - 0.1], { tint: office ? '#6a7078' : '#7a5c3c', seg: [4, 1, 4] }); k.box('card', w, 0.03, D, [0, HIGH - 0.05, -D / 2 - 0.1], { tint: '#c9c5ba', seg: [4, 1, 4] });
    k.box('card', w, HIGH, 0.08, [0, 0, -D - 0.1], { tint: wall, seg: [6, 4, 1] }); for (const s of [-1, 1]) k.box('card', 0.08, HIGH, D - 0.2, [s * (w / 2 - 0.04), 0, -D / 2 - 0.15], { tint: wall, seg: [1, 4, 5] });
    // The lamp, a door half open into the dark, pictures
    if (office) for (const s of [-1, 1]) k.box('flood', 1.1, 0.03, 0.28, [s * w * 0.24, HIGH - 0.09, -D / 2], { uv: 'own' }); else { rod(k, 'rubber', [0, HIGH, -D / 2], [0, HIGH - 0.6, -D / 2], 0.012, { tint: '#17191b' }); k.put('lit', new THREE.SphereGeometry(0.17, 10, 7), [0, HIGH - 0.7, -D / 2], { tint: '#ffd9a0', scale: [1, 0.75, 1] }); }
    const door = rnd.pick([-1, 1]) * (w / 2 - 0.8); k.box('dark', 0.85, 2.05, 0.02, [door, 0, -D - 0.045]); for (const s of [-1, 1]) k.box('card', 0.08, 2.1, 0.06, [door + s * 0.46, 0, -D - 0.04], { tint: '#d8d3c6' }); k.within([door + 0.42, 0, -D], 0.9, () => k.box('card', 0.82, 2.03, 0.04, [-0.41, 0, 0.02], { tint: '#d8d3c6' }));
    if (!office) for (let i = 0; i < 2; i++) { const u = -Math.sign(door) * (0.1 + i * 0.75); k.box('ply', 0.55, 0.42, 0.03, [u, 1.6 + rnd.of(-0.1, 0.1), -D - 0.045], { tint: '#4a3a26', turn: [0, 0, rnd.of(-0.12, 0.12)] }); k.box('paper', 0.45, 0.32, 0.01, [u, 1.65, -D - 0.022], { tint: rnd.pick(CLOTH) }); }
    k.put('blood', mark(new THREE.PlaneGeometry(1.5, 1.5), 'splash'), [-Math.sign(door) * 0.4, 1.3, -D - 0.018], { uv: 'own', turn: [0, 0, rnd() * 6] });
    const s = rnd.pick([-1, 1]), side = s * (w / 2 - 0.35);
    if (office) for (let i = 0; i < 2; i++) k.within([(i - 0.5) * w * 0.48, 0, -1.6 - i * 0.7], rnd.of(-0.15, 0.15), () => { k.box('ply', 1.3, 0.04, 0.65, [0, 0.72, 0], { tint: '#a8957a' }); for (const u of [-0.6, 0.6]) k.box('painted', 0.04, 0.72, 0.6, [u, 0, 0], { tint: '#55595c' }); k.box('dark', 0.55, 0.34, 0.03, [0, 0.88, 0]); k.box('dark', 0.05, 0.14, 0.05, [0, 0.76, 0]); k.box('rubber', 0.45, 0.07, 0.45, [0.1, 0.45, 0.7], { tint: '#2f3a44' }); k.box('rubber', 0.43, 0.5, 0.06, [0.1, 0.55, 0.93], { tint: '#2f3a44' }); rod(k, 'iron', [0.1, 0, 0.7], [0.1, 0.45, 0.7], 0.03, { tint: '#3a3d3f' }); });
    else {
      const c = rnd.pick(CLOTH); k.within([-s * 0.2, 0, -D + 0.85], rnd.of(-0.1, 0.1), () => { k.box('paper', 1.8, 0.4, 0.8, [0, 0.05, 0], { tint: c }); k.box('paper', 1.8, 0.8, 0.22, [0, 0.05, -0.36], { tint: c }); for (const u of [-1, 1]) k.box('paper', 0.2, 0.6, 0.8, [u * 0.92, 0.05, 0], { tint: c }); k.box('paper', 0.42, 0.38, 0.14, [0.5, 0.45, -0.16], { tint: '#b9a05c', turn: [-0.2, 0.2, 0.1] }); });
      k.box('ply', 1, 0.05, 0.55, [-s * 0.2, 0.4, -1.75], { tint: '#6b4a2c' }); for (const u of [-0.42, 0.42]) k.box('ply', 0.05, 0.4, 0.45, [-s * 0.2 + u, 0, -1.75], { tint: '#6b4a2c' });
      k.within([s * w * 0.22, 0.2, -1.1], rnd() * 6, () => { k.box('ply', 0.42, 0.04, 0.42, [0, 0, 0], { tint: '#7a5a34', turn: [PI / 2, 0, 0] }); for (const u of [-0.18, 0.18]) for (const v of [-0.18, 0.18]) k.box('ply', 0.035, 0.035, 0.45, [u, v, 0.23], { tint: '#7a5a34' }); });   // a chair that fell over
    }
    // Shelves along the side, curtains at the glass
    k.within([side, 0, -D / 2 - 0.4], -s * PI / 2, () => { k.box('ply', 1.5, 2.1, 0.03, [0, 0, -0.14], { tint: '#5c4128' }); for (const u of [-0.75, 0.75]) k.box('ply', 0.04, 2.1, 0.3, [u, 0, 0], { tint: '#6b4a2c' }); for (let i = 0; i < 5; i++) { k.box('ply', 1.5, 0.035, 0.3, [0, 0.05 + i * 0.5, 0], { tint: '#6b4a2c' }); let u = -0.68; while (i < 4 && u < 0.6) { const q = rnd.of(0.05, 0.16); if (rnd() < 0.7) k.box('paper', q - 0.01, rnd.of(0.22, 0.4), 0.2, [u + q / 2, 0.085 + i * 0.5, 0], { tint: rnd.pick([...CLOTH, '#c9c2ae', '#22262a']), turn: [0, 0, rnd() < 0.2 ? 0.14 : 0] }); u += q; } } });
    if (!office) k.inside([], 0.85, () => { const c = rnd.pick(CLOTH); for (const q of [-1, 1]) k.put('paper', hanging(rnd.of(0.5, 1), HIGH - 0.35, rnd, { nx: 16, ny: 2, fold: 0.07, blow: 0 }), [q * (w / 2 - 0.42), HIGH / 2, -0.28], { tint: c }); k.put('paper', new THREE.PlaneGeometry(w - 0.2, 0.3), [0, HIGH - 0.32, -0.2], { tint: c }); });   // light comes through curtains
  }));
}

// ---- What goes up along the front ----
// A mast of bars with its cage and gates, a chute for rubble
function hoist(k, rnd, { x, out, fine, paint, floors }) {
  const o = { tint: paint }, h = LOOP;
  k.within([x, 0, out + 0.75], 0, () => {
    if (!fine) { for (const s of [-1, 1]) k.box('painted', 0.09, h, 0.09, [s * 0.33, 0, 0.3], o); for (let y = 0; y < h; y += 1.5) k.box('painted', 0.66, 0.06, 0.06, [0, y, 0.3], o); return; }
    const c = [[-0.33, -0.33], [0.33, -0.33], [0.33, 0.33], [-0.33, 0.33]];
    for (const [a, b] of c) k.box('painted', 0.08, h, 0.08, [a, 0, b], { ...o, seg: [1, 20, 1] });
    for (let i = 0; i < h / 1.5; i++) for (let j = 1; j < 4; j++) { const p = c[j], q = c[(j + 1) % 4], y = i * 1.5; rod(k, 'painted', [p[0], y, p[1]], [q[0], y, q[1]], 0.022, { ...o, seg: 4 }); rod(k, 'painted', [p[0], y, p[1]], [q[0], y + 1.5, q[1]], 0.02, { ...o, seg: 4 }); }
    for (let i = 0; i < TIMES; i++) {
      const y = i * STOREY;
      if (i % 2) for (const s of [-1, 1]) rod(k, 'iron', [s * 0.33, y - 0.15, -0.3], [s * 0.9, y - 0.15, -1], 0.035, { tint: STEEL });
      // The way over to the floor and its gate
      if ('ol'.includes(floors[i])) { k.box('iron', 1.6, 0.05, 1.1, [1.5, y - 0.05, -0.45], { tint: '#6d7578' }); for (const s of [-1, 1]) { k.box('painted', 0.05, 1.9, 0.05, [1.5 + s * 0.78, y, 0.05], { tint: YELLOW }); k.box('painted', 0.05, 0.05, 1, [1.5 + s * 0.78, y + 1.05, -0.45], { tint: YELLOW }); } k.put('wire', new THREE.PlaneGeometry(1.5, 1.8), [1.5, y + 0.95, 0.06]); for (const q of [0.03, 0.95, 1.85]) k.box('painted', 1.6, 0.05, 0.05, [1.5, y + q, 0.05], { tint: YELLOW }); }
    }
    // The cage stands where it stopped, its light still burns
    const y = floors.indexOf('o') * STOREY + 0.9, w = 1.5, d = 2.4;
    k.within([1.5, y, 1.5], 0, () => k.inside([k.lamp([0, 2, 0], '#ffd9a0', 4)], 0.7, () => {
      k.box('iron', w, 0.12, d, [0, 0, 0], { tint: '#5a5f61' }); k.box('painted', w + 0.06, 0.1, d + 0.06, [0, 2.35, 0], o); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) k.box('painted', 0.07, 2.35, 0.07, [a * w / 2, 0, b * d / 2], o);
      for (const q of [0.12, 1.1]) { for (const a of [-1, 1]) k.box('painted', 0.05, 0.07, d, [a * w / 2, q, 0], o); for (const b of [-1, 1]) k.box('painted', w, 0.07, 0.05, [0, q, b * d / 2], o); }
      for (const a of [-1, 1]) { k.box('painted', 0.02, 0.95, d, [a * w / 2, 0.15, 0], { tint: shade(rnd, paint) }); k.put('wire', new THREE.PlaneGeometry(d, 1.2), [a * w / 2, 1.75, 0], { turn: PI / 2 }); } k.box('painted', w, 0.95, 0.02, [0, 0.15, d / 2], { tint: shade(rnd, paint) }); k.put('wire', new THREE.PlaneGeometry(w, 1.2), [0, 1.75, d / 2]);
      k.box('flood', 0.5, 0.05, 0.12, [0, 2.28, 0], { uv: 'own' }); k.box('painted', 0.7, 0.55, 0.6, [-0.2, 2.45, 0.4], { tint: '#3d4447' }); for (const s of [-1, 1]) { k.box('iron', 0.3, 0.14, 0.2, [-w / 2 - 0.15, s > 0 ? 2 : 0.3, -1.05], { tint: '#3a3d3f' }); } k.put('blood', mark(new THREE.PlaneGeometry(0.9, 0.9), 'splash'), [0.1, 0.65, d / 2 + 0.014], { uv: 'own' });
    }));
    for (const s of [-1, 1]) rod(k, 'iron', [1.5 + s * 0.15, y + 2.4, 1.5], [1.5 + s * 0.15, h, 1.5], 0.014, { tint: '#3a3d3f', seg: 3 });
    rod(k, 'rubber', [-0.55, 0, 0.2], [-0.55, h, 0.2], 0.03, { tint: '#17191b' });
  });
}
function chute(k, rnd, { x, out, fine }) {
  const long = 1.2, seg = fine ? 14 : 8;
  k.within([x, 0, out + 0.75], 0, () => { for (let i = 0; i < LOOP / long; i++) {
    const y = i * long, tint = shade(rnd, i % 7 === 3 ? '#8f2f1c' : '#c08a1c', 0.12); k.put('plastic', new THREE.CylinderGeometry(0.38, 0.27, long + 0.08, seg, 1, true), [0, y + long / 2, 0], { tint });
    if (!fine) continue;
    cyl(k, 'plastic', 0.4, 0.09, [0, y + long - 0.03, 0], { seg, tint: shade(rnd, '#8a6216', 0.1) }); for (const s of [-1, 1]) { rod(k, 'iron', [s * 0.41, y - 0.12, 0], [s * 0.41, y + long - 0.05, 0], 0.014, { tint: '#6d7477', seg: 3 }); k.box('iron', 0.07, 0.1, 0.1, [s * 0.4, y + long - 0.1, 0], { tint: '#5a5f61' }); }
    if (i % 3 === 0) for (const s of [-1, 1]) rod(k, 'iron', [s * 0.36, y, 0], [s * 0.6, y + 0.2, -0.85], 0.028, { tint: STEEL });
  } });
}
// A cradle on ropes before the glass, for somebody who was cleaning it
function cradle(k, rnd, { x, y, top }) {
  k.within([x, y, 0.95], [0, 0, 0.045], () => { k.box('iron', 4.4, 0.06, 0.7, [0, 0, 0], { tint: '#7f878a' }); for (const s of [-1, 1]) { for (const u of [-2.2, -1.1, 0, 1.1, 2.2]) rod(k, 'iron', [u, 0, s * 0.34], [u, 1.05, s * 0.34], 0.022, { tint: STEEL }); for (const q of [0.5, 1.05]) rod(k, 'iron', [-2.2, q, s * 0.34], [2.2, q, s * 0.34], 0.024, { tint: STEEL }); k.box('painted', 4.4, 0.2, 0.02, [0, 0.03, s * 0.35], { tint: '#a83c20' }); k.box('painted', 0.35, 0.45, 0.5, [s * 2.2, 0.75, 0], { tint: '#39464d' }); } for (const [u, c] of [[-1.2, '#33566b'], [-0.8, '#c9c2ae']]) cyl(k, 'plastic', 0.13, 0.3, [u, 0.21, 0], { r2: 0.16, seg: 10, tint: c }); k.put('blood', mark(new THREE.PlaneGeometry(1.1, 0.5), 'wiped'), [0.7, 0.4, 0.365], { uv: 'own' }); });
  for (const s of [-1, 1]) for (const q of [0, 0.12]) rod(k, 'iron', [x + s * 2.2 + q, y + 1.2 + s * 0.1, 0.95], [x + s * 2.2 + q, top - 0.2, 0.95], 0.013, { tint: '#23272a', seg: 3 });
  for (const s of [-1, 1]) k.box('painted', 0.14, 0.2, 2.6, [x + s * 2.2 + 0.06, top - 0.2, 0], { tint: '#a83c20' });
}
// Nets on arms that catch what falls
function catcher(k, { long }) {
  const n = round(long / 3), step = long / n;
  for (let i = 0; i <= n; i++) { const x = (i - n / 2) * step; rod(k, 'iron', [x, -0.2, 0], [x, 1, 2.9], 0.035, { tint: STEEL }); rod(k, 'iron', [x, 2.6, 0], [x, 1, 2.9], 0.012, { tint: '#23272a', seg: 3 }); }
  for (const [y, z] of [[1, 2.9], [0.4, 1.45]]) rod(k, 'iron', [-long / 2, y, z], [long / 2, y, z], 0.03, { tint: STEEL });
  for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(step, 3.1, 4, 6), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const u = p.getX(j) / step, v = p.getY(j) / 3.1 + 0.5; p.setXYZ(j, p.getX(j), -0.15 + 1.15 * v - 0.4 * sin(PI * v) * cos(PI * u), 0.05 + 2.85 * v); } g.computeVertexNormals(); k.put('net', g, [(i - n / 2 + 0.5) * step, 0, 0]); }
}
// Barrels, boards and flames as high as the ceiling, smoke goes out and up
function blaze(k, rnd, x, fine) {
  k.within([x, 0, -2], 0, () => {
    for (let i = 0; i < 14; i++) k.box('ply', rnd.of(0.8, 2.4), 0.08, 0.14, [rnd.of(-1.4, 1.4), rnd.of(0, 0.6), rnd.of(-0.6, 0.6)], { tint: '#1f1712', turn: [rnd.of(-0.4, 0.4), rnd() * 6, rnd.of(-0.5, 0.5)] });
    for (let i = 0; i < (fine ? 15 : 6); i++) { const h = rnd.of(1.3, 3.1), w = h * rnd.of(0.6, 0.85); k.put('flame', new THREE.PlaneGeometry(w, h), [rnd.of(-2.1, 2.1), h / 2 + 0.05, rnd.of(-0.8, 0.9)], { uv: 'own', turn: rnd.of(-0.5, 0.5), tint: new THREE.Color(rnd(), rnd(), 0) }); }
    for (let i = 0; i < 2; i++) k.put('smoke', new THREE.PlaneGeometry(9, 15), [i * 1.6 - 0.6, 9, 2.9 + i * 0.7], { uv: 'own', turn: [0, i * 0.3 - 0.1, 0], tint: new THREE.Color(rnd(), 0, 0) });
  });
}

// ---- A tower ----
async function loop(m, person, o, fine, rest) {
  const scene = new THREE.Group(), kit = createKit({ scene, person }, m, null, { cell: FAR, afar: createAfar() }), k = lighter(kit, o.size), [w, d] = o.size, { floors, seed, front, side, frame, fins, paint } = o;
  const walls = [[0, w, d], [PI, w, d], [PI / 2, d, w], [-PI / 2, d, w]].map(([turn, long, deep]) => ({ turn, long, out: deep / 2, seen: turn === front || turn === side, front: turn === front }));
  const [main] = walls.filter(v => v.front), on = ({ turn, out }, y, fn) => k.within([sin(turn) * out, y, cos(turn) * out], turn, fn), seg = fine ? 2 : 4;
  for (let i = 0; i < TIMES; i++) {
    const what = floors[i], y = i * STOREY, open = 'olf'.includes(what), rnd = dice(seed * 1009 + i * 131 + 7), blazing = main.long * 0.16;
    kit.within([FAR, 0, FAR], 0, () => {
      // Lamps of this storey: on the front and on the side, before anything they shine on is made
      const lamps = [];
      if (what === 'l') for (const v of walls) if (v.seen) for (const u of [-0.32, 0.02, 0.34]) on(v, y, () => lamps.push(k.lamp([u * v.long, 2.3, -2.6], rnd() < 0.75 ? '#ffb765' : '#d5e2ff', 24)));
      if (what === 'f') on(main, y, () => { for (const [u, h] of [[-1, 0.9], [1, 1.5]]) lamps.push(k.lamp([blazing + u, h, -1.8], '#ff5a14', 38)); });
      k.inside(lamps, null, () => {
        const sx = max(2, round(w / seg)), sz = max(2, round(d / seg)), bare = open || fine;
        k.box('concrete', w, SLAB, d, [0, y - SLAB, 0], { tint: '#99968d', seg: [bare ? sx : 1, 1, bare ? sz : 1] });
        k.within([0, y, 0], 0, () => {
          // Columns along the edges and inside, beams between them, the core with its doors
          const nx = round(w / 6.4), nz = round(d / 6.4), at = (v, n, long) => (v / n - 0.5) * (long - 1.5);
          for (let a = 0; a <= nx; a++) for (let b = 0; b <= nz; b++) { const x = at(a, nx, w), z = at(b, nz, d), rim = !a || !b || a === nx || b === nz; if (rim || fine && open && !(abs(x) < w * 0.2 && abs(z) < d * 0.2)) k.box('concrete', 0.6, HIGH, 0.6, [x, 0, z], { tint: '#9d9a91', seg: [1, fine ? 4 : 2, 1] }); }
          if (open) { for (const s of [-1, 1]) { k.box('concrete', w - 1.5, 0.34, 0.4, [0, HIGH - 0.34, s * (d / 2 - 0.75)], { tint: '#8f8c84', seg: [fine ? sx : 2, 1, 1] }); k.box('concrete', 0.4, 0.34, d - 1.5, [s * (w / 2 - 0.75), HIGH - 0.34, 0], { tint: '#8f8c84', seg: [1, 1, fine ? sz : 2] }); } if (fine) for (let a = 1; a < nx; a++) k.box('concrete', 0.36, 0.3, d - 2, [at(a, nx, w), HIGH - 0.3, 0], { tint: '#8f8c84', seg: [1, 1, sz] }); }
          k.box('concrete', w * 0.36, HIGH, d * 0.36, [0, 0, 0], { tint: '#8d8a82', seg: fine && open ? [6, 4, 6] : [1, 1, 1] });
          if (fine && open) for (const v of walls) if (v.seen) k.within([sin(v.turn) * v.out * 0.36, 0, cos(v.turn) * v.out * 0.36], v.turn, () => { for (const u of [-1.7, 0.2, 1.8]) { k.box('dark', 1.05, 2.15, 0.02, [u, 0, 0.015]); k.box('iron', 1.25, 0.1, 0.1, [u, 2.15, 0.03], { tint: '#6d7477' }); for (const s of [-1, 1]) k.box('iron', 0.1, 2.15, 0.1, [u + s * 0.57, 0, 0.03], { tint: '#6d7477' }); } k.box('stripes', 1.2, 0.14, 0.03, [0.2, 0.95, 0.06]); });
        });
        for (const v of walls) on(v, y, () => {
          const p = { long: v.long, seen: v.seen, fine, frame, fins, paint, up: i, calm: !v.front ? 0 : floors.startsWith('tt', i) || floors.startsWith('tt', i - 1) ? 9.5 : 6.5, clear: v.front && floors.startsWith('tt', (i + TIMES - 2) % TIMES) };
          if (open) openWall(k, rnd, { ...p, burnt: what === 'f' && v.front }); else if (what === 't') scaffold(k, rnd, p); else glassWall(k, rnd, { ...p, on: what === 'b' ? 0.8 : 0.3 });
          if (!v.seen) return;
          if (what === 'l') { for (const u of [-0.32, 0.02, 0.34]) if (fine) flood(k, [u * v.long, 0, -2.4], rnd.of(-0.6, 0.6) + PI * floor(rnd() * 2)); else k.box('flood', 0.8, 0.26, 0.05, [u * v.long, 2, -2.4], { uv: 'own' });
            // Bulbs on a cable that sags from beam to beam
            if (fine) for (let u = -v.long / 2 + 1; u < v.long / 2 - 2; u += 2.2) { const y = q => HIGH - 0.42 - 0.22 * sin(PI * q); for (let j = 0; j < 4; j++) rod(k, 'rubber', [u + j * 0.55, y(j / 4), -0.9], [u + (j + 1) * 0.55, y((j + 1) / 4), -0.9], 0.013, { tint: '#17191b', seg: 3 }); k.put('flood', new THREE.SphereGeometry(0.055, 7, 5), [u + 1.1, HIGH - 0.72, -0.9], { uv: 'own' }); } }
          if (!v.front) return;
          if (what === 'f') { blaze(k, rnd, blazing, fine); if (fine) k.put('grime', mark(new THREE.PlaneGeometry(7, 3.6), 'dirt'), [blazing, STOREY + 0.9, 0.12], { uv: 'own', tint: '#1a1512' }); }
          // Two posters hang before two storeys of tarpaulins and have their own lamps
          if (i === floors.indexOf('tt') + 1) o.signs.forEach((name, j) => k.within([(j - (o.signs.length - 1) / 2) * 8.6, 0, 0], 0, () => {
            const z = 1.62;
            k.inside([-1.9, 1.9].map(u => k.lamp([u, 5.6, z + 1.9], '#ffe0b0', 11)), 0.8, () => { k.box('iron', 7, 9.2, 0.1, [0, -4.3, z - 0.07], { tint: '#2a2e30' }); k.put('pasted', poster(name, 6.7), [0, 0.3, z], { uv: 'own' }); for (const s of [-1, 1]) { k.box('iron', 0.12, 9.3, 0.16, [s * 3.47, -4.35, z], { tint: '#5a5f61' }); k.box('iron', 7.05, 0.12, 0.16, [0, s * 4.58 + 0.24, z], { tint: '#5a5f61' }); } });
            for (const u of [-1.9, 1.9]) { rod(k, 'iron', [u, 4.9, z], [u, 5.4, z + 1.1], 0.03, { tint: '#3a3d3f' }); k.box('painted', 0.8, 0.12, 0.22, [u, 5.36, z + 1.1], { tint: '#23272a' }); k.box('flood', 0.7, 0.02, 0.16, [u, 5.335, z + 1.1], { uv: 'own' }); }
          }));
          if (!fine) return;
          if (i === floors.lastIndexOf('o')) { k.put('cloth', banner(4.6, 1.15, 'help'), [-v.long * 0.12, 0.55, 0.06], { uv: 'own' }); catcher(k, { long: v.long - 7 }); }
          if (i === floors.lastIndexOf('l')) k.put('cloth', banner(3.8, 0.95, 'alive'), [-v.long * 0.36, 0.6, 0.06], { uv: 'own' });
          if (i === floors.indexOf('g')) cradle(k, rnd, { x: v.long * 0.24, y: 0.7, top: 2 * STOREY });
          if (i === floors.indexOf('t')) k.put('cloth', banner(9, 2.25, fins ? 'sold' : 'ratos'), [v.long * 0.08, 2, 1.62], { uv: 'own' });
        });
      });
    });
    await rest();
  }
  kit.within([FAR, 0, FAR], 0, () => on(main, 0, () => { const rnd = dice(seed), u = main.long / 2 - 2; hoist(k, rnd, { x: -u - 0.6, out: 0.8, fine, paint, floors }); chute(k, rnd, { x: u, out: 1, fine }); }));
  await rest();
  await kit.finish();
  for (const { geometry } of scene.children) geometry.runs.bulky = 0;   // so far away that finding out first what hides what costs more than it saves
  return scene.children.slice();
}
let made = null;   // the shapes are the same on every floor, so they are made once for the page
// Drawn in this order, all before what is see-through near the player
const LATER = { pane: -5, sheet: -4, net: -4, wire: -4, blood: -3, grime: -3, smoke: -2, flame: -1 };
export async function createTowers(scene, m, person, afar) {
  const rest = pace();
  if (!made) { const all = []; for (const o of TOWERS) for (const [fine, where] of [[true, FINE], [false, PLAIN]]) { all.push({ o, where, parts: await loop(m, person, o, fine, rest) }); await rest(); } made = all; }
  for (const { o, where, parts } of made) {
    for (const { geometry, name } of parts) for (const i of where) {
      const mesh = new THREE.Mesh(geometry, m[name]);
      mesh.name = name; mesh.position.set(o.at[0] - FAR, i * LOOP, o.at[1] - FAR); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.renderOrder = LATER[name] ?? 0;
      scene.add(mesh);
      for (const _ of afar.add(mesh)) await rest();
    }
  }
  return { update(dt) { const { clock } = m.flame.userData; clock.value = (clock.value + dt) % 600; } };
}
