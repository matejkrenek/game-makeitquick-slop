// The hoist on the facade of the skyscraper, in the place of the lift: an open cage that goes up along a tarpaulin while the city sinks. Who rides in it is up to ../../journey.js, which asks for the same as of the lift in ../lift.js
//   cage(kit) while the map is built;   const hoist = await createHoist(stage, materials, kit, city, storey, around);   hoist.update() in every picture
// Its front is shut during a ride, so the floor behind it can be changed. What goes by outside repeats every storey (STOREY) and the ride ends at a whole number of them, so nothing jumps when the next floor is there
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chamfer, createKit, upright as turned } from '../../../duel/maps/large/kit.js';
import { LIFT, SOUTH, T } from '../plan.js';
import { mark } from '../hospital-surfaces.js';
import { bar, pipe } from '../things.js';
import { BOX } from './plan.js';
import { board, sign } from './signs.js';

const AWAY = -60, { PI, abs, exp, max, sin, cos } = Math, IN = SOUTH + T / 2, FRONT = SOUTH - T / 2, H = 2.55;
export const STOREY = 3.6;   // m, the same as SHAFT in ../lift.js
const FIRST = 7.2, BENDS = 44, MOST = 78;   // m over the street on the first floor (two storeys, so floors of the towers next door meet the ground), from where on it sinks slower and slower, how high it looks at most: from higher up one would see where the city ends
// Round parts, [radius, height] from the middle of the top down to the rim
const upright = (profile, seg) => turned(profile.map(([r, y]) => [y, r]).reverse(), seg, 0.0008);
const seen = h => h < BENDS ? h : BENDS + (MOST - BENDS) * (1 - exp((BENDS - h) / (MOST - BENDS)));
// How high all of it is, one for the page: the next floor goes on where the ride has ended
const level = { at: FIRST, now: FIRST, rides: false }, RIDES = 6 * STOREY;   // m of rides between two floors, one of them to the merchant
export const heightNow = () => seen(level.now);

// ---- What never moves ----
export function cage(kit) {
  const { wide: W, deep: D, door } = LIFT, z = IN + D / 2, far = IN + D, iron = { tint: '#c9a227', edge: 0.006 }, grey = { tint: '#7e868a', edge: 0.004 }, dark = { tint: '#23272a', edge: 0 };
  // A steel floor with a pattern, frames, wire in them up to the roof, a sheet at the feet
  kit.box('iron', W, 0.03, D, [0, -0.012, z], { tint: '#565d60', edge: 0 });
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) kit.put('iron', new THREE.BoxGeometry(0.11, 0.006, 0.02), [-W / 2 + 0.1 + i * 0.2, 0.02, IN + 0.1 + j * 0.2], { turn: (i + j) % 2 ? PI / 4 : -PI / 4, tint: '#6d7578' });
  for (const s of [-1, 1]) for (const v of [IN + 0.04, z, far - 0.04]) kit.box('painted', 0.08, H, 0.08, [s * (W / 2 - 0.04), 0, v], iron);
  for (const u of [-W / 6, W / 6]) kit.box('painted', 0.06, H, 0.06, [u, 0, far - 0.03], iron);
  for (const y of [0.32, 1.1, H - 0.08]) { for (const s of [-1, 1]) kit.box('painted', 0.05, 0.06, D, [s * (W / 2 - 0.03), y, z], iron); kit.box('painted', W, 0.06, 0.05, [0, y, far - 0.03], iron); }
  for (const s of [-1, 1]) { kit.box('iron', 0.012, 0.32, D, [s * (W / 2 - 0.02), 0.01, z], grey); kit.put('wire', new THREE.PlaneGeometry(D, H - 0.36), [s * (W / 2 - 0.02), 0.34 + (H - 0.36) / 2, z], { turn: s * PI / 2 }); }
  kit.box('iron', W, 0.32, 0.012, [0, 0.01, far - 0.02], grey); kit.put('wire', new THREE.PlaneGeometry(W, H - 0.36), [0, 0.34 + (H - 0.36) / 2, far - 0.02]);
  // The roof with the motor, a lamp in a basket
  kit.box('iron', W + 0.1, 0.05, D + 0.1, [0, H, z], grey); kit.box('painted', 0.9, 0.5, 0.7, [0.6, H + 0.05, z + 0.4], iron); kit.box('dark', W, 0.004, D, [0, H - 0.004, z], { edge: 0 });
  for (const v of [-0.8, 0, 0.8]) kit.box('iron', W, 0.07, 0.05, [0, H - 0.07, z + v], grey);
  kit.box('iron', 0.9, 0.05, 0.2, [0, H - 0.12, z + 0.35], dark); kit.box('cagelight', 0.8, 0.02, 0.13, [0, H - 0.135, z + 0.35], { edge: 0, uv: 'own' });
  // The front beside the door: sheets, the box with buttons, what may ride
  const side = (W - door) / 2, x = door / 2 + side / 2;
  for (const s of [-1, 1]) { kit.box('iron', side, H, 0.05, [s * x, 0, IN + 0.04], { ...grey, tint: '#8d9598' }); kit.box('stripes', 0.07, LIFT.high, 0.02, [s * (door / 2 + 0.035), 0, IN + 0.072], { edge: 0 }); }
  kit.box('iron', door, H - LIFT.high, 0.05, [0, LIFT.high, IN + 0.04], { ...grey, tint: '#8d9598' }); kit.box('stripes', door, 0.08, 0.02, [0, LIFT.high, IN + 0.066], { edge: 0 });
  // A box for the lamp and the alarm, plates on both sides
  kit.box('painted', 0.2, 0.36, 0.1, [-x - 0.02, 0.98, IN + 0.115], { tint: '#4b5458', edge: 0.012 }); kit.box('iron', 0.16, 0.3, 0.006, [-x - 0.02, 1.01, IN + 0.168], { tint: '#262b2e', edge: 0.002 });
  for (const [i, c] of ['#d9dbd6', '#a32618', '#1b1d1e'].entries()) { kit.put('iron', new THREE.CylinderGeometry(0.031, 0.031, 0.012, 20).rotateX(PI / 2), [-x - 0.02, 1.25 - i * 0.09, IN + 0.174], { tint: '#9aa1a3' }); kit.put('painted', upright([[0, 0.024], [0.016, 0.024], [0.023, 0.017], [0.024, 0]], 18), [-x - 0.02, 1.25 - i * 0.09, IN + 0.178], { tint: c, turn: [PI / 2, 0, 0] }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) screw(kit, [-x - 0.02 + a * 0.086, 1.16 + b * 0.166, IN + 0.166]);
  kit.put('rubber', pipe([[-x - 0.02, 0.99, IN + 0.12], [-x, 0.7, IN + 0.14], [-x - 0.04, 0.3, IN + 0.12], [-x - 0.08, 0.04, IN + 0.16]], 0.014, 8, 20), [0, 0, 0], { tint: '#17181a' });
  sign(kit, 0.27, 'load', [x, 1.62, IN + 0.066]); sign(kit, 0.24, 'doors', [-x, 1.62, IN + 0.066]); sign(kit, 0.24, 'hoist', [x, 1.32, IN + 0.066]);
  dress(kit, { W, D, z, far, iron, grey });
  portal(kit, { door, iron, grey });
  kit.box('iron', door, 0.012, T + 0.1, [0, 0.002, SOUTH], { tint: '#4c5356', edge: 0 });
}

