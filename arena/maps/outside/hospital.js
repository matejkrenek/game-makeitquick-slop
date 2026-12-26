// The lower house of the hospital, close to the first floors of the skyscraper. The two sides that are seen from there have real windows: a hole in the wall, a frame, and behind those where a lamp is on a room with its things. The other two are drawn by the shader like any house.
// In front there is the emergency entrance, on the roof its letters, machines and a place for the helicopter. Nothing here is lit by a lamp: what is inside carries its light in the colours of its corners (`glow` of pile.js), and from high up afar.js makes all of it simpler.
//   for (const _ of hospital(pile, glows, rnd)) await rest();
import * as THREE from 'three';
import { EDGE, STYLES, cooler, facades } from './houses.js';

const { PI, max, min, abs, sin, cos, hypot, floor } = Math;
export const WING = [33, 10, 47, 40];   // [x0, z0, x1, z1]
const [X0, Z0, X1, Z1] = WING, W = X1 - X0, D = Z1 - Z0, X = (X0 + X1) / 2, Z = (Z0 + Z1) / 2, STYLE = 4, { wide: WIDE, high: H, hole: [A, B, C, E] } = STYLES[STYLE], FLOORS = 3, TOP = FLOORS * H + EDGE;
const WALL = '#a19f92', STONE = '#b5b3a6', IRON = '#2a2e31', METAL = '#7c8184', FRAME = '#8f9490', DEEP = 0.24, ROOM = 4.2;   // m the glass lies in the wall, m of a room behind it
const COOL = [0.86, 1, 0.95], WARM = [1, 0.8, 0.52];
// Rooms behind windows with a lamp on: [side, column, storey]: what is inside. The entrance takes the columns 4 and 5 of the front
const LIT = { front: { '1,0': 'office', '7,0': 'ward', '0,1': 'ward', '3,1': 'surgery', '4,1': 'surgery', '6,1': 'ward', '8,1': 'office', '2,2': 'ward', '5,2': 'hall', '6,2': 'hall' }, side: { '0,1': 'hall', '2,1': 'ward', '1,2': 'office', '3,0': 'ward' } };
const GATE = { from: 3, to: 5 };   // columns of the front that belong to the entrance

// ---- Letters made of strokes, [x, y] in a square of 1 x 1
const LETTERS = { A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]], C: [[1, 0.85, 0.75, 1], [0.75, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 0.75, 0], [0.75, 0, 1, 0.15]], E: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0, 0.52, 0.75, 0.52], [0, 0, 0.9, 0]], G: [[1, 0.85, 0.75, 1], [0.75, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 1, 0], [1, 0, 1, 0.45], [1, 0.45, 0.6, 0.45]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.52, 1, 0.52]], I: [[0.5, 0, 0.5, 1]], L: [[0, 0, 0, 1], [0, 0, 0.9, 0]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1], [1, 1, 1, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], O: [[0.2, 1, 0.8, 1], [0.8, 1, 1, 0.8], [1, 0.8, 1, 0.2], [1, 0.2, 0.8, 0], [0.8, 0, 0.2, 0], [0.2, 0, 0, 0.2], [0, 0.2, 0, 0.8], [0, 0.8, 0.2, 1]], P: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0.8, 1, 1, 0.82], [1, 0.82, 1, 0.62], [1, 0.62, 0.8, 0.46], [0.8, 0.46, 0, 0.46]], R: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0.8, 1, 1, 0.82], [1, 0.82, 1, 0.62], [1, 0.62, 0.8, 0.46], [0.8, 0.46, 0, 0.46], [0.5, 0.46, 1, 0]], S: [[1, 0.86, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.82], [0, 0.82, 0, 0.66], [0, 0.66, 0.2, 0.52], [0.2, 0.52, 0.8, 0.5], [0.8, 0.5, 1, 0.35], [1, 0.35, 1, 0.18], [1, 0.18, 0.8, 0], [0.8, 0, 0.2, 0], [0.2, 0, 0, 0.14]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]], Y: [[0.5, 0, 0.5, 0.5], [0.5, 0.5, 0, 1], [0.5, 0.5, 1, 1]] };
// Its middle is at 0, 0, it looks to +z. state(i) = data of a letter that shines, or null when it is dead
function word(p, text, size, color, state, { thick = size * 0.13, box = '#3a1512', deep = 0.12 } = {}) {
  const one = size * 0.66, gap = size * 0.3, step = one + gap, from = -(text.length * step - gap) / 2;
  [...text].forEach((ch, i) => {
    const data = state(i);
    for (const [x0, y0, x1, y1] of LETTERS[ch]) {
      const a = [from + i * step + x0 * one, y0 * size], b = [from + i * step + x1 * one, y1 * size], long = hypot(b[0] - a[0], b[1] - a[1]) + thick;
      p.within([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], () => {
        p.box(long, thick * 1.35, deep, [0, -thick * 0.675, deep / 2], box, { data: [0.3] });
        p.box(long - thick * 0.3, thick * 0.9, 0.012, [0, -thick * 0.45, deep + 0.004], data ? color : '#4a2723', data ? { kind: 3, data } : { data: [0.5] });
      });
    }
  });
}

