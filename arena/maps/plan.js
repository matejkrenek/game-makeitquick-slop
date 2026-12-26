// A floor of the hospital thought out from a number: rooms and corridors, doors between them, gates, windows, what stands where, lamps. The same number is always the same floor. Only arithmetic, runs in Node. hospital.js builds it
//   const plan = planFloor(seed);   rectangles are [x0, z0, x1, z1] in metres, seen from above
// The lift is on every floor at the same place, in the middle of the south wall: whoever rides in it stands still while the floor around is changed.
// Nobody can hide and nobody gets stuck: every room has two ways out at least, a way between things is wide enough or there is none, and problemsOf() walks through all of it. A floor with a problem is thrown away and another number is tried
import { createFlow } from '../../engine/3d/flow.js';

const { PI, abs, min, max, floor, round, ceil, sin, cos } = Math;
export const SOUTH = 17, T = 0.24, HIGH = 3.1, DARK = { wide: 4.8, deep: 2.8 };   // m: the south wall, how thick walls are, the ceiling, the dark rooms behind gates (ROOM in things.js)
export const LIFT = { wide: 2.6, deep: 2.6, door: 1.9, high: 2.3 };
export const LAMPS = 15;   // on every floor the same number, otherwise all materials would need other programs
const WAY = 1, FRONT = 1.3;   // m between two things at least, m kept free before a door

// ---- Things: [w along the wall, d from it]. The builder draws every one around its middle, its back to -z
export const PIECES = {
  bed: [1.62, 2.1], bedside: [1.62, 2.1], curtain: [2.1, 0.12], locker: [1.1, 0.42], wide: [1.5, 0.45], basin: [0.6, 0.46], wheelchair: [0.62, 0.74], gurney: [0.7, 2], along: [2, 0.7], island: [3.3, 0.86], bench: [1.86, 0.66], operating: [0.72, 2.04], trolley: [0.68, 0.46], monitor: [0.62, 0.56],
  shelf: [2.8, 0.57], long: [3.8, 0.57], washer: [0.87, 0.77], cart: [1.8, 1], table: [1.5, 0.8], vending: [0.9, 0.8], drawers: [3.28, 0.8], tray: [3.28, 2.46], autopsy: [2.1, 0.82], counter: [1.86, 0.6], desk: [1.7, 0.8], files: [0.9, 0.42], scanner: [2.1, 3.3], screen: [1.8, 0.14], reception: [4.5, 2.1], chairs: [1.68, 0.52], chairs4: [2.24, 0.52], plant: [0.5, 0.5], thrown: [2.1, 0.96], pillar: [0.6, 0.6]
};
// ---- Rooms. least = m it needs to both sides, often = how likely it is, windows = whether it has any, ground = what steps sound like, wall and mid = [what, how many at least, at most]
export const ROOMS = {
  foyer: { name: 'RECEPTION', ground: 'tile', look: 'check', windows: false, mid: [['reception', 1, 1], ['pillar', 0, 2], ['thrown', 0, 1], ['gurney', 0, 1]], wall: [['chairs4', 1, 2], ['plant', 1, 2], ['chairs', 0, 2], ['wheelchair', 0, 1]] },
  ward: { name: 'WARD', least: [9, 6.5], often: 3, most: 3, ground: 'rubber', look: 'lino', windows: true, wall: [['bed', 2, 4], ['bedside', 1, 4], ['basin', 1, 1], ['locker', 1, 1]], mid: [['wheelchair', 0, 1], ['gurney', 0, 1], ['curtain', 0, 2]] },
  laboratory: { name: 'LABORATORY', least: [8, 7], often: 1, most: 1, ground: 'tile', look: 'white', windows: false, mid: [['island', 1, 3]], wall: [['wide', 1, 2], ['bench', 2, 3], ['basin', 0, 1]] },
  surgery: { name: 'SURGERY', least: [8.5, 7], often: 1.5, most: 2, ground: 'tile', look: 'white', windows: false, mid: [['operating', 1, 1], ['trolley', 1, 3], ['curtain', 0, 2], ['gurney', 0, 1]], wall: [['locker', 2, 3], ['basin', 1, 2], ['monitor', 1, 2]] },
  storage: { name: 'STORAGE', least: [7.5, 6.5], often: 1, most: 2, ground: 'rubber', look: 'lino', windows: false, mid: [['shelf', 1, 3], ['cart', 0, 1]], wall: [['long', 1, 2], ['washer', 1, 2], ['shelf', 0, 1]] },
  canteen: { name: 'CANTEEN', least: [9, 7], often: 1, most: 1, ground: 'rubber', look: 'lino', windows: true, mid: [['table', 3, 6], ['thrown', 0, 1]], wall: [['vending', 1, 2], ['counter', 0, 1], ['plant', 0, 1]] },
  morgue: { name: 'MORGUE', least: [8, 7], often: 1, most: 1, ground: 'tile', look: 'white', windows: false, wall: [['tray', 1, 1], ['drawers', 1, 2], ['counter', 1, 1]], mid: [['autopsy', 1, 2]] },
  office: { name: 'OFFICE', least: [7, 6], often: 1.2, most: 2, ground: 'rubber', look: 'lino', windows: true, mid: [['desk', 1, 3]], wall: [['files', 2, 3], ['plant', 0, 1], ['long', 0, 1]] },
  radiology: { name: 'RADIOLOGY', least: [8.5, 7.5], often: 1.2, most: 1, ground: 'tile', look: 'white', windows: false, mid: [['scanner', 1, 1], ['screen', 0, 1], ['gurney', 0, 1]], wall: [['bench', 1, 2], ['locker', 1, 2], ['monitor', 0, 1]] },
  pharmacy: { name: 'PHARMACY', least: [7, 6.5], often: 1, most: 1, ground: 'tile', look: 'white', windows: false, mid: [['shelf', 1, 3], ['counter', 0, 1]], wall: [['long', 1, 2], ['wide', 1, 2]] }
};
const HALLWAY = [['along', 0, 2], ['chairs', 0, 2], ['files', 0, 1], ['wheelchair', 0, 1]];   // for every 14 m of a corridor