// What years of loads and a few last rides have left in the cage
function dress(kit, { W, D, z, far, iron, grey }) {
  const side = W / 2 - 0.1, red = { tint: '#9c1f14', edge: 0.006 }, black = { tint: '#17181a', edge: 0.004 };
  // The roof from below: corrugated, a hatch in a yellow frame with a ladder rung, cables along it
  for (let i = 0; i < 19; i++) kit.box('iron', 0.07, 0.028, D - 0.1, [(i - 9) * 0.135, H - 0.032, z], { tint: i % 3 ? '#6d7578' : '#7e868a', edge: 0.006 });
  kit.within([-0.72, H - 0.062, z - 0.45], 0, () => { for (const s of [-1, 1]) { kit.box('painted', 0.7, 0.035, 0.06, [0, 0, s * 0.32], iron); kit.box('painted', 0.06, 0.035, 0.58, [s * 0.32, 0, 0], iron); } kit.box('iron', 0.56, 0.012, 0.56, [0, 0.012, 0], { tint: '#3a4042', edge: 0 }); kit.box('iron', 0.18, 0.03, 0.04, [0, -0.025, 0.1], { tint: '#c9ced0', edge: 0.004 }); });
  kit.put('rubber', pipe([[-W / 2 + 0.08, 1.4, IN + 0.12], [-W / 2 + 0.09, H - 0.12, IN + 0.14], [-W / 2 + 0.2, H - 0.08, z], [-0.3, H - 0.09, z + 0.35]], 0.014, 6, 24), [0, 0, 0], { tint: '#17181a' });
  for (const x of [-0.46, 0, 0.46]) for (const v of [-0.12, 0.12]) kit.box('iron', 0.012, 0.09, 0.012, [x, H - 0.19, z + 0.35 + v], { tint: '#2a2e30', edge: 0 }); for (const v of [-0.12, 0, 0.12]) kit.box('iron', 0.96, 0.012, 0.012, [0, H - 0.19, z + 0.35 + v], { tint: '#2a2e30', edge: 0 });
  // One rail to hold on to all the way around, bent in the corners, on brackets. Worn to the steel where people held it, wound with tape before the panel
  const back = far - 0.11, front = IN + 0.2, k = 0.1, y = 1;
  kit.put('painted', pipe([[-side - 0.05, y, front - 0.06], [-side - 0.012, y, front - 0.03], [-side, y, front + 0.03], ...[0.3, 0.6].map(t => [-side, y, front + (back - front) * t]), [-side, y, back - k], [-side + 0.03, y, back - 0.03], [-side + k, y, back], [-0.4, y, back], [0.4, y, back], [side - k, y, back], [side - 0.03, y, back - 0.03], [side, y, back - k], ...[0.6, 0.3].map(t => [side, y, front + (back - front) * t]), [side, y, front + 0.03], [side + 0.012, y, front - 0.03], [side + 0.05, y, front - 0.06]], 0.021, 14, 150), [0, 0, 0], { tint: '#d9b53a' });
  const holds = (at, turn) => kit.within(at, turn, () => { kit.put('iron', pipe([[0, -0.018, 0], [0, -0.055, 0.004], [0, -0.075, 0.03], [0, -0.076, 0.07]], 0.0095, 8, 12), [0, 0, 0], { tint: '#9aa1a3' }); kit.box('iron', 0.06, 0.11, 0.008, [0, -0.13, 0.072], { tint: '#8d9598', edge: 0.003 }); for (const b of [-0.112, -0.04]) kit.put('iron', new THREE.CylinderGeometry(0.0085, 0.0085, 0.007, 6).rotateX(PI / 2), [0, b, 0.0645], { tint: '#c9ced0' }); kit.put('iron', new THREE.CylinderGeometry(0.0245, 0.0245, 0.026, 16).rotateZ(PI / 2), [0, 0, 0], { tint: '#9aa1a3' }); });
  for (const s of [-1, 1]) for (const v of [-0.85, 0.05, 0.9]) holds([s * side, y, z + v], s * PI / 2); for (const x of [-0.7, 0, 0.7]) holds([x, y, back], 0);
  const wound = (at, long, turn, name, tint, r) => kit.put(name, new THREE.CylinderGeometry(r, r, long, 16).rotateX(PI / 2), at, { turn, tint });
  for (const [v, long] of [[-0.42, 0.34], [0.44, 0.26]]) wound([-side, y, z + v], long, 0, 'iron', '#b9bcb8', 0.0214); wound([0.36, y, back], 0.3, PI / 2, 'iron', '#b9bcb8', 0.0214);
  wound([side, y, z - 0.35], 0.34, 0, 'rubber', '#1b1c1e', 0.0255); for (let i = 0; i < 9; i++) wound([side, y, z - 0.35 + (i - 4) * 0.036], 0.004, 0, 'rubber', '#2b2d30', 0.0268);
  kit.box('stripes', W - 0.1, 0.1, 0.008, [0, 0.33, far - 0.033], { edge: 0 }); for (const s of [-1, 1]) kit.box('stripes', 0.008, 0.1, D - 0.1, [s * (W / 2 - 0.035), 0.33, z], { edge: 0 });
  kit.within([W / 2 - 0.1, 0, z - 0.35], -PI / 2, () => { console_(kit); sign(kit, 0.3, 'hats', [0.52, 1.5, 0.03]); });
  // An extinguisher in the corner, a helmet on a hook, a bag of tools, what is written on the back
  const [ex, ez] = [-W / 2 + 0.19, far - 0.2]; kit.put('painted', new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.42], [0.05, 0.49], [0.025, 0.51], [0, 0.51]].map(p => new THREE.Vector2(...p)), 20), [ex, 0.36, ez], { tint: '#a3261a' }); kit.box('dark', 0.05, 0.07, 0.09, [ex, 0.86, ez], { edge: 0.01 }); kit.put('rubber', pipe([[ex + 0.03, 0.9, ez], [ex + 0.13, 0.8, ez], [ex + 0.1, 0.5, ez - 0.01]], 0.011, 6, 12), [0, 0, 0], black); kit.box('iron', 0.2, 0.02, 0.2, [ex, 0.34, ez], grey);
  kit.put('plastic', new THREE.SphereGeometry(0.13, 20, 10, 0, 2 * PI, 0, PI / 2).scale(1, 0.95, 1.2), [0.75, 1.42, far - 0.17], { tint: '#d9a514', turn: [0.5, 0, 0] }); kit.put('plastic', new THREE.CylinderGeometry(0.142, 0.142, 0.01, 20).scale(1, 1, 1.24), [0.75, 1.42, far - 0.17], { tint: '#d9a514', turn: [0.5, 0, 0] });
  sign(kit, 0.42, 'gap', [0.02, 1.62, far - 0.066], PI); kit.put('boards', board(0.34, 0.34, 'crew'), [-0.55, 1.6, far - 0.07], { uv: 'own', turn: [0, PI, 0.05] });
  kit.put('blood', mark(new THREE.PlaneGeometry(1.5, 1.1).rotateX(-PI / 2), 'splash'), [0.5, 0.034, z + 0.6], { uv: 'own' }); kit.put('grime', mark(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-PI / 2), 'dirt'), [0, 0.033, z], { uv: 'own' });
}
// The driver's place: a box with a plate (`panel` in signs.js, 1.024 px of it are a millimetre), dials under glass, a lever with a gate, a button that stops it all, a key
function console_(kit) {
  const P = (x, y) => [(x - 256) / 1024, 1.36 + (256 - y) / 1024], Z = 0.072, lathe = (name, profile, [x, y], tint, z = Z, seg = 26) => kit.put(name, upright(profile, seg), [x, y, z], { tint, turn: [PI / 2, 0, 0] }), steel = '#a9b0b2';
  kit.box('painted', 0.56, 0.6, 0.12, [0, 1.06, 0], { tint: '#4b5458', edge: 0.016 }); kit.box('rubber', 0.545, 0.585, 0.006, [0, 1.0675, 0.06], { tint: '#17181a', edge: 0.002 }); kit.box('painted', 0.54, 0.58, 0.012, [0, 1.07, 0.063], { tint: '#566064', edge: 0.005 }); kit.put('boards', board(0.5, 0.5, 'panel'), [0, 1.36, Z - 0.0025], { uv: 'own' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) screw(kit, [a * 0.258, 1.36 + b * 0.278, 0.069]); for (const s of [-1, 1]) { kit.box('iron', 0.022, 0.09, 0.05, [-0.285, 1.33 + s * 0.17, 0.035], { tint: '#8d9598', edge: 0.004 }); }
  for (const x of [-0.12, 0.02]) { kit.put('iron', new THREE.CylinderGeometry(0.022, 0.026, 0.045, 6), [x, 1.045, 0], { tint: '#8d9598' }); kit.put('rubber', pipe([[x, 1.03, 0], [x + 0.005, 0.8, 0.005], [x - 0.02, 0.45, -0.03], [x - 0.02, 0.05, -0.03]], 0.0125, 8, 18), [0, 0, 0], { tint: '#17181a' }); }
  // Dials: a ring, a needle on its hub, an arc of light on the glass
  for (const [x, a] of [[96, -0.5], [256, 1.1], [416, 1.9]]) { const [u, v] = P(x, 132); lathe('iron', [[0.049, 0.002], [0.05, 0.013], [0.057, 0.013], [0.062, 0.006], [0.062, 0]], [u, v], steel); kit.within([u, v, Z + 0.004], [0, 0, -a], () => { kit.box('painted', 0.0035, 0.046, 0.002, [0, -0.008, 0], { tint: '#b3261a', edge: 0 }); kit.box('painted', 0.007, 0.012, 0.002, [0, -0.014, 0], { tint: '#b3261a', edge: 0 }); }); lathe('iron', [[0, 0.008], [0.005, 0.007], [0.0065, 0]], [u, v], '#2a2e30'); }
  // The lever: a slot with steel edges, a boot, a bent rod with a collar, a grip with a button. It stands on UP
  const [lx, ly] = P(186, 361); kit.box('dark', 0.036, 0.2, 0.004, [lx, ly - 0.1, Z - 0.002], { edge: 0 }); for (const s of [-1, 1]) { kit.box('iron', 0.009, 0.218, 0.011, [lx + s * 0.0225, ly - 0.109, Z + 0.002], { tint: steel, edge: 0.002 }); kit.box('iron', 0.054, 0.009, 0.011, [lx, ly + s * 0.109 - 0.0045, Z + 0.002], { tint: steel, edge: 0.002 }); }
  for (const y of [266, 361, 456]) kit.box('iron', 0.01, 0.006, 0.014, [lx + 0.031, P(0, y)[1] - 0.003, Z + 0.004], { tint: '#c9ced0', edge: 0.001 });
  kit.within([lx, P(0, 288)[1], Z], [-0.42, 0, 0], () => {
    const rod = (name, profile, y, tint, seg = 24) => kit.put(name, upright(profile, seg), [0, 0, y], { tint, turn: [PI / 2, 0, 0] });
    rod('rubber', [[0.008, 0.052], [0.0135, 0.05], [0.0115, 0.042], [0.018, 0.037], [0.0145, 0.029], [0.0215, 0.023], [0.017, 0.015], [0.021, 0.004], [0.021, -0.012]], 0, '#1b1c1e'); rod('iron', [[0, 0.17], [0.0085, 0.17], [0.0085, 0.03]], 0, '#c9ced0'); rod('iron', [[0.0085, 0.016], [0.0135, 0.014], [0.0135, 0.002], [0.0085, 0]], 0.115, '#8d9598');
    // The grip lies across, so a hand closes around it
    for (const s of [-1, 1]) { kit.put('plastic', upright([[0, 0.066], [0.011, 0.064], [0.0165, 0.056], [0.0165, 0.05], [0.0145, 0.044], [0.0165, 0.036], [0.015, 0.028], [0.0175, 0.019], [0.0175, 0]], 24), [0, 0, 0.178], { tint: '#a8231a', turn: [0, 0, -s * PI / 2] }); } kit.put('plastic', new THREE.SphereGeometry(0.02, 20, 14), [0, 0, 0.178], { tint: '#a8231a' }); kit.put('iron', new THREE.CylinderGeometry(0.008, 0.008, 0.01, 16).rotateX(PI / 2), [0, 0.003, 0.199], { tint: '#1b1c1e' });
  });
  // Lamps, the button in its collar, the key with a tag
  for (const [x, c, lit] of [[296, '#7fe39a', 1], [376, '#d9a514', 0], [456, '#6d1a12', 0]]) { const p = P(x, 258); lathe('iron', [[0.011, 0.004], [0.015, 0.004], [0.017, 0]], p, steel, Z, 18); lathe(lit ? 'lit' : 'plastic', [[0, 0.011], [0.006, 0.01], [0.011, 0.005], [0.0115, 0]], p, c, Z, 18); }
  const e = P(330, 382); lathe('iron', [[0.03, 0.008], [0.036, 0.008], [0.038, 0]], e, steel); lathe('rubber', [[0, 0.02], [0.02, 0.02], [0.02, 0]], e, '#17181a'); lathe('plastic', [[0, 0.044], [0.022, 0.0425], [0.032, 0.036], [0.034, 0.028], [0.032, 0.02], [0, 0.019]], e, '#b3231a'); for (const s of [-1, 1]) kit.put('iron', pipe([[s * 0.056, -0.02, 0], [s * 0.056, -0.016, 0.04], [s * 0.05, 0, 0.056], [s * 0.056, 0.016, 0.04], [s * 0.056, 0.02, 0]], 0.0035, 8, 24), [e[0], e[1], Z - 0.002], { tint: '#d9a514' });
  const q = P(446, 392); lathe('iron', [[0, 0.007], [0.013, 0.007], [0.0165, 0.004], [0.0165, 0]], q, steel); kit.box('iron', 0.0025, 0.012, 0.02, [q[0], q[1] - 0.006, Z + 0.014], { tint: '#c9b26a', edge: 0 }); kit.put('iron', new THREE.TorusGeometry(0.01, 0.0028, 8, 18).rotateY(PI / 2), [q[0], q[1], Z + 0.034], { tint: '#c9b26a' }); kit.put('iron', new THREE.TorusGeometry(0.011, 0.0011, 6, 18), [q[0], q[1] - 0.014, Z + 0.036], { tint: steel }); kit.box('plastic', 0.022, 0.042, 0.003, [q[0] + 0.002, q[1] - 0.066, Z + 0.032], { tint: '#d9a514', edge: 0.001, turn: [0.1, 0.3, 0.08] });
}
// The head of a screw that looks along z
function screw(kit, [x, y, z], r = 0.0065) { kit.put('iron', upright([[0, 0.003], [r * 0.7, 0.0028], [r, 0]], 12), [x, y, z], { tint: '#b4babc', turn: [PI / 2, 0, 0] }); kit.box('dark', r * 1.5, 0.0014, 0.001, [x, y - 0.0007, z + 0.0028], { edge: 0, turn: [0, 0, x * 37 + y * 91] }); }
// Seen from the floor: a gate of tubes with a roof against what falls, lamps on both sides, the pillar to call it
function portal(kit, { door, iron, grey }) {
  const top = LIFT.high + 0.55, out = FRONT - 0.03, half = door / 2;
  kit.box('iron', door, 0.55, 0.025, [0, LIFT.high, FRONT - 0.012], { tint: '#525a5d', edge: 0.004, hit: 'metal' }); kit.box('stripes', door + 0.3, 0.12, 0.05, [0, LIFT.high - 0.005, out - 0.02], { edge: 0.004 });
  for (const s of [-1, 1]) {
    kit.box('iron', 1.16, top, 0.025, [s * (half + 0.58), 0, FRONT - 0.012], { tint: '#3d4548', edge: 0.004, hit: 'metal' });
    // Corrugated sheets below, a grille above it, an upright with bolts
    for (let i = 0; i < 9; i++) kit.box('iron', 0.066, 0.96, 0.03, [s * (half + 0.24 + i * 0.105), 0.1, out - 0.008], { tint: i % 2 ? '#7b8487' : '#6d7578', edge: 0.01 });
    for (const y of [0.06, 1.06, top - 0.1]) kit.box('painted', 1.1, 0.07, 0.07, [s * (half + 0.62), y, out - 0.03], iron);
    for (let i = 0; i < 8; i++) kit.box('iron', 0.018, top - 1.2, 0.02, [s * (half + 0.27 + i * 0.115), 1.12, out - 0.03], { tint: '#97a0a3', edge: 0 }); for (const y of [1.55, 1.98, 2.4]) kit.box('iron', 0.98, 0.02, 0.026, [s * (half + 0.64), y, out - 0.032], { tint: '#97a0a3', edge: 0 });
    kit.box('stripes', 0.14, LIFT.high, 0.06, [s * (half + 0.075), 0, out - 0.02], { edge: 0.006 });
    kit.box('painted', 0.12, top + 0.1, 0.15, [s * (half + 1.18), 0, out - 0.03], iron); kit.box('iron', 0.26, 0.02, 0.24, [s * (half + 1.18), 0, out - 0.06], grey); for (const a of [-1, 1]) kit.put('iron', new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), [s * (half + 1.18) + a * 0.09, 0.03, out - 0.14], { tint: '#9aa1a3' });
    // A lamp in a cage and a horn over it
    kit.box('dark', 0.16, 0.1, 0.12, [s * (half + 0.62), LIFT.high + 0.32, out - 0.06], { edge: 0.01 }); kit.put('cagelight', new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12), [s * (half + 0.62), LIFT.high + 0.23, out - 0.08], { uv: 'own' }); for (let i = 0; i < 5; i++) kit.box('iron', 0.008, 0.2, 0.008, [s * (half + 0.62) + 0.065 * cos(i * 1.2566), LIFT.high + 0.13, out - 0.08 + 0.065 * sin(i * 1.2566)], { tint: '#2a2e30', edge: 0 });
  }
  // The roof over the way in: boards on brackets
  kit.box('painted', door + 2.6, 0.1, 0.16, [0, top, out - 0.03], iron); for (let i = 0; i < 4; i++) kit.box('ply', door + 2.5, 0.04, 0.19, [0, top + 0.12 - i * 0.012, out - 0.1 - i * 0.2], { tint: i % 2 ? '#a58c62' : '#b39a6c', edge: 0.004, uv: 'grain' });
  for (const x of [-half - 1.18, half + 1.18]) { bar(kit, 'painted', [x, top - 0.45, out - 0.02], [x, top + 0.07, out - 0.72], 0.022, iron); kit.box('painted', 0.05, 0.05, 0.76, [x, top + 0.06, out - 0.4], iron); }
  // The number and the arrows are on this
  kit.box('dark', 0.86, 0.3, 0.05, [0, LIFT.high + 0.16, FRONT - 0.04], { edge: 0.008, tint: '#fff' }); for (const s of [-1, 1]) kit.box('painted', 0.03, 0.34, 0.07, [s * 0.445, LIFT.high + 0.14, FRONT - 0.045], iron);
  sign(kit, 0.54, 'hoist', [-half - 0.6, 1.76, out - 0.045], PI); sign(kit, 0.26, 'doors', [-half - 0.6, 1.3, out - 0.045], PI);
  // The box to call it: two buttons under a small roof, its cable
  kit.within([half + 0.56, 1.34, out - 0.045], PI, () => {
    kit.box('painted', 0.34, 0.34, 0.09, [0, -0.17, 0.045], { tint: '#d9a514', edge: 0.014 }); kit.put('boards', board(0.29, 0.29, 'call'), [0, 0, 0.0908], { uv: 'own' }); kit.box('painted', 0.4, 0.014, 0.17, [0, 0.18, 0.07], { tint: '#b98a12', edge: 0.004, turn: [0.18, 0, 0] });
    for (const [y, c] of [[0.034, '#2f8f45'], [-0.057, '#b02a1c']]) { kit.put('iron', upright([[0, 0.012], [0.033, 0.012], [0.036, 0.008], [0.036, 0]], 26), [-0.043, y, 0.091], { tint: '#a9b0b2', turn: [PI / 2, 0, 0] }); kit.put('plastic', upright([[0, 0.027], [0.02, 0.026], [0.027, 0.019], [0.028, 0]], 26), [-0.043, y, 0.094], { tint: c, turn: [PI / 2, 0, 0] }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) screw(kit, [a * 0.156, b * 0.156, 0.09]); kit.put('iron', new THREE.CylinderGeometry(0.02, 0.024, 0.05, 6), [0, -0.19, 0.045], { tint: '#8d9598' });
  });
  kit.put('rubber', pipe([[half + 0.56, 1.13, out - 0.09], [half + 0.57, 0.7, out - 0.1], [half + 0.46, 0.25, out - 0.12], [half + 0.6, 0.02, out - 0.2], [half + 1.5, 0.02, out - 0.15]], 0.014, 8, 26), [0, 0, 0], { tint: '#17181a' });
  // A plate on the way in, worn stripes before it
  kit.box('iron', door + 0.2, 0.012, 0.5, [0, 0, out - 0.24], { tint: '#6d7578', edge: 0.004 }); kit.box('stripes', door + 0.2, 0.004, 0.12, [0, 0.012, out - 0.42], { edge: 0 });
  kit.put('grime', mark(new THREE.PlaneGeometry(1.1, 1.9), 'run'), [half + 0.62, top - 1, out - 0.06], { uv: 'own', turn: PI }); kit.put('blood', mark(new THREE.PlaneGeometry(0.24, 0.24), 'hand'), [-half - 0.35, 1.15, out - 0.05], { uv: 'own', turn: [0, PI, 0.3] });
}

