// What the Defibrillator carries and drags, see defib.js: a red crash cart with a yellow machine on it, two paddles and two pads on the chest. Everything is made once and drawn for all of them at once
//   modelOf('cart') = [[name of its material, geometry], ...], materials() = { paint, metal, plain, shine }
// The front of the cart, with the drawers and the screen, looks to -z, where it is pulled. The paddle and the pads are in the frame of the hand and of the chest, see puppet.js of the engine
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chamfer, createKit, dice } from '../duel/maps/large/kit.js';
import { photo } from '../duel/maps/surfaces/photo.js';
import { mould, rod, tyre } from './maps/shapes.js';

const { PI } = Math, STEEL = '#a9aeab', DARK = '#1b1e1f', RED = '#a02c20', YELLOW = '#d8a92c';
export const CART = { wide: 0.6, high: 0.86, deep: 0.44 }, MACHINE = { wide: 0.44, high: 0.3, deep: 0.32 };   // m, the machine stands on the cart
// Where cables leave the machine, seen from the cart
export const SOCKETS = [-0.15, -0.05, 0.05, 0.15].map(x => [x, CART.high + 0.05, -MACHINE.deep / 2 - 0.02]);

let made = null;
export const materials = () => made ??= {
  paint: photo('enamel', { vertexColors: true, tone: [0.9, 0.9, 0.88], relief: 0.4 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.75 }),
  plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
  shine: new THREE.MeshBasicMaterial({ vertexColors: true })   // times the colour of each instance: how much it is charged
};