export const wide = r => r[2] - r[0], deep = r => r[3] - r[1], middle = r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
const meets = (a, b, gap = 0) => a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap;
const tidy = (v, k = 10) => round(v * k) / k;
function chance(seed) { let s = (seed * 2654435761 >>> 0) % 2147483646 + 1; const next = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) next(); next.of = (a, b) => a + (b - a) * next(); next.int = (a, b) => a + floor(next() * (b - a + 1)); next.pick = list => list[floor(next() * list.length)]; next.mix = list => list.map(v => [next(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); return next; }

// ---- Walls and corridors ----
function zonesOf(rnd) {
  const x0 = -tidy(rnd.of(16, 21.5), 2), x1 = tidy(rnd.of(16, 21.5), 2), one = rnd() < 0.35, zones = [], hall = () => tidy(rnd.of(3, 3.5));
  const corridor = (...rect) => zones.push({ kind: 'corridor', rect });
  // A row of rooms from a to b, cut by the given corridors [[x, w], ...]. The one with the lift has the foyer in it
  const row = (z0, z1, crossings, lobby = null) => {
    const cuts = [...crossings.map(([x, w]) => ({ from: x - w / 2, to: x + w / 2, kind: 'corridor' })), ...lobby ? [{ from: lobby[0], to: lobby[1], kind: 'foyer' }] : []].sort((a, b) => a.from - b.from);
    let from = x0;
    for (const cut of [...cuts, { from: x1, to: x1 }]) {
      const long = cut.from - from, n = max(1, round(long / rnd.of(8.5, 12)));
      if (long > 0.1) { let x = from; for (let i = 0; i < n; i++) { const to = i === n - 1 ? cut.from : tidy(from + long * (i + 1) / n + rnd.of(-0.8, 0.8)); zones.push({ kind: 'room', rect: [x, z0, to, z1] }); x = to; } }
      if (cut.kind) zones.push({ kind: cut.kind, rect: [cut.from, z0, cut.to, z1] });
      from = cut.to;
    }
  };
  // Places where corridors to the north may go: at least a room apart from the ends and from each other
  const crossings = (n, far = 8) => { const list = []; for (let i = 0; i < 30 && list.length < n; i++) { const x = tidy(rnd.of(x0 + far, x1 - far)); if (list.every(o => abs(o[0] - x) > far + 3.5)) list.push([x, hall()]); } return list; };
  const half = tidy(rnd.of(5.2, 7)), lobby = [tidy(-half + rnd.of(-1, 1)), tidy(half + rnd.of(-1, 1))];
  if (one) {
    // One corridor in the middle, others go from it to the north, and sometimes one to the south
    const s = tidy(rnd.of(9, 11)), h = hall(), n = tidy(rnd.of(10, 12)), side = rnd.pick([-1, 1]), south = SOUTH - s;
    row(south, SOUTH, abs(side > 0 ? x1 - lobby[1] : lobby[0] - x0) > 10.4 + 3.2 && rnd() < 0.5 ? [[side > 0 ? tidy(lobby[1] + 7 + 1.6) : tidy(lobby[0] - 7 - 1.6), 3.2]] : [], lobby);
    corridor(x0, south - h, x1, south);
    row(south - h - n, south - h, crossings(rnd.int(1, 2)));
  } else {
    const s = tidy(rnd.of(7.4, 9)), a = hall(), m = tidy(rnd.of(8, 11)), b = hall(), n = tidy(rnd.of(7, 8.6)), z = SOUTH - s;
    row(z, SOUTH, [], lobby);
    corridor(x0, z - a, x1, z);
    row(z - a - m, z - a, crossings(rnd.int(0, 2)));
    corridor(x0, z - a - m - b, x1, z - a - m);
    row(z - a - m - b - n, z - a - m - b, rnd() < 0.35 ? crossings(1) : []);
  }
  const north = min(...zones.map(o => o.rect[1]));
  return { zones, box: [x0, north, x1, SOUTH] };
}
// Which edges two zones share, and those on the outside. turn = the wall runs along z. low, high = numbers of the zones on its sides, -1 = outside
function edgesOf(zones, box) {
  const edges = [], near = (a, b) => abs(a - b) < 0.01;
  zones.forEach(({ rect: a }, i) => {
    zones.forEach(({ rect: b }, j) => {
      if (near(a[3], b[1])) { const from = max(a[0], b[0]), to = min(a[2], b[2]); if (to - from > 0.05) edges.push({ turn: false, z: a[3], from, to, low: i, high: j }); }
      if (near(a[2], b[0])) { const from = max(a[1], b[1]), to = min(a[3], b[3]); if (to - from > 0.05) edges.push({ turn: true, z: a[2], from, to, low: i, high: j }); }
    });
    if (near(a[1], box[1])) edges.push({ turn: false, z: a[1], from: a[0], to: a[2], low: -1, high: i });
    if (near(a[3], box[3])) edges.push({ turn: false, z: a[3], from: a[0], to: a[2], low: i, high: -1 });
    if (near(a[0], box[0])) edges.push({ turn: true, z: a[0], from: a[1], to: a[3], low: -1, high: i });
    if (near(a[2], box[2])) edges.push({ turn: true, z: a[2], from: a[1], to: a[3], low: i, high: -1 });
  });
  for (const e of edges) Object.assign(e, { holes: [], open: e.low >= 0 && e.high >= 0 && zones[e.low].kind === 'corridor' && zones[e.high].kind === 'corridor' });
  return edges;
}
const outer = e => e.low < 0 || e.high < 0, whose = e => e.low < 0 ? e.high : e.low;
// Which way it is out of the building, as `turn` of doorGate() and windowGate() in things.js
const outward = e => e.turn ? e.low < 0 ? PI / 2 : -PI / 2 : e.low < 0 ? 0 : PI;
export const placeOf = (e, u) => e.turn ? [e.z, u] : [u, e.z];

function doors(edges, zones, rnd) {
  const inner = edges.filter(e => !outer(e) && !e.open), count = zones.map(() => 0);
  const add = (e, at, w = 1.7, y1 = 2.35) => { at = tidy(at); if (at - w / 2 < e.from + 0.55 || at + w / 2 > e.to - 0.55 || e.holes.some(h => abs(h.at - at) < (h.w + w) / 2 + 1.2)) return false; e.holes.push({ kind: 'door', at, w, y1 }); count[e.low]++; count[e.high]++; return true; };
  for (const e of inner) {
    const long = e.to - e.from, mid = (e.from + e.to) / 2, kinds = [zones[e.low].kind, zones[e.high].kind];
    if (kinds.includes('corridor')) {
      if (kinds.includes('foyer') && !e.turn) for (const s of [-1, 1]) add(e, mid + s * long / 4, min(3.4, long / 2 - 1.6), 2.6);
      else if (long >= 8.4) for (const s of [-1, 1]) add(e, mid + s * (long / 4 + rnd.of(-0.2, 0.5)));
      else if (long > 3) add(e, mid + rnd.of(-1, 1) * max(0, long / 2 - 1.6));
    } else if (long > 3.2 && rnd() < 0.7) add(e, mid + rnd.of(-1, 1) * max(0, long / 2 - 1.6));
  }
  // Nobody may be shut in a room with one door
  zones.forEach((o, i) => { for (const e of rnd.mix(inner.filter(e => e.low === i || e.high === i))) for (let k = 0; k < 20 && count[i] < 2; k++) add(e, rnd.of(e.from, e.to)); });
  return count;
}

// Where they come in: ends of corridors always, then rooms. And windows, some of them without bars
function openings(edges, zones, rnd) {
  const outside = edges.filter(outer), gates = [], side = e => outward(e), ok = (e, at, half) => at - half > e.from + 0.5 && at + half < e.to - 0.5;
  const apart = (e, at, d) => gates.every(g => side(g.e) !== side(e) || abs(g.at - at) > d);
  const lift = e => !e.turn && abs(e.z - SOUTH) < 0.01, clear = (e, at, d) => !lift(e) || abs(at) > d;
  const gate = (e, at) => { at = tidy(at); if (!ok(e, at, 0.95) || !apart(e, at, 5.8) || !clear(e, at, 5.4)) return; gates.push({ e, at, side: rnd.pick([-1, 1]) }); e.holes.push({ kind: 'gate', at, w: 1.9, y1: 2.3 }); };
  outside.find(e => lift(e) && e.from < 0 && e.to > 0).holes.push({ kind: 'lift', at: 0, w: LIFT.door, y1: LIFT.high });
  for (const e of outside) if (zones[whose(e)].kind === 'corridor') gate(e, (e.from + e.to) / 2);
  for (const e of rnd.mix(outside.filter(e => zones[whose(e)].kind === 'room'))) if (gates.length < 7 && !gates.some(g => whose(g.e) === whose(e))) gate(e, rnd.of(max(e.from, -99) + 2.8, e.to - 2.8));
  const panes = [];
  for (const e of outside) {
    if (!ROOMS[zones[whose(e)].type]?.windows) continue;
    const n = floor((e.to - e.from - 1.4) / 3.3);
    for (let i = 0; i < n; i++) { const at = tidy((e.from + e.to) / 2 + (i - (n - 1) / 2) * 3.3); if (apart(e, at, 4) && clear(e, at, 4.4)) { const hole = { kind: 'window', at, w: 1.7, y0: 0.95, y1: 2.45 }; e.holes.push(hole); panes.push({ e, hole }); } }
  }
  const broken = [], rooms = new Set();
  for (const again of [false, true]) for (const p of rnd.mix(panes)) if (broken.length < 4 && gates.length + broken.length < 11 && !p.hole.broken && (again || !rooms.has(whose(p.e))) && broken.every(o => o.e !== p.e || abs(o.hole.at - p.hole.at) > 5)) { p.hole.broken = true; rooms.add(whose(p.e)); broken.push(p); }
  return { gates: gates.map(({ e, at, side }) => ({ at: placeOf(e, at), turn: outward(e), side })), broken: broken.map(({ e, hole }) => ({ at: placeOf(e, hole.at), turn: outward(e) })) };
}

function types(zones, rnd) {
  const used = {};
  for (const o of rnd.mix(zones.filter(o => o.kind === 'room')).sort((a, b) => wide(b.rect) * deep(b.rect) - wide(a.rect) * deep(a.rect))) {
    const w = max(wide(o.rect), deep(o.rect)), d = min(wide(o.rect), deep(o.rect)), may = Object.entries(ROOMS).filter(([id, r]) => r.least && w >= r.least[0] && d >= r.least[1] && (used[id] ?? 0) < r.most);
    let left = rnd() * may.reduce((n, [id, r]) => n + r.often / (1 + 2 * (used[id] ?? 0)), 0);
    o.type = (may.find(([id, r]) => (left -= r.often / (1 + 2 * (used[id] ?? 0))) <= 0) ?? may.at(-1) ?? ['office'])[0];
    used[o.type] = (used[o.type] ?? 0) + 1;
  }
  for (const o of zones) if (o.kind !== 'room') o.type = o.kind;
}

// ---- What stands there ----
export function rectOf({ id, at: [x, z], turn }) { const [w, d] = PIECES[id], across = abs(sin(turn)) > 0.5, a = (across ? d : w) / 2, b = (across ? w : d) / 2; return [x - a, z - b, x + a, z + b]; }
function furnish(zones, edges, rnd) {
  const items = [];
  zones.forEach((o, i) => {
    const mine = [], keep = [], [x0, z0, x1, z1] = o.rect.map((v, k) => v + (k < 2 ? T / 2 : -T / 2)), corridor = o.kind === 'corridor', way = corridor ? 1.4 : WAY;
    const sides = [{ turn: 0, z: z0, from: x0, to: x1 }, { turn: PI, z: z1, from: x0, to: x1 }, { turn: PI / 2, z: x0, from: z0, to: z1 }, { turn: -PI / 2, z: x1, from: z0, to: z1 }];
    for (const e of edges) {
      if (e.low !== i && e.high !== i) continue;
      const into = e.low === i ? -1 : 1, all = e.open ? [{ at: (e.from + e.to) / 2, w: e.to - e.from }] : e.holes;
      for (const h of all) {
        if (h.kind === 'window' && !h.broken) continue;
        const far = h.kind === 'window' ? 2.2 : h.kind === 'lift' ? 2.6 : FRONT, half = h.w / 2 + 0.15, a = e.z, b = e.z + into * (far + T / 2), lo = min(a, b), hi = max(a, b);
        keep.push(e.turn ? [lo, h.at - half, hi, h.at + half] : [h.at - half, lo, h.at + half, hi]);
      }
    }
    // Between a thing and a wall beside it there is nothing, or a way
    const fits = (r, back = null) => {
      if (r[0] < x0 - 0.001 || r[1] < z0 - 0.001 || r[2] > x1 + 0.001 || r[3] > z1 + 0.001) return false;
      const gaps = [r[0] - x0, r[1] - z0, x1 - r[2], z1 - r[3]];
      if (gaps.some((g, k) => g > 0.06 && g < way && k !== back)) return false;
      return !keep.some(k => meets(r, k)) && !mine.some(m => meets(r, m.rect, way));
    };
    const put = (id, at, turn, back) => { const it = { id, at: at.map(v => tidy(v, 100)), turn, zone: i }, rect = rectOf(it); if (!fits(rect, back)) return false; mine.push(Object.assign(it, { rect })); items.push(it); return true; };
    const BACK = new Map([[0, 1], [PI, 3], [PI / 2, 0], [-PI / 2, 2]]);
    const atWall = id => {
      const [w, d] = PIECES[id];
      for (let k = 0; k < 26; k++) {
        const s = rnd.pick(corridor ? sides.filter(s => s.to - s.from > 6) : sides), corner = !corridor && rnd() < 0.3, u = corner ? rnd() < 0.5 ? s.from + w / 2 + 0.02 : s.to - w / 2 - 0.02 : rnd.of(s.from + w / 2, s.to - w / 2), in_ = d / 2 + 0.03, v = s.turn === 0 || s.turn === PI / 2 ? s.z + in_ : s.z - in_;
        if (put(id, abs(sin(s.turn)) > 0.5 ? [v, u] : [u, v], s.turn, BACK.get(s.turn))) return true;
      }
      return false;
    };
    const inside = (id, first) => {
      const [cx, cz] = middle([x0, z0, x1, z1]), long = x1 - x0 > z1 - z0 ? 0 : PI / 2;
      if (o.type === 'foyer' && id === 'reception') return put(id, [cx, cz - 0.2], 0) || put(id, [cx, cz - 0.9], 0);
      if (first) for (const turn of [long, long + PI / 2]) if (put(id, [cx, cz], turn)) return true;
      for (let k = 0; k < 26; k++) if (put(id, [rnd.of(x0 + 1, x1 - 1), rnd.of(z0 + 1, z1 - 1)], ['shelf', 'island', 'table'].includes(id) ? long : rnd.int(0, 3) * PI / 2)) return true;
      return false;
    };
    const many = (list, fn, times = 1) => { const all = []; for (const [id, least, most] of list) { const n = rnd.int(least, most) * times; for (let k = 0; k < n; k++) all.push([id, k]); } return all.forEach(([id, k]) => fn(id, k === 0 && id === list[0][0])); };
    if (corridor) { many(HALLWAY, atWall, max(1, round(max(wide(o.rect), deep(o.rect)) / 14))); return; }
    const { mid = [], wall = [] } = ROOMS[o.type];
    many(mid.slice(0, 1), inside); many(rnd.mix(wall), atWall); many(mid.slice(1), inside);
  });
  return items;
}

// ---- Light ----
function lampsOf(zones, rnd) {
  const list = [];
  for (const [i, o] of zones.entries()) {
    const [cx, cz] = middle(o.rect), w = wide(o.rect), d = deep(o.rect), area = w * d;
    if (o.kind === 'corridor') { const long = max(w, d), n = max(1, round(long / 15)); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; list.push({ zone: i, at: w > d ? [o.rect[0] + w * u, cz] : [cx, o.rect[1] + d * u], along: w > d, need: 100 + long / n, power: 13, far: 9.5 }); } }
    else list.push({ zone: i, at: [cx, cz], along: w > d, need: (o.type === 'foyer' ? 300 : ROOMS[o.type].windows ? 0.8 : 1) * area, power: { surgery: 24, foyer: 24, radiology: 18 }[o.type] ?? 14.5, far: min(12, 5.5 + area / 28) });
  }
  // Three are for the lift and the alarm at two ends of corridors, the rest goes where it is needed most
  const all = list.sort((a, b) => b.need - a.need), lit = all.slice(0, LAMPS - 3);
  for (const o of lit) if (zones[o.zone].kind === 'corridor') o.bad = false;
  rnd.mix(lit.filter(o => o.bad === false)).slice(0, 2).forEach(o => { o.bad = true; });
  return { lit, off: all.slice(LAMPS - 3) };
}

