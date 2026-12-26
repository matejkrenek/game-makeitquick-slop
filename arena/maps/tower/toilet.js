// The portable toilet of the site: a cabin of moulded plastic one can walk into, with a door that opens and shuts, see arena/uses.js
//   toilet(kit, rnd, { theme }) draws all that stands still, around its middle, its front looks along z;   its walls are PIECES.toilet in plan.js
//   const toilets = await createToilets(stage, materials, plan);   toilets.uses, toilets.surround(gun), toilets.update(dt, those who are there, say)
import * as THREE from 'three';
import { canvasTexture, createKit, dice, upright } from '../../../duel/maps/large/kit.js';
import { mark } from '../hospital-surfaces.js';
import { corners, form, mould, rod } from '../shapes.js';
import { pipe } from '../things.js';
import { PIECES } from './plan.js';

const { PI, abs, cos, exp, floor, hypot, max, min, sin } = Math;
const [[W, , D]] = PIECES.toilet, FLOOR = 0.1, TOP = 2.1, FRONT = D / 2;
const DOOR = { wide: 0.78, low: 0.12, high: 1.94, thick: 0.045 }, HINGE = [-DOOR.wide / 2, FRONT - 0.035];
const WIDEST = 1.82, AWAY = -50;   // radians the door opens, where its wall waits meanwhile
const COLOURS = [['#1f6a94', '#2f86b4'], ['#2f7a55', '#439a6e'], ['#a8501f', '#c8692e']];   // walls and door, one kind of them on a floor
const INSIDE = '#a4aaa4', GREY = '#30363a', PALE = '#d3d8d4', STEEL = '#b4babc';

// A flat ring w x h, `rim` wide and d thick, with round corners inside and outside, facing z
const frames = new Map();
function rimOf(w, h, d, rim, r) {
  const key = [w, h, d, rim, r].join();
  if (!frames.has(key)) {
    const e = 0.004, path = (what, a, b, q) => what.setFromPoints(corners(a, b, q, 5).map(p => new THREE.Vector2(...p))), shape = path(new THREE.Shape(), w - 2 * e, h - 2 * e, r); shape.holes.push(path(new THREE.Path(), w - 2 * rim + 2 * e, h - 2 * rim + 2 * e, max(0.004, r - rim / 2)));
    frames.set(key, new THREE.ExtrudeGeometry(shape, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 2 }).translate(0, 0, e - d / 2));
  }
  return frames.get(key);
}

