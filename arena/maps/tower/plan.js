// A floor of a skyscraper that is still being built, thought out from a number: its core with stairs, columns, what stands there, where they climb over the edge, lamps. The same number is always the same floor. Only arithmetic, runs in Node. ../tower.js builds it
//   const plan = planTower(seed);   boxesOf(plan) = everything that stops somebody
// The hoist stands where the lift of the hospital does, see ../plan.js, so whoever rides in it stands still while the floor is changed.
// It is an open place made for moves: things stand in groups of three or four that chain them (PIECES: a wall to vault 0.9 to 1.1 m, pipes to slide under 1.2 m over the ground, crates of 1.2 m as a step onto a container, partitions to run along), about 2.5 m from each other. problemsOf() throws away a floor where somebody could hide or get stuck
import { createFlow } from '../../../engine/3d/flow.js';
import { LIFT, SOUTH, T, chance, isShop, planShop } from '../plan.js';
import { ROOM, doorGate, stepsOf, turned2 } from '../gate.js';

const { PI, abs, min, max, hypot } = Math;
export const BOX = [-25.5, -18.5, 25.5, SOUTH];   // [x0, z0, x1, z1]: the railings, and in the south the tarpaulin
export const POSTS = { x: [-21.25, -12.75, -4.25, 4.25, 12.75, 21.25], z: [-15, -6.5, 2, 10.5], wide: 0.56 };
export const BAYS = { x: [-17, -8.5, 0, 8.5, 17], z: [-10.75, -2.25, 6.25, 13.7] };   // middles between columns
export const CORE = { thick: 0.3, x: ROOM.wide / 2 + 0.3, z: 0.15 + ROOM.deep + 0.15 };   // walls of the core and half of it: to its sides and to the middle of the walls with doors. Two dark rooms stand back to back in it
export const RAIL = 0.95, LAMPS = 11;   // m, lamps besides the one of the hoist: always the same number, or every material would need another program
// high = m to the ceiling, or to where nobody gets higher under the open sky. walls = what one runs along
export const KINDS = { offices: { high: 4.2, walls: 'board' }, bare: { high: 4.8, walls: 'concrete' }, steel: { high: 6.6, walls: 'concrete', open: true } };

