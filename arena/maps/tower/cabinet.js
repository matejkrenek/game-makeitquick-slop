// The board that shares the electricity out over a floor of the skyscraper: a steel box with a little roof on a column. Its door is open, behind it are the main switch, a meter, two rows of breakers and bars of copper that somebody has uncovered, under them the sockets
//   cabinet(kit, z, rnd);   z = the face of the column, it looks along z. lines.js leads the cable of the lamp into its roof (x 0.17) and the one to the next column out of its bottom at the same x
// It stops nobody, bullets meet the steel
import * as THREE from 'three';
import { sticker } from './energy.js';
import { cable, curve, sweep } from './lines.js';

const { PI } = Math, BLACK = '#1a1c1e', GREY = '#7f878a', PALE = '#c4c8c5', ZINC = '#8d9598', RED = '#a3261a', BLUE = '#2b5f9a', ORANGE = '#c0561b', WHITE = '#dcddd6', COPPER = '#c07a4c', EARTH = '#7f9a2a', WIRES = ['#6b4a2a', BLACK, '#8f9698', BLUE, EARTH];
const W = 0.5, H = 0.7, D = 0.19, FACE = 0.1;   // m, FACE = where the inner plate is
// site.js has the same two, but it needs lines.js, which needs this file
const cyl = (kit, name, r, long, at, { lie = '', seg = 14, r2 = r, ...o } = {}) => { const g = new THREE.CylinderGeometry(r2, r, long, seg); if (lie === 'x') g.rotateZ(PI / 2); if (lie === 'z') g.rotateX(PI / 2); kit.put(name, g, at, o); };
const shade = (rnd, c, much) => '#' + new THREE.Color(c).multiplyScalar(1 + rnd.of(-much, much)).getHexString();
const screw = (kit, x, y, z, r = 0.0055) => { cyl(kit, 'iron', r, 0.004, [x, y, z], { lie: 'z', seg: 10, tint: PALE }); kit.box('dark', r * 1.5, 0.0012, 0.001, [x, y, z + 0.002], { edge: 0, turn: [0, 0, x * 40] }); };
const wire = (kit, points, tint, r = 0.0034) => kit.put('jacket', sweep(curve(points, points.length * 2 + 1), r, { seg: 4, metres: 9 }), [0, 0, 0], { uv: 'own', tint });

export function cabinet(kit, z, rnd) {
  const tint = rnd.pick(['#c9a227', '#c9a227', '#b8501e', '#8d9a9a']);
  kit.within([0, 0.78, z], 0, () => {
    shell(kit, tint);
    kit.within([0, 0, FACE], 0, () => { mains(kit, rnd); rows(kit, rnd); bars(kit); });
    outlets(kit, tint);
    door(kit, rnd, tint);
    cables(kit, rnd);
  });
}