// ---- What is written on it: 8 pictures, each 512 px ----
const PICTURES = ['logo', 'people', 'free', 'taken', 'card', 'rules', 'tally', 'knock'], WIDE = 4, HIGH = 2;
const picture = (w, h, name) => { const i = PICTURES.indexOf(name), g = new THREE.PlaneGeometry(w, h), { uv } = g.attributes; for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + i % WIDE) / WIDE, (uv.getY(k) + HIGH - 1 - floor(i / WIDE)) / HIGH); return g; };
export const toiletSheet = () => canvasTexture(2048, 1024, g => {
  const rnd = dice(911), INK = '#17242c', WHITE = '#eef1ec';
  const text = (t, x, y, px, color, { weight = 700, wide = 470, align = 'center', font = '"Barlow Condensed", "Arial Narrow", sans-serif' } = {}) => { g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `${weight} ${px}px ${font}`; g.fillText(t, x, y, wide); };
  const round = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); }, disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
  const line = (c, w, ...points) => { g.beginPath(); g.lineCap = g.lineJoin = 'round'; points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const at = (name, fn) => { const i = PICTURES.indexOf(name); g.save(); g.translate(i % WIDE * 512, floor(i / WIDE) * 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); fn(); g.restore(); };
  // Scratches that let the plastic through
  const worn = n => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { const x = rnd() * 512, y = rnd() * 512, a = rnd() * 7, l = rnd.of(10, 90); line(`rgba(0,0,0,${rnd.of(0.3, 0.9)})`, rnd.of(1, 4), [x, y], [x + cos(a) * l, y + sin(a) * l]); } g.globalCompositeOperation = 'source-over'; };
  g.clearRect(0, 0, 2048, 1024);
  at('logo', () => { round(16, 96, 480, 320, 44, WHITE); round(30, 110, 452, 292, 34, INK); text('LAST STOP', 256, 214, 128, '#f2c230', { wide: 410 }); g.fillStyle = WHITE; g.fillRect(66, 282, 380, 6); text('PORTABLE TOILETS', 256, 338, 58, WHITE, { wide: 390 }); worn(16); });
  at('people', () => {
    round(26, 26, 460, 460, 40, WHITE); g.fillStyle = INK; g.fillRect(253, 70, 6, 372);
    for (const [x, skirt] of [[146, false], [366, true]]) {
      disc(x, 116, 32, INK);
      if (skirt) { g.beginPath(); g.moveTo(x - 24, 162); g.lineTo(x + 24, 162); g.lineTo(x + 66, 328); g.lineTo(x - 66, 328); g.fillStyle = INK; g.fill(); line(INK, 18, [x - 32, 174], [x - 66, 268]); line(INK, 18, [x + 32, 174], [x + 66, 268]); } else { round(x - 38, 158, 76, 156, 20, INK); line(INK, 20, [x - 52, 176], [x - 52, 282]); line(INK, 20, [x + 52, 176], [x + 52, 282]); }
      for (const s of [-1, 1]) line(INK, 26, [x + s * 19, 310], [x + s * 19, 430]);
    }
    worn(10);
  });
  for (const [name, word, c] of [['free', 'VACANT', '#2f8f4a'], ['taken', 'OCCUPIED', '#b3201a']]) at(name, () => { round(0, 0, 512, 512, 0, c); text(word, 256, 262, 150, WHITE, { wide: 440 }); });
  at('card', () => {
    round(46, 20, 420, 472, 10, '#e8e4d2'); round(46, 20, 420, 84, 10, '#23573c'); text('CLEANED', 256, 64, 66, WHITE);
    for (let i = 0; i < 7; i++) { const y = 150 + i * 48; line('#8b8874', 2, [66, y + 22], [446, y + 22]); if (i > 3) continue; text(['MON', 'TUE', 'WED', 'THU'][i], 74, y, 40, '#33322b', { align: 'left', weight: 600 }); line('#27406e', 4, ...Array.from({ length: 9 }, (_, k) => [220 + k * 21, y + (k % 2 ? 11 : -11) * rnd()])); }
    text('NOBODY CAME BACK', 256, 440, 40, '#8f1710', { weight: 600 });
  });
  at('rules', () => { round(30, 90, 452, 332, 22, '#d9a514'); round(44, 104, 424, 304, 14, INK); text('LOCK THE DOOR', 256, 176, 82, '#d9a514', { wide: 390 }); text('IT WILL NOT HELP', 256, 268, 70, WHITE, { wide: 390 }); text('PLEASE KNOCK, DO NOT BITE', 256, 352, 42, WHITE, { weight: 600, wide: 390 }); worn(9); });
  // Scratched and written inside by who waited there
  at('tally', () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { if (j === 2 && i === 2) continue; const x = 60 + i * 146, y = 80 + j * 128; for (let k = 0; k < 4; k++) line('#23201c', 7, [x + k * 22 + rnd.of(-4, 4), y + rnd.of(-6, 6)], [x + k * 22 + rnd.of(-5, 5), y + 82 + rnd.of(-6, 6)]); line('#23201c', 7, [x - 16, y + 68], [x + 84, y + 14]); } });
  at('knock', () => { g.save(); g.translate(256, 250); g.rotate(-0.09); const o = { font: '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Barlow Condensed", sans-serif', weight: 700 }; text('THEY DO', 0, -104, 98, '#16181a', o); text('NOT KNOCK', 0, 0, 92, '#16181a', o); line('#8d140e', 9, [-190, 66], [-40, 54], [190, 70]); text('stay quiet', 0, 128, 72, '#16181a', { ...o, weight: 400 }); g.restore(); });
});