const MODELS = {
  cart(kit, rnd) {
    const { wide: W, high: H, deep: D } = CART, { wide: w, high: h, deep: d } = MACHINE, low = 0.14, front = -D / 2;
    // Wheels in forks, each looks somewhere else
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.within([a * (W / 2 - 0.06), 0, b * (D / 2 - 0.06)], rnd.of(-0.5, 0.5), () => {
      kit.put('plain', tyre(0.055, 0.03), [0, 0.055, 0], { tint: DARK }); kit.put('metal', new THREE.CylinderGeometry(0.026, 0.026, 0.034, 12).rotateZ(PI / 2), [0, 0.055, 0], { tint: STEEL });
      for (const s of [-1, 1]) kit.put('metal', chamfer(0.004, 0.075, 0.035, 0.001), [s * 0.022, 0.088, 0], { tint: '#7f8784' });
      kit.put('metal', new THREE.CylinderGeometry(0.02, 0.026, 0.02, 12), [0, 0.13, 0], { tint: '#7f8784' });
    });
    kit.put('paint', mould(W, H - low - 0.03, D, { r: 0.022, soft: 0.008, n: 3 }), [0, (H - 0.03 + low) / 2, 0], { tint: RED });
    kit.put('plain', mould(W + 0.05, 0.035, D + 0.05, { r: 0.012, soft: 0.006, n: 2 }), [0, low + 0.01, 0], { tint: DARK });   // a bumper
    // Drawers, one was left open
    [0.105, 0.105, 0.125, 0.125, 0.165].reduce((y, high, i) => {
      const out = [0, 0.07, 0, 0.012, 0][i], z = front - 0.006 - out;
      if (out > 0.02) kit.put('metal', new THREE.BoxGeometry(W - 0.09, high - 0.04, out), [0, y - high / 2 - 0.004, front - out / 2], { tint: '#5d6462' });
      kit.put('paint', mould(W - 0.05, high - 0.012, 0.018, { r: 0.01, soft: 0.004, n: 2 }), [0, y - high / 2, z], { tint: i % 2 ? '#b03a2b' : '#aa3426' });
      rod(kit, [[-0.09, y - high / 2 + 0.012, z - 0.008], [-0.09, y - high / 2 + 0.012, z - 0.026], [0.09, y - high / 2 + 0.012, z - 0.026], [0.09, y - high / 2 + 0.012, z - 0.008]], 0.0045, { r: 0.012, seg: 7, name: 'metal', tint: STEEL });
      kit.put('plain', new THREE.BoxGeometry(0.075, 0.024, 0.002), [-0.2, y - high / 2 + 0.008, z - 0.01], { tint: '#d6d3c4' });
      return y - high;
    }, H - 0.05);
    // The top with a rail around it, and a handle to push it by
    kit.put('metal', mould(W + 0.02, 0.03, D + 0.02, { r: 0.012, soft: 0.004, n: 2 }), [0, H - 0.015, 0], { tint: '#8f9693' });
    for (const s of [-1, 1]) rod(kit, [[s * (W / 2 - 0.01), H, D / 2 - 0.01], [s * (W / 2 - 0.01), H + 0.05, D / 2 - 0.01], [s * (W / 2 - 0.01), H + 0.05, -D / 2 + 0.01], [s * (W / 2 - 0.01), H, -D / 2 + 0.01]], 0.005, { r: 0.02, seg: 7, name: 'metal', tint: STEEL });
    rod(kit, [[-0.24, H - 0.06, D / 2], [-0.24, H - 0.02, D / 2 + 0.075], [0.24, H - 0.02, D / 2 + 0.075], [0.24, H - 0.06, D / 2]], 0.011, { r: 0.03, seg: 9, name: 'metal', tint: STEEL });
    // A bottle of oxygen in a ring on its side
    kit.put('paint', new THREE.CapsuleGeometry(0.052, 0.42, 5, 14), [W / 2 + 0.068, 0.5, 0.06], { tint: '#d3d6cd' }); kit.put('metal', new THREE.CylinderGeometry(0.014, 0.018, 0.05, 10), [W / 2 + 0.068, 0.785, 0.06], { tint: '#b08a45' });
    for (const y of [0.34, 0.62]) kit.put('metal', new THREE.TorusGeometry(0.056, 0.005, 6, 18).rotateX(PI / 2), [W / 2 + 0.068, y, 0.06], { tint: '#7f8784' });
    // The machine: a yellow case with rounded corners in a black frame, a handle over it
    kit.within([-0.02, H, 0.01], 0, () => {
      kit.put('paint', mould(w, h - 0.03, d, { r: 0.035, soft: 0.014, n: 4 }), [0, h / 2 + 0.005, 0], { tint: YELLOW });
      for (const s of [-1, 1]) kit.put('plain', mould(0.03, h - 0.01, d + 0.016, { r: 0.012, soft: 0.006, n: 2 }), [s * (w / 2 - 0.004), h / 2 + 0.004, 0], { tint: DARK });
      rod(kit, [[-0.15, h - 0.02, 0.02], [-0.15, h + 0.045, 0.02], [0.15, h + 0.045, 0.02], [0.15, h - 0.02, 0.02]], 0.011, { r: 0.03, seg: 8, name: 'plain', tint: DARK });
      const z = -d / 2;
      kit.put('plain', mould(0.23, 0.165, 0.016, { r: 0.012, soft: 0.005, n: 3 }), [0.075, h - 0.115, z - 0.004], { tint: '#111415' });
      kit.put('shine', new THREE.PlaneGeometry(0.2, 0.135).rotateY(PI), [0.075, h - 0.115, z - 0.0125], { tint: '#0c1a16' });
      // The line of a heart that does not beat, until it does
      const line = [[-0.09, 0], [-0.04, 0], [-0.03, 0.008], [-0.02, 0], [-0.012, -0.012], [-0.003, 0.05], [0.008, -0.032], [0.016, 0], [0.036, 0.01], [0.048, 0], [0.09, 0]];
      line.slice(1).forEach(([x, y], i) => { const [a, b] = line[i], long = Math.hypot(x - a, y - b); kit.put('shine', new THREE.BoxGeometry(long + 0.002, 0.0032, 0.001), [0.075 - (x + a) / 2, h - 0.115 + (y + b) / 2, z - 0.0135], { turn: [0, 0, -Math.atan2(y - b, x - a)], tint: '#59ffa8' }); });
      for (let i = 0; i < 5; i++) kit.put('shine', new THREE.BoxGeometry(0.014, 0.01 + i * 0.006, 0.002), [-0.075 - i * 0.021, h - 0.075 + i * 0.003, z - 0.0055], { tint: i < 3 ? '#ffd23c' : '#ff5a2a' });   // how full it is
      kit.put('plain', new THREE.CylinderGeometry(0.03, 0.034, 0.02, 18).rotateX(PI / 2), [-0.115, h - 0.14, z - 0.012], { tint: DARK }); kit.put('plain', new THREE.BoxGeometry(0.006, 0.026, 0.006), [-0.115, h - 0.13, z - 0.024], { tint: '#e3e0d2' });
      for (const [i, c] of ['#2f8a4a', '#c93a22', '#d6d3c4'].entries()) kit.put('plain', new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 12).rotateX(PI / 2), [-0.075 - i * 0.034, h - 0.2, z - 0.007], { tint: c });
      kit.put('plain', new THREE.CylinderGeometry(0.02, 0.024, 0.016, 14), [-0.15, h + 0.003, -0.06], { tint: DARK }); kit.put('shine', new THREE.SphereGeometry(0.019, 14, 8, 0, 2 * PI, 0, PI / 2).scale(1, 1.3, 1), [-0.15, h + 0.01, -0.06], { tint: '#ff7a3a' });
      for (const s of [-1, 1]) kit.put('plain', chamfer(0.06, 0.035, 0.12, 0.008), [s * 0.1, h + 0.008, 0.09], { tint: DARK });
    });
    for (const [x, y, z] of SOCKETS) kit.put('metal', new THREE.CylinderGeometry(0.009, 0.011, 0.03, 10).rotateX(PI / 2), [x, y, z + 0.012], { tint: '#8f9693' });
  },
  // In a hand: the block it is held by and the plate under it
  paddle(kit) {
    kit.put('plain', mould(0.09, 0.115, 0.03, { r: 0.016, soft: 0.007, n: 3 }), [0, -0.162, -0.02], { turn: [PI / 2, 0, 0], tint: '#22272a' });
    kit.put('plain', mould(0.044, 0.1, 0.05, { r: 0.014, soft: 0.008, n: 3 }), [0, -0.122, -0.02], { turn: [PI / 2, 0, 0], tint: '#c24a26' });
    kit.put('plain', new THREE.CylinderGeometry(0.007, 0.007, 0.012, 10), [0, -0.094, -0.055], { tint: '#e0b32e' });
    kit.put('plain', mould(0.074, 0.098, 0.008, { r: 0.012, soft: 0.002, n: 3 }), [0, -0.181, -0.02], { turn: [PI / 2, 0, 0], tint: '#8d9799' });
  },
  // On the chest: two pads that burned into it and a strap that holds them
  pads(kit) {
    for (const [x, y, z, turn] of [[-0.09, 0.1, -0.171, 0.46], [0.095, -0.03, -0.172, -0.62]]) kit.within([x, y, z], [-0.08, turn, 0], () => {
      kit.put('plain', mould(0.105, 0.135, 0.006, { r: 0.02, soft: 0.002, n: 3 }), [0, 0, 0.003], { tint: '#1c1512' }); kit.put('plain', mould(0.09, 0.12, 0.01, { r: 0.018, soft: 0.003, n: 3 }), [0, 0, 0], { tint: '#cfcbb8' });
      kit.put('plain', mould(0.055, 0.055, 0.006, { r: 0.012, soft: 0.002, n: 2 }), [0, 0, -0.007], { tint: '#8d9799' }); kit.put('plain', new THREE.CylinderGeometry(0.009, 0.009, 0.014, 10).rotateX(PI / 2), [0, 0, -0.013], { tint: DARK });
    });
  }
};
export function modelOf(what) {
  const kit = createKit({}, {}), { put } = kit, piles = {};
  kit.put = (name, ...all) => { const g = put(name, ...all); (piles[name] ??= []).push(g); return g; };
  MODELS[what](kit, dice(4127));
  return Object.entries(piles).map(([name, list]) => [name, mergeGeometries(list)]);
}
