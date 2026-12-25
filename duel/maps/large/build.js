// Parts of buildings and things that more of the large maps use. Everything goes into a kit of kit.js, metres, a thing stands on its own zero
import * as THREE from 'three';
import { makeSurface, rough, tiled } from 'engine';
import { blend, canvasTexture, clamp, dice, soft } from './kit.js';

const { PI, sin, cos, abs, min, max, floor, hypot } = Math;

// A wall along x from x0 to x1 with its middle at z, or along z with `turn: true` (then x0, x1 are places on z and z is the place on x). holes = [{ at, w, y0 = 0, y1 }].
// skin(x0, x1, y0, y1) draws a piece instead of a plain box, surface = what bullets know it as
export function wall(kit, name, { x0, x1, z = 0, high, thick = 0.2, y = 0, holes = [], turn = false, tint, surface = 'concrete', skin = null, breaks = null }) {
  const piece = (a, b, y0, y1) => {
    if (b - a < 0.01 || y1 - y0 < 0.01) return;
    const w = b - a, m = (a + b) / 2, size = turn ? [thick, y1 - y0, w] : [w, y1 - y0, thick], at = turn ? [z, y0, m] : [m, y0, z];
    if (!skin) { kit.block(name, ...size, at, surface, { tint, edge: 0, breaks }); return; }
    skin(a, b, y0, y1);
    kit.solid(...size, at, surface);
  };
  let x = x0;
  for (const h of [...holes].sort((a, b) => a.at - b.at)) {
    const a = h.at - h.w / 2, b = h.at + h.w / 2;
    piece(x, a, y, high);
    if (h.y0) piece(a, b, y, h.y0);
    piece(a, b, h.y1, high);
    x = b;
  }
  piece(x, x1, y, high);
}
// A frame around a hole of a wall, hit = what bullets know it as, without it they fly through
export function frame(kit, name, { at, w, y0 = 0, y1, z = 0, thick = 0.2, turn = false, wide = 0.1, out = 0.03, tint, hit = null }) {
  const put = (sx, sy, along, y) => { const d = thick + 2 * out; kit.box(name, turn ? d : sx, sy, turn ? sx : d, turn ? [z, y, along] : [along, y, z], { tint, edge: 0.01, hit }); };
  for (const s of [-1, 1]) put(wide, y1 - y0, at + s * (w / 2 - wide / 2 + 0.01), y0);
  put(w + 0.1, wide, at, y1 - wide + 0.01);
  if (y0) put(w + 0.14, 0.05, at, y0 - 0.03);
}

// Points spread over a square that repeats: for a place it says how far the nearest is, how far the second one, and a number 0 to 1 of the nearest
export function cells(seed, n) {
  const rnd = dice(seed), pts = Array.from({ length: n * n }, () => [rnd(), rnd(), rnd()]), out = { near: 0, next: 0, id: 0, dx: 0, dy: 0 };
  return (x, y) => {
    x *= n; y *= n;
    const i = floor(x), j = floor(y);
    let a = 9, b = 9;
    for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
      const q = pts[((v % n + n) % n) * n + (u % n + n) % n], dx = u + q[0] - x, dy = v + q[1] - y, d = dx * dx + dy * dy;
      if (d < a) { b = a; a = d; out.id = q[2]; out.dx = dx; out.dy = dy; } else if (d < b) b = d;
    }
    out.near = Math.sqrt(a); out.next = Math.sqrt(b);
    return out;
  };
}
// Boards beside each other, their grain goes along u
export function boards({ metres = 1.2, rows = 8, low, high, gap = 0.025, rise = 0.004, shine = 0.8, size = 512, seed = 'boards', ...more }) {
  const hair = tiled(seed + 'hair', 6, 230), bend = rough(seed + 'bend', 2, 5, 3), spot = rough(seed + 'spot', 2, 3, 4);
  return makeSurface({ metres, size, close: 0.6, along: [0.12, 1], vertexColors: true, ...more, paint(p, x, y) {
    const n = y * rows, i = floor(n), v = n - i, open = 1 - soft(gap, gap * 2.4, min(v, 1 - v)), h = hair(x, y), ring = sin((v * 2.6 + bend(x, y) * 5 + i * 1.7) * 2 * PI) * 0.5 + 0.5, tone = (i * 5 % rows) / rows;
    p.color = blend(low, high, clamp(ring * 0.3 + h * 0.35 + tone * 0.35)).map(c => c * (0.85 + 0.3 * spot(x, y)) * (1 - open * 0.8));
    p.height = -open * rise + h * 0.0006; p.rough = clamp(shine + h * 0.15 + open * 0.2);
  } });
}
export { blend, canvasTexture, clamp, soft };