// ---- What stands still ----
export function toilet(kit, rnd, { theme = 0 }) {
  const [wall] = COLOURS[theme % COLOURS.length], o = { tint: wall }, dim = { tint: '#' + new THREE.Color(wall).multiplyScalar(0.72).getHexString() }, high = TOP - FLOOR, side = W / 2, back = -D / 2;
  // A skid with pockets for a fork, a floor with studs, a step with a strip of rubber
  for (const x of [-0.5, 0, 0.5]) kit.box('plastic', 0.16, 0.075, D - 0.02, [x, 0, 0], { tint: GREY, edge: 0.012 });
  for (const z of [-0.45, 0.45]) kit.box('plastic', W - 0.04, 0.03, 0.2, [0, 0.03, z], { tint: '#22272a', edge: 0.008 });
  kit.box('plastic', W, 0.028, D, [0, FLOOR - 0.03, 0], { tint: GREY, edge: 0.01 });
  for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) kit.put('rubber', new THREE.CylinderGeometry(0.012, 0.016, 0.005, 8), [(i - 6) * 0.08, FLOOR + 0.0005, 0.52 - j * 0.085 - (i % 2) * 0.04], { tint: '#3d4447' });
  kit.box('rubber', DOOR.wide - 0.02, 0.008, 0.05, [0, FLOOR - 0.003, FRONT - 0.03], { tint: '#17191a', edge: 0.003 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { kit.box('iron', 0.09, 0.012, 0.07, [a * (side + 0.02), 0, b * 0.42], { tint: '#8d9598', edge: 0.003 }); kit.put('iron', new THREE.CylinderGeometry(0.013, 0.013, 0.016, 6), [a * (side + 0.035), 0.018, b * 0.42], { tint: STEEL }); }
  // Walls: a sheet, outside ribs pressed into it in two fields, inside smooth and pale. Slots for air under the roof
  const slots = (long, y) => Array.from({ length: 5 }, (_, i) => [0, y + i * 0.042, long, 0.02]);
  const sheet = (long, at, turn, vents) => kit.within(at, turn, () => {
    const h = high, holes = vents ? slots(long * 0.62, h / 2 - 0.27) : [];
    kit.put('plastic', mould(long, h, 0.022, { r: 0.012, holes, soft: 0.004, n: 3 }), [0, h / 2, 0.018], o); kit.put('plastic', mould(long, h, 0.012, { r: 0.012, holes, soft: 0.003, n: 3 }), [0, h / 2, -0.012], { tint: INSIDE });
    for (const [y, tall] of [[0.09, 0.72], [0.93, 0.66]]) {
      const n = Math.round((long - 0.26) / 0.088);
      kit.put('plastic', rimOf(long - 0.14, tall + 0.06, 0.012, 0.028, 0.05), [0, y + tall / 2, 0.032], o);
      for (let i = 0; i <= n; i++) kit.put('plastic', mould(0.045, tall - 0.05, 0.02, { r: 0.02, soft: 0.007, n: 3 }), [(i / n - 0.5) * (long - 0.28), y + tall / 2, 0.031], i % 2 ? o : { tint: '#' + new THREE.Color(wall).multiplyScalar(1.07).getHexString() });
    }
    for (const y of [0.02, 0.85, 1.65]) kit.put('plastic', mould(long - 0.02, 0.05, 0.016, { r: 0.02, soft: 0.005, n: 3 }), [0, y + 0.02, 0.034], dim);
    if (vents) for (const v of slots(long * 0.62, h - 0.27)) kit.put('plastic', new THREE.BoxGeometry(long * 0.62, 0.004, 0.034), [0, v[1] + 0.006, 0.006], { ...dim, turn: [0.6, 0, 0] });
  });
  for (const s of [-1, 1]) sheet(D - 0.1, [s * (side - 0.034), FLOOR, 0], s * PI / 2, true);
  sheet(W - 0.1, [0, FLOOR, back + 0.034], PI, false);
  // Posts at the corners, round outside, bolts in them
  for (const a of [-1, 1]) for (const b of [-1, 1]) { kit.put('plastic', mould(0.085, 0.085, high, { r: 0.03, soft: 0.004 }), [a * (side - 0.043), FLOOR + high / 2, b * (FRONT - 0.043)], { ...dim, turn: [PI / 2, 0, 0] }); for (const y of [0.3, 0.95, 1.6, 2]) kit.put('iron', upright([[0, 0.007], [0.008, 0.005], [0.011, 0]], 10), [a * (side - 0.001), y, b * (FRONT - 0.045)], { tint: STEEL, turn: [0, 0, -a * PI / 2] }); }
  // The front around the door
  const jamb = (W - DOOR.wide) / 2;
  for (const s of [-1, 1]) { const x = s * (DOOR.wide + jamb) / 2; kit.put('plastic', mould(jamb - 0.004, high, 0.04, { r: 0.01, soft: 0.006, n: 3 }), [x, FLOOR + high / 2, FRONT - 0.03], o); kit.put('plastic', mould(0.07, high - 0.3, 0.02, { r: 0.03, soft: 0.007 }), [x, FLOOR + high / 2 - 0.02, FRONT - 0.006], dim); kit.box('plastic', 0.018, high - 0.02, 0.03, [s * (DOOR.wide / 2 - 0.004), FLOOR, FRONT - 0.078], { tint: '#1b1f21', edge: 0.004 }); }
  kit.box('plastic', DOOR.wide + 0.04, TOP - DOOR.low - DOOR.high + 0.01, 0.055, [0, DOOR.low + DOOR.high + 0.005, FRONT - 0.035], { ...dim, edge: 0.008 });
  // The roof lets some light through: a dome with ribs over a frame
  kit.put('plastic', rimOf(W + 0.03, D + 0.03, 0.05, 0.08, 0.07), [0, TOP - 0.005, 0], { ...dim, turn: [PI / 2, 0, 0] });
  const dome = (u, v, out) => { const x = 2 * u - 1, z = 1 - 2 * v, k = (1 - x ** 6) * (1 - z ** 6); return [x * (W / 2 - 0.02), TOP + 0.012 + out + 0.15 * k ** 0.6 + 0.012 * k * (abs((u * 6) % 1 - 0.5) > 0.3 ? 1 : 0), z * (D / 2 - 0.02)]; };
  kit.put('dome', form((u, v) => dome(u, v, 0), 36, 14), [0, 0, 0], { tint: '#eef2ee' }); kit.put('dome', form((u, v) => dome(1 - u, v, -0.008), 36, 14), [0, 0, 0], { tint: '#dfe6e2' });
  // The pipe that lets the smell out, over the roof with a cap
  const [px, pz] = [side - 0.17, back + 0.17]; kit.put('plastic', new THREE.CylinderGeometry(0.045, 0.045, 1.72, 18), [px, 1.5, pz], { tint: '#c4cac6' }); for (const y of [0.9, 1.6]) kit.put('plastic', new THREE.CylinderGeometry(0.052, 0.052, 0.03, 18), [px, y, pz], { tint: '#9da39f' });
  kit.put('plastic', upright([[0, 0.05], [0.05, 0.042], [0.078, 0.004], [0.074, 0]], 20), [px, 2.375, pz], { tint: GREY }); for (let i = 0; i < 3; i++) kit.put('plastic', new THREE.CylinderGeometry(0.005, 0.005, 0.05, 6), [px + 0.045 * cos(i * 2.1), 2.36, pz + 0.045 * sin(i * 2.1)], { tint: GREY });

  // ---- Inside ----
  const seat = 0.5, z0 = back + 0.055, z1 = -0.12, mid = (z0 + z1) / 2, y = FLOOR + seat;
  kit.put('plastic', mould(W - 0.13, seat, z1 - z0, { r: 0.02, soft: 0.012, holes: [] }), [0, FLOOR + seat / 2, mid], { tint: '#4a5256' });
  kit.put('plastic', mould(W - 0.32, seat - 0.16, 0.014, { r: 0.05, soft: 0.006 }), [0, FLOOR + seat / 2 - 0.01, z1 + 0.004], { tint: '#424a4e' });
  // The hole goes down into the dark, a seat around it, its lid stands up against the wall
  const oval = (a, b, n = 28) => Array.from({ length: n }, (_, i) => { const t = i * 2 * PI / n; return [a * cos(t), b * sin(t) * (sin(t) > 0 ? 1 : 1.12)]; }), at = [-0.04, mid + 0.02];
  const plate = (a, b, d, hole) => { const s = new THREE.Shape(oval(a, b).map(p => new THREE.Vector2(...p))); if (hole) s.holes.push(new THREE.Path(oval(...hole).map(p => new THREE.Vector2(...p)))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }); };
  kit.put('dark', new THREE.CircleGeometry(0.135, 26).rotateX(-PI / 2), [at[0], y + 0.002, at[1]], { tint: '#0b1016' });
  kit.put('plastic', plate(0.19, 0.2, 0.014, [0.115, 0.135]).rotateX(-PI / 2), [at[0], y + 0.007, at[1]], { tint: '#1c2022' });
  kit.put('plastic', plate(0.188, 0.196, 0.01).translate(0, 0.21, 0), [at[0], y + 0.03, z0 + 0.03], { tint: '#1c2022', turn: [-0.1, 0, 0] });
  for (const s of [-1, 1]) kit.put('plastic', new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10).rotateZ(PI / 2), [at[0] + s * 0.08, y + 0.022, z0 + 0.035], { tint: '#2b3033' });
  // Paper: two rolls on a rod, the end of one hangs down. A basin for those who stand, a bottle on the wall
  const L = -(side - 0.052);
  kit.box('plastic', 0.03, 0.2, 0.34, [L + 0.015, 0.86, 0.04], { tint: '#6d7679', edge: 0.008 });
  rod(kit, [[L + 0.02, 0.98, 0.18], [L + 0.085, 0.98, 0.18], [L + 0.085, 0.98, -0.1], [L + 0.02, 0.98, -0.1]], 0.006, { name: 'iron', tint: STEEL, r: 0.02 });
  for (const [z, r] of [[-0.03, 0.055], [0.1, 0.034]]) { kit.put('card', new THREE.CylinderGeometry(r, r, 0.105, 24).rotateX(PI / 2), [L + 0.085, 0.985, z], { tint: '#ecebe4' }); for (const s of [-1, 1]) kit.put('card', new THREE.CylinderGeometry(0.02, 0.02, 0.002, 14).rotateX(PI / 2), [L + 0.085, 0.985, z + s * 0.053], { tint: '#6e5a40' }); }
  kit.put('card', form((u, v) => [L + 0.141 + 0.012 * sin(v * 5), 0.7 + 0.285 * v, 0.02 - 0.1 * u + 0.012 * sin(v * 7)], 1, 8), [0, 0, 0], { tint: '#ecebe4' }); kit.put('card', form((u, v) => [L + 0.14 + 0.012 * sin(v * 5), 0.7 + 0.285 * v, -0.08 + 0.1 * u + 0.012 * sin(v * 7)], 1, 8), [0, 0, 0], { tint: '#dddcd4' });
  const R = side - 0.052;
  kit.put('plastic', form((u, v) => { const t = PI * (u - 0.5), k = 0.45 + 0.55 * v ** 0.6; return [R - 0.15 * cos(t) * k, 0.72 + 0.34 * v - 0.05 * cos(t) * v, 0.26 - 0.13 * sin(t) * (0.6 + 0.4 * v)]; }, 18, 10), [0, 0, 0], { tint: '#8c9598' }); kit.put('plastic', form((u, v) => { const t = PI * (0.5 - u), k = 0.45 + 0.55 * v ** 0.6; return [R - 0.138 * cos(t) * k, 0.735 + 0.325 * v - 0.05 * cos(t) * v, 0.26 - 0.118 * sin(t) * (0.6 + 0.4 * v)]; }, 18, 10), [0, 0, 0], { tint: '#5d666a' });
  kit.put('plastic', mould(0.3, 0.44, 0.012, { r: 0.05 }), [R - 0.004, 0.95, 0.26], { tint: '#8c9598', turn: -PI / 2 }); kit.put('plastic', pipe([[R - 0.06, 0.75, 0.26], [R - 0.05, 0.62, 0.24], [R - 0.035, 0.5, 0.1], [R - 0.05, 0.45, -0.1]], 0.018, 10, 14), [0, 0, 0], { tint: '#6d7679' });
  kit.put('plastic', mould(0.11, 0.2, 0.075, { r: 0.02, soft: 0.01 }), [R - 0.036, 1.42, 0.12], { tint: PALE, turn: -PI / 2 }); kit.box('plastic', 0.05, 0.03, 0.06, [R - 0.085, 1.33, 0.12], { tint: '#2a6f9c', edge: 0.008 }); kit.put('plastic', mould(0.05, 0.09, 0.004, { r: 0.01, soft: 0.001 }), [R - 0.0755, 1.45, 0.12], { tint: '#9fc4d8', turn: -PI / 2 });
  // Written on the walls, and what is left of who was here last
  const glued = (w, h, name, at, turn = 0) => kit.put('loo', picture(w, h, name), at, { uv: 'own', turn });
  for (const s of [-1, 1]) glued(0.46, 0.46, 'logo', [s * (side + 0.0085), 1.36, 0.02], s * PI / 2);
  glued(0.42, 0.42, 'logo', [0, 1.36, back - 0.0085], PI);
  glued(0.2, 0.2, 'card', [R - 0.001, 1.72, 0.32], -PI / 2); glued(0.3, 0.3, 'tally', [L + 0.001, 1.45, 0.14], PI / 2); glued(0.34, 0.34, 'knock', [-0.24, 1.52, z0 - 0.0018]);
  const stain = (name, what, w, h, at, turn) => kit.put(name, mark(new THREE.PlaneGeometry(w, h), what), at, { uv: 'own', turn });
  stain('grime', 'dirt', 0.9, 0.7, [0, FLOOR + 0.007, 0.2], [-PI / 2, 0, 0]);
  for (const s of [-1, 1]) stain('grime', 'run', 0.8, 0.9, [s * (side + 0.008), 0.62, rnd.of(-0.1, 0.1)], s * PI / 2);
  if (rnd() < 0.7) { stain('blood', 'splash', 0.7, 0.7, [rnd.of(0, 0.2), 1.35, z0 - 0.0015], 0); stain('blood', 'pool', 0.6, 0.5, [rnd.of(-0.15, 0.15), FLOOR + 0.008, 0.18], [-PI / 2, 0, 0]); for (const v of [1.05, 1.24]) stain('blood', 'hand', 0.2, 0.2, [R - 0.001, v, rnd.of(0.44, 0.5)], [0, -PI / 2, rnd.of(-0.6, 0.6)]); stain('dried', 'wiped', 0.5, 0.3, [0.1, 0.009, FRONT + 0.32], [-PI / 2, 0, 1.5]); }
}

