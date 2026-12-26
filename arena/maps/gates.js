// What is behind the holes in the outer walls of the hospital, from where zombies come. At the end of a corridor a lift that broke down: they crawl into its cabin through the wall they tore out, its doors let them out and shut again. In a room the door to service stairs: both wings are open, one hangs askew, behind them the stairs go up and are shut with whatever was at hand.
//   hallLift(kit, gate, rnd, letter);  stairs(kit, gate, rnd, n);   inside of kit.within(gate), gate = one of plan.gates, on the side `gate.side` nobody comes, so things stand there, n = which of the ways to shut the stairs
//   const doors = createGateDoors(scene, materials, gates);   doors.update(dt, those who are there: [Vector3, ...], say)
import * as THREE from 'three';
import { mark } from './hospital-surfaces.js';
import { leafShape, plateOf, portal } from './lift.js';
import { stepsOf } from './gate.js';
import { DARK, LIFT, T } from './plan.js';
import { HOUSE, hospitalStairs } from './hospital-stairs.js';
import { coat } from './stairwell.js';
import { pipe } from './things.js';

const { PI, cos, sin, max, min, hypot } = Math, BACK = -T / 2;
const NEAR = 3.1, TIME = 0.42, LINGER = 0.9;   // m from the hole where somebody opens the doors, s they take, s they stay open

// Bare concrete around it, seen where walls are gone.
function shell(kit, tint, H = 2.7) {
  const { wide: W, deep: D } = DARK;
  for (const s of [-1, 1]) kit.block('plaster', 0.3, H, D, [s * (W / 2 + 0.15), 0, BACK - D / 2], 'concrete', { edge: 0, tint });
  kit.block('plaster', W + 0.6, H, 0.3, [0, 0, BACK - D - 0.15], 'concrete', { edge: 0, tint }); kit.block('plaster', W + 0.6, 0.25, D + 0.5, [0, H, BACK - D / 2 - 0.05], 'concrete', { edge: 0, tint });
  if (H > 3) kit.box('plaster', W + 0.6, H - 2.4, 0.2, [0, 2.4, BACK + 0.08], { edge: 0, tint });   // over the ceiling of the floor nothing else is behind it
  for (const s of [-1, 1]) kit.box('plaster', (W - LIFT.door) / 2, H, 0.02, [s * (W + LIFT.door) / 4, 0, BACK - 0.01], { edge: 0, tint }); kit.box('plaster', LIFT.door, H - LIFT.high, 0.02, [0, LIFT.high, BACK - 0.01], { edge: 0, tint });
}