// ---- Rooms. x to the right seen from outside, z = 0 at the glass and less into the house, y = 0 at the floor
// A flat piece cut into squares, so that light can fade over it
function sheet(p, at, u, v, n, m, color) {
  const q = (i, j) => at.map((a, k) => a + u[k] * i / n + v[k] * j / m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) p.quad([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], color);
}
const bed = (p, x, z, turn, messy) => p.within([x, 0, z], turn, () => {
  p.box(0.92, 0.1, 2.02, [0, 0.38, 0], '#8b9296'); for (const s of [-1, 1]) for (const k of [-1, 1]) p.box(0.05, 0.38, 0.05, [s * 0.4, 0, k * 0.85], IRON);
  p.box(0.88, 0.16, 1.96, [0, 0.48, 0], '#b9bfbd', { small: 0.97 }); p.box(0.6, 0.11, 0.36, [0, 0.64, -0.74], '#d4d6d0', { small: 0.86 }); p.box(0.92, 0.06, messy ? 0.7 : 1.3, [messy ? 0.12 : 0, 0.63, messy ? 0.5 : 0.3], '#5f8378', { small: 0.95 });
  for (const [z, h] of [[-1.03, 0.62], [1.03, 0.42]]) { p.box(0.94, 0.05, 0.05, [0, 0.4 + h, z], '#c3c8c8'); for (const s of [-1, 1]) p.box(0.05, h, 0.05, [s * 0.44, 0.4, z], '#c3c8c8'); p.box(0.84, 0.22, 0.025, [0, 0.4 + h - 0.26, z], '#8a6f4e'); }
  for (const y of [0.72, 0.86]) p.box(0.025, 0.025, 1.0, [0.47, y, -0.2], '#c3c8c8');
  if (messy) p.box(0.5, 0.012, 0.6, [-0.1, 0.645, 0.1], '#5a1310');
});
const drip = (p, x, z) => { p.round(0.014, 1.85, [x, 0, z], '#c3c8c8', { seg: 5 }); for (const k of [0, 1]) p.box(0.5, 0.03, 0.04, [x, 0.04, z], IRON); p.box(0.3, 0.02, 0.02, [x, 1.84, z], '#c3c8c8'); p.box(0.11, 0.22, 0.05, [x - 0.12, 1.58, z], '#c9d6cf'); };
const chair = (p, x, z, turn, color = '#33505c') => p.within([x, 0, z], turn, () => { p.box(0.46, 0.06, 0.44, [0, 0.44, 0], color); p.box(0.46, 0.42, 0.05, [0, 0.52, -0.21], color); for (const s of [-1, 1]) for (const k of [-1, 1]) p.box(0.03, 0.44, 0.03, [s * 0.2, 0, k * 0.18], '#a8adad'); });
const cabinet = (p, x, z, w, h, color = '#a5a99f') => { p.box(w, h, 0.45, [x, 0, z], color); for (let y = 0.1; y < h - 0.25; y += 0.4) { p.box(w - 0.06, 0.36, 0.02, [x, y, z + 0.23], '#bfc3b8'); p.box(0.14, 0.03, 0.02, [x, y + 0.2, z + 0.245], IRON); } };
const THINGS = {
  ward(p, w, rnd) { bed(p, -w * 0.2, -2.6, rnd() < 0.5 ? 0 : 0.12, rnd() < 0.6); drip(p, w * 0.12, -3.3); cabinet(p, w * 0.3, -3.8, 0.5, 0.75); p.box(0.26, 0.2, 0.2, [w * 0.3, 0.75, -3.8], '#d9c890', { small: 0.6 }); p.box(0.04, 0.04, 2.6, [w * 0.06, 2.45, -2.5], '#c3c8c8'); for (let i = 0; i < 9; i++) p.box(0.05, 1.75, 0.12, [w * 0.06 + (i % 2) * 0.05, 0.7, -3.75 + i * 0.12], '#7fa196'); p.box(1.3, 0.13, 0.08, [-w * 0.2, 1.5, -ROOM + 0.05], '#d9dbd4'); },
  surgery(p, w) { p.box(0.6, 0.12, 1.9, [0, 0.9, -2.2], '#3e6d64', { small: 0.94 }); p.box(0.3, 0.9, 0.5, [0, 0, -2.2], '#b9bfbd'); p.round(0.03, 0.5, [0.2, 2.35, -2.2], '#d0d4d2', { seg: 6 }); for (const s of [-0.35, 0.5]) { p.round(0.3, 0.09, [s, 2.2, -2.2], '#d8dbd8', { seg: 16, top: 0.22 }); p.put('', new THREE.CylinderGeometry(0.24, 0.24, 0.01, 16), [s, 2.19, -2.2], { tint: '#ffffff' }); } p.box(0.9, 0.04, 0.45, [w * 0.33, 0.85, -1.8], '#c3c8c8'); for (const s of [-1, 1]) p.box(0.04, 0.85, 0.04, [w * 0.33 + s * 0.4, 0, -1.8], '#c3c8c8'); for (let i = 0; i < 6; i++) p.box(0.03, 0.02, 0.2, [w * 0.33 - 0.3 + i * 0.11, 0.89, -1.8], '#e2e4e2'); cabinet(p, -w * 0.32, -3.8, 0.9, 1.8, '#9fb0ac'); drip(p, -0.7, -2.9); },
  office(p, w, rnd) { p.box(1.5, 0.05, 0.75, [-0.2, 0.72, -2.2], '#7a5c3e'); for (const s of [-1, 1]) p.box(0.05, 0.72, 0.7, [-0.2 + s * 0.7, 0, -2.2], '#5d452f'); p.box(0.5, 0.32, 0.04, [-0.45, 0.86, -2.3], '#101416'); p.box(0.08, 0.1, 0.08, [-0.45, 0.77, -2.3], IRON); p.box(0.4, 0.02, 0.15, [-0.42, 0.77, -2.02], '#22272a'); p.box(0.24, 0.03, 0.3, [0.25, 0.77, -2.1], '#d8d6c8'); chair(p, 0.1, -3, rnd.of(-0.5, 0.5), '#26292b'); for (const x of [-w * 0.33, w * 0.3]) { p.box(0.9, 2.1, 0.32, [x, 0, -ROOM + 0.2], '#6b5138'); for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) if (rnd() < 0.8) p.box(0.07, rnd.of(0.22, 0.34), 0.03, [x - 0.38 + i * 0.095, 0.12 + k * 0.5, -ROOM + 0.37], rnd.pick(['#8a3a2c', '#2f5068', '#8d8a78', '#496b46', '#b09a52'])); } },
  hall(p, w, rnd) { for (let i = 0; i < 3; i++) if (rnd() < 0.9) chair(p, -w * 0.3 + i * 0.52, -ROOM + 0.4, 0); p.box(1, 0.5, 0.55, [w * 0.25, 0.45, -2], '#aeb4b1'); p.box(0.5, 0.6, 0.05, [w * 0.25 - 0.55, 0.6, -2], IRON); for (const s of [-1, 1]) p.round(0.05, 0.4, [w * 0.25 + s * 0.4, 0.05, -2], IRON, { seg: 8 }); p.box(1.7, 0.014, 0.35, [-0.2, 0.004, -2.4], '#5a1310'); }
};
function room(p, kind, w, rnd) {
  const from = p.corners, h = H - 0.35, s = w / 2, tone = kind === 'office' ? WARM : COOL, low = { ward: '#8b9a93', surgery: '#8aa39b', office: '#8b7a5c', hall: '#7f8f78' }[kind], up = '#c2c4b8', door = kind === 'hall' ? 0.3 : w * 0.05 + 0.55;
  sheet(p, [-s, 0, 0], [w, 0, 0], [0, 0, -ROOM], 6, 6, '#77796f'); sheet(p, [-s, h, -ROOM], [w, 0, 0], [0, 0, ROOM], 5, 5, '#c9cabf');
  sheet(p, [-s, 0, -ROOM], [w, 0, 0], [0, 1.15, 0], 7, 2, low); sheet(p, [-s, 1.15, -ROOM], [w, 0, 0], [0, h - 1.15, 0], 7, 4, up);
  sheet(p, [-s, 0, 0], [0, 0, -ROOM], [0, 1.15, 0], 5, 2, low); sheet(p, [-s, 1.15, 0], [0, 0, -ROOM], [0, h - 1.15, 0], 5, 4, up); sheet(p, [s, 0, -ROOM], [0, 0, ROOM], [0, 1.15, 0], 5, 2, low); sheet(p, [s, 1.15, -ROOM], [0, 0, ROOM], [0, h - 1.15, 0], 5, 4, up);
  p.box(w, 0.06, 0.03, [0, 1.12, -ROOM + 0.015], '#4f6059');
  if (kind !== 'office') { p.box(1.02, 2.12, 0.05, [door, 0, -ROOM + 0.02], '#5d6866'); p.box(0.88, 2.03, 0.05, [door, 0, -ROOM + 0.04], '#93a09a'); p.box(0.26, 0.6, 0.02, [door + 0.16, 1.2, -ROOM + 0.075], '#1c2524'); p.box(0.14, 0.03, 0.05, [door - 0.33, 1.02, -ROOM + 0.08], '#d0d4d2'); }
  for (const x of [-w * 0.24, w * 0.24]) for (const z of [-1.2, -3]) p.box(1.25, 0.05, 0.34, [x, h - 0.055, z], '#ffffff', { kind: 3, data: [kind === 'office' ? 1.5 : 2.1] });
  // Somebody leaned on the wall
  if (kind !== 'office') for (let i = 0; i < 6; i++) p.box(0.06, 0.34 - i * 0.03, 0.006, [-w * 0.34 + i * 0.1, 1.35 - i * 0.14, -ROOM + 0.012], '#5a1310');
  THINGS[kind](p, w, rnd);
  return { from, tone, h, w };
}
// How much light of the lamps under the ceiling falls on a corner, corners of the room are darker
const lampsOf = ({ tone, h, w }, back, power) => (x, y, z, n) => {
  const [u, v, d] = back(x, y, z), [a, b, c] = back(...n, true);
  let k = 0.16;
  for (const lx of [-w * 0.24, w * 0.24]) for (const lz of [-1.2, -3]) { const o = [lx - u, h + 0.1 - v, lz - d], far = hypot(...o); k += 0.62 * max(0, (o[0] * a + o[1] * b + o[2] * c) / far) / (0.55 + far * far * 0.42); }
  k *= power * (0.55 + 0.45 * min(1, min(v + 0.1, h - v + 0.25, w / 2 - abs(u) + 0.12, d + ROOM + 0.12) / 0.5));
  return tone.map(t => t * k);
};