// ---- Things: boxes [w, h, d, x, y, z] around their middle, y = their bottom. What only stands around comes from the hospital, its size is there
export const PIECES = {
  container: [[6.06, 2.5, 2.44, 0, 0, 0]], crates: [[1.4, 1.2, 1.4, 0, 0, 0]], bricks: [[3, 1, 0.34, 0, 0, 0]], brick: [[1.7, 1, 0.34, 0, 0, 0]], bags: [[1.3, 1.05, 1.05, 0, 0, 0]], sheets: [[2.5, 0.9, 1.25, 0, 0, 0]], rebar: [[5, 0.72, 0.8, 0, 0, 0]],
  pipes: [[4, 0.62, 1, 0, 1.2, 0], ...[-1.75, 1.75].map(x => [0.14, 1.2, 1, x, 0, 0])],
  scaffold: [[4.4, 0.1, 1.5, 0, 1.9, 0], ...[-2.15, 0, 2.15].flatMap(x => [-0.7, 0.7].map(z => [0.08, 1.9, 0.08, x, 0, z]))],
  rail: [[3, 1, 0.08, 0, 0, 0]], long: [[4.6, 0, 0.18, 0, 0, 0]], short: [[3.6, 0, 0.18, 0, 0, 0]],   // a wall is as high as the kind of the floor says
  toilet: [[1.2, 0.2, 1.25, 0, 2.1, 0], [1.2, 0.1, 1.25, 0, 0, 0], [1.2, 2.1, 0.06, 0, 0, -0.595], ...[-1, 1].flatMap(s => [[0.06, 2.1, 1.25, s * 0.57, 0, 0], [0.21, 2.1, 0.08, s * 0.495, 0, 0.585]]), [1.08, 0.6, 0.46, 0, 0, -0.35]],   // the door is a wall of its own, see toilet.js
  spool: [[1.3, 1.25, 0.8, 0, 0, 0]], mixer: [[1.15, 1.3, 0.8, 0, 0, 0]],
  generator: [[2.3, 1, 1.1, 0, 0, 0]], drums: [[1.24, 0.88, 1.24, 0, 0, 0]], pallet: [[1.25, 0.78, 0.85, 0, 0, 0]], boxes: [[1.3, 0.85, 0.9, 0, 0, 0]],
  // site.js draws these
  open: [[6.06, 2.36, 0.14, 0, 0, 1.15], [6.06, 2.36, 0.14, 0, 0, -1.15], [6.06, 0.14, 2.44, 0, 2.36, 0]],   // one runs through it
  cabin: [[4.8, 2.5, 2.4, 0, 0, 0]], skip: [[3.4, 1.15, 1.7, 0, 0, 0]], barrier: [[3, 0.9, 0.5, 0, 0, 0]], ducts: [[2.6, 1.1, 1.2, 0, 0, 0]], chiller: [[2.4, 1.7, 1.4, 0, 0, 0]],
  forklift: [[1.8, 1.1, 1.1, -0.32, 0, 0], [0.3, 2.15, 0.8, 0.8, 0, 0], [1.2, 0.1, 0.95, -0.23, 2.0, 0]], lifter: [[1.9, 1.02, 0.95, 0, 0, 0], ...[-1, 1].map(s => [1.9, 1.1, 0.05, 0, 1.02, s * 0.45])], glass: [[2.4, 0.12, 0.9, 0, 0, 0], [2.4, 1.8, 0.44, 0, 0, 0]], rolls: [[1.85, 1.2, 1.2, 0, 0, 0]], drywall: [[2.4, 1, 1.2, 0, 0, 0]],
  bench: [[2, 0.95, 0.9, 0, 0, 0]], gas: [[1.2, 1.7, 0.8, 0, 0, 0]], compressor: [[2, 1.15, 1.1, 0, 0, 0]], tank: [[1.2, 1.2, 1, 0, 0, 0]], deck: [[4.2, 1, 2.8, 0, 0, 0]], shaft: [[2.6, 0, 2.6, 0, 0, 0]]
};
export const LENT = ['pallet', 'boxes'];   // drawn by the hospital
// Groups: [what, x, z, turned by 90 degrees], they fit into a cell between columns. hole = a hole in the ground there, covered with a torn net
const GROUPS = {
  yard: [['container', 0, -1.7], ['crates', -2.2, 0.24], ['pipes', 0.9, 2.4]],
  run: [['long', -0.7, -2.1], ['short', 1.1, 1.9], ['brick', -2.3, 0, true], ['bags', 2.6, -0.7]],
  scaffold: [['scaffold', 1, -1.9], ['crates', -1.98, -1.9], ['bricks', 0.6, 1.4], ['bags', -2.5, 1.4]],
  stacks: [['sheets', -0.4, -2.7], ['rebar', 0.2, 0.1], ['bricks', -0.6, 2.8]],
  hole: [['rail', 0, -2.4], ['rail', 2.2, -0.2, true], ['sheets', -1.4, 2.7], ['pipes', -2.9, 0.4, true]],
  slides: [['pipes', -0.6, -2.4], ['bricks', 0.6, 0.2], ['crates', -2.5, 2.4], ['spool', 1.9, 2.6]],
  depot: [['open', 0, -1.7], ['tank', -2.2, 0.04], ['pipes', 0.9, 2.4]],
  office: [['cabin', 0.5, -1.75], ['crates', -2.62, -1.75], ['barrier', 0.6, 1.1], ['bench', -1.8, 2.8]],
  plant: [['chiller', -1.5, -2.1], ['ducts', 1.5, -2.2], ['barrier', 0, 0.3], ['compressor', 1.4, 2.6]],
  traffic: [['forklift', -0.7, -2], ['drywall', -1.5, 1.4], ['rolls', 1.8, 1.4]],
  rubble: [['skip', 0, -2.1], ['barrier', -2.5, 0.8, true], ['bricks', 1, 0.7], ['tank', 0.9, 2.9]],
  glazing: [['glass', -1.6, -2.2], ['glass', 1.5, -2.2], ['drywall', 0, 0.4], ['lifter', 0.4, 2.8]],
  maze: [['long', -0.7, -2.6], ['short', 2.7, 0.3, true], ['short', -1.9, 1.1], ['ducts', 0.3, 2.9]],
  deck: [['deck', 0, -1.3], ['crates', -2.8, -1.3], ['pipes', 0.4, 2.2]],
  shaft: [['shaft', -1.2, -1.2], ['barrier', 2.2, -0.6, true], ['sheets', 0.2, 2.4]]
};
// What is just being done on a floor. have = on every such floor, more = what else fits
const TRADES = {
  frame: { have: ['yard', 'run', 'hole'], more: ['scaffold', 'stacks', 'slides', 'rubble', 'shaft', 'deck'] },
  depot: { have: ['depot', 'run', 'hole'], more: ['yard', 'traffic', 'stacks', 'slides', 'deck', 'office'] },
  walls: { have: ['office', 'maze', 'hole'], more: ['run', 'traffic', 'glazing', 'scaffold', 'slides', 'rubble'] },
  plant: { have: ['plant', 'run', 'yard', 'hole'], more: ['shaft', 'traffic', 'glazing', 'slides', 'deck'] },
  clearing: { have: ['rubble', 'deck', 'hole', 'run'], more: ['depot', 'office', 'stacks', 'scaffold', 'traffic'] }
};
const HOLE = 2.6, CELLS = [...BAYS.z.slice(0, 3).flatMap(z => BAYS.x.map(x => [x, z])), ...[-17.7, -9.2, 9.2, 17.7].map(x => [x, BAYS.z[3]])], CORES = CELLS.filter(([x, z]) => z < 0 || x && z < 10);   // where the core may stand: not right before the hoist
const LOW = ['hole', 'stacks', 'slides', 'scaffold', 'deck', 'rubble', 'traffic'];   // of these one stands right before the hoist, the rest is seen over it
const MOST = { groups: 8, edge: 10, side: 3 };   // how much stands on a floor, the rest of it stays free to run: groups in cells, things along the edges, of them on one side
const WAY = 1, FREE = [-2.6, 10.9, 2.6, SOUTH];   // m between two things of different groups, what stays free before the hoist