// The door around its hinge: it goes along x, its outside looks along z
function leaf(kit, theme) {
  const [, paint] = COLOURS[theme % COLOURS.length], o = { tint: paint }, dim = { tint: '#' + new THREE.Color(paint).multiplyScalar(0.75).getHexString() }, { wide, high, thick } = DOOR, w = wide - 0.012, mid = wide / 2;
  const slots = Array.from({ length: 5 }, (_, i) => [0, high / 2 - 0.25 + i * 0.036, 0.42, 0.017]);
  kit.put('plastic', mould(w, high, 0.026, { r: 0.02, holes: slots, soft: 0.006 }), [mid, high / 2, 0.009], o); kit.put('plastic', mould(w - 0.004, high - 0.004, 0.014, { r: 0.02, holes: slots, soft: 0.004 }), [mid, high / 2, -0.012], { tint: INSIDE });
  for (const s of slots) kit.put('plastic', new THREE.BoxGeometry(0.42, 0.004, 0.03), [mid, high / 2 + s[1] + 0.004, 0.002], { ...dim, turn: [0.6, 0, 0] });
  // Pressed fields, ribs below and a frame above for the signs
  for (const [y, tall, r] of [[0.07, 0.66, 0.05], [0.8, 0.78, 0.06]]) kit.put('plastic', rimOf(w - 0.09, tall, 0.014, 0.03, r), [mid, y + tall / 2, 0.026], o);
  for (let i = 0; i < 7; i++) kit.put('plastic', mould(0.046, 0.55, 0.018, { r: 0.02, soft: 0.007, n: 3 }), [mid + (i - 3) * 0.082, 0.4, 0.025], dim);
  // Hinges: straps with bolts around a pin
  for (const y of [0.2, 0.95, 1.7]) { kit.put('iron', mould(0.12, 0.05, 0.006, { r: 0.012, soft: 0.002 }), [0.066, y, 0.026], { tint: '#8d9598' }); kit.put('iron', new THREE.CylinderGeometry(0.011, 0.011, 0.075, 14), [0, y, 0.026], { tint: STEEL }); for (const x of [0.05, 0.1]) kit.put('iron', upright([[0, 0.005], [0.006, 0.004], [0.008, 0]], 10), [x, y, 0.029], { tint: STEEL, turn: [PI / 2, 0, 0] }); }
  // The latch: a pull outside, a plate that says whether somebody is there, a slide inside
  const lx = wide - 0.085;
  kit.put('plastic', mould(0.1, 0.27, 0.014, { r: 0.022, soft: 0.004 }), [lx, 1.0, 0.029], { tint: '#1d2124' });
  rod(kit, [[lx, 0.9, 0.03], [lx, 0.9, 0.075], [lx, 1.0, 0.075], [lx, 1.0, 0.03]], 0.0085, { name: 'iron', tint: '#cfd4d5', r: 0.022, seg: 12 });
  kit.put('iron', mould(0.082, 0.05, 0.005, { r: 0.012, soft: 0.0015, holes: [[0, 0, 0.068, 0.034]] }), [lx, 1.085, 0.038], { tint: '#cfd4d5' });
  kit.box('iron', 0.17, 0.035, 0.012, [lx - 0.01, 0.985, -0.025], { tint: '#8d9598', edge: 0.003 }); kit.box('iron', 0.05, 0.02, 0.016, [wide - 0.02, 0.9925, -0.034], { tint: STEEL, edge: 0.003 }); kit.put('plastic', new THREE.CylinderGeometry(0.014, 0.017, 0.035, 16).rotateX(PI / 2), [lx - 0.04, 1.0025, -0.048], { tint: '#a3201a' });
  // A hook for a coat, a mirror, a spring
  rod(kit, [[mid, 1.6, -0.018], [mid, 1.6, -0.06], [mid, 1.55, -0.07], [mid, 1.54, -0.09], [mid, 1.57, -0.1]], 0.006, { name: 'iron', tint: STEEL, r: 0.015 }); kit.put('iron', new THREE.CylinderGeometry(0.022, 0.022, 0.005, 16).rotateX(PI / 2), [mid, 1.6, -0.02], { tint: '#8d9598' });
  kit.put('plastic', mould(0.24, 0.3, 0.008, { r: 0.03, soft: 0.003 }), [mid, 1.32, -0.022], { tint: '#2b3033' }); kit.put('sheen', mould(0.215, 0.275, 0.003, { r: 0.024, soft: 0.001 }), [mid, 1.32, -0.0265], { tint: '#9fb0b6' });
  // Signs, dirt, a hand that did not get in
  const put = (w, h, name, at, turn = 0) => kit.put('loo', picture(w, h, name), at, { uv: 'own', turn });
  put(0.3, 0.3, 'people', [mid - 0.04, 1.36, 0.0232]); put(0.34, 0.34, 'rules', [mid - 0.06, 1.05, 0.0232]); put(0.24, 0.24, 'card', [mid, 0.86, -0.0197], PI);
  const stain = (name, what, w, h, at, turn) => kit.put(name, mark(new THREE.PlaneGeometry(w, h), what), at, { uv: 'own', turn });
  stain('grime', 'run', 0.6, 0.7, [mid, 0.4, 0.0355], 0); stain('blood', 'hand', 0.2, 0.2, [lx - 0.12, 1.2, 0.0236], [0, 0, 0.5]); stain('blood', 'wiped', 0.34, 0.16, [lx - 0.13, 1.08, 0.0238], [0, 0, 1.3]);
}

