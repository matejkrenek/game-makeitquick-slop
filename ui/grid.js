// Where pictures 16 : 9 are in a box. Only arithmetic, runs in Node
const GAP = 8, { ceil, min } = Math;   // game pixels between two

// All of them fit without scrolling: the more there are, the smaller they get
export function gridOf(b, n) {
  let best = null;
  for (let columns = 3; columns <= 8; columns++) {
    const w = min((b.w - GAP * (columns - 1)) / columns, (b.h - GAP * (ceil(n / columns) - 1)) / ceil(n / columns) * 16 / 9);
    if (!best || w > best.w + 0.01) best = { columns, w };
  }
  const { columns, w } = best, h = w * 9 / 16;
  return { columns, box: i => ({ x: b.x + (i % columns) * (w + GAP), y: b.y + Math.floor(i / columns) * (h + GAP), w, h }) };
}