export const high = plan => KINDS[plan.kind].high;
// How high a lifting platform at `it` goes, see lifter.js: zombies still get up there and reach it, and nobody on it has the head in a beam, in a duct or in the drain that ceiling() of lines.js hangs across the floor
export function highestOf({ kind }, { at: [x, z], turn }) {
  const { high, open } = KINDS[kind], along = abs(Math.cos(turn)) > 0.5, near = (v, lines, half) => lines.some(u => abs(v - u) < half), [a, b] = POSTS.z;
  const hangs = open ? 0 : near(z, [-1.9, 1.9].map(d => (a + b) / 2 + d), (along ? 0.475 : 0.95) + 0.1) ? 0.72 : kind === 'offices' && near(x, BAYS.x.filter(Boolean), (along ? 0.95 : 0.475) + 0.33) ? 0.52 : 0.42;
  return min(2.4, high - hangs - 1.8);
}
const solidsOf = ({ id, at, turn }, high) => PIECES[id].map(([w, h, d, x, y, z]) => {
  const c = Math.round(Math.cos(turn)), s = Math.round(Math.sin(turn)), [u, v] = [at[0] + x * c + z * s, at[1] - x * s + z * c], a = (abs(c) * w + abs(s) * d) / 2, b = (abs(s) * w + abs(c) * d) / 2;
  return { min: { x: u - a, y, z: v - b }, max: { x: u + a, y: y + (h || high), z: v + b } };
});
const rectOf = it => { const all = solidsOf(it, 3); return [min(...all.map(b => b.min.x)), min(...all.map(b => b.min.z)), max(...all.map(b => b.max.x)), max(...all.map(b => b.max.z))]; };
const meets = (a, b, gap = 0) => a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap, around = (x, z, w, d = w) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
const posts = () => POSTS.x.flatMap(x => POSTS.z.map(z => [x, z]));