function shell(kit, tint) {
  const o = { tint, edge: 0.004, hit: 'metal' }, dirt = (w, h, at, turn) => kit.put('energy', sticker(w, h, 'dirt'), at, { uv: 'own', turn });
  // Two rails across the column carry it
  for (const y of [0.09, 0.58]) { kit.box('iron', W + 0.03, 0.035, 0.014, [0, y, 0.002], { tint: ZINC, edge: 0.002 }); for (const s of [-1, 1]) cyl(kit, 'iron', 0.008, 0.012, [s * (W / 2 + 0.006), y + 0.0175, 0.013], { lie: 'z', seg: 6, tint: PALE }); }
  kit.box('painted', W, H, 0.012, [0, 0, 0.018], o);
  for (const s of [-1, 1]) { kit.box('painted', 0.012, H, D - 0.012, [s * (W / 2 - 0.006), 0, D / 2 + 0.006], o); kit.box('painted', 0.022, H, 0.006, [s * (W / 2 - 0.013), 0, D], { tint, edge: 0.002 }); dirt(D - 0.02, H - 0.03, [s * (W / 2 + 0.001), H / 2, D / 2 + 0.006], s * PI / 2); }
  for (const y of [0, H - 0.012]) kit.box('painted', W, 0.012, D - 0.012, [0, y, D / 2 + 0.006], o); kit.box('painted', W, 0.02, 0.006, [0, H - 0.022, D], { tint, edge: 0.002 });
  for (const s of [-1, 1]) kit.box('rubber', 0.006, H - 0.21, 0.006, [s * (W / 2 - 0.022), 0.19, D + 0.002], { tint: BLACK, edge: 0 }); kit.box('rubber', W - 0.04, 0.006, 0.006, [0, H - 0.027, D + 0.002], { tint: BLACK, edge: 0 });
  // The roof leans to the front, water drips off its edge
  kit.within([0, H + 0.004, D / 2 + 0.018], [0.13, 0, 0], () => { kit.box('painted', W + 0.05, 0.01, D + 0.06, [0, 0.012, 0], o); kit.box('painted', W + 0.05, 0.022, 0.005, [0, -0.006, D / 2 + 0.028], { tint, edge: 0.001 }); });
  // Where the cable of the lamp comes in
  cyl(kit, 'plastic', 0.015, 0.03, [0.17, H + 0.05, 0.012], { seg: 6, tint: BLACK }); cyl(kit, 'plastic', 0.011, 0.02, [0.17, H + 0.07, 0.012], { seg: 10, tint: BLACK });
  // On its sides: slats for air on one, on the other a stop and lamps for the three phases
  kit.within([-W / 2, 0, D / 2 + 0.01], -PI / 2, () => { for (let i = 0; i < 7; i++) { kit.box('dark', 0.1, 0.007, 0.002, [0, 0.5 + i * 0.019, 0], { edge: 0 }); kit.box('painted', 0.106, 0.004, 0.012, [0, 0.508 + i * 0.019, 0.004], { tint, edge: 0, turn: [0.6, 0, 0] }); } kit.put('energy', sticker(0.13, 0.065, 'inspect'), [0, 0.38, 0.0015], { uv: 'own', turn: [0, 0, 0.05] }); });
  kit.within([W / 2, 0, D / 2 + 0.01], PI / 2, () => {
    kit.box('plastic', 0.07, 0.075, 0.035, [0, 0.5, 0.017], { tint: '#d9a514', edge: 0.006 }); cyl(kit, 'plastic', 0.012, 0.02, [0, 0.5375, 0.042], { lie: 'z', seg: 12, tint: BLACK }); cyl(kit, 'plastic', 0.024, 0.013, [0, 0.5375, 0.056], { lie: 'z', r2: 0.024, seg: 20, tint: '#b3261a' });
    for (const [i, c] of ['#ff3a14', '#ffb01c', '#2fbf5a'].entries()) { cyl(kit, 'iron', 0.0095, 0.008, [(i - 1) * 0.034, 0.63, 0.004], { lie: 'z', seg: 12, tint: PALE }); kit.put('lit', new THREE.SphereGeometry(0.007, 10, 6), [(i - 1) * 0.034, 0.63, 0.008], { tint: c }); }
  });
}
// The plate, the big switch and the meter
function mains(kit, rnd) {
  kit.box('painted', W - 0.03, 0.27, 0.006, [0, 0.415, -0.003], { tint: '#b4bab8', edge: 0.001 }); for (const s of [-1, 1]) for (const y of [0.43, 0.67]) screw(kit, s * (W / 2 - 0.028), y, 0.002);
  // Turned to on: a red handle on a yellow square
  kit.within([-0.145, 0.595, 0], 0, () => { kit.box('plastic', 0.105, 0.105, 0.014, [0, -0.0525, 0.007], { tint: '#d9a514', edge: 0.005 }); cyl(kit, 'plastic', 0.036, 0.012, [0, 0, 0.02], { lie: 'z', seg: 24, tint: '#8f1f16' }); kit.box('plastic', 0.022, 0.078, 0.02, [0, -0.039, 0.034], { tint: '#b3261a', edge: 0.006 }); for (let i = 0; i < 2; i++) kit.box('dark', 0.012, 0.004, 0.001, [i * 0.043, i ? -0.002 : 0.042, 0.0145], { edge: 0 }); });
  // The meter behind its window, a seal on a wire
  kit.box('plastic', 0.17, 0.115, 0.03, [0.01, 0.54, 0.014], { tint: '#cfd2cb', edge: 0.006 }); kit.put('energy', sticker(0.15, 0.0975, 'meter'), [0.01, 0.5975, 0.0295], { uv: 'own' }); wire(kit, [[0.075, 0.545, 0.03], [0.083, 0.525, 0.032], [0.079, 0.51, 0.024]], '#9aa1a3', 0.001); cyl(kit, 'iron', 0.007, 0.004, [0.079, 0.507, 0.024], { lie: 'z', seg: 10, tint: '#6f7779' });
  kit.put('energy', sticker(0.075, 0.075, 'mains'), [0.165, 0.6, 0.0035], { uv: 'own' });
  // Three large fuses, one is a nail
  for (let i = 0; i < 3; i++) { const x = -0.18 + i * 0.05; kit.box('plastic', 0.042, 0.085, 0.034, [x, 0.427, 0.016], { tint: WHITE, edge: 0.004 }); if (i < 2) { kit.box('plastic', 0.026, 0.05, 0.02, [x, 0.446, 0.036], { tint: '#2a2f32', edge: 0.005 }); kit.box('lit', 0.006, 0.006, 0.002, [x, 0.436, 0.0335], { tint: i ? '#ff3a14' : '#2fbf5a', edge: 0 }); } else { kit.box('dark', 0.026, 0.052, 0.001, [x, 0.444, 0.0332], { edge: 0 }); for (const y of [0.45, 0.488]) kit.box('iron', 0.018, 0.007, 0.01, [x, y, 0.036], { tint: COPPER, edge: 0 }); cyl(kit, 'rust', 0.0032, 0.075, [x + 0.002, 0.47, 0.043], { seg: 7 }); cyl(kit, 'rust', 0.007, 0.002, [x + 0.002, 0.508, 0.043], { seg: 8 }); } }
  // A paper with what is what, somebody has crossed it out
  kit.put('energy', sticker(0.2, 0.0352, 'rows'), [0.1, 0.452, 0.0035], { uv: 'own' });
}
// Breakers on rails, some are down, one is missing and its wires stick out
function rows(kit, rnd) {
  for (const [j, y] of [0.345, 0.235].entries()) {
    kit.box('iron', W - 0.05, 0.034, 0.006, [0, y - 0.002, -0.03], { tint: ZINC, edge: 0 }); for (let i = 0; i < 12; i++) kit.box('dark', 0.012, 0.005, 0.001, [-0.2 + i * 0.036, y + 0.0125, -0.0265], { edge: 0 });
    const gone = j ? 4 + Math.floor(rnd() * 4) : -1; let x = -0.205;
    for (let i = 0; i < (j ? 10 : 8); i++) {
      // The first one of the upper row guards all the others and has a button to test it
      const big = !j && !i, wide = big ? 0.07 : 0.036; x += wide / 2;
      if (i === gone) { for (const s of [-1, 1]) { wire(kit, [[x + s * 0.005, y + s * 0.05, -0.03], [x + s * 0.008, y + s * 0.035, 0.005], [x - s * 0.004, y + s * 0.018, 0.024]], WIRES[s > 0 ? 0 : 1]); cyl(kit, 'iron', 0.0018, 0.012, [x - s * 0.006, y + s * 0.0125, 0.0265], { seg: 5, tint: COPPER, turn: [0.5, 0, 0.4] }); } x += wide / 2; continue; }
      const down = big ? false : rnd() < 0.28, body = { tint: shade(rnd, WHITE, 0.03), edge: 0.0025 };
      kit.box('plastic', wide - 0.0015, 0.09, 0.03, [x, y - 0.03, -0.012], { ...body, edge: 0 }); kit.box('plastic', wide - 0.0015, 0.045, 0.018, [x, y - 0.0075, 0.012], body);
      kit.box('dark', wide * 0.42, 0.024, 0.0008, [x, y + 0.004, 0.0212], { edge: 0 }); kit.box('plastic', wide * (big ? 0.55 : 0.36), 0.012, 0.014, [x, y + (down ? 0.003 : 0.015), 0.025], { tint: big ? BLUE : i % 5 === 3 ? RED : '#20262a', edge: 0.002, turn: [down ? 0.35 : -0.35, 0, 0] });
      kit.box('plastic', wide * 0.3, 0.004, 0.0006, [x, y - 0.001, 0.0213], { tint: down ? '#2c8a3f' : '#b3261a', edge: 0 }); if (big) { kit.box('plastic', 0.011, 0.011, 0.004, [x + 0.02, y - 0.005, 0.022], { tint: '#d9a514', edge: 0.001 }); }
      for (const s of [-1, 1]) for (const u of big ? [-0.018, 0.018] : [0]) { cyl(kit, 'iron', 0.0045, 0.002, [x + u, y + 0.015 + s * 0.036, 0.0035], { lie: 'z', seg: 8, tint: ZINC }); }
      // Out of its bottom into the channel
      wire(kit, [[x, y - 0.03, -0.01], [x + rnd.of(-0.004, 0.004), y - 0.045, 0.004], [x, y - 0.06, -0.015]], WIRES[(i + j) % 4], 0.003); if (rnd() < 0.75) wire(kit, [[x, y + 0.06, -0.01], [x + rnd.of(-0.004, 0.004), y + 0.074, 0.002], [x, y + 0.088, -0.02]], WIRES[(i + 1) % 3], 0.003);
      x += wide / 2;
    }
    kit.box('plastic', 0.385, 0.017, 0.02, [-0.012, y - 0.057, -0.03], { tint: '#8f9698', edge: 0 });
  }
}
// The cover over the copper is gone: three bars, on them screws, and one of the earth
function bars(kit) {
  for (const [i, c] of ['#6b4a2a', '#17191a', '#8f9698'].entries()) { const y = 0.405; kit.box('iron', 0.014, 0.21, 0.006, [0.178 + i * 0.02, 0.2, -0.045 + i * 0.012], { tint: COPPER, edge: 0.001 }); for (let k = 0; k < 4; k++) cyl(kit, 'iron', 0.0045, 0.005, [0.178 + i * 0.02, 0.225 + k * 0.05, -0.04 + i * 0.012], { lie: 'z', seg: 6, tint: PALE }); kit.box('plastic', 0.0145, 0.03, 0.0065, [0.178 + i * 0.02, y - 0.015, -0.045 + i * 0.012], { tint: c, edge: 0 }); }
  for (const y of [0.198, 0.4]) kit.box('plastic', 0.075, 0.014, 0.03, [0.198, y, -0.04], { tint: '#7a2a1e', edge: 0.002 });
}
// The lower part comes forward and has four sockets under lids, two are used
function outlets(kit, tint) {
  const y = 0.095, z = D + 0.004;
  kit.box('painted', W - 0.03, 0.165, 0.012, [0, 0.014, D - 0.004], { tint: '#3a4144', edge: 0.003, hit: 'metal' }); kit.box('painted', W - 0.03, 0.01, 0.1, [0, 0.178, D - 0.05], { tint: '#3a4144', edge: 0 }); kit.box('painted', W - 0.01, 0.008, 0.03, [0, 0.182, D + 0.008], { tint, edge: 0.002, turn: [0.3, 0, 0] });
  kit.put('energy', sticker(0.44, 0.0516 * 0.75, 'ways'), [0, 0.157, z - 0.001], { uv: 'own' }); for (const a of [-1, 1]) for (const b of [0.028, 0.168]) screw(kit, a * (W / 2 - 0.024), b, z);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.11, r = i < 2 ? 0.032 : i === 2 ? 0.036 : 0.041, c = i < 2 ? '#2b62a0' : '#b02a1c', used = i === 1 || i === 2;
    kit.box('plastic', r * 2.35, r * 2.35, 0.01, [x, y - r * 1.175 - 0.01, z + 0.004], { tint: PALE, edge: 0.003 }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'iron', 0.0035, 0.003, [x + a * r * 1.02, y - 0.01 + b * r * 1.02, z + 0.0105], { lie: 'z', seg: 6, tint: GREY });
    kit.within([x, y - 0.01, z + 0.012], [0.3, 0, 0], () => {
      cyl(kit, 'plastic', r, 0.045, [0, 0, 0.012], { lie: 'z', seg: 20, tint: c }); cyl(kit, 'plastic', r * 1.07, 0.006, [0, 0, 0.03], { lie: 'z', seg: 20, tint: c }); kit.box('plastic', r * 0.7, 0.012, 0.02, [0, r * 0.98, 0.026], { tint: c, edge: 0.002 });
      if (used) { cyl(kit, 'plastic', r * 1.1, 0.007, [0, r * 1.7, 0.062], { seg: 20, tint: c, turn: [0.95, 0, 0] }); cyl(kit, 'plastic', r * 0.95, 0.055, [0, 0, 0.055], { lie: 'z', seg: 20, tint: c }); for (let k = 0; k < 10; k++) kit.box('plastic', 0.004, r * 0.16, 0.03, [Math.sin(k * PI / 5) * r * 0.95, Math.cos(k * PI / 5) * r * 0.95 - r * 0.08, 0.065], { tint: c, edge: 0 }); cyl(kit, 'plastic', r * 0.9, 0.035, [0, 0, 0.098], { lie: 'z', r2: r * 0.45, seg: 18, tint: BLACK }); }
      else { cyl(kit, 'plastic', r * 1.1, 0.008, [0, 0, 0.038], { lie: 'z', seg: 20, tint: c }); kit.box('plastic', r * 0.5, 0.01, 0.008, [0, -r * 1.12, 0.04], { tint: c, edge: 0.002 }); }
    });
  }
}
// It hangs open on three hinges: the plan of the wires in a pocket, stiffening, the lock with its rods
function door(kit, rnd, tint) {
  const h = H - 0.205, w = W - 0.008;
  for (const y of [0.25, 0.44, 0.62]) cyl(kit, 'iron', 0.0075, 0.05, [-W / 2 - 0.004, y, D + 0.008], { seg: 9, tint: PALE });
  kit.within([-W / 2 - 0.004, 0.198, D + 0.008], -1.95 + rnd.of(-0.12, 0.25), () => {
    kit.box('painted', w, h, 0.004, [w / 2, 0, 0.012], { tint: shade(rnd, tint, 0.03), edge: 0.001, hit: 'metal' }); for (const y of [0, h - 0.004]) kit.box('painted', w, 0.004, 0.02, [w / 2, y, 0.004], { tint, edge: 0 }); for (const x of [0.002, w - 0.002]) kit.box('painted', 0.004, h, 0.02, [x, 0, 0.004], { tint, edge: 0 });
    // Outside
    kit.put('energy', sticker(0.15, 0.15, 'mains'), [w / 2 - 0.02, h - 0.12, 0.0147], { uv: 'own' }); kit.put('energy', sticker(0.15, 0.075, 'inspect'), [w / 2 - 0.02, 0.15, 0.0147], { uv: 'own', turn: [0, 0, -0.06] }); kit.put('energy', sticker(w - 0.02, h - 0.02, 'dirt'), [w / 2, h / 2, 0.015], { uv: 'own' });
    kit.box('plastic', 0.034, 0.11, 0.008, [w - 0.045, h / 2 - 0.055, 0.017], { tint: BLACK, edge: 0.003 }); kit.box('iron', 0.016, 0.085, 0.01, [w - 0.045, h / 2 - 0.045, 0.024], { tint: PALE, edge: 0.003 }); cyl(kit, 'iron', 0.0075, 0.008, [w - 0.045, h / 2 - 0.035, 0.028], { lie: 'z', seg: 10, tint: '#b99a4a' });
    // Inside
    kit.within([0, 0, 0.0095], PI, () => {
      for (const x of [-0.05, -w + 0.09]) kit.box('painted', 0.024, h - 0.05, 0.01, [x, 0.025, 0.005], { tint, edge: 0.003 }); cyl(kit, 'iron', 0.0035, h - 0.06, [-w + 0.045, h / 2, 0.012], { seg: 7, tint: PALE }); for (const y of [0.08, h - 0.08]) kit.box('iron', 0.02, 0.012, 0.014, [-w + 0.045, y, 0.008], { tint: ZINC, edge: 0.002 }); kit.box('iron', 0.04, 0.05, 0.018, [-w + 0.045, h / 2 - 0.025, 0.01], { tint: ZINC, edge: 0.003 });
      kit.put('energy', sticker(0.19, 0.259, 'scheme'), [-0.215, 0.31, 0.0125], { uv: 'own', turn: [0, 0, 0.03] }); kit.box('plastic', 0.25, 0.13, 0.014, [-0.215, 0.05, 0.007], { tint: '#2f3538', edge: 0.003 }); kit.box('plastic', 0.25, 0.012, 0.022, [-0.215, 0.172, 0.011], { tint: '#3d4447', edge: 0.003 });
      kit.box('ply', 0.008, 0.11, 0.008, [-0.14, 0.13, 0.018], { tint: '#c9551d', edge: 0.001, turn: [0, 0, 0.12] });
    });
    wire(kit, [[0.02, 0.05, 0.002], [-0.01, 0.03, -0.03], [0.03, 0.02, -0.07]], EARTH, 0.004);
  });
}
// Four holes in its bottom, two plugs in the front, everything ends somewhere on the floor
function cables(kit, rnd) {
  for (const u of [-0.17, -0.09, 0.02, 0.17]) { cyl(kit, 'plastic', 0.02, 0.012, [u, -0.006, 0.09], { seg: 6, tint: BLACK }); cyl(kit, 'plastic', 0.0165, 0.018, [u, -0.02, 0.09], { seg: 12, tint: BLACK }); if (u === 0.02) cyl(kit, 'plastic', 0.012, 0.008, [u, -0.032, 0.09], { seg: 10, tint: '#8f1f16' }); }
  const lie = (x, s, far) => [[x + s * 0.02, -0.5, 0.33], [x + s * 0.08, -0.767, 0.36], [x + s * 0.36, -0.767, 0.36 + far * 0.6], [x + s * 0.7, -0.767, 0.45 + far]];
  cable(kit, [[-0.17, 0, 0.09], [-0.165, -0.35, 0.1], [-0.2, -0.7, 0.13], [-0.32, -0.767, 0.3], [-0.55, -0.767, 0.3 + rnd.of(0.25, 0.6)], [-0.8, -0.767, 0.5 + rnd.of(0.25, 0.6)]], 0.0125, { tint: BLACK, n: 26, end: BLUE });
  cable(kit, [[-0.055, 0.052, D + 0.13], [-0.055, 0.02, D + 0.17], [-0.055, -0.2, D + 0.16], ...lie(-0.055, 0.5, rnd.of(0.3, 0.7))], 0.0105, { tint: '#23406a', n: 32, end: BLUE });
  cable(kit, [[0.055, 0.05, D + 0.135], [0.055, 0.015, D + 0.18], [0.06, -0.2, D + 0.19], ...lie(0.06, 1.2, rnd.of(0.2, 0.5))], 0.0135, { tint: ORANGE, n: 32, end: RED });
  // To the next column, and a wire to the earth
  cable(kit, [[0.17, 0, 0.09], [0.17, -0.12, 0.09], [0.17, -0.24, 0.07]], 0.0125, { n: 6 });
  cable(kit, [[-0.09, 0, 0.09], [-0.095, -0.2, 0.05], [-0.12, -0.5, 0.012], [-0.12, -0.76, 0.012]], 0.0055, { tint: EARTH, n: 12 }); kit.box('iron', 0.045, 0.016, 0.01, [-0.12, -0.56, 0.006], { tint: ZINC, edge: 0.002 });
}