// ---- What moves ----
const RIPS = 1.35, PATIENCE = 0.35;   // m from the middle of the cabin where a zombie tears it open when somebody hides there, s it takes
export async function createToilets({ scene, person }, m, plan) {
  const all = [];
  for (const it of plan.items ?? []) if (it.id === 'toilet') {
    const root = new THREE.Group(), door = new THREE.Group(), kit = createKit({ scene: door, person: { solid: () => ({}) } }, m, null, { quiet: ['loo', 'blood', 'dried', 'grime'] }), s = Math.round(sin(it.turn)), c = Math.round(cos(it.turn));
    root.position.set(it.at[0], 0, it.at[1]); root.rotation.y = it.turn; door.position.set(HINGE[0], DOOR.low, HINGE[1]); root.add(door); scene.add(root);
    leaf(kit, plan.theme); await kit.finish();
    const plates = ['free', 'taken'].map(name => { const o = new THREE.Mesh(picture(0.068, 0.034, name), m.loo); o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); o.position.set(DOOR.wide - 0.085, 1.085, 0.0372); o.raycast = () => {}; door.add(o); return o; });
    const target = new THREE.Mesh(new THREE.BoxGeometry(DOOR.wide, DOOR.high, DOOR.thick).translate(DOOR.wide / 2, DOOR.high / 2, 0), new THREE.MeshBasicMaterial({ visible: false })); door.add(target);
    const world = (x, z) => [it.at[0] + x * c + z * s, it.at[1] - x * s + z * c], local = ({ x, z }) => { const u = x - it.at[0], v = z - it.at[1]; return [u * c - v * s, u * s + v * c]; };
    const [a, b] = [world(-DOOR.wide / 2, FRONT - 0.075), world(DOOR.wide / 2, FRONT)], wall = person.solid({ min: [min(a[0], b[0]), 0, min(a[1], b[1])], max: [max(a[0], b[0]), TOP, max(a[1], b[1])], surface: 'plastic' });
    const at = world(0, FRONT), mouth = { x: at[0], y: 1.1, z: at[1] };
    let angle = 0, speed = 0, said = [], waits = 0, solid = true, free = false;
    const block = on => { solid = on; const now = on && !free; wall.min.y = now ? 0 : AWAY - 1; wall.max.y = now ? TOP : AWAY; }, show = () => { door.rotation.y = -angle; root.updateMatrixWorld(true); };
    const within = p => { const [u, v] = local(p); return abs(u) < W / 2 && abs(v) < D / 2 && (p.y ?? 0) < 1; }, between = p => { const [u, v] = local(p); return abs(u) < DOOR.wide / 2 + 0.3 && abs(v - FRONT + 0.04) < 0.34 && (p.y ?? 0) < 2; };
    const one = {
      at, reach: 1.75, state: 0, target, says: () => one.state ? 'Close the door' : 'Open the door', may: ({ position }) => position.y < 1 && abs(speed) < 1.5,
      set(to, quick = false) { one.state = to; waits = 0; if (quick) { angle = to ? WIDEST : 0; speed = 0; said = []; block(!to); show(); } else { speed = to ? 2.2 : -1; said.push(to ? 'open' : 'close'); } },
      opened(on) { free = on; block(solid); },
      // Nobody is safe in there: whoever comes for them tears the door open
      forced(dt, zombies, people) {
        if (one.state || angle > 0.05 || !people.some(p => within(p.position)) || !zombies.some(o => hypot(o.position.x - it.at[0], o.position.z - it.at[1]) < RIPS)) { waits = 0; return null; }
        return (waits += dt) > PATIENCE ? 1 : null;
      },
      update(dt, who, say) {
        for (const way of said) say?.('toilet-door', { way }, mouth);
        said = [];
        const to = one.state ? WIDEST : 0, moving = angle !== to || speed;
        if (moving) {
          // Pushed open and slowed by the end of its strap, pulled shut by a spring until it hits the frame
          speed += ((to - angle) * (one.state ? 34 : 26) - speed * (one.state ? 7 : 5.5)) * dt; angle += speed * dt;
          if (angle < 0) { angle = 0; if (speed < -0.6) say?.('toilet-door', { way: 'shut', force: min(1, -speed / 5) }, mouth); speed = -speed * 0.22; if (speed < 0.3) speed = 0; }
          if (abs(angle - to) < 0.002 && abs(speed) < 0.02) { angle = to; speed = 0; }
          show();
        }
        // Nobody is caught in it: it is a wall again once the way through it is clear
        const shut = !one.state && angle < 0.25;
        if (shut !== solid && (!shut || !who.some(between))) block(shut);
        const taken = !one.state && who.some(within);
        plates[0].visible = !taken; plates[1].visible = taken;
      }
    };
    plates[1].visible = false; show();
    all.push(one);
  }
  return { uses: all, surround(gun) { for (const { target } of all) gun.target(target, 'plastic', { still: false }); }, update(dt, who = [], say = null) { const step = min(dt, 0.05); if (step > 0) for (const one of all) one.update(step, who, say); } };
}