// ---- The two sides with real windows
// One window from outside, 0 = the middle of its sill in the plane of the wall
function windowFrame(p, w, h, rnd, { open = false, dark = false } = {}) {
  const t = 0.07, z = -DEEP + 0.03, tone = lighterOf(FRAME);
  p.box(w + 0.24, 0.07, 0.3, [0, -0.07, -0.03], STONE); p.box(w + 0.24, 0.035, 0.05, [0, -0.1, 0.1], '#8a887c');   // the sill, water drips off its edge
  p.box(w + 0.3, 0.16, 0.09, [0, h, 0.03], STONE); for (const s of [-1, 1]) p.box(0.13, h, 0.07, [s * (w / 2 + 0.065), 0, 0.02], STONE);
  for (const s of [-1, 1]) p.box(t, h, 0.09, [s * (w / 2 - t / 2), 0, z], tone); for (const y of [0, h - t]) p.box(w, t, 0.09, [0, y, z], tone);
  p.box(t * 1.1, h, 0.1, [0, 0, z], tone); p.box(w, 0.05, 0.08, [0, h * 0.7, z], tone);
  p.box(0.025, 0.13, 0.05, [0.07, h * 0.36, z + 0.06], '#c3c8c8');
  if (open) p.within([-w / 2 + t, 0, z], -1.15, () => { for (const x of [0.03, w / 2 - 0.1]) p.box(0.055, h * 0.68, 0.05, [x, 0.03, 0], tone); for (const y of [0.03, h * 0.68 - 0.02]) p.box(w / 2 - 0.08, 0.055, 0.05, [w / 4 - 0.04, y, 0], tone); });
  if (dark && rnd() < 0.22) {   // boards from inside or from outside
    for (let i = 0; i < 3; i++) p.within([rnd.of(-0.04, 0.04), h * (0.2 + i * 0.27), -0.06], [0, 0, rnd.of(-0.13, 0.13)], () => p.box(w + 0.1, 0.19, 0.035, [0, 0, 0], rnd.pick(['#6d5438', '#5b452e', '#7a6245'])));
  }
}
const lighterOf = c => '#' + new THREE.Color(c).multiplyScalar(1.15).getHexString();
// Holes of the windows as four sides around them, darker the deeper they go
function cut(p, x0, y0, x1, y1) {
  const z = -DEEP, inn = '#56554e';
  p.quad([[x0, y0, z], [x0, y0, 0], [x0, y1, 0], [x0, y1, z]].reverse(), inn); p.quad([[x1, y0, z], [x1, y0, 0], [x1, y1, 0], [x1, y1, z]], inn);
  p.quad([[x0, y0, 0], [x1, y0, 0], [x1, y0, z], [x0, y0, z]], '#8d8b80'); p.quad([[x0, y1, z], [x1, y1, z], [x1, y1, 0], [x0, y1, 0]], '#2c2b28');
}
function* side(p, long, lit, first, back, rnd, gate = null) {
  const n = max(1, Math.round(long / WIDE)), one = long / n, more = [77, STYLE + (one - 1) / 4], y0 = C * H, y1 = E * H, w = (B - A) * one, h = y1 - y0, base = first * 40 * one, at = u => u - long / 2;
  const wall = (u0, v0, u1, v1, z = 0) => u1 > u0 && v1 > v0 && p.quad([[at(u0), v0, z], [at(u1), v0, z], [at(u1), v1, z], [at(u0), v1, z]], WALL, 1, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [base + u, v, ...more]));
  for (let f = 0; f < FLOORS; f++) {
    const y = f * H, holes = [];
    for (let i = 0; i < n; i++) if (f || !gate || i < gate.from || i > gate.to) holes.push(i);
    if (f || !gate) { wall(0, y, long, y + y0); wall(0, y + y1, long, y + H); } else for (const [a, b] of [[0, gate.from * one], [(gate.to + 1) * one, long]]) { wall(a, y, b, y + y0); wall(a, y + y1, b, y + H); }
    for (let i = 0; i <= n; i++) if (f || !gate || i <= gate.from || i > gate.to) wall(i ? (i - 1 + (f || !gate || i !== gate.to + 1 ? B : 1)) * one : 0, y + y0, i < n && (f || !gate || i !== gate.from) ? (i + A) * one : min(long, i * one), y + y1);
    for (const i of holes) {
      const x = at((i + (A + B) / 2) * one), kind = lit[`${i},${f}`];
      cut(p, x - w / 2, y + y0, x + w / 2, y + y1);
      p.within([x, y + y0, 0], 0, () => windowFrame(p, w, h, rnd, { dark: !kind, open: rnd() < 0.12 }));
      if (!kind) { wall((i + A) * one, y + y0, (i + B) * one, y + y1, -DEEP); if (f && rnd() < 0.16) cooler(p, x + 0.4, y + y0 - 0.8, 0); continue; }
      const across = one - 0.12; let o;
      p.within([x, y + 0.08, -DEEP - 0.02], 0, () => { o = room(p, kind, across, rnd); if (kind !== 'surgery') for (const s of [-1, 1]) if (rnd() < 0.7) for (let k = 0, m = 3 + floor(rnd() * 5); k < m; k++) p.box(0.09, h + 0.2, 0.03, [s * (w / 2 + 0.05 - k * 0.085), y0 - 0.12, -0.12 - (k % 2) * 0.035], k % 2 ? '#8f9a86' : '#a9b39d'); });
      const zero = [x, y + 0.08, -DEEP - 0.02];
      p.glow(o.from, lampsOf(o, (a, b, c, way) => { const q = back(a, b, c, way); return way ? q : q.map((v, k) => v - zero[k]); }, kind === 'surgery' ? 1.25 : kind === 'hall' ? 0.75 : 0.95), kind === 'hall' ? [1, 3, 2] : [1]);
      yield;
    }
  }
  wall(0, FLOORS * H, long, TOP);
  // Pillars, bands under the storeys, the base, the edge of the roof
  for (let i = 0; i <= n; i += 2) { const u = max(0.24, min(long - 0.24, i * one)); if (gate && u > gate.from * one && u < (gate.to + 1) * one) p.box(0.48, TOP - H - 0.4, 0.2, [at(u), H, 0.08], STONE); else p.box(0.48, TOP - 0.4, 0.2, [at(u), 0, 0.08], STONE); }
  for (let f = 1; f <= FLOORS; f++) p.box(long, 0.16, 0.13, [0, f * H - 0.1, 0.05], '#a9a79a');
  p.box(long + 0.5, 0.3, 0.42, [0, TOP - 0.32, 0.15], STONE); p.box(long + 0.6, 0.07, 0.5, [0, TOP - 0.02, 0.17], METAL, { data: [0.4] });
  for (const [a, b] of gate ? [[0, gate.from * one], [(gate.to + 1) * one, long]] : [[0, long]]) p.box(b - a, 0.5, 0.1, [(at(a) + at(b)) / 2, 0, 0.04], '#4b4a47');
  // Pipes for the rain with their clamps, a cable that goes along the wall, lamps
  for (const i of gate ? [1, 7] : [1, 3]) { const x = at(i * one) + 0.42; p.round(0.06, TOP - 0.8, [x, 0.3, 0.14], '#5b6063', { seg: 10, shine: 0.3 }); p.box(0.34, 0.3, 0.26, [x, TOP - 0.62, 0.15], '#5b6063', { data: [0.3], small: 1.12 }); for (let y = 1; y < TOP - 1; y += 1.8) p.box(0.17, 0.05, 0.17, [x, y, 0.12], '#3d4143'); p.within([x, 0.3, 0.14], [0.8, 0, 0], () => p.round(0.06, 0.3, [0, -0.1, 0.08], '#5b6063', { seg: 10 })); }
  p.box(long - 1, 0.035, 0.035, [0, H * 2 - 0.35, 0.03], IRON);
}