export function hallLift(kit, { side }, rnd, letter) {
  portal(kit, letter);
  shell(kit, '#4a4a44');
  const half = 1.2, H = 2.42, z0 = BACK - 0.03, z1 = -2.62, long = z0 - z1, mid = (z0 + z1) / 2, sheet = { tint: '#aab0ac', edge: 0.005 }, dark = { tint: '#24282a', edge: 0 };
  kit.box('plaster', DARK.wide, 0.01, DARK.deep, [0, 0, BACK - DARK.deep / 2], { edge: 0, tint: '#33342f' });
  kit.box('rubber', 2 * half, 0.014, long, [0, 0, mid], { edge: 0, tint: '#262a2a' }); for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) if ((i * 7 + j * 5) % 11) kit.put('rubber', new THREE.CylinderGeometry(0.026, 0.032, 0.005, 6), [-half + 0.1 + i * 0.13, 0.016, z0 - 0.1 - j * 0.135], { tint: '#33383a' });
  // The back and the whole side: a dark shell, sheets on it, one is bent out
  const x = side * half;
  kit.box('steel', 2 * half + 0.1, H, 0.04, [0, 0, z1 - 0.04], dark); kit.box('steel', 0.04, H, long, [x + side * 0.03, 0, mid], dark);
  for (const v of [-1, 0, 1]) { const w = 2 * half / 3 - 0.02; kit.put('panel', new THREE.BoxGeometry(w, 1.24, 0.02), [v * (w + 0.02), 1.06 + 0.62, z1 - 0.005 + (v === side ? 0 : v ? 0.05 : 0)], { ...sheet, turn: v === -side ? [0.05, 0, 0.045] : 0 }); kit.box('panel', w, 0.78, 0.02, [v * (w + 0.02), 0.22, z1 - 0.005], { ...sheet, tint: '#8b918d' }); }
  for (const v of [0, 1, 2]) { const w = long / 3 - 0.02, z = z0 - (v + 0.5) * long / 3; kit.box('panel', 0.02, 1.24, w, [x, 1.06, z], sheet); kit.box('panel', 0.02, 0.78, w, [x, 0.22, z], { ...sheet, tint: '#8b918d' }); }
  kit.box('panel', 2 * half, 0.18, 0.03, [0, 0, z1 + 0.005], { tint: '#6f7674' }); kit.box('panel', 0.03, 0.18, long, [x - side * 0.01, 0, mid], { tint: '#6f7674' });
  // A rail that holds only at one end, another one still in its place
  const rail = { tint: '#dfe3df' };
  kit.put('panel', pipe([[-side * 1.02, 0.52, z1 + 0.13], [-side * 0.4, 0.72, z1 + 0.1], [side * 0.4, 0.9, z1 + 0.07], [side * 0.62, 0.93, z1 + 0.02]], 0.019, 8), [0, 0, 0], rail);
  kit.put('panel', pipe([[x, 0.93, z0 - 0.25], [x - side * 0.07, 0.93, z0 - 0.3], [x - side * 0.07, 0.93, z1 + 0.35], [x, 0.93, z1 + 0.3]], 0.019, 8), [0, 0, 0], rail);
  // The other side is torn out: a strip at the door and one under the ceiling are left, with sharp ends that bend away. Behind it rails, cables and the wall of the shaft
  const o = -side, bent = (w, h, at, turn, tint = '#989e9a') => kit.put('panel', new THREE.BoxGeometry(0.018, h, w), at, { tint, turn });
  kit.box('panel', 0.02, H, 0.34, [o * half, 0, z0 - 0.17], sheet); kit.box('panel', 0.02, H, 0.16, [o * half, 0, z1 + 0.08], sheet); kit.box('panel', 0.02, 0.24, long, [o * half, H - 0.24, mid], sheet);
  for (let i = 0; i < 9; i++) { const h = rnd.of(0.12, 0.42), z = z0 - 0.42 - i * (long - 0.7) / 8; kit.put('panel', new THREE.ConeGeometry(0.13, h, 3).scale(0.12, -1, 1), [o * (half + 0.04 + rnd() * 0.05), H - 0.24 - h / 2, z], { tint: '#8b918d', turn: [0, 0, o * rnd.of(0.1, 0.5)] }); }
  bent(0.5, 1.5, [o * (half + 0.24), 1.45, z0 - 0.4], [0.05, o * 0.75, o * 0.12]); bent(0.4, 0.9, [o * (half + 0.2), 0.5, z1 + 0.18], [0, -o * 0.9, 0], '#7d8480');
  for (const z of [-0.75, -2.3]) { kit.box('steel', 0.07, 2.7, 0.012, [o * 2.2, 0, z], { tint: '#3a3f41', edge: 0 }); kit.box('steel', 0.012, 2.7, 0.07, [o * 2.2, 0, z], { tint: '#6b7173', edge: 0 }); }
  for (const [u, v] of [[2.05, -1.45], [2.1, -1.52], [2.02, -1.6]]) kit.put('dark', new THREE.CylinderGeometry(0.011, 0.011, 2.7, 6), [o * u, 1.35, v], { tint: '#4c4a44' });
  for (const y of [0.75, 1.9]) kit.box('steel', 0.06, 0.09, 1.7, [o * 2.28, y, -1.52], { tint: '#4a4f50', edge: 0 });
  // A ceiling with a hatch that hangs open, its lamp came down on the cable
  kit.box('steel', 2 * half, 0.05, long, [0, H, mid], dark); for (const s of [-1, 1]) kit.box('panel', 0.68, 0.02, long - 0.2, [s * 0.74, H - 0.05, mid], { tint: '#6b716f', edge: 0.006 });
  kit.box('dark', 0.76, 0.01, 0.8, [0, H - 0.012, mid], { edge: 0 }); kit.put('panel', new THREE.BoxGeometry(0.62, 0.014, 0.7), [side * 0.2, H - 0.32, mid], { tint: '#7d8481', turn: [0, 0, side * 1.05] });
  kit.put('rubber', pipe([[0.1, H, mid + 0.2], [0.12, H - 0.25, mid + 0.22], [0.02, H - 0.42, mid + 0.18], [0.05, H - 0.56, mid + 0.2]], 0.007, 6), [0, 0, 0], { tint: '#17181a' });
  kit.put('steel', new THREE.BoxGeometry(0.62, 0.06, 0.13), [0.05, H - 0.6, mid + 0.2], { tint: '#c9cdc8', turn: [0, 0.35, 0.22] });
  for (const [a, b] of [[-0.3, 0.1], [0.33, -0.25]]) kit.put('rubber', pipe([[a, H, mid + b], [a + 0.05, H - 0.2, mid + b], [a - 0.02, H - 0.34 - rnd() * 0.2, mid + b + 0.05]], 0.005, 5), [0, 0, 0], { tint: a < 0 ? '#5a1510' : '#1c2a44' });
  // Buttons on the side that is whole, blood of those who did not get out
  kit.box('panel', 0.016, 1.3, 0.24, [x - side * 0.012, 0.62, z0 - 0.26], { tint: '#dfe2df', edge: 0.004 }); for (let i = 0; i < 6; i++) for (const v of [0, 1]) kit.put('panel', new THREE.CylinderGeometry(0.017, 0.019, 0.014, 14).rotateZ(PI / 2), [x - side * 0.024, 1.04 + i * 0.085, z0 - 0.22 - v * 0.08], { tint: '#f0f2ef' });
  kit.put('lampRed', new THREE.SphereGeometry(0.028, 10, 8), [x - side * 0.03, 1.75, z0 - 0.26], { uv: 'own' }); kit.put('plates', plateOf(0.2, 0.2, 'fire'), [x - side * 0.014, 1.75, mid], { uv: 'own', turn: -side * PI / 2 });
  kit.put('blood', mark(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-PI / 2), 'pool'), [side * 0.2, 0.023, mid - 0.1], { uv: 'own', turn: rnd() * 6 }); for (const [u, y] of [[side * 0.55, 1.45], [side * 0.2, 1.15]]) kit.put('blood', mark(new THREE.PlaneGeometry(0.24, 0.24), 'hand'), [u, y, z1 + 0.03], { uv: 'own', turn: [0, 0, rnd.of(-0.4, 0.4)] }); kit.put('blood', mark(new THREE.PlaneGeometry(0.9, 0.9), 'splash'), [side * 0.7, 1.5, z1 + 0.028], { uv: 'own' });
}