// A game begins at the bottom of the house, where the open sky cannot be overhead. pickTower(n) = a new number for the n-th floor of a game, guests get it from the host
export const kindOf = seed => chance(seed).pick(Object.keys(KINDS));
export function pickTower(n = 1) { for (;;) { const seed = 1 + Math.floor(Math.random() * 1e9); if (n > 1 || !KINDS[kindOf(seed)].open) return seed; } }
function draw(seed, kind) {
  const rnd = chance(seed); rnd();   // the first one was the kind
  const [cx, cz] = rnd.pick(CORES), cells = CELLS.filter(([x, z]) => x !== cx || z !== cz), items = [], holes = [], across = rnd() < 0.5;
  const core = { at: [cx, cz], turn: across ? PI / 2 : 0, rect: around(cx, cz, ...across ? [2 * CORE.z + CORE.thick, 2 * CORE.x] : [2 * CORE.x, 2 * CORE.z + CORE.thick]) };
  const doors = [0, PI].map(t => { const turn = core.turn + t, [x, z] = turned2([0, CORE.z], turn); return { at: [cx + x, cz + z], turn: turn > PI ? turn - 2 * PI : turn, side: rnd.pick([-1, 1]) }; });
  // Over the edge: three from the north, two from the east and the west
  const edges = [];
  for (const [turn, line, along] of [[0, BOX[1], [-19, -9.5, 0, 9.5, 19]], [PI / 2, BOX[0], [-14, -5, 4, 13]], [-PI / 2, BOX[2], [-14, -5, 4, 13]]]) for (const u of rnd.mix(along).slice(0, turn ? 2 : 3)) { const v = u + rnd.of(-1.5, 1.5); edges.push({ at: turn ? [line, v] : [v, line], turn }); }
  const taken = [...posts().map(([x, z]) => around(x, z, POSTS.wide)), core.rect], kept = [FREE, ...edges.map(({ at, turn }) => { const [x, z] = turned2([0, 1.3], turn); return around(at[0] + x, at[1] + z, 2.4); }), ...doors.map(({ at, turn }) => { const [x, z] = turned2([0, 1.1], turn); return around(at[0] + x, at[1] + z, 2.2); })];
  const trade = rnd.pick(Object.keys(TRADES)), { have, more } = TRADES[trade], other = Object.keys(GROUPS).filter(id => !have.includes(id) && !more.includes(id)), list = [have, more, have, other].flatMap(rnd.mix);   // what belongs to the trade comes twice, the rest fills what is left
  for (const [x, z] of [cells.find(([x, z]) => !x && z > 0), ...rnd.mix(cells.filter(([x, z]) => x || z < 0))]) {
    if (new Set(items.map(it => it.group)).size === MOST.groups) break;
    let done = false;
    const first = !x && z > 0;   // what is right before the hoist does not hide the rest
    for (const name of first ? rnd.mix(LOW) : [...list]) {
      if (!list.includes(name)) continue;
      for (const turn of rnd.mix([0, PI / 2, PI, -PI / 2])) for (const flip of rnd.mix([1, -1])) for (const [dx, dz] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) {
        if (done) break;
        const group = GROUPS[name].map(([id, u, v, more]) => { const [a, b] = turned2([u * flip, v], turn); return { id, at: [x + dx + a, z + dz + b], turn: turn + (more ? PI / 2 : 0) }; }), rects = group.map(rectOf);
        if (rects.some(r => r[0] < BOX[0] + 1.2 || r[2] > BOX[2] - 1.2 || r[1] < BOX[1] + 1.2 || r[3] > SOUTH - 0.9 || taken.some(q => meets(r, q, WAY)) || kept.some(q => meets(r, q)))) continue;
        items.push(...group.map((it, i) => ({ ...it, rect: rects[i], group: name })));
        if (name === 'hole') { const [a, b] = turned2([0, -0.4], turn), at = [x + dx + a, z + dz + b]; holes.push({ at, size: HOLE }); taken.push(around(...at, HOLE)); }
        taken.push(...rects); done = true;
      }
      if (done) { list.splice(list.indexOf(name), 1); break; }
    }
  }
  // Along the edges and beside the hoist stands what is needed to build, its back to the railing
  const small = ['lifter', ...rnd.mix(['generator', 'drums', 'pallet', 'boxes', 'toilet', 'spool', 'mixer', 'bags', 'compressor', 'gas', 'tank', 'rolls', 'bench', 'drywall', 'glass'])].slice(0, MOST.edge);   // the platform goes first, so that hardly any floor is without one
  for (const [turn, line, from, to] of rnd.mix([[0, BOX[1], -23.5, 23.5], [PI / 2, BOX[0], -16.5, 15.5], [-PI / 2, BOX[2], -16.5, 15.5], [PI, SOUTH - 0.1, -23.5, 23.5]])) for (let u = from + rnd() * 2, n = 0; u < to && n < MOST.side && small.length; u += rnd.of(4, 8)) {
    const id = small[0], [w, , d] = PIECES[id][0], [a, b] = turned2([0, d / 2 + 0.14], turn), it = { id, at: turn === 0 || turn === PI ? [u, line + b] : [line + a, u], turn, group: 'edge' }, r = rectOf(it);
    if (w && (taken.some(q => meets(r, q, WAY)) || kept.some(q => meets(r, q)))) continue;
    small.shift(); n++; items.push({ ...it, rect: r }); taken.push(r);
  }
  // Lamps on columns: spread, always as many
  const lit = [];
  for (const [x, z] of rnd.mix(posts())) if (lit.length < LAMPS && lit.every(o => hypot(o.post[0] - x, o.post[1] - z) > 9)) lit.push({ post: [x, z] });
  for (const [x, z] of rnd.mix(posts())) if (lit.length < LAMPS && !lit.some(o => o.post[0] === x && o.post[1] === z)) lit.push({ post: [x, z] });
  for (const o of lit) { const [x, z] = o.post, a = Math.atan2((cx - x) + rnd.of(-3, 3), (cz - z) + rnd.of(-3, 3)), side = Math.round(a / (PI / 2)) * PI / 2; o.turn = side; o.at = [x + 0.75 * Math.sin(side), z + 0.75 * Math.cos(side)]; o.warm = rnd() < 0.6; }
  return { seed, kind, trade, box: BOX, core, doors, edges, items, holes, lit, theme: rnd.int(0, 2), start: [0, SOUTH + T / 2 + LIFT.deep / 2 + 0.1] };
}

