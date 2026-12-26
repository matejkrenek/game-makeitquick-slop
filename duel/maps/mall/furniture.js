// Seats and machines of the mall, looked at from near. Drawn around the middle of the box from plan.js, which is what one meets: at = the middle of its bottom, w, h, d along x, y, z
import * as THREE from 'three';
import { form, rod, tub } from '../../../arena/maps/shapes.js';
import { dice, upright } from '../large/kit.js';
import { ball, can, canFront } from './goods.js';
import { flat, signOf } from './pictures.js';

const { PI, sin, abs, min, floor } = Math, STEEL = '#3c4144', CHROME = '#c9cdcd', WALNUT = '#a8825c', wooden = (tint = WALNUT, o) => ({ uv: 'grain', tint, ...o });
const lathe = (kit, name, profile, at, { seg = 20, ...o } = {}) => kit.put(name, upright(profile, seg, 0.002), at, o);

// A cushion lying on y = 0: filled in the middle, with piping around its upper and lower edge
export function cushion(w, d, h, { r = 0.05, full = 0.018 } = {}) {
  const e = 0.007, p = 0.004, low = [[0.03, 0, 0.6], [0.006, 0.012, 0.72], [e, 0.024, 0.7], [-p, 0.029, 0.9], [-p, 0.036, 0.9], [e, 0.041, 0.7]], up = [[e, h - 0.03, 0.72], [-p, h - 0.025, 0.95], [-p, h - 0.018, 1], [e, h - 0.013, 0.8]];
  return tub(w, d, r, [...low, [-0.002, h * 0.5, 0.94], ...up, [0.035, h - 0.002], [min(w, d) * 0.2, h + full * 0.75], [min(w, d) * 0.4, h + full]], { n: 4 });
}
const seam = (kit, long, at, turn, tint) => kit.box('hide', long, 0.003, 0.006, at, { edge: 0, turn, tint });
// Two rows of seats, back to back, with arms, on feet of steel
export function sofa(kit, { w, h, d, at: [x, y, z], side }) {
  const tint = side ? '#b0593a' : '#2f6f6c', deep = new THREE.Color(tint).multiplyScalar(0.7).getStyle(), arm = 0.13, seat = (d - 2 * arm) / 2;
  kit.within([x, y, z], 0, () => {
    kit.box('veneer', w - 0.1, 0.07, d - 0.06, [0, 0.1, 0], { ...wooden('#7d5b3d'), edge: 0.01 });
    for (const s of [-1, 1]) for (const t of [-1, 0, 1]) { rod(kit, [[s * (w / 2 - 0.1), 0.11, t * (d / 2 - 0.12)], [s * (w / 2 - 0.065), 0.006, t * (d / 2 - 0.1)]], 0.013, { tint: CHROME }); lathe(kit, 'dark', [[0, 0], [0, 0.02], [0.008, 0.02], [0.012, 0]], [s * (w / 2 - 0.065), 0, t * (d / 2 - 0.1)], { seg: 10 }); }
    kit.box('hide', 0.15, h - 0.2, d - 0.03, [0, 0.16, 0], { tint: deep, edge: 0.03 }); kit.put('hide', cushion(0.17, d - 0.02, 0.055, { r: 0.05, full: 0.008 }), [0, h - 0.055, 0], { tint });
    for (const t of [-1, 1]) {
      kit.within([0, 0.16, t * (d / 2 - arm / 2)], 0, () => { kit.put('hide', cushion(w - 0.02, arm, 0.36, { r: 0.045, full: 0.008 }), [0, 0, 0], { tint }); for (const s of [-1, 1]) kit.box('veneer', 0.3, 0.018, arm - 0.03, [s * 0.25, 0.364, 0], { ...wooden('#8c6644'), edge: 0.006 }); });
      for (const s of [-1, 1]) {
        const at = [s * (w / 2 - 0.19), 0, t * seat / 2];
        kit.put('hide', cushion(0.36, seat - 0.008, 0.17), [at[0], 0.165, at[2]], { tint }); seam(kit, 0.3, [at[0], 0.3565, at[2]], 0, deep);
        // The back leans, with two buttons that pull it in
        kit.within([s * 0.075, 0.33, at[2]], s * PI / 2, () => { kit.within([0, 0, 0], [-0.16, 0, 0], () => { kit.put('hide', cushion(seat - 0.02, 0.36, 0.1, { r: 0.06, full: 0.02 }).rotateX(PI / 2), [0, 0.18, 0.0], { tint }); for (const u of [-0.2, 0.2]) { ball(kit, 'hide', 0.014, [u, 0.21, 0.116], { tint: deep, seg: 8, scale: [1, 1, 0.5] }); } }); });
      }
    }
    // Two sockets that do not work and what somebody forgot
    for (const s of [-1, 1]) kit.box('dark', 0.1, 0.05, 0.004, [s * 0.25, 0.32, s * (d / 2 + 0.001)], { edge: 0 });
    kit.put('art', flat('signs', 'news', 0.26, 0.365).rotateX(-PI / 2), [w / 2 - 0.17, 0.362, -seat / 2 - 0.1], { uv: 'own', turn: [0, 1.25, 0] });
    can(kit, side ? 2 : 0, [-w / 2 + 0.2, 0.353, seat / 2 + 0.14], 1);
  });
}
// Slats on two bent legs, with a rest for the arm in the middle
export function bench(kit, { w, h, d, at: [x, y, z], side }) {
  kit.within([x, y, z], 0, () => {
    const n = 6; for (let i = 0; i < n; i++) kit.box('veneer', w, 0.038, d / n - 0.014, [0, h - 0.038 - 0.008 * sin(i / (n - 1) * PI), -d / 2 + (i + 0.5) * d / n], { ...wooden(i % 3 ? '#c99f6d' : '#bd9160'), edge: 0.008 });
    for (const s of [-1, 1]) for (const u of [0.025, -0.025]) rod(kit, [[s * (w / 2 - 0.24) + u, h - 0.05, -d / 2 + 0.03], [s * (w / 2 - 0.24) + u, 0.012, -d / 2 + 0.05], [s * (w / 2 - 0.24) + u, 0.012, d / 2 - 0.05], [s * (w / 2 - 0.24) + u, h - 0.05, d / 2 - 0.03], [s * (w / 2 - 0.24) + u, h - 0.05, -d / 2 + 0.03]], 0.012, { r: 0.07, tint: STEEL });
    kit.box('steel', 0.09, 0.006, 0.05, [w / 2 - 0.24, h - 0.004, d / 2 - 0.05], { tint: '#c89a4e', edge: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) lathe(kit, 'steel', [[0, 0], [0, 0.007], [0.003, 0.005], [0.004, 0]], [s * (w / 2 - 0.24), h - 0.004 - 0.008 * sin(i / (n - 1) * PI), -d / 2 + (i + 0.5) * d / n], { seg: 8, tint: CHROME });
    cup(kit, [0.3, h, 0.05]); kit.put('art', flat('signs', 'receipt', 0.075, 0.17).rotateX(-PI / 2), [0.12, h + 0.002, 0.02], { uv: 'own', turn: [0, 0.6, 0] });
  });
}
// To try shoes on, or to read: buttoned, on a plinth of wood
export function pouffe(kit, { w, h, d, at: [x, y, z], side }) {
  const tint = side ? '#c96a3f' : '#4e7f86', deep = new THREE.Color(tint).multiplyScalar(0.6).getStyle();
  kit.within([x, y, z], 0, () => {
    kit.box('veneer', w - 0.14, 0.1, d - 0.14, [0, 0, 0], { ...wooden('#8c6a48'), edge: 0.004 });
    const g = tub(w, d, 0.09, [[0.05, 0.1, 0.5], [0.01, 0.115, 0.7], [0, 0.14, 0.85], [0, h - 0.13, 0.9], [-0.004, h - 0.124, 1], [-0.004, h - 0.114, 1], [0.004, h - 0.108, 0.75], [0, h - 0.07], [0.02, h - 0.02], [0.07, h]], { n: 4 }); kit.put('hide', g, [0, 0, 0], { tint });
    // The top is a net of seams with buttons where they cross
    const nu = 16, nv = 36, at = (u, v) => { const X = (u - 0.5) * (w - 0.14), Z = (v - 0.5) * (d - 0.14), p = (X / 0.28 + Z / 0.36), q = (X / 0.28 - Z / 0.36), a = abs(sin(p * PI)), b = abs(sin(q * PI)), edge = min(1, min(u, 1 - u) * 9, min(v, 1 - v) * 18); return [X, h - 0.001 + 0.02 * edge * Math.sqrt(a * b), -Z]; };
    kit.put('hide', form(at, nu, nv, { shade: (u, v) => 0.72 + 0.28 * min(1, (at(u, v)[1] - h + 0.004) / 0.013) }), [0, 0, 0], { tint });
    for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) { if ((i + j) % 2) continue; const Z = i * 0.18, X = j * 0.14; if (abs(Z) < d / 2 - 0.1 && abs(X) < w / 2 - 0.1) ball(kit, 'hide', 0.012, [X, h + 0.002, Z], { tint: deep, seg: 8, scale: [1, 0.5, 1] }); }
  });
}
export function cup(kit, at, tint = '#f4efe4') {
  lathe(kit, 'paper', [[0, 0], [0, 0.028], [0.095, 0.04], [0.095, 0.036], [0.085, 0]], at, { seg: 16, tint }); lathe(kit, 'dark', [[0.092, 0.036], [0.092, 0.042], [0.1, 0.042], [0.108, 0.036], [0.108, 0]], at, { seg: 16 }); lathe(kit, 'paper', [[0.028, 0.0325], [0.028, 0.0335], [0.066, 0.038], [0.066, 0.037]], at, { seg: 16, tint: '#a9774a' });
}
export const china = (kit, at, tint) => { lathe(kit, 'china', [[0, 0.022], [0.07, 0.036], [0.072, 0.032], [0.01, 0.02], [0.01, 0]], at, { seg: 14, tint }); kit.put('china', new THREE.TorusGeometry(0.018, 0.004, 5, 10), [at[0] + 0.044, at[1] + 0.04, at[2]], { tint }); };
// A machine for espresso, 0.72 wide, its back to -z
export function espresso(kit, at, turn) {
  kit.within(at, turn, () => {
    kit.box('steel', 0.7, 0.07, 0.4, [0, 0.03, 0], { tint: '#d6d9d8', edge: 0.012 }); kit.box('steel', 0.7, 0.24, 0.2, [0, 0.1, -0.1], { tint: '#b9bebe', edge: 0.012 }); kit.box('satin', 0.74, 0.11, 0.42, [0, 0.34, -0.01], { tint: '#a02c22', edge: 0.03 });
    for (let i = 0; i < 12; i++) kit.box('dark', 0.05, 0.004, 0.17, [-0.3 + i * 0.0545, 0.1, 0.09], { edge: 0 });
    for (const s of [-1, 1]) { lathe(kit, 'steel', [[0, 0.02], [0, 0.034], [0.03, 0.036], [0.06, 0.03], [0.07, 0]], [s * 0.17, 0.27, 0.1], { tint: CHROME }); kit.put('dark', new THREE.CylinderGeometry(0.013, 0.016, 0.13, 10).rotateX(PI / 2), [s * 0.17, 0.275, 0.2]); china(kit, [s * 0.17, 0.105, 0.09], '#f6f1e8'); rod(kit, [[s * 0.32, 0.35, 0.16], [s * 0.33, 0.3, 0.21], [s * 0.33, 0.16, 0.19]], 0.006, { tint: CHROME, seg: 7 }); }
    for (const u of [-0.06, 0.06]) { kit.put('satin', new THREE.CircleGeometry(0.03, 18), [u, 0.395, 0.203], { tint: '#f4efe4' }); kit.box('dark', 0.003, 0.022, 0.002, [u + 0.004, 0.39, 0.205], { edge: 0, turn: [0, 0, u * 14] }); }
    for (let i = 0; i < 5; i++) china(kit, [-0.26 + i * 0.13, 0.45, -0.02], i % 2 ? '#f6f1e8' : '#e8d7c0');
  });
}
// Two machines with drinks beside each other: real cans behind the glass, a slot for coins, a flap
export function machine(kit, { w, h, d, at: [x, , z], side }) {
  const each = w / 2, front = z + d / 2;
  for (const s of [-1, 1]) {
    const u = x + s * each / 2, W = each - 0.02, tint = s < 0 ? '#1450b4' : '#a3231d', rnd = dice(5 + s + side * 7), win = [W - 0.27, 1.12], cx = -0.09, cy = 1.16;
    kit.within([u, 0, front], 0, () => {
      const wall = (a, b, c, at) => kit.box('satin', a, b, c, at, { tint, edge: 0.012 }), x0 = cx - win[0] / 2, x1 = cx + win[0] / 2, y0 = cy - win[1] / 2, y1 = cy + win[1] / 2;
      wall(W, h, d - 0.36, [0, 0, -d / 2 - 0.18]); wall(x0 + W / 2, h, 0.36, [(x0 - W / 2) / 2, 0, -0.18]); wall(W / 2 - x1, h, 0.36, [(x1 + W / 2) / 2, 0, -0.18]); wall(win[0], y0, 0.36, [cx, 0, -0.18]); wall(win[0], h - y1, 0.36, [cx, y1, -0.18]);
      kit.box('white', win[0], win[1], 0.01, [cx, y0, -0.35], { edge: 0 }); for (const t of [-1, 1]) kit.box('glow', 0.012, win[1] - 0.04, 0.014, [cx + t * (win[0] / 2 - 0.01), y0 + 0.02, -0.03], { edge: 0, uv: 'own' });
      const rows = 6, n = floor(win[0] / 0.082); for (let j = 0; j < rows; j++) { const y = y0 + 0.02 + j * (win[1] - 0.02) / rows, i0 = floor(rnd() * 5); kit.box('steel', win[0], 0.01, 0.26, [cx, y, -0.2], { edge: 0, tint: CHROME }); kit.box('paper', win[0], 0.022, 0.003, [cx, y - 0.008, -0.068], { edge: 0, tint: '#f6f4ec' }); for (let i = 0; i < n; i++) { if (rnd() < 0.07) continue; canFront(kit, floor(i / 2 + i0) % 5, [cx + (i - (n - 1) / 2) * 0.082, y + 0.012, -0.115 - rnd() * 0.02], 0); } }
      kit.box('glass', win[0], win[1], 0.004, [cx, y0, -0.012], { edge: 0 }); for (const [a, b, c, e] of [[win[0] + 0.03, 0.018, 0, -1], [win[0] + 0.03, 0.018, 0, 1], [0.018, win[1], -1, 0], [0.018, win[1], 1, 0]]) kit.box('steel', a, b, 0.012, [cx + c * win[0] / 2, cy + e * win[1] / 2 - b / 2, 0.002], { edge: 0.003, tint: CHROME });
      kit.box('dark', win[0] - 0.02, 0.19, 0.012, [cx, 0.24, 0.001], { edge: 0.004 }); kit.box('steel', win[0] - 0.06, 0.15, 0.012, [cx, 0.25, 0.01], { edge: 0.004, tint: '#8f9696', turn: [-0.06, 0, 0] });
      const px = (x1 + W / 2) / 2; kit.box('dark', 0.12, 0.42, 0.012, [px, 0.98, 0.001], { edge: 0.004 }); for (let i = 0; i < 12; i++) kit.box('steel', 0.022, 0.018, 0.008, [px + (i % 3 - 1) * 0.03, 1.2 + floor(i / 3) * 0.028, 0.009], { edge: 0.002, tint: CHROME }); kit.box('glow', 0.07, 0.026, 0.004, [px, 1.345, 0.008], { edge: 0, uv: 'own' }); kit.box('steel', 0.004, 0.035, 0.006, [px + 0.03, 1.11, 0.008], { edge: 0, tint: CHROME }); kit.box('dark', 0.09, 0.08, 0.02, [px, 0.78, 0.004], { edge: 0.004 });
      kit.put('sign', signOf('fizzy', W - 0.12, 0.19), [0, h - 0.13, 0.004], { uv: 'own' });
    });
  }
  // One that did not wait for the flap
  can(kit, 1, [x + 0.28, 0, front + 0.24], 0.4); kit.put('art', flat('signs', 'cctv', 0.24, 0.15), [x - w / 2 - 0.004, 1.5, z], { uv: 'own', turn: -PI / 2 });
}
// A chair for the barber, looks to +z
export function barberChair(kit, at, turn, tint) {
  kit.within(at, turn, () => {
    lathe(kit, 'steel', [[0, 0], [0, 0.29], [0.02, 0.3], [0.035, 0.27], [0.06, 0.07], [0.3, 0.055], [0.3, 0]], [0, 0, 0], { seg: 28, tint: CHROME }); kit.box('steel', 0.4, 0.04, 0.4, [0, 0.3, 0], { tint: STEEL });
    kit.put('hide', cushion(0.52, 0.5, 0.13), [0, 0.34, 0.02], { tint }); kit.within([0, 0.47, -0.23], [0.2, 0, 0], () => { kit.put('hide', cushion(0.5, 0.56, 0.1, { r: 0.08 }).rotateX(PI / 2), [0, 0.28, -0.05], { tint }); kit.put('hide', cushion(0.26, 0.15, 0.08).rotateX(PI / 2), [0, 0.66, -0.04], { tint }); kit.box('steel', 0.04, 0.12, 0.02, [0, 0.55, -0.02], { tint: CHROME }); });
    for (const s of [-1, 1]) { rod(kit, [[s * 0.28, 0.4, -0.15], [s * 0.29, 0.66, -0.16], [s * 0.29, 0.66, 0.2], [s * 0.28, 0.4, 0.2]], 0.014, { r: 0.08, tint: CHROME }); kit.put('hide', cushion(0.07, 0.32, 0.045, { r: 0.03, full: 0.004 }), [s * 0.29, 0.67, 0.02], { tint }); rod(kit, [[s * 0.15, 0.32, 0.18], [s * 0.15, 0.14, 0.42]], 0.012, { tint: CHROME }); }
    kit.box('steel', 0.4, 0.02, 0.16, [0, 0.12, 0.45], { tint: CHROME, turn: [0.35, 0, 0] });
  });
}