export function* hospital(p, glows, rnd) {
  // The two sides nobody sees from near, as any other house has them
  const o = { x: X, z: Z, w: W, d: D, h: TOP, style: 3, id: 77 };
  p.within([X, 0, Z], 0, () => { for (const [turn, long, deep] of [[0, W, D], [PI / 2, D, W]]) p.within([0, 0, 0], turn, () => { const n = Math.round(long / WIDE), one = long / n, more = [77, 3 + (one - 1) / 4]; p.quad([[-long / 2, 0, deep / 2], [long / 2, 0, deep / 2], [long / 2, TOP, deep / 2], [-long / 2, TOP, deep / 2]], WALL, 1, [[0, 0, ...more], [long, 0, ...more], [long, TOP, ...more], [0, TOP, ...more]]); }); });
  facades(p, o, WALL, rnd, [0, 1]);
  yield;
  // From the city back into the frame of a side, for the light of its rooms. The front looks to -x, the other one to -z
  const front = (x, y, z, way) => way ? [z, y, -x] : [z - Z, y, -(x - X0)], north = (x, y, z, way) => way ? [-x, y, -z] : [-(x - X), y, -(z - Z0)];
  const run = function* (place, turn, ...more) {
    // `within` ends before a pause, so every piece of the side is put into its frame by itself
    const it = side(p, ...more);
    for (let over = false; !over;) { p.within(place, turn, () => { over = it.next().done; }); yield; }
  };
  yield* run([X0, 0, Z], -PI / 2, D, LIT.front, 3, front, rnd, GATE);
  yield* run([X, 0, Z0], PI, W, LIT.side, 2, north, rnd);
  entrance(p, glows, front, rnd);
  yield;
  roof(p, glows, rnd);
  // Sheets tied together, somebody got out through a window
  p.within([X0, 0, Z], -PI / 2, () => {
    const x = (2.5 - 4.5) * D / 9; let z = 0.06, y = 2 * H + C * H;
    p.box(0.5, 0.05, 0.4, [x, y + 0.01, -0.1], '#b9b8ac');
    for (let i = 0; i < 6; i++) { const long = 1.05, turn = [0.05 * sin(i * 2), 0, 0.09 * cos(i * 1.7)]; p.within([x + 0.05 * sin(i * 1.9), y, z + 0.06], turn, () => { p.box(0.24 - 0.03 * (i % 2), long, 0.05, [0, -long, 0], i % 3 === 1 ? '#7f97a3' : '#b9b8ac', { small: 0.45 }); p.put('', new THREE.IcosahedronGeometry(0.095, 1), [0, -long, 0.01], { tint: '#a5a498' }); }); y -= long; }
  });
}