// What the house itself stops people with, as boxes { min, max, what }: 'edge' = nobody gets over the railing, 'south' = the scaffolding with its tarpaulin, 'cage', 'post', 'core', 'stairs' = what only stops people in it. Without the doors of the hoist
export function shellOf(plan) {
  const top = high(plan) + 1, boxes = [], add = (what, x0, z0, x1, z1, y0 = 0, y1 = top) => boxes.push({ what, min: { x: min(x0, x1), y: y0, z: min(z0, z1) }, max: { x: max(x0, x1), y: y1, z: max(z0, z1) } }), [x0, z0, x1, z1] = BOX, W = LIFT.wide / 2, back = SOUTH + T / 2 + LIFT.deep;
  add('edge', x0 - 0.5, z0 - 0.5, x0, z1); add('edge', x1, z0 - 0.5, x1 + 0.5, z1); add('edge', x0, z0 - 0.5, x1, z0);
  for (const s of [-1, 1]) add('south', s * LIFT.door / 2, SOUTH - T / 2, s * (x1 + 0.5), SOUTH + T / 2);
  add('south', -LIFT.door / 2, SOUTH - T / 2, LIFT.door / 2, SOUTH + T / 2, LIFT.high);
  for (const s of [-1, 1]) add('cage', s * W, SOUTH, s * (W + 0.2), back + 0.2);
  add('cage', -W, back, W, back + 0.2);
  if (plan.shop) return boxes;
  for (const [x, z] of posts()) add('post', ...around(x, z, POSTS.wide));
  const { at, turn } = plan.core, part = (x, z, w, d, y0, what = 'core') => { const [u, v] = turned2([x, z], turn), across = abs(Math.sin(turn)) > 0.5; add(what, ...around(at[0] + u, at[1] + v, across ? d : w, across ? w : d), y0); };
  for (const s of [-1, 1]) { part(s * (CORE.x - 0.15), 0, 0.3, 2 * CORE.z - CORE.thick); for (const v of [-1, 1]) part(v * (DOOR / 2 + CORE.x) / 2, s * CORE.z, CORE.x - DOOR / 2, CORE.thick); part(0, s * CORE.z, DOOR, CORE.thick, ROOM.high - 0.4); }
  part(0, 0, 2 * CORE.x - 0.6, 0.3); part(0, 0, 2 * CORE.x - 0.6, 2 * CORE.z - CORE.thick, ROOM.high, 'stairs');
  for (const [i, s] of [1, -1].entries()) { const [a, b, c, d] = stepsOf(plan.doors[i].side, CORE.z - CORE.thick / 2); part(s * (a + c) / 2, s * (b + d) / 2, c - a, d - b, 0, 'stairs'); }
  return boxes;
}
// Everything that stops somebody
export const boxesOf = plan => [...shellOf(plan), ...plan.shop ? [] : plan.items.flatMap(it => solidsOf(it, high(plan) + 0.05))];
export const DOOR = 1.6;   // m, how wide the doors of the stairs are
export const AREA = { min: [BOX[0], BOX[1]], max: [BOX[2], SOUTH + T / 2 + LIFT.deep + 0.2] };
// What is wrong with a floor, [] = nothing
export function problemsOf(plan) {
  const { doors, edges, holes, start, items } = plan, wrong = [], solids = boxesOf(plan), flow = radius => { const f = createFlow({ ...AREA, solids, radius }); f.aim(...start); return f; }, slim = flow(0.34), broad = flow(0.6), ways = [...doors, ...edges, ...holes];
  if (ways.length < 7 || ways.length > 12) wrong.push(`${ways.length} gates`);
  if (!holes.length || !items.some(it => ['container', 'open', 'cabin'].includes(it.id)) || !items.some(it => it.id === 'long') || new Set(items.map(it => it.group)).size < 5) wrong.push('too little to do');
  for (const { at, turn } of [...doors, ...edges]) { const [x, z] = turned2([0, 1.3], turn); if (!(broad.distance(at[0] + x, at[1] + z) < 80)) wrong.push(`gate at ${at}: no wide way`); }
  for (const door of doors) if (!(broad.distance(...doorGate(door).at) < 80)) wrong.push(`stairs at ${door.at}: the big ones do not get out`);
  for (const { at } of holes) if (!(broad.distance(...at) < 80)) wrong.push(`hole at ${at}: no wide way`);
  const inCore = (x, z) => { const [a, b, c, d] = plan.core.rect; return x > a && x < c && z > b && z < d; };
  for (let x = BOX[0] + 0.3; x < BOX[2]; x += 0.35) for (let z = BOX[1] + 0.3; z < SOUTH; z += 0.35) if (slim.free(x, z) && slim.distance(x, z) === Infinity) { wrong.push(`closed at ${x.toFixed(1)} ${z.toFixed(1)}`); return wrong; }
  for (let x = BOX[0] + 1; x < BOX[2]; x += 2) for (let z = BOX[1] + 1; z < SOUTH; z += 2) if (!inCore(x, z) && ways.filter(g => hypot(g.at[0] - x, g.at[1] - z) > 11).length < 3) { wrong.push(`${x} ${z}: fewer than three gates far from there`); return wrong; }
  return wrong;
}
export function planTower(seed) {
  if (isShop(seed)) return { ...planShop(seed), kind: 'offices' };
  for (let i = 0; i < 80; i++) { const plan = draw(seed + i * 7919, kindOf(seed)); if (!problemsOf(plan).length) return Object.assign(plan, { seed, tries: i + 1 }); }
  throw new Error('No floor from ' + seed);
}