const SHUT = ['beds', 'lockers', 'boards'];
export function stairs(kit, { side }, rnd, n = 0) {
  shell(kit, '#575a52', HOUSE); coat(kit, { front: BACK, high: HOUSE, out: 0.32 });
  const z = T / 2 + 0.03, w = 0.92, h = 2.2, steel = { tint: '#6f8078', hit: 'metal' }, o = side;
  // The frame
  for (const s of [-1, 1]) { kit.box('steel', 0.24, 2.4, 0.06, [s * 1.08, 0, z], { tint: '#9aa3a1', hit: 'metal' }); kit.box('steel', 0.1, 2.28, T + 0.02, [s * 0.92, 0, 0], { tint: '#b9c0be', hit: 'metal' }); }
  kit.box('steel', 2.4, 0.2, 0.06, [0, 2.3, z], { tint: '#9aa3a1', hit: 'metal' }); kit.box('steel', 1.9, 0.05, T + 0.02, [0, 2.25, 0], { tint: '#b9c0be' }); kit.box('stripes', 1.9, 0.006, 0.16, [0, 0, z + 0.06], { edge: 0 });
  kit.put('plates', plateOf(0.26, 0.26, 'stairs'), [-1.42, 1.62, T / 2 + 0.012], { uv: 'own' });
  // A wing of the door: a sheet with a round window, a bar to push, a sheet against kicks
  const wing = (at, turn) => kit.within(at, turn, () => {
    const hole = new THREE.Shape([[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y))), ring = new THREE.Path(); ring.absarc(w / 2, 1.55, 0.16, 0, 2 * PI, true); hole.holes.push(ring);
    kit.put('steel', new THREE.ExtrudeGeometry(hole, { depth: 0.045, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.0225), [0, 0, 0], steel);
    for (const s of [-1, 1]) { kit.put('panel', new THREE.TorusGeometry(0.17, 0.016, 8, 28), [w / 2, 1.55, s * 0.022], { tint: '#c9cecb' }); kit.box('panel', w - 0.08, 0.3, 0.008, [w / 2, 0.04, s * 0.026], { tint: '#9aa09d', edge: 0.003 }); }
    kit.put('panel', pipe([[0.1, 1.02, 0.03], [0.12, 1.02, 0.09], [w - 0.12, 1.02, 0.09], [w - 0.1, 1.02, 0.03]], 0.016, 8), [0, 0, 0], { tint: '#dfe3df' }); kit.box('steel', w - 0.14, 0.06, 0.03, [w / 2, 0.99, 0.03], { tint: '#8d1c14', edge: 0.006 });
    kit.put('blood', mark(new THREE.PlaneGeometry(0.24, 0.24), 'hand'), [w * 0.7, 1.24, 0.027], { uv: 'own', turn: [0, 0, 0.3] });
  });
  // The outer wall ends in a dark coat, see walls() in hospital.js: plaster over it
  const skin = { tint: '#575a52', edge: 0 }, zs = BACK - 0.128, beside = DARK.wide / 2 - 0.96; for (const s of [-1, 1]) { kit.box('plaster', beside, HOUSE, 0.012, [s * (0.96 + beside / 2), 0, zs], skin); kit.box('plaster', beside, 1.2, 0.014, [s * (0.96 + beside / 2), 0, zs], { tint: '#4c6156', edge: 0 }); kit.box('plaster', beside, 0.03, 0.016, [s * (0.96 + beside / 2), 1.2, zs], { tint: '#26322c', edge: 0 }); kit.box('steel', 0.1, 2.28, 0.14, [s * 0.92, 0, BACK - 0.065], { tint: '#b9c0be' }); }
  kit.box('plaster', 1.92, HOUSE - 2.27, 0.012, [0, 2.27, zs], skin); kit.box('steel', 1.9, 0.05, 0.14, [0, 2.25, BACK - 0.065], { tint: '#b9c0be' });
  // Both are open to the inside as far as they go, the hinge over one of them is torn off
  wing([0.9, 0.01, BACK - 0.17], [0, 0.14, o > 0 ? 0 : -0.045]); wing([-0.9, 0.01, BACK - 0.17], [0, PI - 0.14, o < 0 ? 0 : -0.045]);
  // The way up is shut, see hospital-stairs.js. Pipes in the corner
  kit.box('plaster', DARK.wide, 0.012, DARK.deep + T, [0, 0, BACK - DARK.deep / 2 + T / 2], { edge: 0, tint: '#3c3d39' });
  const [x0, z0, x1, z1] = stepsOf(o, BACK);
  kit.solid(x1 - x0, HOUSE, z1 - z0, [(x0 + x1) / 2, 0, (z0 + z1) / 2], 'concrete', { shot: false });
  hospitalStairs(kit, { side: o, front: BACK, rnd, block: SHUT[n % 3] });
  for (const u of [2.18, 2.31]) kit.put('steel', new THREE.CylinderGeometry(0.04, 0.04, HOUSE, 10), [-o * u, HOUSE / 2, BACK - DARK.deep + 0.08], { tint: u > 2.2 ? '#7a3a2c' : '#6b7173' });
  kit.put('blood', mark(new THREE.PlaneGeometry(1.4, 1.4).rotateX(-PI / 2), 'wiped'), [0, 0.02, BACK - 0.8], { uv: 'own', turn: PI / 2 });
}

// The doors of those lifts. They only are seen, whoever walks opens them before he is there. at, turn = of the gate, hall = it is a lift
export function createGateDoors(scene, m, gates) {
  const w = LIFT.door / 2, all = gates.filter(g => g.hall).map(g => {
    const root = new THREE.Group();
    root.name = 'liftDoors';   // so they are in the Objects view
    root.position.set(g.at[0], 0, g.at[1]); root.rotation.y = g.turn; scene.add(root);
    const leaves = [-1, 1].map(s => { const o = leafShape(m, s, 1); o.position.z = 0.045; root.add(o); return o; });
    root.updateMatrixWorld(true);
    // The middle of the way through it
    return { root, leaves, x: g.at[0] - sin(g.turn) * 0.9, z: g.at[1] - cos(g.turn) * 0.9, at: { x: g.at[0], y: 1.3, z: g.at[1] }, open: 0, left: 0, out: false };
  });
  const place = o => { const k = o.open * o.open * (3 - 2 * o.open); for (const l of o.leaves) l.position.x = l.userData.side * w * 0.985 * k; o.root.updateMatrixWorld(true); };
  return {
    list: all, leaves: all.flatMap(o => o.leaves),
    set open(k) { for (const o of all) { o.open = k; place(o); } },
    update(dt, who = [], say = null) {
      for (const o of all) {
        if (who.some(p => hypot(p.x - o.x, p.z - o.z) < NEAR - 0.9)) { if (!o.left && !o.open) { say?.('lift-bell', { force: 0.5 }, o.at); say?.('lift-door', { way: 'open' }, o.at); } o.left = LINGER; }
        else if (o.left) { o.left = max(0, o.left - dt); if (!o.left) say?.('lift-door', { way: 'close' }, o.at); }
        const to = o.left ? 1 : 0;
        if (o.open !== to) { o.open = to ? min(1, o.open + dt / TIME) : max(0, o.open - dt / (TIME * 2)); place(o); }
      }
    }
  };
}