// ---- What moves ----
// One half of the door, both sides of it the same: a frame of channels, a pressed panel, a window of wired glass, a bow to pull it, a lock, rollers on top. x goes from the seam in the middle outwards
function leafOf(m, s) {
  const w = LIFT.door / 2, top = LIFT.high, parts = new Map(), tone = new THREE.Color(), place = new THREE.Matrix4(), turnOf = new THREE.Euler();
  const put = (name, geo, [x, y, z], tint = '#fff', { turn = [0, 0, 0], uv = 'metres' } = {}) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(place.makeRotationFromEuler(turnOf.set(...turn, 'YXZ')).setPosition(s * x, y, z));
    const p = g.attributes.position, c = tone.set(tint); if (uv === 'metres') for (let i = 0; i < p.count; i++) g.attributes.uv ? g.attributes.uv.setXY(i, p.getX(i), p.getY(i)) : 0;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2).map((_, i) => i % 2 ? p.getY(i >> 1) : p.getX(i >> 1)), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).map((_, i) => i % 3 ? i % 3 > 1 ? c.b : c.g : c.r), 3)); if (!parts.has(name)) parts.set(name, []); parts.get(name).push(g);
  };
  const box = (name, x0, x1, y0, y1, z0, z1, tint, e = 0.004) => put(name, e ? chamfer(x1 - x0, y1 - y0, z1 - z0, e) : new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], tint);
  const F = 0.075, [wx0, wx1, wy0, wy1] = [0.2, 0.78, 1.36, 2.0], steel = '#8d9598';
  box('iron', 0.001, w, 0.012, top, -0.012, 0.012, '#7f878a', 0);
  // The frame: channels around the leaf and across it, yellow where the halves meet
  for (const [x0, x1, y0, y1, t] of [[0.02, F, 0.012, top, '#c9a227'], [w - F, w, 0.012, top, steel], [F, w - F, 0.012, 0.09, steel], [F, w - F, top - 0.09, top, steel], [F, w - F, 1.0, 1.08, steel], [F, w - F, 1.24, 1.3, steel]]) box('iron', x0, x1, y0, y1, -0.034, 0.034, t, 0.006);
  box('rubber', 0, 0.02, 0.012, top, -0.026, 0.026, '#17181a', 0.006);
  for (const f of [-1, 1]) {
    const face = (z0, z1) => f > 0 ? [z0, z1] : [-z1, -z0], look = [0, f > 0 ? 0 : PI, 0], flat = (name, x0, x1, y0, y1, z0, z1, tint, e) => box(name, x0, x1, y0, y1, ...face(z0, z1), tint, e);
    // Pressed ribs with sloping sides, a kick plate with stripes that feet have scratched
    const rib = new THREE.Shape([[-0.052, 0], [-0.034, 0.017], [0.034, 0.017], [0.052, 0]].map(p => new THREE.Vector2(...p)));
    for (let i = 0; i < 6; i++) { const x = 0.15 + i * 0.13; put('iron', new THREE.ExtrudeGeometry(rib, { depth: 0.58, bevelEnabled: false }).rotateX(-PI / 2).scale(1, 1, -f), [x, 0.4, f * 0.011], i % 2 ? '#949c9f' : '#8b9396'); }
    flat('iron', F, w - F, 0.09, 0.38, 0.012, 0.02, '#a2a9ab', 0.003); flat('stripes', F + 0.02, w - F - 0.02, 0.12, 0.35, 0.02, 0.0225, '#e8e4d8', 0);
    for (let i = 0; i < 6; i++) for (const y of [0.105, 0.365]) put('iron', upright([[0, 0.004], [0.006, 0.003], [0.008, 0]], 10), [F + 0.03 + i * (w - 2 * F - 0.06) / 5, y, f * 0.02], '#c2c7c8', { turn: [f * PI / 2, 0, 0] });
    // The window: dark wired glass in rubber, three bars before it
    flat('iron', wx0 - 0.045, wx1 + 0.045, wy0 - 0.045, wy1 + 0.045, 0.01, 0.022, '#737c7f', 0.005); flat('rubber', wx0 - 0.016, wx1 + 0.016, wy0 - 0.016, wy1 + 0.016, 0.018, 0.029, '#17181a', 0.005); flat('sheen', wx0, wx1, wy0, wy1, 0.024, 0.0305, '#1c262b', 0);
    put('wire', new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0), [(wx0 + wx1) / 2, (wy0 + wy1) / 2, f * 0.0312], '#aab0b0', { turn: look });
    for (const y of [1.5, 1.68, 1.86]) { put('iron', new THREE.CylinderGeometry(0.009, 0.009, wx1 - wx0 + 0.05, 12).rotateZ(PI / 2), [(wx0 + wx1) / 2, y, f * 0.052], '#b4babc'); for (const x of [wx0 - 0.025, wx1 + 0.025]) box('iron', x - 0.014, x + 0.014, y - 0.016, y + 0.016, ...face(0.02, 0.062), '#8d9598', 0.004); }
    for (const x of [wx0 - 0.03, (wx0 + wx1) / 2, wx1 + 0.03]) for (const y of [wy0 - 0.03, wy1 + 0.03]) put('iron', upright([[0, 0.005], [0.006, 0.004], [0.0085, 0]], 10), [x, y, f * 0.0215], '#c2c7c8', { turn: [f * PI / 2, 0, 0] });
    // The bow to pull it: two feet with bolts, a bent tube, a grip of rubber with rings
    const X = 0.128; for (const y of [0.88, 1.36]) { flat('iron', X - 0.026, X + 0.026, y - 0.038, y + 0.038, 0.034, 0.041, '#aab0b2', 0.003); for (const q of [-0.026, 0.026]) put('iron', new THREE.CylinderGeometry(0.007, 0.007, 0.006, 6).rotateX(PI / 2), [X, y + q, f * 0.0435], '#d5d9da'); }
    flat('iron', X - 0.032, X + 0.032, 0.83, 1.41, 0.012, 0.035, '#7f878a', 0.005);
    put('iron', pipe([[0, -0.24, 0.038], [0, -0.236, 0.06], [0, -0.215, 0.082], [0, -0.17, 0.088], [0, 0, 0.088], [0, 0.17, 0.088], [0, 0.215, 0.082], [0, 0.236, 0.06], [0, 0.24, 0.038]].map(([x, y, z]) => [x, y, f * z]), 0.0125, 14, 48), [X, 1.12, 0], '#cdd2d3');
    put('rubber', new THREE.CylinderGeometry(0.0168, 0.0168, 0.26, 18), [X, 1.12, f * 0.088], '#1b1c1e'); for (let i = 0; i < 9; i++) put('rubber', new THREE.TorusGeometry(0.0168, 0.0022, 6, 18).rotateX(PI / 2), [X, 1.02 + i * 0.025, f * 0.088], '#26282a');
    // The lock on the bar across: a box, a turning latch, a hole for a key
    flat('painted', 0.24, 0.44, 0.97, 1.11, 0.03, 0.058, '#3f484b', 0.008); put('iron', upright([[0, 0.012], [0.02, 0.012], [0.024, 0.008], [0.024, 0]], 22), [0.3, 1.04, f * 0.058], '#b4babc', { turn: [f * PI / 2, 0, 0] }); box('iron', 0.29, 0.385, 1.032, 1.048, ...face(0.066, 0.078), '#cdd2d3', 0.004); put('dark', new THREE.CircleGeometry(0.006, 14), [0.42, 1.04, f * 0.0585], '#fff', { turn: look });
    // Paint on it, a sticker, dirt that ran down, a hand
    put('boards', board(0.17, 0.17, s * f > 0 ? 'doors' : 'hats'), [0.62, 1.145, f * 0.0346], '#fff', { turn: look, uv: 'own' }); put('grime', mark(new THREE.PlaneGeometry(0.8, 1.2), 'run'), [0.48, 0.7, f * 0.0355], '#fff', { turn: look, uv: 'own' }); if (s * f > 0) put('blood', mark(new THREE.PlaneGeometry(0.22, 0.22), 'hand'), [0.36, 0.78, f * 0.036], '#fff', { turn: [0, look[1], -0.35 * f], uv: 'own' });
    // Where it hangs: rollers on a rail, a guide in the threshold
    for (const x of [0.2, w - 0.2]) { flat('iron', x - 0.04, x + 0.04, top - 0.13, top, 0.034, 0.042, '#6f7779', 0.004); put('iron', new THREE.CylinderGeometry(0.03, 0.03, 0.018, 20).rotateX(PI / 2), [x, top - 0.045, f * 0.05], '#b4babc'); put('iron', new THREE.CylinderGeometry(0.009, 0.009, 0.026, 6).rotateX(PI / 2), [x, top - 0.045, f * 0.052], '#4c5356'); }
  }
  let first = null;
  for (const [name, list] of parts) { const g = mergeGeometries(list), mesh = new THREE.Mesh(g, m[name]), thin = ['grime', 'blood', 'wire', 'boards'].includes(name); mesh.castShadow = !thin; mesh.receiveShadow = true; if (first) { mesh.raycast = () => {}; first.add(mesh); } else first = mesh; }
  first.position.z = SOUTH; first.userData.side = s;
  return first;
}
// The facade beside the cage, more storeys of it than one can see: the tarpaulin, pipes of the scaffolding with planks, the mast on which the cage climbs, a lamp on every storey
async function facade(scene, m, person) {
  const moving = new THREE.Group(), kit = createKit({ scene: moving, person }, m, null, { cell: 60 }), z = IN + 0.02, from = -14, to = 8, high = (to - from) * STOREY, iron = { tint: '#8d9598', far: true }, X0 = LIFT.wide / 2 + 0.02, X1 = BOX[2] + 0.5;
  for (const s of [-1, 1]) kit.put('tarp', new THREE.PlaneGeometry(X1 - X0, high), [s * (X0 + X1) / 2, (from + to) / 2 * STOREY, z], { far: true });
  for (const s of [-1, 1]) for (let x = 2.7; x < X1; x += 2.6) for (const d of [0.3, 1.15]) if (d < 1 || x > 3) kit.put('iron', new THREE.CylinderGeometry(0.03, 0.03, high, 7), [s * x, (from + to) / 2 * STOREY, z + d], iron);
  for (let i = from; i < to; i++) for (const s of [-1, 1]) {
    const y = i * STOREY;
    for (const [v, d] of [[0.02, 0.3], [0.02, 1.15], [1.02, 1.15], [1.9, 0.3]]) kit.put('iron', new THREE.CylinderGeometry(0.026, 0.026, X1 - 2.6, 6).rotateZ(PI / 2), [s * (X1 + 2.6) / 2, y + v, z + d], iron);
    for (const d of [0.45, 0.72, 0.99]) kit.box('ply', X1 - 2.7, 0.04, 0.25, [s * (X1 + 2.7) / 2, y + 0.05, z + d], { far: true, edge: 0, uv: 'grain', tint: d === 0.72 ? '#b3a68c' : '#a3977f' });
    bar(kit, 'iron', [s * 2.7, y, z + 1.17], [s * 5.3, y + STOREY, z + 1.17], 0.024, { ...iron, seg: 6 });
    if (s > 0) { kit.box('painted', 0.24, 0.16, 0.1, [2.72, y + 2.5, z + 0.36], { far: true, edge: 0, tint: '#2a2e30' }); kit.box('flood', 0.2, 0.12, 0.01, [2.72, y + 2.52, z + 0.42], { far: true, edge: 0, uv: 'own' }); }
  }
  // Behind torn sheets one sees the floors go by: light, a net, a window without a pane. Buckets, boards and barrels on the planks, pipes and cables up the house
  for (let i = from; i < to; i++) {
    const y = i * STOREY, o = { far: true, edge: 0 };
    for (const [x, w, h, c] of [[-4.1, 1.5, 1.9, '#c98a45'], [3.95, 1.1, 1.5, '#5f7486'], [7.6, 1.7, 2, '#b8763a'], [-9.4, 1.2, 1.4, '#47525c']]) {
      kit.box('dark', w + 0.24, h + 0.24, 0.02, [x, y + 0.75, z + 0.006], o); kit.box('lit', w, h, 0.012, [x, y + 0.87, z + 0.02], { ...o, tint: c }); kit.box('dark', 0.13, h, 0.02, [x + w * 0.24, y + 0.87, z + 0.022], o); kit.box('dark', w, 0.4, 0.02, [x, y + 0.87, z + 0.022], o); kit.box('dark', w * 0.3, 0.62, 0.02, [x - w * 0.26, y + 1.2, z + 0.022], o);
      kit.put('tarp', new THREE.PlaneGeometry(w * 0.55, h * 0.8), [x - w * 0.6, y + 0.9 + h * 0.62, z + 0.09], { far: true, turn: [0.1, 0.5, 0.35], tint: '#d5dee0' });
    }
    for (const [x, d, c] of [[3.4, 0.62, '#7d3a26'], [-3.5, 0.6, '#2e5a78'], [6, 0.8, '#8f7a26']]) { kit.put('painted', new THREE.CylinderGeometry(0.2, 0.2, 0.6, 12), [x, y + 0.4, z + d], { far: true, tint: c }); kit.put('plastic', new THREE.CylinderGeometry(0.15, 0.12, 0.26, 12), [x + 0.55, y + 0.22, z + d], { far: true, tint: '#23272a' }); }
    kit.box('ply', 1.5, 0.3, 0.4, [-5.4, y + 0.1, z + 0.6], { ...o, uv: 'grain' }); kit.put('concrete', new THREE.BoxGeometry(0.8, 0.32, 0.4), [4.8, y + 0.26, z + 0.6], { far: true, tint: '#8f8b80' });
    kit.put('boards', board(0.9, 0.9, 'edge'), [2.35, y + 2.2, z + 0.05], { uv: 'own', far: true }); kit.box('painted', 0.5, 0.5, 0.03, [-1.75 - 0.9, y + 2.55, z + 1.2], { ...o, tint: '#1d4f8a' });
  }
  for (const [x, r, c] of [[1.62, 0.07, '#8a4a2a'], [1.82, 0.045, '#3f474a'], [1.94, 0.045, '#3f474a']]) kit.put('painted', new THREE.CylinderGeometry(r, r, high, 10), [x, (from + to) / 2 * STOREY, z + 0.12], { far: true, tint: c });
  for (let i = from; i < to; i++) kit.box('iron', 0.55, 0.06, 0.05, [1.78, i * STOREY + 1.8, z + 0.16], { ...iron, edge: 0 });
  // The mast stands between the cage and the scaffolding, tied to every floor
  kit.within([-LIFT.wide / 2 - 0.42, 0, IN + 1.5], 0, () => {
    for (const [x, d, turn] of [[0, 0.3, 0], [0, -0.3, 0], [0.3, 0, PI / 2], [-0.3, 0, PI / 2]]) kit.put('lattice', new THREE.PlaneGeometry(0.6, high), [x, (from + to) / 2 * STOREY, d], { turn, far: true, uv: 'own', tint: '#c9a227' });
    for (let i = from; i < to; i++) bar(kit, 'iron', [0, i * STOREY + 0.2, -0.3], [0, i * STOREY + 0.2, -1.4], 0.04, iron);
  });
  await kit.finish();
  for (const o of moving.children) if (o.name === 'lattice') { const { uv } = o.geometry.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * high / 0.6); }
  moving.traverse(o => { o.raycast = () => {}; });
  scene.add(moving);
  return moving;
}
export async function createHoist({ scene, person }, m, kit, city, storey, around) {
  const w = LIFT.door / 2, light = new THREE.PointLight('#ffe9c4', 1, 6, 2), wall = kit.solid(LIFT.door, LIFT.high, 0.1, [0, 0, SOUTH], 'metal', { shot: false, cases: false }).walls[0];
  const mesh = (geo, material, x, y, z) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.updateMatrix(); o.matrixAutoUpdate = false; o.raycast = () => {}; scene.add(o); return o; };
  const leaves = [-1, 1].map(s => leafOf(m, s)), moving = await facade(scene, m, person);
  scene.add(...leaves);
  light.position.set(0, 2.1, IN + LIFT.deep / 2 + 0.3); scene.add(light);
  if (!level.rides) level.at = level.now = FIRST + (storey - 1) * RIDES;   // whoever comes into the middle of a game
  const sign = [-0.36, 0.36].map(x => mesh(new THREE.CircleGeometry(0.05, 18).rotateY(PI), m.lampRed, x, LIFT.high + 0.31, FRONT - 0.068));
  mesh(new THREE.PlaneGeometry(0.38, 0.22).rotateY(PI), m.number, 0, LIFT.high + 0.31, FRONT - 0.068); mesh(new THREE.PlaneGeometry(0.3, 0.17), m.number, 0, LIFT.high + 0.16, IN + 0.08);
  const { y: low } = wall.min, { y: high } = wall.max;
  let open = 1;
  const hoist = {
    wall, leaves, light, dim: 6,
    get high() { return max(level.at, level.now) > FIRST; },   // a new game does not begin up here
    get open() { return open; },
    set open(k) {
      open = k;
      for (const o of leaves) { o.position.x = o.userData.side * w * 0.985 * k; o.updateMatrixWorld(); }
      const shut = k < 0.75; wall.min.y = shut ? low : AWAY - 1; wall.max.y = shut ? high : AWAY;
      hoist.shine(1);
    },
    call(go) { for (const o of sign) o.material = go ? m.lampGreen : m.lampRed; },
    // It went so many metres up, null = it stands at a floor. first = a new game: from the street to the first floor, which is always as high, however long the ride takes. to = how many metres it will be when it stops, once that is known
    ride(gone, first = false, to = 0) {
      if (gone === null) { if (level.rides) level.at = level.now = level.first ? FIRST : level.now; level.rides = false; } else { level.rides = true; level.first = first; if (!to) level.from = null; else level.from ??= [gone, level.now]; const [g, h] = level.from ?? []; level.now = !first ? level.at + gone : to ? h + (FIRST - h) * (gone - g) / (to - g) : FIRST * (1 - exp(-gone / 8)); }
      moving.position.y = -((gone ?? 0) % STOREY); moving.updateMatrixWorld();
      hoist.update();
    },
    shine(k) { light.intensity = (7 + 4 * open) * k; m.cagelight.color.setRGB(9, 7.8, 5.6).multiplyScalar(0.03 + 0.97 * k); },
    // Somebody who stands well in it, and somebody where the doors would hit
    inside: ({ x, z }) => abs(x) < LIFT.wide / 2 + 0.1 && z > SOUTH + 0.5,
    between: ({ x, z }) => abs(x) < LIFT.door / 2 + 0.3 && abs(z - SOUTH) < 0.55,
    surround(gun) { for (const o of leaves) gun.target(o, 'metal', { still: false }); },
    update() { city.rise(seen(level.now)); around.rise(level.now); }
  };
  hoist.open = 1; hoist.update();
  return hoist;
}