// Everything that stops somebody, as boxes { min, max }, without the doors of the lift
export function boxesOf({ edges, items, gates, box }) {
  const boxes = [], add = ([x0, z0, x1, z1], y0 = 0, y1 = HIGH) => boxes.push({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
  for (const e of edges) {
    if (e.open) continue;
    let from = e.from - T / 2;
    const piece = (a, b) => b - a > 0.01 && add(e.turn ? [e.z - T / 2, a, e.z + T / 2, b] : [a, e.z - T / 2, b, e.z + T / 2]);
    for (const h of [...e.holes].sort((a, b) => a.at - b.at)) { if (h.kind === 'window') continue; piece(from, h.at - h.w / 2); from = h.at + h.w / 2; }
    piece(from, e.to + T / 2);
  }
  for (const it of items) add(rectOf(it), 0, 1);
  for (const g of gates) {
    const c = round(cos(g.turn)), s = round(sin(g.turn)), at = (x, z) => [g.at[0] + x * c + z * s, g.at[1] - x * s + z * c];
    for (const [a, b, c2, d] of [[-DARK.wide / 2 - 0.3, -DARK.deep - 0.3, -DARK.wide / 2, 0], [DARK.wide / 2, -DARK.deep - 0.3, DARK.wide / 2 + 0.3, 0], [-DARK.wide / 2, -DARK.deep - 0.45, DARK.wide / 2, -DARK.deep - 0.12]]) { const p = at(a, b), q = at(c2, d); add([min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1])]); }
  }
  const w = LIFT.wide / 2, back = SOUTH + T / 2 + LIFT.deep;
  add([-w - 0.2, SOUTH, -w, back + 0.2]); add([w, SOUTH, w + 0.2, back + 0.2]); add([-w, back, w, back + 0.2]);
  void box;
  return boxes;
}
export const areaOf = ([x0, z0, x1, z1]) => ({ min: [x0 - DARK.deep - 0.6, z0 - DARK.deep - 0.6], max: [x1 + DARK.deep + 0.6, z1 + DARK.deep + 0.6] });
// What is wrong with a floor, [] = nothing
export function problemsOf(plan) {
  const { zones, gates, broken, edges, box, start } = plan, wrong = [], solids = boxesOf(plan), flow = radius => { const f = createFlow({ ...areaOf(box), solids, radius }); f.aim(...start); return f; }, slim = flow(0.34), broad = flow(0.6);
  const all = gates.length + broken.length;
  if (gates.length < 5 || all < 7 || all > 12) wrong.push(`${gates.length} gates, ${broken.length} windows`);
  zones.forEach((o, i) => { const n = edges.filter(e => e.low === i || e.high === i).reduce((n, e) => n + (e.open ? 1 : e.holes.filter(h => h.kind === 'door' || h.kind === 'gate').length), 0); if (n < 2) wrong.push(`${o.type} ${i}: ${n} ways out`); });
  // Every door, gate and window has a wide way to the lift
  for (const e of edges) for (const h of e.open ? [] : e.holes) {
    if (h.kind === 'window' && !h.broken || h.kind === 'lift') continue;
    for (const s of outer(e) ? [e.low < 0 ? 1 : -1] : [-1, 1]) { const u = placeOf(e, h.at), p = e.turn ? [u[0] + s * 1, u[1]] : [u[0], u[1] + s * 1]; if (!(broad.distance(...p) < 80)) wrong.push(`${h.kind} at ${u}: no wide way`); }
  }
  // Nobody is anywhere without a way there
  for (let x = box[0] + 0.3; x < box[2]; x += 0.35) for (let z = box[1] + 0.3; z < box[3]; z += 0.35) if (slim.free(x, z) && slim.distance(x, z) === Infinity) { wrong.push(`closed at ${x.toFixed(1)} ${z.toFixed(1)}`); return wrong; }
  // From everywhere at least three of them are out of sight of whoever stands there
  for (let x = box[0] + 1; x < box[2]; x += 2) for (let z = box[1] + 1; z < box[3]; z += 2) if ([...gates, ...broken].filter(g => Math.hypot(g.at[0] - x, g.at[1] - z) > 11).length < 3) { wrong.push(`${x} ${z}: fewer than three gates far from there`); return wrong; }
  for (const [type, least] of [['foyer', 1]]) if (plan.items.filter(it => zones[it.zone].type === type).length < least) wrong.push('empty ' + type);
  return wrong;
}

