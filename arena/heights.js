// What stands in the way and how high, for zombies that go after somebody onto things and behind them. Boxes { min, max } with x, y, z in metres, always asked for anew: glass breaks. Runs in Node
//   const heights = createHeights(() => person.walls);
const { max, min, hypot, cos, sin, PI } = Math;
export const STEP = 0.25;   // m that are no climbing

export function createHeights(walls) {
  const away = (b, x, z) => hypot(max(b.min.x - x, 0, x - b.max.x), max(b.min.z - z, 0, z - b.max.z));
  // Whether the line goes through the box grown by r to the sides. y0 and y1 = heights at the ends
  function through(b, x0, y0, z0, x1, y1, z1, r) {
    let from = 0, to = 1;
    for (const [p, q, lo, hi] of [[x0, x1, b.min.x - r, b.max.x + r], [z0, z1, b.min.z - r, b.max.z + r], [y0, y1, b.min.y, b.max.y]]) {
      const d = q - p;
      if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
      const a = (lo - p) / d, c = (hi - p) / d;
      from = max(from, min(a, c)); to = min(to, max(a, c));
      if (from >= to) return false;
    }
    return true;
  }
  const level = b => (b.min.y + b.max.y) / 2;
  const heights = {
    // The highest thing under a place that is not over `limit`, 0 = the ground
    top(x, z, limit, r = 0.12) { let y = 0; for (const b of walls()) if (b.max.y > y && b.max.y <= limit && away(b, x, z) < r) y = b.max.y; return y; },
    // The place on that thing itself for somebody who hangs over its rim, `r` from its sides or in the middle of it when it is narrow
    onto(x, z, y, r) { const b = walls().filter(b => b.max.y === y).sort((a, b) => away(a, x, z) - away(b, x, z))[0], into = (v, a, b) => b - a < 2 * r ? (a + b) / 2 : min(max(v, a + r), b - r); return b ? { x: into(x, b.min.x, b.max.x), z: into(z, b.min.z, b.max.z) } : null; },
    // Whether a body that stands at y does not fit there
    blocked(x, z, y, r = 0.2) { for (const b of walls()) if (b.max.y > y + STEP && b.min.y < y + 1.6 && away(b, x, z) < r) return true; return false; },
    // Of a thing `to` m high on the way (x, z) from a place: m to its front edge, at most `far`, and how deep it is from there, at most 0.8
    shape(x0, z0, x, z, to, far) {
      const on = q => heights.top(x0 + x * q, z0 + z * q, to + 0.01, 0.01) > to - STEP;
      let edge = 0.1, deep = 0;
      while (edge < far && !on(edge)) edge += 0.02;
      while (deep < 0.8 && on(edge + deep + 0.02)) deep += 0.02;
      return { edge, deep };
    },
    sight(x0, y0, z0, x1, y1, z1) { for (const b of walls()) if (through(b, x0, y0, z0, x1, y1, z1, 0)) return false; return true; },
    // Whether one gets straight from place to place over nothing higher than `limit`
    over(x0, z0, x1, z1, limit) { for (const b of walls()) if (b.max.y > limit && b.min.y < limit + 1.6 && through(b, x0, level(b), z0, x1, level(b), z1, 0.17)) return false; return true; },
    // Places around (x, z) where free(x, z) holds and from which it goes straight there, the nearest first
    *feet(x, z, limit, free, far = 6) { for (let r = 0.3; r < far; r += 0.3) for (let i = 0; i < 16; i++) { const a = i * PI / 8 + r, u = x + cos(a) * r, v = z + sin(a) * r; if (free(u, v) && heights.over(u, v, x, z, limit)) yield [u, v]; } }
  };
  return heights;
}
