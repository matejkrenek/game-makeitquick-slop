// Light that has bounced from the floors and walls of a hospital floor, seen from above, for createLamps() of the engine: bright around the lamps, less behind a door, nearly none in a room without a lamp.
// Lamps shine into their own room and through its open doors, from there the light spreads from square to square and stops at walls. Only arithmetic, a few hundredths of a second
//   const map = lightOf(plan, [{ at: [x, z], y, color: [r, g, b] as light, power }], rest)   { map, box }
import * as THREE from 'three';
import { DARK, HIGH, LIFT, SOUTH, T, placeOf, rectOf } from './plan.js';

const CELL = 0.25, AROUND = 4, { min, max, floor, ceil, hypot } = Math;   // m: a square, how much of the dark outside is in the picture too
const SPREAD = 0.012, TURNS = 260, BACK = 0.62;      // how soon the light is lost on its way, steps it goes, share of it that walls and floors give back
const MOON = [0.5, 0.68, 1], LEAST = [0.034, 0.04, 0.042], CABIN = [0.62, 0.58, 0.48], WRECK = [1.5, 0.95, 0.7], STAIRS = [1.25, 1.45, 1.2];   // as light: from the moon, where no lamp reaches, in the lift, in the lifts at the ends of corridors, on the service stairs
export async function lightOf({ box, zones, edges, items, gates = [] }, lamps, rest = async () => {}) {
  const x0 = box[0] - AROUND, z0 = box[1] - AROUND, w = ceil((box[2] - box[0] + 2 * AROUND) / CELL), h = ceil((box[3] - box[1] + 2 * AROUND) / CELL), n = w * h;
  const zone = new Int16Array(n).fill(-1), from = new Float32Array(n * 3), free = new Float32Array(n).fill(1), X = i => x0 + (i + 0.5) * CELL, Z = j => z0 + (j + 0.5) * CELL;
  const squares = ([a, b, c, d], fn) => { for (let j = max(0, floor((b - z0) / CELL)); j < min(h, ceil((d - z0) / CELL)); j++) for (let i = max(0, floor((a - x0) / CELL)); i < min(w, ceil((c - x0) / CELL)); i++) fn(j * w + i, X(i), Z(j)); };
  zones.forEach((o, k) => squares(o.rect, (i, x, z) => { if (x > o.rect[0] && x < o.rect[2] && z > o.rect[1] && z < o.rect[3]) zone[i] = k; }));
  // Holes one sees and walks through, by the two zones they join
  const ways = new Map(), key = (a, b) => a < b ? a * 1000 + b : b * 1000 + a;
  for (const e of edges) {
    if (e.low < 0 || e.high < 0) continue;
    const holes = e.open ? [{ at: (e.from + e.to) / 2, w: e.to - e.from, y1: HIGH }] : e.holes.filter(o => !o.y0);
    if (holes.length) ways.set(key(e.low, e.high), [...ways.get(key(e.low, e.high)) ?? [], ...holes.map(o => ({ turn: e.turn, z: e.z, a: o.at - o.w / 2, b: o.at + o.w / 2, y: o.y1 }))]);
  }
  const zoneAt = ([x, z]) => zones.findIndex(({ rect: r }) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
  for (const { at, y, color, power } of lamps) {
    const mine = zoneAt(at), far = 9;
    if (!power) continue;
    squares([at[0] - far, at[1] - far, at[0] + far, at[1] + far], (i, x, z) => {
      const its = zone[i];
      if (its < 0) return;
      if (its !== mine) {
        const seen = ways.get(key(its, mine))?.some(o => { const p = o.turn ? [at[0], at[1], x, z] : [at[1], at[0], z, x], k = (o.z - p[0]) / (p[2] - p[0]), u = p[1] + (p[3] - p[1]) * k; return u > o.a && u < o.b && y * (1 - k) < o.y; });
        if (!seen) return;
      }
      const d = hypot(x - at[0], z - at[1], y), e = power * (y / d) ** 2 / (d * d) * max(0, 1 - (d / far) ** 4);
      for (let c = 0; c < 3; c++) from[i * 3 + c] += color[c] * e;
    });
    await rest();
  }
  // The night comes in through windows
  for (const e of edges) for (const o of e.holes) if (o.kind === 'window') {
    const [x, z] = placeOf(e, o.at), its = max(e.low, e.high);
    squares([x - 3, z - 3, x + 3, z + 3], (i, a, b) => { if (zone[i] !== its) return; const e = 0.5 / (0.6 + hypot(a - x, b - z)) ** 2; for (let c = 0; c < 3; c++) from[i * 3 + c] += MOON[c] * e; });
  }
  // From each square to those beside it, not through walls
  const open = (i, j, turn, line, u) => zone[i] >= 0 && zone[j] >= 0 && (zone[i] === zone[j] || !!ways.get(key(zone[i], zone[j]))?.some(o => o.turn === turn && u > o.a && u < o.b));
  const right = new Uint8Array(n), down = new Uint8Array(n);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) { if (k + 1 < w && open(i, i + 1, true, 0, Z(j))) right[i] = 1; if (j + 1 < h && open(i, i + w, false, 0, X(k))) down[i] = 1; }
  let now = from.slice(), next = new Float32Array(n * 3);
  for (let t = 0; t < TURNS; t++) {
    for (let i = w; i < n - w; i++) {
      if (zone[i] < 0) continue;
      const a = right[i], b = right[i - 1], c = down[i], d = down[i - w], all = a + b + c + d;
      for (let q = 0, o = i * 3; q < 3; q++, o++) { const v = all ? (a * now[o + 3] + b * now[o - 3] + c * now[o + w * 3] + d * now[o - w * 3]) / all : 0; next[o] = v * (1 - SPREAD) + from[o] * SPREAD; }
    }
    [now, next] = [next, now];
    if (t % 12 === 11) await rest();
  }
  // Under things and close to them the ground sees less of the room
  for (const it of items) { const [a, b, c, d] = rectOf(it); squares([a - 0.5, b - 0.5, c + 0.5, d + 0.5], (i, x, z) => { const out = hypot(max(a - x, 0, x - c), max(b - z, 0, z - d)); free[i] *= 0.3 + 0.7 * min(1, out / 0.45); }); }
  const data = new Uint16Array(n * 4), half = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) data[i * 4 + c] = half(zone[i] < 0 ? 0 : now[i * 3 + c] * BACK + LEAST[c]); data[i * 4 + 3] = half(free[i]); }
  squares([-LIFT.wide / 2 - T, SOUTH, LIFT.wide / 2 + T, SOUTH + T + LIFT.deep], i => CABIN.forEach((v, c) => { data[i * 4 + c] = half(v); }));
  // Behind the gates: less of it towards their sides, where the zombies wait. The stairs are on the other side
  for (const { at, turn, hall, side: open } of gates) {
    const s = Math.round(Math.sin(turn)), c = Math.round(Math.cos(turn)), a = [at[0] - c * DARK.wide / 2 - s * T / 2, at[1] + s * DARK.wide / 2 - c * T / 2], b = [at[0] + c * DARK.wide / 2 - s * (DARK.deep + T), at[1] - s * DARK.wide / 2 - c * (DARK.deep + T)];
    squares([min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])], (i, x, z) => { if (zone[i] >= 0) return; const side = Math.abs((x - at[0]) * c - (z - at[1]) * s), k = !hall && ((x - at[0]) * c - (z - at[1]) * s) * open > 0 ? 1 : 1 - 0.85 * min(1, max(0, side - 0.9) / 0.9); (hall ? WRECK : STAIRS).forEach((v, q) => { data[i * 4 + q] = half(v * k); }); });
  }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return { map, box: [x0, z0, x0 + w * CELL, z0 + h * CELL] };
}