function draw(seed) {
  const rnd = chance(seed), { zones, box } = zonesOf(rnd), edges = edgesOf(zones, box);
  types(zones, rnd);
  doors(edges, zones, rnd);
  const { gates, broken } = openings(edges, zones, rnd), items = furnish(zones, edges, rnd), { lit, off } = lampsOf(zones, rnd);
  // Where they stand for the menu: in the middle of a corridor, away from things
  let show = null;
  for (const o of zones) if (o.kind === 'corridor' && wide(o.rect) > deep(o.rect)) for (let x = o.rect[0] + 6; x < o.rect[2] - 4; x += 0.5) { const z = middle(o.rect)[1], near = items.filter(it => meets(it.rect, [x - 3.6, z - 0.9, x + 0.9, z + 0.9])).length + (lit.some(l => Math.hypot(l.at[0] - x, l.at[1] - z) < 3) ? 0 : 0.5); if (!show || near < show.near) show = { near, at: [x, z] }; }
  return { seed, zones, box, edges, gates, broken, items, lit, off, show: show.at, theme: rnd.int(0, 3), start: [0, SOUTH + T / 2 + LIFT.deep / 2 + 0.1] };
}
export function planFloor(seed) {
  let plan = null;
  for (let i = 0; i < 60; i++) { plan = draw(seed + i * 7919); if (!problemsOf(plan).length) return Object.assign(plan, { tries: i + 1 }); }
  throw new Error('No floor from ' + seed);
}
void ceil;
