// Racks of glass on the building site: a frame of steel like an A on wheels, on either side of it something else leans: bare panes, double glazing, finished windows or what is left of a pane.
// All glass is `kit.pane`: a bullet cracks it, the next one or a kick breaks it, and what is stuck to it goes with it. Bullets meet the steel just as it is drawn, for people there are the boxes of PIECES in plan.js: a low base and the frame, in front of it the panes themselves
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { bar, pipe } from '../things.js';
import { corners, sweep } from '../shapes.js';
import { PIECES } from './plan.js';

const { PI, sin, cos, atan2, hypot } = Math, BLACK = '#1b1d1f', STEEL = '#8d9598', PALE = '#c4c8c5', EDGE = '#2f7f6c', CORK = '#a9763f';
const BASE = 0.2, TALL = 1.56, LEAN = 0.085, FOOT = 0.19;   // m: top of the ledge, length of the slope, rad it leans, how far the slope begins from the middle
const cyl = (kit, name, r, long, at, { lie = '', seg = 12, r2 = r, ...o } = {}) => { const g = new THREE.CylinderGeometry(r2, r, long, seg); if (lie === 'x') g.rotateZ(PI / 2); if (lie === 'z') g.rotateX(PI / 2); kit.put(name, g, at, o); };

// ---- What is printed ----
// One sheet of labels, [x, y, w, h] in px of 1024 x 512
const LABELS = { fragile: [0, 0, 384, 256], unit: [384, 0, 384, 256], note: [768, 0, 256, 362], plate: [0, 256, 384, 256], maker: [384, 256, 384, 128], pass: [384, 384, 256, 128] };
function label(w, h, name) { const [x, y, a, b] = LABELS[name], g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * a) / 1024, 1 - (y + (1 - uv.getY(i)) * b) / 512); return g; }
export const labelSheet = () => canvasTexture(1024, 512, g => {
  const rnd = dice(909);
  const text = (t, x, y, px, color = BLACK, { weight = 700, wide = 340, align = 'center' } = {}) => { g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `${weight} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, x, y, wide); };
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const codes = (x, y, w, h) => { for (let u = x; u < x + w;) { const a = rnd.of(1.5, 6); rect(BLACK, u, y, a, h); u += a + rnd.of(1.5, 5); } };
  const at = (name, back, fn) => { const [x, y, w, h] = LABELS[name]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); rect(back, 0, 0, w, h); fn(w, h); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(70,58,38,${rnd.of(0.03, 0.12)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(8, 60), rnd.of(4, 24), rnd() * 3, 0, 7); g.fill(); } g.restore(); };
  // A broken wine glass and two arrows, as on every box of glass
  at('fragile', '#b3261a', (w, h) => {
    rect('#ece6d6', 14, 14, w - 28, h - 28); const c = '#b3261a';
    g.fillStyle = c; g.beginPath(); g.moveTo(56, 44); g.lineTo(144, 44); g.quadraticCurveTo(146, 118, 106, 128); g.lineTo(106, 172); g.lineTo(134, 184); g.lineTo(66, 184); g.lineTo(94, 172); g.lineTo(94, 128); g.quadraticCurveTo(54, 118, 56, 44); g.fill(); line('#ece6d6', 6, [104, 42], [92, 66], [112, 82], [98, 104]);
    for (const x of [212, 300]) { line(c, 16, [x, 176], [x, 78]); line(c, 16, [x - 28, 84], [x, 52], [x + 28, 84]); } line(c, 8, [184, 192], [330, 192]); text('FRAGILE. SO ARE YOU', w / 2, 219, 34, c);
  });
  at('unit', '#e6e6df', w => {
    rect('#1f5a78', 0, 0, w, 50); text('PANE & SUFFERING', w / 2, 28, 38, '#e8ecee'); for (const [i, [a, b]] of [['SIZE', '1000 x 1400'], ['BUILD', '4-16-4 ARGON'], ['FLOOR', '27 / WEST']].entries()) { text(a, 18, 78 + i * 32, 23, '#555d60', { align: 'left', weight: 600, wide: 80 }); text(b, 104, 78 + i * 32, 31, BLACK, { align: 'left', wide: 260 }); }
    codes(20, 170, 250, 52); text('6 660130 270013', 145, 238, 21, BLACK, { weight: 600 }); line('#1f5a78', 7, [300, 222], [300, 178], [352, 178], [352, 222], [300, 222]); line('#1f5a78', 5, [326, 178], [326, 222]);
  });
  at('note', '#dfd9c6', (w, h) => {
    text('DELIVERY NOTE', w / 2, 34, 34, BLACK, { wide: 220 }); rect(BLACK, 18, 56, w - 36, 3); for (let i = 0; i < 6; i++) { rect('#8b8778', 18, 98 + i * 30, w - 36, 1.5); text(['6 x clear 10 mm', '4 x double unit', '2 x window', '1 x returned', '1 x bitten', ''][i], 22, 85 + i * 30, 23, '#33302a', { align: 'left', weight: 600, wide: 200 }); }
    text('RECEIVED BY', 22, 286, 19, '#555044', { align: 'left', weight: 600 }); line('#23408a', 3, [92, 318], [108, 296], [116, 324], [132, 300], [140, 322], [168, 304], [176, 318], [226, 300]); g.fillStyle = 'rgba(120,20,12,0.6)'; g.beginPath(); g.ellipse(48, h - 22, 30, 20, 0.4, 0, 7); g.fill();
  });
  at('plate', '#d9a514', (w, h) => { line(BLACK, 8, [14, 14], [w - 14, 14], [w - 14, h - 14], [14, h - 14], [14, 14]); text('GLASS RACK', w / 2, 58, 62); rect(BLACK, 30, 92, w - 60, 5); text('MAX 2 x 450 KG', w / 2, 132, 50); text('LOAD BOTH SIDES EVENLY', w / 2, 180, 32, BLACK, { weight: 600 }); text('DO NOT RIDE', w / 2, 217, 32, '#8f1710'); });
  at('maker', '#1c4f78', (w, h) => { text('RATOS GLAZING', w / 2, 50, 56, '#e8ecee'); text('WE SEE RIGHT THROUGH YOU', w / 2, 98, 29, '#b9cadb', { weight: 600 }); });
  at('pass', '#2f6a3f', w => { text('PASSED', w / 2, 46, 58, '#e8ecee', { wide: 230 }); text('CHECKED TWICE, CRACKED ONCE', w / 2, 98, 21, '#cfe0d2', { weight: 600, wide: 236 }); });
});

// ---- What leans there ----
// Everything is drawn on the slope: x along the rack, y up from the ledge, z out of it, 0 = the rubber it leans on
// A band around a pane, on(name, geometry, at, o) puts it down
function band(on, name, w, h, wide, deep, [x, y, z], o) {
  for (const s of [-1, 1]) { on(name, new THREE.BoxGeometry(wide, h, deep), [x + s * (w - wide) / 2, y + h / 2, z], o); on(name, new THREE.BoxGeometry(w - 2 * wide, wide, deep), [x, y + h / 2 + s * (h - wide) / 2, z], o); }
}
// Black cups with a handle, forgotten on the glass
function cups(on, x, y, z, turn) {
  const c = cos(turn), s = sin(turn), at = (u, d) => [x + u * c, y + u * s, z + d];
  for (const u of [-0.13, 0.13]) {
    on('rubber', new THREE.CylinderGeometry(0.05, 0.062, 0.016, 24).rotateX(PI / 2), at(u, 0.008), { tint: BLACK }); on('plastic', new THREE.CylinderGeometry(0.03, 0.044, 0.026, 20).rotateX(PI / 2), at(u, 0.028), { tint: '#c0561b' });
    on('plastic', new THREE.BoxGeometry(0.022, 0.07, 0.01), at(u * 1.3, 0.048), { tint: BLACK, turn: [0, 0, turn] });
  }
  on('plastic', sweep([[-0.13, 0.036], [-0.1, 0.062], [-0.05, 0.072], [0.05, 0.072], [0.1, 0.062], [0.13, 0.036]].map(([u, d]) => new THREE.Vector3(...at(u, d))), corners(0.03, 0.022, 0.009, 2)), [0, 0, 0], { tint: BLACK });
}
const tape = (on, w, h, [x, y, z], tint) => { for (const s of [-1, 1]) on('plastic', new THREE.BoxGeometry(hypot(w, h) * 0.94, 0.045, 0.0008), [x, y + h / 2, z + s * 0.0004], { tint, turn: [0, 0, s * atan2(h, w)] }); };

const LOADS = {
  // Bare panes, cork between them, their cut edges green
  sheets(kit, rnd) {
    let z = 0.006;
    for (let i = 0, n = 4; i < n; i++, z += 0.027) {
      const w = 2.14 - i * 0.09 - rnd.of(0, 0.07), h = 1.46 - i * 0.08 - rnd.of(0, 0.07), x = rnd.of(-0.05, 0.05), last = i === n - 1;
      kit.pane('pane', w, h, 0.01, [x, 0, z], { teeth: 'none', tint: '#b9d8cd', on: add => {
        band(add, 'sheen', w + 0.002, h + 0.001, 0.007, 0.0104, [x, 0, z], { tint: EDGE });
        if (!last) { for (const a of [-1, 1]) for (const y of [0.09, h * 0.5, h - 0.12]) add('ply', new THREE.BoxGeometry(0.035, 0.035, 0.016), [x + a * (w / 2 - 0.06), y, z + 0.0132], { tint: CORK }); return; }
        const front = z + 0.0058;
        add('labels', label(0.24, 0.16, 'fragile'), [x - w / 2 + 0.46, h - 0.2, front], { uv: 'own', turn: [0, 0, rnd.of(-0.05, 0.05)] }); add('labels', label(0.12, 0.06, 'pass'), [x + w / 2 - 0.16, 0.13, front], { uv: 'own' });
        if (rnd() < 0.5) tape(add, w * 0.62, h * 0.74, [x + 0.1, h * 0.12, front], '#b8a34e'); else cups(add, x + rnd.of(0.05, 0.3), h * 0.58, z + 0.005, rnd.of(-0.25, 0.25));
      } });
    }
  },
  // Double glazing: two panes with a frame of aluminium between them, black around it
  units(kit, rnd) {
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      const w = 1 - rnd.of(0, 0.04), h = 1.4 - i * 0.12 - rnd.of(0, 0.05), x = s * 0.53 + rnd.of(-0.015, 0.015), z = 0.02 + i * 0.042;
      kit.pane('pane', w, h, 0.028, [x, 0, z], { teeth: 'none', tint: '#c4dcd4', on: add => {
        band(add, 'rubber', w + 0.002, h + 0.001, 0.012, 0.0285, [x, 0, z], { tint: '#141516' }); band(add, 'iron', w - 0.022, h - 0.022, 0.009, 0.019, [x, 0.011, z], { tint: '#b4babc' });
        for (const a of [-1, 1]) for (const y of [0.02, h - 0.05]) add('plastic', new THREE.BoxGeometry(0.05, 0.05, 0.034), [x + a * (w / 2 - 0.02), y + 0.015, z], { tint: '#2f6fa8' });   // caps on the corners
        if (i) { add('labels', label(0.21, 0.14, 'unit'), [x - 0.24, h - 0.17, z + 0.0148], { uv: 'own', turn: [0, 0, rnd.of(-0.04, 0.04)] }); if (rnd() < 0.5) add('labels', label(0.12, 0.06, 'pass'), [x + 0.3, 0.12, z + 0.0148], { uv: 'own' }); }
      } });
    }
  },
  // Windows ready to be put in: a frame with two wings, handles, foil still on the frame
  windows(kit, rnd) {
    const w = 2.06, h = 1.42, z = 0.05, tint = rnd.pick(['#d9dbd6', '#33393c', '#6a4a30']), o = { tint, edge: 0.005, hit: 'plastic' }, wing = (w - 0.12) / 2;
    for (const s of [-1, 1]) { kit.box('plastic', 0.06, h, 0.075, [s * (w / 2 - 0.03), 0, z], o); kit.box('plastic', w - 0.12, 0.06, 0.075, [0, s < 0 ? 0 : h - 0.06, z], o); }
    for (const s of [-1, 1]) {
      const x = s * wing / 2, tall = h - 0.12;
      for (const a of [-1, 1]) { kit.box('plastic', 0.07, tall - 0.006, 0.07, [x + a * (wing / 2 - 0.037), 0.063, z + 0.014], o); kit.box('plastic', wing - 0.144, 0.07, 0.07, [x, a < 0 ? 0.063 : h - 0.133, z + 0.014], o); }
      const a = wing - 0.144, b = tall - 0.146;
      band((...p) => kit.put(...p), 'rubber', a, b, 0.006, 0.074, [x, 0.133, z + 0.014], { tint: BLACK });
      kit.pane('pane', a, b, 0.024, [x, 0.133, z + 0.012], { teeth: 'all', tint: '#c4dcd4', on: add => { band(add, 'iron', a - 0.012, b - 0.012, 0.008, 0.016, [x, 0.139, z + 0.012], { tint: '#a4abad' }); if (s < 0) add('labels', label(0.21, 0.14, 'unit'), [x, 0.133 + b - 0.13, z + 0.0246], { uv: 'own' }); else if (rnd() < 0.6) tape(add, a * 0.8, b * 0.7, [x, 0.133 + b * 0.15, z + 0.0246], '#3f77a8'); } });
      for (const y of [0.18, h - 0.28]) cyl(kit, 'iron', 0.011, 0.09, [s * (w / 2 - 0.062), y + 0.05, z + 0.046], { tint: PALE });
    }
    // The bar in the middle, the handle on it, blue foil that comes off
    kit.box('plastic', 0.05, h - 0.13, 0.012, [0, 0.065, z + 0.055], o); kit.box('iron', 0.026, 0.07, 0.008, [0.036, h / 2 - 0.035, z + 0.053], { tint: PALE, edge: 0.003 }); cyl(kit, 'iron', 0.009, 0.03, [0.036, h / 2, z + 0.068], { lie: 'z', tint: PALE }); kit.box('iron', 0.02, 0.125, 0.012, [0.036, h / 2 - 0.115, z + 0.082], { tint: PALE, edge: 0.004 });
    for (const y of [0.012, h - 0.05]) kit.box('plastic', w * 0.94, 0.036, 0.0015, [0, y, z + 0.0385], { tint: '#3f77a8', edge: 0 }); kit.put('plastic', pipe([[w * 0.47, h - 0.03, z + 0.04], [w * 0.49, h - 0.09, z + 0.075], [w * 0.475, h - 0.17, z + 0.06], [w * 0.485, h - 0.24, z + 0.085]], 0.007, 5, 14), [0, 0, 0], { tint: '#3f77a8', scale: [1, 1, 1] });
  },
  // One whole pane and before it what is left of another one, its pieces on the ledge
  broken(kit, rnd) {
    const w = 2.04, h = 1.42, z = 0.006;
    kit.pane('pane', w, h, 0.01, [0, 0, z], { teeth: 'none', tint: '#b9d8cd', on: add => { band(add, 'sheen', w + 0.002, h + 0.001, 0.007, 0.0104, [0, 0, z], { tint: EDGE }); add('labels', label(0.24, 0.16, 'fragile'), [0.52, h - 0.2, z + 0.0058], { uv: 'own', turn: [0, 0, 0.04] }); } });
    const top = [[-0.98, 0]], n = 13, side = rnd.pick([-1, 1]); for (let i = 0; i <= n; i++) { const k = i / n; top.push([-0.98 + 1.96 * k, 0.1 + 0.78 * (side > 0 ? k : 1 - k) ** 2 + (i % 2 ? 0.13 : 0) * rnd.of(0.4, 1.3)]); } top.push([0.98, 0]);
    const piece = (points, at, turn) => kit.put('shard', new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(...p))), { depth: 0.008, bevelEnabled: false }), at, { turn, uv: 'own' });
    piece(top, [0, 0, z + 0.02]);
    for (let i = 1; i < top.length - 2; i++) { const [a, b] = [top[i], top[i + 1]]; kit.put('sheen', new THREE.BoxGeometry(hypot(b[0] - a[0], b[1] - a[1]), 0.004, 0.0085), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + 0.024], { turn: [0, 0, atan2(b[1] - a[1], b[0] - a[0])], tint: EDGE }); }
    for (let i = 0; i < 16; i++) { const r = rnd.of(0.025, 0.085), a = rnd() * 6; piece([0, 2.3, 4.1].map(q => [cos(a + q) * r, sin(a + q) * r * 0.8]), [rnd.of(-1, 1), 0.004 + i * 0.0012, rnd.of(0.06, 0.16)], [-PI / 2 + rnd.of(-0.1, 0.1), 0, 0]); }
  }
};

// ---- The rack ----
export function glass(kit, rnd) {
  const [[w, , d], [, h]] = PIECES.glass, tint = rnd.pick(['#35566f', '#8a3f2c', '#4d6a4a', '#a8842c']), paint = { tint, edge: 0.005, hit: 'metal' }, iron = { tint: STEEL, edge: 0.003 }, feet = [-w / 2 + 0.07, -0.4, 0.4, w / 2 - 0.07];
  // The base: a frame of tubes, pockets for a forklift, four wheels, two of them with a brake
  for (const s of [-1, 1]) kit.box('painted', w - 0.02, 0.055, 0.055, [0, 0.115, s * (d / 2 - 0.05)], paint);
  for (const x of feet) kit.box('painted', 0.055, 0.055, d - 0.14, [x, 0.115, 0], paint);
  for (const x of [-0.62, 0.62]) { for (const y of [0.105, 0.165]) kit.box('painted', 0.19, 0.008, d - 0.02, [x, y, 0], paint); for (const a of [-1, 1]) kit.box('painted', 0.008, 0.066, d - 0.02, [x + a * 0.091, 0.106, 0], paint); for (const s of [-1, 1]) kit.box('dark', 0.172, 0.05, 0.002, [x, 0.114, s * (d / 2 - 0.0105)], { edge: 0 }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) kit.within([a * (w / 2 - 0.13), 0, b * (d / 2 - 0.12)], rnd.of(-0.7, 0.7), () => {
    cyl(kit, 'rubber', 0.046, 0.03, [0, 0.046, 0], { lie: 'z', seg: 20, tint: BLACK }); cyl(kit, 'iron', 0.026, 0.033, [0, 0.046, 0], { lie: 'z', seg: 14, tint: PALE }); cyl(kit, 'iron', 0.007, 0.06, [0, 0.046, 0], { lie: 'z', seg: 6, tint: BLACK });
    for (const s of [-1, 1]) kit.box('iron', 0.036, 0.07, 0.004, [0.004, 0.036, s * 0.023], iron); kit.box('iron', 0.08, 0.008, 0.07, [0, 0.104, 0], iron); if (a > 0) kit.box('painted', 0.05, 0.007, 0.036, [-0.062, 0.078, 0], { tint: '#a32618', edge: 0.002, turn: [0, 0, 0.35] });
  });
  // Where forks and boots took the paint off
  for (let i = 0; i < 14; i++) { const s = rnd.pick([-1, 1]), long = rnd.of(0.03, 0.16); kit.box(rnd() < 0.5 ? 'rust' : 'iron', long, rnd.of(0.006, 0.02), 0.001, [rnd.of(-1.08, 1.08), rnd.of(0.12, 0.148), s * (d / 2 - 0.022)], { tint: '#9a9a94', edge: 0 }); }
  // Two slopes that meet on top
  const [one, other] = rnd() < 0.5 ? ['sheets', rnd.pick(['units', 'windows', 'broken'])] : ['units', rnd.pick(['sheets', 'windows', 'broken'])], poles = rnd() < 0.5;
  for (const [i, s] of [1, -1].entries()) kit.within([0, BASE, s * FOOT], [-LEAN, i * PI, 0], () => {
    for (const x of feet) { kit.box('painted', 0.055, TALL, 0.055, [x, -0.03, -0.044], paint); kit.box('rubber', 0.045, TALL - 0.08, 0.014, [x, 0.02, -0.0145], { tint: BLACK, edge: 0.003 }); for (const y of [0.06, 0.8, TALL - 0.1]) cyl(kit, 'iron', 0.006, 0.004, [x, y, -0.007], { lie: 'z', seg: 6, tint: PALE }); }
    for (const y of [0.42, 0.98]) kit.box('painted', w - 0.14, 0.04, 0.03, [0, y, -0.046], paint);
    for (const a of [-1, 1]) bar(kit, 'painted', [a * (w / 2 - 0.1), 0.06, -0.05], [a * 0.42, 0.4, -0.05], 0.012, { tint });
    for (let k = 0; k < 7; k++) kit.box(rnd() < 0.5 ? 'rust' : 'iron', rnd.of(0.006, 0.02), rnd.of(0.03, 0.12), 0.001, [rnd.pick(feet) + rnd.of(-0.014, 0.014), rnd.of(0.1, 1.35), -0.0162], { tint: '#9a9a94', edge: 0 });
    // The ledge: a channel with a strip of ribbed rubber
    kit.box('painted', w - 0.02, 0.012, 0.215, [0, -0.03, 0.09], paint); kit.box('painted', w - 0.02, 0.05, 0.01, [0, -0.03, 0.193], paint); kit.box('rubber', w - 0.06, 0.017, 0.18, [0, -0.018, 0.09], { tint: BLACK, edge: 0.003 }); for (let k = 0; k < 8; k++) kit.box('rubber', w - 0.07, 0.002, 0.008, [0, -0.002, 0.018 + k * 0.021], { tint: '#2b2d2f', edge: 0 });
    for (let k = 0; k < 10; k++) kit.box(rnd() < 0.6 ? 'iron' : 'rust', rnd.of(0.04, 0.22), rnd.of(0.005, 0.016), 0.001, [rnd.of(-1.05, 1.05), rnd.of(-0.02, 0.002), 0.1985], { tint: '#9a9a94', edge: 0 });
    LOADS[i ? other : one](kit, rnd);
    // What holds it: poles that stand in the ledge, or belts with a ratchet
    for (const x of [-0.82, 0.82]) if (poles) {
      cyl(kit, 'iron', 0.017, TALL - 0.02, [x, TALL / 2 - 0.02, 0.17], { tint: PALE, hit: 'metal' }); cyl(kit, 'rubber', 0.025, 0.9, [x, 0.75, 0.17], { tint: BLACK }); cyl(kit, 'painted', 0.028, 0.06, [x, 0.02, 0.17], { tint }); cyl(kit, 'plastic', 0.021, 0.025, [x, TALL - 0.025, 0.17], { tint: '#c0561b' });
      bar(kit, 'iron', [x, TALL - 0.06, 0.17], [x, TALL - 0.06, -0.04], 0.008, { tint: STEEL });
    } else {
      const belt = [[TALL, -0.05], [TALL - 0.03, 0.02], [TALL - 0.16, 0.1], [0.75, 0.125], [0.12, 0.15], [0.03, 0.206], [-0.05, 0.2]].map(([y, z]) => new THREE.Vector3(x, y, z));
      kit.put('plastic', sweep(belt, [[-0.022, -0.0015], [0.022, -0.0015], [0.022, 0.0015], [-0.022, 0.0015]], { up: [0, 0, 1] }), [0, 0, 0], { tint: '#c0561b' });
      kit.box('iron', 0.062, 0.12, 0.012, [x, 0.6, 0.137], iron); for (const a of [-1, 1]) kit.box('iron', 0.004, 0.13, 0.036, [x + a * 0.03, 0.6, 0.152], iron); cyl(kit, 'iron', 0.012, 0.074, [x, 0.655, 0.155], { lie: 'x', tint: PALE }); kit.box('iron', 0.056, 0.02, 0.022, [x, 0.72, 0.162], { tint: BLACK, edge: 0.004 });
      kit.put('plastic', new THREE.BoxGeometry(0.044, 0.26, 0.002), [x + 0.006, 0.44, 0.152], { tint: '#a84a16', turn: [-0.05, 0, 0.06] });   // the loose end
    }
  });
  // The ridge with two eyes for the crane, the sides tied together, papers in a pocket
  kit.box('painted', w - 0.02, 0.05, 0.11, [0, h - 0.085, 0], paint);
  for (const x of [-0.6, 0.6]) { kit.box('iron', 0.1, 0.008, 0.08, [x, h - 0.036, 0], iron); kit.put('iron', new THREE.TorusGeometry(0.034, 0.009, 8, 18), [x, h + 0.002, 0], { tint: '#c9a227' }); }
  for (const a of [-1, 1]) {
    const x = a * (w / 2 - 0.07); kit.box('painted', 0.04, 0.045, 0.3, [x, 0.62, 0], paint); kit.box('painted', 0.04, 0.045, 0.2, [x, 1.2, 0], paint);
    kit.within([a * (w / 2 - 0.035), 0, 0], a * PI / 2, () => { kit.box('iron', 0.25, 0.17, 0.004, [0, 0.69, 0], { tint: '#6f7779', edge: 0 }); kit.put('labels', label(0.24, 0.16, 'plate'), [0, 0.775, 0.0026], { uv: 'own' }); for (const u of [-1, 1]) for (const v of [-1, 1]) cyl(kit, 'iron', 0.005, 0.004, [u * 0.114, 0.775 + v * 0.074, 0.004], { lie: 'z', seg: 6, tint: PALE }); });
  }
  kit.within([w / 2 - 0.035, 0, 0], PI / 2, () => { kit.put('labels', label(0.15, 0.212, 'note'), [0.004, 1.07, 0.003], { uv: 'own', turn: [0, 0, 0.03] }); kit.box('iron', 0.05, 0.022, 0.012, [0, 1.168, 0.002], { tint: BLACK, edge: 0.003 }); });
  for (const s of [-1, 1]) kit.put('labels', label(0.36, 0.05, 'maker'), [s * 0.02, 0.1425, s * (d / 2 - 0.0215)], { uv: 'own', turn: s > 0 ? 0 : PI });
}