// ---- The entrance for ambulances: a roof on pillars, glass doors, a desk behind them
function entrance(p, glows, back, rnd) {
  const one = D / 9, w = (GATE.to - GATE.from + 1) * one, h = H - 0.1, s = w / 2;
  p.within([X0, 0, Z], -PI / 2, () => {
    // The hall behind
    const from = p.corners, deep = 6;
    sheet(p, [-s, 0.02, 0], [w, 0, 0], [0, 0, -deep], 12, 7, '#85877e'); sheet(p, [-s, h, -deep], [w, 0, 0], [0, 0, deep], 9, 5, '#c9cabf'); sheet(p, [-s, 0, -deep], [w, 0, 0], [0, h, 0], 12, 5, '#a9b5ab'); sheet(p, [-s, 0, 0], [0, 0, -deep], [0, h, 0], 6, 4, '#a9b5ab'); sheet(p, [s, 0, -deep], [0, 0, deep], [0, h, 0], 6, 4, '#a9b5ab');
    p.box(3.6, 1.05, 0.7, [1.2, 0, -4.3], '#7b5f41'); p.box(3.8, 0.05, 0.85, [1.2, 1.05, -4.3], '#c9cabf'); p.box(0.5, 0.35, 0.04, [0.6, 1.2, -4.3], IRON); p.box(w * 0.5, 0.3, 0.05, [1.2, 2.3, -deep + 0.05], '#1f5a74');
    for (let i = 0; i < 4; i++) chair(p, -s + 0.5, -1.6 - i * 0.6, PI / 2); p.within([-1.9, 0, -2.4], 0.7, () => { p.box(0.6, 0.12, 1.9, [0, 0.75, 0], '#b9bfbd'); p.box(0.5, 0.06, 1, [0, 0.87, 0.2], '#8d2a22'); for (const a of [-1, 1]) for (const b of [-1, 1]) p.round(0.05, 0.75, [a * 0.25, 0, b * 0.8], IRON, { seg: 6 }); });
    p.box(0.5, 0.014, 2.6, [0.4, 0.03, -1.5], '#5a1310'); p.box(1.1, 0.014, 0.9, [0.6, 0.032, -0.4], '#5a1310');
    p.glow(from, lampsOf({ tone: COOL, h, w: w * 0.8 }, (x, y, z, way) => { const q = back(x, y, z, way); return way ? q : [q[0] * 0.8, q[1], q[2] * 0.7]; }, 1.15));
    for (const x of [-3, 0, 3]) for (const z of [-1.4, -4]) p.box(1.25, 0.04, 0.5, [x, h - 0.045, z], '#ffffff', { kind: 3, data: [2, x > 0 && z < -2 ? 3 : 0, 5] });
    // Doors that slide, one of them out of its rail, posts
    for (let x = -s; x <= s + 0.01; x += w / 6) p.box(0.09, h, 0.12, [max(-s + 0.045, min(s - 0.045, x)), 0, -0.05], '#8e9593', { data: [0.4] });
    for (const y of [0.02, 2.35, h - 0.12]) p.box(w, y > 2 && y < 3 ? 0.2 : 0.09, 0.14, [0, y, -0.05], '#8e9593', { data: [0.4] });
    for (const [x, turn] of [[-0.95, 0], [1.5, 0.12]]) p.within([x, 0.08, 0.06], [0, 0, turn], () => { for (const q of [-0.62, 0.62]) p.box(0.07, 2.2, 0.05, [q, 0, 0], '#b4baba', { data: [0.5] }); for (const y of [0, 1.05, 2.14]) p.box(1.3, 0.07, 0.05, [0, y, 0], '#b4baba', { data: [0.5] }); p.box(0.5, 0.2, 0.01, [0, 1.35, 0.02], '#b3241c'); });
    // The roof over it with gutters, its lamps, letters on its edge
    const long = w + 1.2, out = 4.6, y = H - 0.05;
    p.box(long, 0.34, out, [0, y, out / 2], '#8f8d82', { top: '#46474a' }); p.box(long + 0.1, 0.1, out + 0.1, [0, y + 0.32, out / 2], METAL, { top: '#4c4d50', data: [0.2] }); p.box(long - 0.5, 0.06, out - 0.5, [0, y + 0.37, out / 2], '#3c3d3f');
    p.box(long + 0.04, 0.72, 0.1, [0, y - 0.12, out + 0.02], '#8e1d17', { data: [0.4] }); for (const a of [-1, 1]) p.box(0.1, 0.72, out, [a * (long / 2 + 0.02), y - 0.12, out / 2], '#8e1d17', { data: [0.4] });
    p.within([0, y + 0.02, out + 0.07], 0, () => word(p, 'EMERGENCY', 0.46, '#fff1e6', i => i === 3 ? null : [2.4, i === 6 ? 3 : 0, i], { box: '#5a120e', deep: 0.05 }));
    for (const a of [-1, 1]) p.within([a * (long / 2 + 0.07), y + 0.02, out / 2], a * PI / 2, () => word(p, 'EMERGENCY', 0.38, '#fff1e6', i => i === 5 ? null : [2.2, 0, 0], { box: '#5a120e', deep: 0.05 }));
    for (const a of [-1, 1]) { p.round(0.19, y, [a * (long / 2 - 0.5), 0, out - 0.5], STONE, { seg: 16 }); p.round(0.25, 0.9, [a * (long / 2 - 0.5), 0, out - 0.5], '#b59a24', { seg: 16 }); for (const b of [0.25, 0.6]) p.round(0.254, 0.13, [a * (long / 2 - 0.5), b, out - 0.5], '#17181a', { seg: 16 }); }
    for (const x of [-3.4, 0, 3.4]) for (const z of [1.3, 3.2]) p.box(1.3, 0.05, 0.3, [x, y - 0.05, z], '#ffffff', { kind: 3, data: [x === 0 && z > 2 ? 0.05 : 2.2, x < 0 && z < 2 ? 3 : 0, 9] });
    // On top: gravel that was blown together, a drain, a mattress somebody jumped on, a hatch
    p.box(1.4, 0.2, 2, [-3.1, y + 0.43, 2.2], '#7e8a86', { small: 0.96 }); p.box(0.9, 0.012, 0.7, [-3, y + 0.635, 2.4], '#5a1310'); p.box(0.8, 0.3, 0.8, [3.6, y + 0.43, 1.2], METAL, { data: [0.3], small: 0.9 }); for (let i = 0; i < 26; i++) p.box(rnd.of(0.06, 0.24), 0.03, rnd.of(0.06, 0.2), [rnd.of(-s, s), y + 0.43, rnd.of(0.3, out - 0.4)], rnd.pick(['#77766e', '#5b4c36', '#8f8d82', '#3a3b3d']));
    // Posts, the ramp, a wheelchair, bags with those who were carried out last
    for (let i = 0; i < 6; i++) { const x = -s - 1.4 + i * (w + 2.8) / 5; p.round(0.09, 0.95, [x, 0, out + 0.9], '#b59a24', { seg: 10 }); p.round(0.093, 0.12, [x, 0.62, out + 0.9], '#d8d6c8', { seg: 10 }); }
    p.box(w, 0.06, out - 0.4, [0, 0, (out - 0.4) / 2], '#77776f'); for (const x of [-s - 0.7, s + 0.7]) { p.box(0.05, 0.05, 2.4, [x, 0.95, 1.4], METAL, { data: [0.4] }); for (const z of [0.3, 1.4, 2.5]) p.box(0.05, 0.95, 0.05, [x, 0, z], METAL, { data: [0.4] }); }
    p.within([-2.4, 0, 2.6], 0.8, () => { chair(p, 0, 0, 0, '#22282b'); for (const a of [-1, 1]) { p.put('', new THREE.TorusGeometry(0.29, 0.018, 5, 20), [a * 0.27, 0.31, -0.06], { tint: '#1a1c1e', turn: [0, PI / 2, 0] }); p.put('', new THREE.TorusGeometry(0.1, 0.02, 5, 10), [a * 0.22, 0.12, 0.36], { tint: '#1a1c1e', turn: [0, PI / 2, 0] }); p.box(0.03, 0.03, 0.4, [a * 0.25, 0.68, 0], '#a8adad'); } });
    for (let i = 0; i < 4; i++) p.within([6.3 + i * 0.85, 0, 1.6], rnd.of(-0.12, 0.12), () => { p.box(0.52, 0.17, 1.75, [0, 0, 0], '#1c1f22', { data: [0.5], small: 0.72 }); p.box(0.4, 0.1, 0.4, [0, 0.13, -0.62], '#1c1f22', { data: [0.5], small: 0.6 }); p.box(0.02, 0.02, 1.3, [0, 0.17, 0.1], '#8f9490'); });
    p.box(1.5, 1.15, 0.8, [-7.2, 0.12, 0.7], '#2f5a3d', { small: 1.06 }); p.within([-7.2, 1.27, 0.32], [-0.5, 0, 0], () => p.box(1.62, 0.06, 0.9, [0, 0, 0.42], '#24462f')); for (const a of [-1, 1]) p.round(0.08, 0.14, [-7.2 + a * 0.55, 0, 0.7], IRON, { seg: 8 });
    // Lamps on the wall
    for (const x of [-11.6, 12]) { p.box(0.3, 0.16, 0.34, [x, 3.1, 0.2], IRON, { small: 0.8 }); p.box(0.24, 0.03, 0.26, [x, 3.07, 0.2], '#fff0d8', { kind: 3, data: [4] }); }
  });
  // It looks to -x: along the wall is +z there
  for (const z of [-3.6, 0, 3.6]) glows.add(0, [X0 - 4.9, H + 0.1, Z + z], 2.2, '#ff4a34', { power: 0.2 }); for (const z of [-3.4, 3.4]) glows.add(0, [X0 - 2.4, H - 0.3, Z + z], 2.6, '#dff0ea', { power: 0.28 });
  for (const x of [-11.6, 12]) glows.add(0, [X0 - 0.35, 3.05, Z + x], 1.7, '#ffdca8', { power: 0.6 });
}

