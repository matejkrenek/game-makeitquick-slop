// What the boxes on the floor of the zombie mode look like: an open can with rounds and an open case with first aid, as worn as the hospital around them. Each has a light stick beside it, that is why the floor glows there
//   for (const [name, geometry] of modelOf('ammo')) new THREE.Mesh(geometry, boxMaterials()[name])   // their front looks to z, they stand on the floor
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, chamfer, createKit, dice } from '../duel/maps/large/kit.js';
import { photo } from '../duel/maps/surfaces/photo.js';
import { aged } from './maps/aged.js';
import { bend, corners, mould, ring, rod, sweep, tub } from './maps/shapes.js';

const { PI, sin, cos, floor } = Math;
export const COLOR = { ammo: '#ffb547', aid: '#5dff8c' };

// ---- Everything printed on them is one picture, places in it are [x, y, w, h] ----
const SIZE = 1024, FONT = '"Barlow Condensed", "Arial Narrow", sans-serif', GREEN = '#2a7d4a';
const AT = { card: [0, 0, 640, 400], cross: [640, 0, 256, 256], title: [0, 400, 640, 110], stencil: [0, 510, 640, 230], nine: [640, 256, 256, 128], shells: [640, 384, 256, 128], gauze: [640, 512, 256, 128], pills: [640, 640, 256, 128], blood: [0, 740, 284, 284], worn: [284, 768, 512, 256], roll: [896, 0, 128, 128], shade: [896, 128, 128, 128] };
const print = (name, w, h) => {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [x, y, a, all] = AT[name], b = name === 'worn' ? Math.min(all, a * h / w) : all;   // of scratches only as much as fits, they are never pressed
  for (let i = 0; i < 4; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (a - 2)) / SIZE, 1 - (y + 1 + (1 - uv.getY(i)) * (b - 2)) / SIZE);
  return g;
};
function draw(g) {
  const rnd = dice(5531), { stroke, fill, text } = {
    fill(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); },
    text(t, x, y, size, c, { max, align = 'left', weight = 700 } = {}) { g.fillStyle = c; g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y, max); },
    stroke(points, width, c) { g.strokeStyle = c; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }
  };
  const plus = (x, y, r, c) => { fill(c, x - r / 3, y - r, r * 2 / 3, 2 * r); fill(c, x - r, y - r / 3, 2 * r, r * 2 / 3); };
  // wear = how much of the paint or the ink is gone again
  const cell = (name, paint, wear = 0) => {
    const [x, y, w, h] = AT[name]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); paint(w, h);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < wear * 60; i++) { g.globalAlpha = rnd.of(0.25, 0.9); g.fillStyle = '#000'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(1, 7), rnd.of(1, 3.5), rnd() * PI, 0, 7); g.fill(); }
    for (let i = 0; i < wear * 12; i++) { g.globalAlpha = rnd.of(0.3, 0.9); const a = rnd() * w, b = rnd() * h, l = rnd.of(20, 90), t = rnd.of(-0.5, 0.5); stroke([[a, b], [a + l * cos(t), b + l * sin(t)]], rnd.of(0.8, 2.4), '#000'); }
    g.restore();
  };
  const stains = (w, h, n) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = rnd.of(30, 130), s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, 'rgba(84,60,26,.26)'); s.addColorStop(0.8, 'rgba(84,60,26,.12)'); s.addColorStop(1, 'rgba(84,60,26,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); } };
  // The sheet in the lid of the case: what it is and what to do
  cell('card', (w, h) => {
    fill('#d9d6c4', 0, 0, w, h); fill(GREEN, 0, 0, w, 92); text('FIRST AID', w / 2, 50, 84, '#e9ebdd', { align: 'center' });
    plus(150, 218, 104, GREEN); text('IN EMERGENCY', 296, 124, 38, '#2b2f2a');
    ['STOP THE BLEEDING', 'CLEAN THE WOUND', 'PRESS AND BANDAGE', 'KEEP QUIET'].forEach((t, i) => { const y = 170 + i * 46; g.fillStyle = GREEN; g.beginPath(); g.arc(312, y, 17, 0, 7); g.fill(); text(String(i + 1), 312, y + 1, 27, '#e9ebdd', { align: 'center' }); text(t, 342, y + 1, 32, '#33372f', { max: 285 }); });
    fill('#33372f', 24, 352, w - 48, 2); text('CHECKED', 26, 376, 22, '#55584c'); [['03', 1], ['06', 1], ['09', 1], ['12', 0]].forEach(([t, done], i) => { const x = 150 + i * 74; text(t, x, 376, 22, '#55584c'); if (done) stroke([[x + 28, 374], [x + 35, 382], [x + 50, 364]], 3, '#27407a'); });
    stains(w, h, 7);
  });
  cell('cross', w => plus(w / 2, w / 2, w * 0.46, GREEN), 1.3);
  cell('title', (w, h) => text('FIRST AID', w / 2, h * 0.55, 118, GREEN, { align: 'center' }), 1);
  cell('stencil', (w, h) => {
    const ink = '#c9a545'; text('AMMUNITION', w / 2, 62, 124, ink, { align: 'center', max: w - 20 });
    text('MIXED CAL.', 18, 150, 58, ink); text('420 RDS', w - 18, 150, 58, ink, { align: 'right' }); text('LOT 12-26-0341', 18, 204, 40, ink); text('KEEP DRY', w - 18, 204, 40, ink, { align: 'right' });
    g.globalCompositeOperation = 'destination-out'; for (let x = 44; x < w; x += 59) fill('#000', x, 0, 5, 122);   // bridges of the stencil
  }, 2);
  const carton = (name, back, band, a, b) => cell(name, (w, h) => { fill(back, 0, 0, w, h); fill(band, 0, h * 0.62, w, h * 0.38); text(a, 14, h * 0.34, 62, '#1f1d1a'); text(b, 14, h * 0.82, 30, '#ece6d4', { max: w - 28 }); for (let i = 0; i < 3; i++) { fill('#b08a35', w - 74 + i * 22, 26, 13, 44); g.fillStyle = '#8a5230'; g.beginPath(); g.ellipse(w - 67.5 + i * 22, 27, 6.5, 14, 0, PI, 0); g.fill(); } stains(w, h, 3); });
  carton('nine', '#cdbf9a', '#7d2a20', '9 MM', '50 CARTRIDGES'); carton('shells', '#c9b58a', '#26364a', '12 GA', '25 SHELLS');
  cell('gauze', (w, h) => { fill('#d6d9cd', 0, 0, w, h); fill(GREEN, 0, 0, 44, h); plus(22, h / 2, 15, '#e4e8da'); text('STERILE', 58, 42, 50, '#2c4a3a', { max: 188 }); text('GAUZE 10 x 10', 58, 92, 34, '#2c4a3a', { max: 188 }); stains(w, h, 3); });
  cell('pills', (w, h) => { fill('#dcd9ca', 0, 0, w, h); fill('#a33b2b', 0, 0, w, 26); text('PAINKILLERS', w / 2, 58, 42, '#26262a', { align: 'center', max: w - 20 }); for (let i = 0; i < 3; i++) fill('#77766c', 30, 88 + i * 12, rnd.of(110, 190), 4); });
  // Somebody was here before with a wounded hand
  cell('blood', (w, h) => {
    const spot = (x, y, r, a) => { g.fillStyle = `rgba(62,6,4,${a})`; g.beginPath(); for (let i = 0; i <= 16; i++) { const t = i * PI / 8, q = r * (i % 16 ? rnd.of(0.8, 1.15) : 1); g.lineTo(x + q * cos(t), y + q * sin(t)); } g.fill(); };
    for (let i = 0; i < 4; i++) for (let k = 0; k < 12; k++) spot(62 + i * 44 + k * (i - 1.5) * 0.8, 150 - k * (8.5 - Math.abs(i - 1.5) * 1.6), 14 - k * 0.35, 0.55 - k * 0.025);
    for (let k = 0; k < 26; k++) spot(128 + rnd.of(-52, 52), 190 + rnd.of(-32, 40), rnd.of(12, 26), 0.32);
    for (let i = 0; i < 5; i++) { const x = rnd.of(76, 190), l = rnd.of(20, 60); for (let y = 0; y < l; y += 3) spot(x, 215 + y, 4, 0.6); }
    for (let i = 0; i < 26; i++) spot(rnd() * w, rnd() * h, rnd.of(1, 4.5), 0.75);
  }, 0.8);
  // Scratches down to the steel, some of them rusty
  cell('worn', (w, h) => { for (let i = 0; i < 42; i++) { const x = rnd.of(10, w - 10), y = rnd.of(10, h - 10), l = rnd.of(4, 60), t = rnd.of(-0.35, 0.35); g.globalAlpha = rnd.of(0.25, 0.85); stroke([[x, y], [x + l * cos(t), y + l * sin(t)]], rnd.of(0.7, 2.6), rnd() < 0.4 ? '#5a3216' : '#8f918a'); } for (let i = 0; i < 40; i++) { g.globalAlpha = rnd.of(0.3, 0.8); g.fillStyle = '#4c2a14'; g.beginPath(); g.ellipse(rnd() * w, h - rnd() ** 2 * h * 0.5, rnd.of(1, 6), rnd.of(1, 4), 0, 0, 7); g.fill(); } });
  // The dark on the floor right under them
  cell('shade', w => { for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + i * 0.003})`; g.beginPath(); g.roundRect(4 + i * 1.3, 4 + i * 1.3, w - 8 - i * 2.6, w - 8 - i * 2.6, 26 - i * 0.7); g.fill(); } });
  cell('roll', w => { g.fillStyle = '#c9c6b6'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); stroke(Array.from({ length: 150 }, (_, i) => [64 + i * 0.4 * cos(i * 0.32), 64 + i * 0.4 * sin(i * 0.32)]), 1.8, '#7d7a6a'); });
}

let made = null;
export const boxMaterials = () => made ??= {
  paint: aged(photo('enamel', { vertexColors: true, tone: [0.9, 0.9, 0.88], relief: 0.4 }), 'thing'),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75 }),
  plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
  print: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, map: canvasTexture(SIZE, SIZE, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  shine: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5) })
};

// ---- Parts ----
const own = (o = {}) => ({ uv: 'own', ...o }), lathe = (line, seg = 10) => new THREE.LatheGeometry(line.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const CASE = [[0, 0], [0.0078, 0], [0.0078, 0.0016], [0.0066, 0.0024], [0.0066, 0.0034], [0.0076, 0.0044], [0.0076, 0.036], [0.0074, 0.052], [0.0052, 0.06], [0.0052, 0.071]], BULLET = [[0.0048, 0.07], [0.0048, 0.076], [0.0036, 0.086], [0.0016, 0.093], [0, 0.0945]];
const BRASS = '#c99a45', COPPER = '#96603f', STEEL = '#a9aeab', DARK = '#1d1f1e';
// from = the first point of its case that is seen
const round = (kit, at, turn = 0, seg = 10, from = 0) => { kit.put('metal', lathe(CASE.slice(from), seg), at, { turn, tint: BRASS }); kit.put('metal', lathe(BULLET, seg), at, { turn, tint: COPPER }); };
const shell = (kit, at, turn = 0) => { kit.put('metal', lathe([[0, 0], [0.0125, 0], [0.0125, 0.002], [0.0112, 0.003], [0.0112, 0.018], [0.011, 0.0185]], 12), at, { turn, tint: BRASS }); kit.put('plain', lathe([[0.0108, 0.018], [0.0108, 0.07], [0.0094, 0.073], [0.004, 0.0715], [0, 0.071]], 12), at, { turn, tint: '#8f2219' }); };
// A light stick that lies along x: it shines through its tube, the ends are caps
function stick(kit, what, at, turn) {
  kit.within(at, turn, () => {
    kit.put('shine', new THREE.CapsuleGeometry(0.0085, 0.125, 4, 10).rotateZ(PI / 2), [0, 0.0095, 0], { tint: COLOR[what] });
    for (const s of [-1, 1]) kit.put('plain', new THREE.CylinderGeometry(0.0105, 0.0105, 0.017, 10).rotateZ(PI / 2), [s * 0.069, 0.0105, 0], { tint: DARK });
    kit.put('plain', new THREE.TorusGeometry(0.009, 0.0018, 5, 12).rotateX(PI / 2), [0.086, 0.009, 0], { tint: DARK });
  });
}
// A carton with a label on its top and its front, `at` = the middle of its bottom
function carton(kit, w, h, d, at, turn, tint, label) {
  kit.within(at, turn, () => { kit.put('plain', chamfer(w, h, d, 0.002), [0, h / 2, 0], { tint }); kit.put('print', print(label, w * 0.96, d * 0.94).rotateX(-PI / 2), [0, h + 0.0006, 0], own()); kit.put('print', print(label, w * 0.96, h * 0.9), [0, h / 2, d / 2 + 0.0006], own()); });
}
const hinge = (kit, r, l, at, tint = STEEL) => kit.put('metal', new THREE.CylinderGeometry(r, r, l, 10).rotateZ(PI / 2), at, { tint });

const shade = (kit, w, d, z = 0) => kit.put('print', print('shade', w, d).rotateX(-PI / 2), [0, 0.003, z], own());

const MODELS = {
  // A steel can of the army. Its lid is off and leans on its back
  ammo(kit, rnd) {
    const W = 0.34, D = 0.175, H = 0.2, green = '#4b5337', sheet = [[0.006, 0, 0.6], [0, 0.005, 0.8], [0, 0.026], [-0.003, 0.03, 1.15], [-0.003, 0.038, 1.15], [0, 0.042], [0, 0.162], [-0.003, 0.166, 1.15], [-0.003, 0.174, 1.15], [0, 0.178], [0, H - 0.006], [-0.0035, H - 0.004, 1.5], [-0.0035, H, 1.7], [0.004, H, 1.5], [0.005, H - 0.004, 0.5], [0.005, 0.1, 0.3]];
    shade(kit, W + 0.13, D + 0.23, -0.045);
    kit.put('paint', tub(W, D, 0.018, sheet), [0, 0, 0], { tint: green });
    for (const s of [-1, 1]) {
      const turn = s > 0 ? 0 : PI;
      kit.put('paint', mould(0.27, 0.1, 0.006, { r: 0.012, soft: 0.003, n: 3 }), [0, 0.102, s * (D / 2 + 0.0005)], { turn, tint: '#525b3c' });
      kit.put('print', print('stencil', 0.235, 0.0845), [0, 0.102, s * (D / 2 + 0.0042)], own({ turn })); kit.put('print', print('worn', 0.3, 0.15), [s * 0.01, 0.098, s * (D / 2 + 0.0046)], own({ turn }));
      kit.put('print', print('worn', 0.14, 0.15), [s * (W / 2 + 0.001), 0.1, 0], own({ turn: s * PI / 2 }));
      // A grip of wire on each end
      for (const v of [-1, 1]) kit.put('paint', mould(0.018, 0.03, 0.006, { r: 0.004, soft: 0.0015, n: 2 }), [s * (W / 2 + 0.003), 0.142, v * 0.045], { turn: s * PI / 2, tint: green });
      rod(kit, [[s * (W / 2 + 0.008), 0.145, -0.045], [s * (W / 2 + 0.014), 0.088, -0.045], [s * (W / 2 + 0.014), 0.088, 0.045], [s * (W / 2 + 0.008), 0.145, 0.045]], 0.0032, { r: 0.014, seg: 7, name: 'metal', tint: '#6d716b' });
    }
    // The clasp hangs open
    kit.put('metal', mould(0.05, 0.075, 0.004, { r: 0.006, soft: 0.001, n: 2 }), [W / 2 + 0.024, 0.165, 0], { turn: [0.42, PI / 2, 0], tint: '#5c605a' }); hinge(kit, 0.005, 0.06, [0, 0, 0]);
    // Rounds stand in a tray of cardboard
    kit.put('plain', tub(0.158, 0.156, 0.004, [[0, 0.1, 0.7], [0, 0.16], [0.002, 0.16], [0.002, 0.104, 0.4]], { n: 1 }), [-0.083, 0, 0], { tint: '#9a7f55' });
    for (let i = 0; i < 7; i++) for (let k = 0; k < 7; k++) { if (i > 4 && k > 4 && rnd() < 0.7) continue; round(kit, [-0.146 + i * 0.021, 0.108 + rnd.of(-0.001, 0.002), -0.063 + k * 0.021], [rnd.of(-0.035, 0.035), 0, rnd.of(-0.035, 0.035)], 8, 5); }
    // Cartons beside them, shells on top
    kit.put('plain', new THREE.BoxGeometry(0.16, 0.004, 0.16), [0.082, 0.1, 0], { tint: '#2a2c22' });
    carton(kit, 0.142, 0.056, 0.07, [0.084, 0.102, -0.042], 0.03, '#b7a67e', 'nine'); carton(kit, 0.142, 0.062, 0.076, [0.084, 0.102, 0.037], -0.04, '#ab9468', 'shells');
    [[0.05, 0.026, 0.5], [0.083, 0.048, 0.2], [0.112, 0.03, -0.35]].forEach(([x, z, a]) => shell(kit, [x - 0.036 * sin(a + PI / 2), 0.177, z], [0, a, -PI / 2]));
    // The lid: a rubber seal inside, a handle outside
    kit.within([0.022, 0.01, -D / 2 - 0.095], [PI / 2 + 0.33, 0, 0], () => kit.within([0, 0, -D / 2 - 0.004], 0, () => {
      kit.put('paint', tub(W + 0.016, D + 0.016, 0.022, [[0.012, 0, 0.9], [0.003, 0.002, 1.3], [0, 0.006, 1.1], [0, 0.026], [0.0005, 0.028, 1.7], [0.004, 0.028, 1.5], [0.005, 0.026, 0.8], [0.006, 0.004, 0.7]]), [0, 0, 0], { tint: green });
      kit.put('plain', tub(W + 0.002, D + 0.002, 0.018, [[0, 0.003], [0, 0.012], [0.012, 0.012], [0.012, 0.004]], { n: 3, band: true }), [0, 0, 0], { tint: DARK }); kit.put('paint', mould(W - 0.03, D - 0.03, 0.004, { r: 0.01, soft: 0.0015, n: 3 }), [0, 0.0055, 0], { turn: [-PI / 2, 0, 0], tint: '#434b30' });
      for (const s of [-1, 1]) kit.put('paint', mould(0.03, 0.045, 0.007, { r: 0.006, soft: 0.002, n: 2 }), [s * 0.072, -0.003, 0], { turn: [PI / 2, 0, 0], tint: green });
      rod(kit, [[-0.072, -0.004, 0], [-0.066, -0.026, 0.01], [0.066, -0.026, 0.01], [0.072, -0.004, 0]], 0.005, { r: 0.014, seg: 8, name: 'metal', tint: '#6d716b' });
      kit.put('print', print('stencil', 0.15, 0.054).rotateZ(PI).rotateX(PI / 2), [0, -0.0006, 0.056], own()); kit.put('print', print('worn', 0.3, 0.15).rotateX(PI / 2), [0, -0.0009, 0], own());
    }));
    // What fell out
    round(kit, [0.06, 0.008, 0.185], [0, 0.6, PI / 2]); round(kit, [-0.13, 0.008, 0.13], [0, -0.9, PI / 2]); round(kit, [0.225, 0.008, 0.03], [0, 1.9, PI / 2]); shell(kit, [0.16, 0.0125, 0.135], [0, 2.6, PI / 2]);
    stick(kit, 'ammo', [-0.02, 0, 0.142], 0.24);
  },
  // An enamelled case of a hospital, open, with what is left in it
  aid(kit, rnd) {
    const W = 0.4, D = 0.27, H = 0.1, cream = '#dcdccf', put = (name, geo, at, o) => kit.put(name, geo, at, o);
    shade(kit, W + 0.13, D + 0.13);
    kit.put('paint', tub(W, D, 0.034, [[0.01, 0.006, 0.5], [0.002, 0.009, 0.7], [0, 0.016, 0.9], [0, 0.03], [-0.0025, 0.034, 1.08], [-0.0025, 0.042, 1.08], [0, 0.046], [0, H - 0.008], [0.005, H - 0.008, 0.8], [0.006, 0.014, 0.6]]), [0, 0, 0], { tint: cream });
    put('metal', tub(W + 0.005, D + 0.005, 0.036, [[0.001, H - 0.013], [0, H - 0.012], [0, H - 0.001], [0.0015, H], [0.007, H], [0.0085, H - 0.002], [0.0085, H - 0.012]], { band: true }), [0, 0, 0], { tint: STEEL });
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      put('plain', new THREE.CylinderGeometry(0.014, 0.012, 0.009, 12), [a * 0.155, 0.0045, b * 0.09], { tint: DARK });
      // Steel around the corners
      const arc = Array.from({ length: 9 }, (_, i) => { const t = (i / 8 * 1.3 - 0.15) * PI / 2; return new THREE.Vector3(a * (W / 2 - 0.034 + 0.0365 * cos(t)), 0.026, b * (D / 2 - 0.034 + 0.0365 * sin(t))); });
      put('metal', sweep(arc, corners(0.003, 0.03, 0.0014, 1)), [0, 0, 0], { tint: STEEL });
    }
    // The front: a handle, two clasps, its name
    for (const s of [-1, 1]) {
      const x = s * 0.135, z = D / 2;
      put('metal', mould(0.034, 0.04, 0.005, { r: 0.005, soft: 0.0015, n: 2 }), [x, H - 0.03, z + 0.003], { tint: STEEL }); put('metal', mould(0.026, 0.045, 0.004, { r: 0.004, soft: 0.001, n: 2 }), [x, H - 0.032, z + 0.017], { turn: [-0.5, 0, 0], tint: '#8f9592' }); hinge(kit, 0.0035, 0.034, [x, H - 0.012, z + 0.007]);
      put('metal', mould(0.022, 0.022, 0.008, { r: 0.004, soft: 0.002, n: 2 }), [s * 0.062, 0.069, z + 0.004], { tint: STEEL });
      put('print', print('worn', 0.2, 0.08), [s * (W / 2 + 0.003), 0.05, 0], own({ turn: s * PI / 2 }));
    }
    rod(kit, [[-0.062, 0.068, D / 2 + 0.01], [-0.058, 0.03, D / 2 + 0.017], [0.058, 0.03, D / 2 + 0.017], [0.062, 0.068, D / 2 + 0.01]], 0.0034, { r: 0.016, seg: 8, name: 'metal', tint: STEEL }); put('plain', sweep(bend([[-0.042, 0.03, D / 2 + 0.017], [0.042, 0.03, D / 2 + 0.017]]), ring(0.0075, 10)), [0, 0, 0], { tint: '#2b2f2d' });
    put('print', print('title', 0.1, 0.0172), [0, 0.055, D / 2 + 0.0032], own()); put('print', print('worn', 0.34, 0.075), [0, 0.056, D / 2 + 0.003], own());
    // The lid with a sheet, scissors and a syringe under a strap
    kit.within([0, H + 0.002, -D / 2 - 0.004], [PI / 2 - 0.24, 0, 0], () => {
      for (const s of [-1, 1]) { hinge(kit, 0.005, 0.05, [s * 0.12, 0, 0]); put('metal', mould(0.046, 0.03, 0.003, { r: 0.003, soft: 0.0008, n: 2 }), [s * 0.12, -0.003, -0.015], { turn: [PI / 2, 0, 0], tint: STEEL }); }
      kit.within([0, 0, -D / 2 - 0.003], 0, () => {
        put('paint', tub(W, D, 0.034, [[0.012, 0, 0.95], [0.003, 0.003], [0, 0.01], [0, 0.04], [0.005, 0.04, 0.8], [0.006, 0.006, 0.7]]), [0, 0, 0], { tint: cream }); put('metal', tub(W + 0.004, D + 0.004, 0.036, [[0, 0.034], [0, 0.044], [0.007, 0.044], [0.0075, 0.035]], { band: true }), [0, 0, 0], { tint: STEEL });
        put('print', print('card', 0.336, 0.21).rotateX(-PI / 2), [0, 0.0075, -0.014], own());
        put('print', print('cross', 0.17, 0.17).rotateZ(PI).rotateX(PI / 2), [0, -0.0006, -0.02], own()); put('print', print('title', 0.16, 0.0275).rotateZ(PI).rotateX(PI / 2), [0, -0.0006, 0.088], own()); put('print', print('worn', 0.36, 0.2).rotateX(PI / 2), [0, -0.0009, 0], own());
        put('print', print('blood', 0.13, 0.13).rotateZ(PI + 0.5).rotateX(PI / 2), [0.125, -0.0012, -0.06], own());
        // Under the strap along the lower edge
        put('plain', sweep(bend([[-0.18, 0.009, 0.098], [-0.165, 0.021, 0.098], [0.165, 0.021, 0.098], [0.18, 0.009, 0.098]], 0.012, 3), corners(0.0025, 0.018, 0.001, 1), { up: [0, 0, 1] }), [0, 0, 0], { tint: '#3b4640' });
        // Scissors
        kit.within([-0.09, 0.014, 0.098], PI / 2 - 0.05, () => { for (const s of [-1, 1]) kit.within([0, s * 0.0012, 0], s * 0.09, () => { put('metal', new THREE.TorusGeometry(0.0125, 0.003, 6, 16).rotateX(PI / 2).scale(1, 1, 1.25), [s * 0.013, 0, 0.052], { tint: '#d0d5d2' }); rod(kit, [[s * 0.006, 0, 0.038], [0, 0, 0]], 0.0032, { seg: 6, name: 'metal', tint: '#d0d5d2' }); put('metal', new THREE.ConeGeometry(0.0055, 0.075, 4).rotateX(-PI / 2).scale(1, 0.3, 1), [0, 0, -0.036], { tint: '#d0d5d2' }); }); put('metal', new THREE.CylinderGeometry(0.0035, 0.0035, 0.007, 8), [0, 0, 0], { tint: STEEL }); });
        // A syringe
        kit.within([0.085, 0.017, 0.1], 0, () => { const along = (r, l, x, name, tint, r2 = r) => put(name, new THREE.CylinderGeometry(r2, r, l, 12).rotateZ(-PI / 2), [x, 0, 0], { tint }); along(0.0075, 0.075, 0, 'plain', '#b9cfc8'); along(0.0078, 0.03, 0.018, 'plain', '#7d3a34'); along(0.012, 0.0025, -0.038, 'plain', '#d5dcd6'); along(0.003, 0.04, -0.056, 'plain', '#d5dcd6'); along(0.0085, 0.003, -0.077, 'plain', '#d5dcd6'); along(0.005, 0.014, 0.044, 'plain', '#c77f35', 0.0025); along(0.0008, 0.035, 0.066, 'metal', '#d0d5d2'); });
      });
    });
    // Walls inside
    put('paint', new THREE.BoxGeometry(0.003, 0.068, D - 0.014), [0.035, 0.046, 0], { tint: '#c3c5b8' }); put('paint', new THREE.BoxGeometry(0.155, 0.068, 0.003), [0.114, 0.046, 0.022], { tint: '#c3c5b8' });
    // Bandages, each a roll with its end
    const roll = (at, turn, r, l, tint = '#b9b5a2') => kit.within(at, turn, () => { put('plain', lathe([[r - 0.002, -l / 2], [r, -l / 2 + 0.002], [r, l / 2 - 0.002], [r - 0.002, l / 2]], 18).rotateZ(PI / 2), [0, r, 0], { tint }); for (const s of [-1, 1]) put('print', print('roll', 2 * r, 2 * r), [s * (l / 2 + 0.0003), r, 0], own({ turn: s * PI / 2 })); put('plain', new THREE.BoxGeometry(l - 0.002, 0.0016, 0.03), [0, 2 * r - 0.0004, 0.012], { turn: [0.16, 0, 0], tint }); });
    roll([-0.128, 0.034, -0.082], 0.04, 0.031, 0.1); roll([-0.13, 0.034, -0.014], -0.05, 0.031, 0.1); roll([-0.02, 0.034, -0.076], PI / 2 - 0.08, 0.028, 0.075, '#ab9c7c');
    // Packs of gauze, one over another
    for (let i = 0; i < 3; i++) kit.within([-0.118 + rnd.of(-0.006, 0.006), 0.048 + i * 0.0125, 0.076 + rnd.of(-0.005, 0.005)], rnd.of(-0.14, 0.14), () => { put('plain', mould(0.118, 0.078, 0.011, { r: 0.007, soft: 0.004, n: 2 }), [0, 0, 0], { turn: [-PI / 2, 0, 0], tint: '#b3b6a8' }); put('print', print('gauze', 0.11, 0.07).rotateX(-PI / 2), [0, 0.006, 0], own()); });
    put('plain', new THREE.BoxGeometry(0.22, 0.03, 0.24), [-0.076, 0.026, 0], { tint: '#6f766c' }); put('plain', new THREE.BoxGeometry(0.15, 0.02, 0.24), [0.112, 0.022, 0], { tint: '#6f766c' });
    // A roll of tape
    put('plain', lathe([[0.017, 0], [0.028, 0], [0.028, 0.022], [0.017, 0.022], [0.017, 0]], 22), [-0.016, 0.042, 0.03], { tint: '#bcb7a3' }); put('plain', lathe([[0.0155, 0.001], [0.0175, 0.001], [0.0175, 0.023], [0.0155, 0.023], [0.0155, 0.001]], 18), [-0.016, 0.042, 0.03], { tint: '#a3392c' });
    // Bottles: brown glass that stands, pills that lie
    const flask = (at, r, h, tint, cap) => { put('plain', lathe([[0, 0], [r * 0.9, 0], [r, 0.003], [r, h * 0.66], [r * 0.86, h * 0.76], [r * 0.45, h * 0.84], [r * 0.45, h * 0.88]], 16), at, { tint }); put('plain', lathe([[r * 0.56, h * 0.86], [r * 0.58, h * 0.87], [r * 0.58, h * 0.99], [r * 0.5, h], [0, h]], 14), at, { tint: cap }); };
    flask([0.068, 0.032, -0.022], 0.021, 0.098, '#5a2d12', '#d9dbd0'); flask([0.068, 0.032, -0.082], 0.021, 0.098, '#5a2d12', '#d9dbd0'); flask([0.116, 0.032, -0.09], 0.019, 0.082, '#26433a', '#1d1f1e');
    kit.within([0.146, 0.05, -0.04], [0, 0.35, PI / 2], () => { put('plain', lathe([[0, -0.034], [0.018, -0.034], [0.019, -0.032], [0.019, 0.028], [0.017, 0.031]], 18), [0, 0, 0], { tint: '#b8621c' }); put('plain', lathe([[0.0205, 0.028], [0.0208, 0.03], [0.0208, 0.043], [0.019, 0.045], [0, 0.045]], 18), [0, 0, 0], { tint: '#dfe1d8' }); });
    kit.within([0.112, 0.033, 0.075], 0.12, () => { put('plain', chamfer(0.11, 0.036, 0.062, 0.002), [0, 0.018, 0], { tint: '#d0cdbf' }); put('print', print('pills', 0.106, 0.058).rotateX(-PI / 2), [0, 0.0366, 0], own()); put('print', print('pills', 0.106, 0.034), [0, 0.018, 0.0316], own()); });
    // A pack that fell out
    kit.within([0.17, 0.006, 0.2], 0.7, () => { put('plain', mould(0.118, 0.078, 0.011, { r: 0.007, soft: 0.004, n: 2 }), [0, 0, 0], { turn: [-PI / 2, 0, 0], tint: '#b3b6a8' }); put('print', print('gauze', 0.11, 0.07).rotateX(-PI / 2), [0, 0.006, 0], own()); });
    stick(kit, 'aid', [-0.07, 0, 0.185], 0.18);
  }
};
// [[name of its material, geometry], ...], one for each material it needs
export function modelOf(what) {
  const kit = createKit({}, {}), { put } = kit, piles = {};
  kit.put = (name, ...all) => { const g = put(name, ...all); (piles[name] ??= []).push(g); return g; };
  MODELS[what](kit, dice(81));
  return Object.entries(piles).map(([name, list]) => [name, mergeGeometries(list)]);
}
