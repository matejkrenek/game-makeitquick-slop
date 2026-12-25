// What stops people is boxes along the axes, so something round is stacked of them: slabs cut into rows, as wide as the shape is there. No three.js, runs in Node.
//   for (const { min, max } of slabsOf(corners, { cuts: [0, 0.5, 1], rows: 5 })) person.solid({ min, max });
// corners = [x, y, z, ...] of its triangles in the world, three corners each. cuts = heights in metres between which one slab lies, the first one is its bottom, rows = into how many parts along z the widest one is cut.
// The shape has to be in one piece at every height, such as a rock or a heap
const { min, max, abs, ceil } = Math, SAME = 0.1;   // m two rows may differ and still be one box

// Where the line z = `z` on the height `y` goes into the shape and out of it, null = it misses it
function across(corners, y, z) {
  let from = Infinity, to = -Infinity;
  for (let t = 0; t < corners.length; t += 9) {
    const cut = [];
    for (let i = 0; i < 3; i++) {
      const a = t + i * 3, b = t + (i + 1) % 3 * 3, p = corners[a + 1] - y, q = corners[b + 1] - y;
      if (p < 0 === q < 0) continue;
      const k = p / (p - q);
      cut.push([corners[a] + (corners[b] - corners[a]) * k, corners[a + 2] + (corners[b + 2] - corners[a + 2]) * k]);
    }
    if (cut.length < 2) continue;
    const [[x0, z0], [x1, z1]] = cut;
    if (z === null) { from = min(from, z0, z1); to = max(to, z0, z1); continue; }
    if (z0 < z === z1 < z) continue;
    const x = x0 + (x1 - x0) * (z - z0) / (z1 - z0);
    from = min(from, x); to = max(to, x);
  }
  return to > from ? [from, to] : null;
}

export function slabsOf(corners, { cuts, rows = 5 }) {
  const list = [], sizes = cuts.slice(1).map((top, i) => across(corners, (cuts[i] + top) / 2, null)), widest = max(...sizes.map(s => s ? s[1] - s[0] : 0));
  sizes.forEach((size, i) => {
    if (!size) return;
    const [z0, z1] = size, n = max(1, ceil((z1 - z0) / widest * rows - 0.01)), step = (z1 - z0) / n;
    let last = null;
    for (let k = 0; k < n; k++) {
      const row = across(corners, (cuts[i] + cuts[i + 1]) / 2, z0 + (k + 0.5) * step);
      if (!row) { last = null; continue; }
      if (last && abs(last.min[0] - row[0]) < SAME && abs(last.max[0] - row[1]) < SAME) { last.max[2] = z0 + (k + 1) * step; last.min[0] = min(last.min[0], row[0]); last.max[0] = max(last.max[0], row[1]); continue; }
      list.push(last = { min: [row[0], cuts[i], z0 + k * step], max: [row[1], cuts[i + 1], z0 + (k + 1) * step] });
    }
  });
  return list;
}