// ---- The roof: letters over the front, a cross, machines, the place for the helicopter
function roof(p, glows, rnd) {
  const y = TOP;
  p.box(W - 0.1, 0.02, D - 0.1, [X, y - 0.42, Z], '#4c4d50'); for (let z = Z0 + 1.2; z < Z1; z += 1.2) p.box(W - 0.8, 0.012, 0.06, [X, y - 0.4, z], '#3a3b3e');
  for (const [w, d, x, z] of [[W, 0.3, X, Z0 + 0.15], [W, 0.3, X, Z1 - 0.15], [0.3, D, X0 + 0.15, Z], [0.3, D, X1 - 0.15, Z]]) p.box(w, 0.44, d, [x, y - 0.43, z], '#8b8a80');
  // Letters on a frame of steel
  p.within([X0 + 0.5, y, Z], -PI / 2, () => {
    word(p, 'HOSPITAL', 1.7, '#ff3a28', i => i === 5 ? null : [2.3, i === 2 ? 3 : 0, i * 2], { thick: 0.2, deep: 0.22 }); p.box(13.4, 0.08, 0.08, [0, 0.25, -0.1], IRON); p.box(13.4, 0.08, 0.08, [0, 1.35, -0.1], IRON);
    for (let i = 0; i < 8; i++) { const x = -6.3 + i * 1.8; p.box(0.07, 1.9, 0.07, [x, -0.4, -0.16], IRON); p.within([x, 0.6, -0.62], [-0.72, 0, 0], () => p.box(0.05, 1.5, 0.05, [0, -0.75, 0], IRON)); }
    // A cross on a white box beside them
    p.within([9.6, -2.6, 0.72], 0, () => { p.box(2.3, 2.3, 0.3, [0, -0.15, 0], '#3a3d3f'); p.box(2.1, 2.1, 0.02, [0, -0.05, 0.16], '#dfe6e2', { kind: 3, data: [0.55, 3, 4] }); for (const [w, h] of [[1.6, 0.52], [0.52, 1.6]]) p.box(w, h, 0.03, [0, 1 - h / 2, 0.18], '#ff2418', { kind: 3, data: [1.9, 3, 4] }); });
  });
  for (const z of [-5.4, -1.8, 1.8]) glows.add(0, [X0 - 0.2, y + 1, Z + z], 2.6, '#ff2a1a', { power: 0.22 }); glows.add(0, [X0 - 1.6, y - 1.6, Z + 9.6], 2.4, '#ff2418', { power: 0.3 });
  // The helipad on its frame with a net around, lamps on its edge, stairs up to it
  const cx = X + 0.6, cz = Z0 + 8.2, r = 5.6, py = y + 0.5;
  p.put('', new THREE.CylinderGeometry(r, r, 0.22, 8), [cx, py, cz], { tint: '#3d5148', turn: [0, PI / 8, 0] });
  const flat = (w, d, x, z, turn, c) => p.within([cx, py + 0.115, cz], turn, () => p.quad([[x - w / 2, 0, z + d / 2], [x + w / 2, 0, z + d / 2], [x + w / 2, 0, z - d / 2], [x - w / 2, 0, z - d / 2]], c));
  for (let i = 0; i < 24; i++) flat(0.98, 0.3, 0, 3.7, i / 24 * 2 * PI, '#c9c9bd'); for (const s of [-1, 1]) flat(0.55, 3.4, s * 1.05, 0, PI / 2, '#d8d8cc'); flat(1.6, 0.55, 0, 0, PI / 2, '#d8d8cc');
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, long = 2 * r * sin(PI / 8), out = r * cos(PI / 8); p.within([cx, py, cz], a, () => { p.box(long, 0.05, 0.05, [0, 0.02, out + 1], IRON); for (const u of [-0.5, 0, 0.5]) p.box(0.05, 0.05, 1, [u * long, 0.02, out + 0.5], IRON); for (let k = 1; k < 4; k++) p.box(long, 0.015, 0.015, [0, 0.03, out + k * 0.25], '#5d6264'); p.box(0.16, 0.12, 0.16, [0, 0.11, out - 0.15], i % 2 ? '#3fff7a' : '#ffc23a', { kind: 3, data: [i % 3 ? 2.2 : 0.05, 0, 0], small: 0.7 }); p.round(0.12, 0.8, [0, -0.9, out - 0.6], METAL, { seg: 8 }); }); }
  for (const a of [1, 4, 7]) glows.add(0, [cx + sin(a / 8 * 2 * PI) * r * 0.9, py + 0.3, cz + cos(a / 8 * 2 * PI) * r * 0.9], 1.1, '#6dff9a', { power: 0.4 });
  p.box(0.06, 3, 0.06, [X0 + 1.2, y, Z0 + 1.2], '#c3c8c8'); p.within([X0 + 1.2, y + 2.8, Z0 + 1.2], [0, 0.6, -0.25], () => { for (let k = 0; k < 4; k++) p.box(0.4, 0.42 - k * 0.07, 0.42 - k * 0.07, [0.2 + k * 0.4, -0.2 + k * 0.035, 0], k % 2 ? '#d8d6c8' : '#c8551c'); });
  // Behind it the house of the lift, machines with fans, ducts, pipes
  const hx = X + 1.5, hz = Z + 3.5;
  p.box(5, 2.9, 4.6, [hx, y - 0.4, hz], '#8b8a80', { top: '#4c4d50' }); p.box(5.3, 0.16, 4.9, [hx, y + 2.5, hz], STONE); p.box(1.05, 2.05, 0.06, [hx - 1.2, y - 0.4, hz - 2.32], '#4e5a5c'); p.box(0.3, 0.12, 0.2, [hx - 1.2, y + 1.8, hz - 2.4], '#ffe2b4', { kind: 3, data: [3] }); p.box(0.05, 1.1, 1.6, [hx - 2.52, y + 0.7, hz], '#33383a');
  for (let i = 0; i < 7; i++) p.box(0.09, 0.05, 1.6, [hx - 2.56, y + 0.75 + i * 0.15, hz], '#6d7375'); p.round(0.05, 5, [hx + 1.6, y + 2.6, hz + 1.4], IRON, { seg: 6, top: 0.02 }); for (const k of [2.6, 3.4, 4.2]) p.box(1.1, 0.03, 0.03, [hx + 1.6, y + 2.6 + k, hz + 1.4], IRON); glows.add(0, [hx + 1.6, y + 7.7, hz + 1.4], 1.4, '#ff2a1a', { power: 1.2, blinks: 1, phase: 1 });
  for (const [x, z] of [[X - 3.4, Z1 - 3.2], [X, Z1 - 3.2], [X + 3.6, Z1 - 3.2]]) {
    p.box(2.7, 1.5, 2.1, [x, y - 0.22, z], '#84898b', { data: [0.3] }); for (const s of [-1, 1]) p.box(0.12, 0.2, 2.1, [x + s * 1.1, y - 0.42, z], IRON); for (let k = 0; k < 7; k++) p.box(2.72, 0.05, 2.12, [x, y - 0.05 + k * 0.17, z], '#5c6163');
    for (const s of [-1, 1]) { p.round(0.52, 0.18, [x + s * 0.65, y + 1.28, z], '#6a6f71', { seg: 18 }); p.round(0.46, 0.01, [x + s * 0.65, y + 1.46, z], '#141617', { seg: 18 }); for (let k = 0; k < 4; k++) p.within([x + s * 0.65, y + 1.475, z], k * PI / 4, () => p.box(0.9, 0.012, 0.03, [0, 0, 0], '#7d8385')); p.round(0.1, 0.03, [x + s * 0.65, y + 1.47, z], '#7d8385', { seg: 8 }); }
  }
  p.box(0.75, 0.6, 9, [X0 + 2.3, y, Z + 6.6], '#9a9f9f', { data: [0.35] }); for (let k = 0; k < 7; k++) p.box(0.82, 0.67, 0.07, [X0 + 2.3, y - 0.035, Z + 2.8 + k * 1.3], '#7c8184', { data: [0.35] }); for (let k = 0; k < 4; k++) p.box(0.5, 0.42, 0.1, [X0 + 2.3, y - 0.42, Z + 3.4 + k * 2.2], IRON); p.box(5.2, 0.5, 0.6, [X0 + 4.6, y, Z + 11.1], '#9a9f9f', { data: [0.35] });
  for (const x of [0, 0.22, 0.44]) p.within([X1 - 1.4 + x, y - 0.2, Z], [PI / 2, 0, 0], () => p.round(0.07, D - 4, [0, -(D - 4) / 2, 0], x ? '#8d5a3a' : '#a8acab', { seg: 8, shine: 0.3 }));
  for (let i = 0; i < 9; i++) { const x = X0 + rnd.of(1.6, W - 2), z = i < 3 ? rnd.of(Z0 + 0.8, Z0 + 2) : rnd.of(Z + 7.2, Z + 9.6), h = rnd.of(0.5, 1.1); p.round(0.12, h, [x, y - 0.4, z], METAL, { seg: 10, shine: 0.3 }); p.round(0.22, 0.14, [x, y - 0.4 + h, z], METAL, { seg: 10, top: 0.05, shine: 0.3 }); }
  // Those who waited here for a helicopter: tents of sheets, crates, a word written with sheets
  p.within([X0 + 2.6, y - 0.38, Z - 1.2], -PI / 2, () => { for (const [i, ch] of [...'HELP'].entries()) for (const [x0, y0, x1, y1] of LETTERS[ch]) p.within([-2.2 + i * 1.25 + (x0 + x1) * 0.42, 0, -(y0 + y1) * 0.6 + 0.4], [0, Math.atan2(y1 - y0, (x1 - x0) * 0.7), 0], () => p.box(hypot((x1 - x0) * 0.84, (y1 - y0) * 1.2) + 0.2, 0.03, 0.24, [0, 0, 0], '#d4d3c8')); });
  for (const [x, z, w, h, c] of [[X0 + 5.4, Z + 0.6, 0.8, 0.6, '#5b4a34'], [X0 + 5.5, Z - 0.4, 0.6, 0.45, '#4d5b42'], [X0 + 4.5, Z + 0.9, 0.5, 0.4, '#5b4a34']]) p.within([x, y - 0.4, z], x, () => p.box(w, h, w * 0.7, [0, 0, 0], c, { small: 0.97 }));
}
