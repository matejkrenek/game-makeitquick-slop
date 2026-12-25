// What the opponent knows about a map: where one can stand, how to get anywhere, who sees whom. All of it comes from the boxes of the map, nothing is written by hand.
// Seen from above in metres, the ground is flat at y 0. No three.js, runs in Node
//   const ground = createGround({ area: { min: [-10, -10], max: [10, 10] }, start: [0, 8], solids: person.walls }); const [mine, his] = ground.pair(); const [mine, his, third] = ground.several(3); const [mine, his, theirs, mates] = ground.teams();
import { createFlow } from '../engine/3d/flow.js';
import { clear } from './brain.js';
import { floorProblems } from '../sound/grounds.js';

const { min, max, hypot, atan2, floor } = Math, RADIUS = 0.36, EYES = 1.6;

// area = where the opponent goes, start = [x, z] a place in it from which everything else is reached, veils = boxes that hide but do not stop,
// spawns = [[x, z], ...] places where a round begins, without them any place will do, apart = m between the two at the beginning, ground and floors = what it is made of, only checked here, lines = ways to chain moves, see lines.js
export function createGround({ area, start = [0, 0], solids, veils = [], spawns = null, apart = 13, ground, floors, lines = [], random = Math.random }) {
  const flow = createFlow({ ...area, solids, radius: RADIUS }), sight = [...solids.filter(b => !b.clear), ...veils];   // through glass one sees
  flow.aim(...start);
  const reached = (x, z) => flow.free(x, z) && flow.distance(x, z) < Infinity;
  // Places every `step` metres, only those one can walk to
  function grid(step) {
    const list = [];
    for (let x = area.min[0] + step / 2; x < area.max[0]; x += step) for (let z = area.min[1] + step / 2; z < area.max[1]; z += step) if (reached(x, z)) list.push([x, z]);
    return list;
  }
  const spots = grid(1.5), starts = (spawns ?? grid(1)).filter(([x, z]) => reached(x, z));
  const middle = [0, 1].map(i => (area.min[i] + area.max[i]) / 2);
  const hidden = ([x, z], [u, v]) => [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([i, j]) => !clear([x, EYES, z], [u + i, EYES, v + j], sight));   // not even a step aside
  const apartAndHidden = (a, b) => hypot(a[0] - b[0], a[1] - b[1]) > apart && hidden(a, b) && hidden(b, a);
  function find(tries = 2000) {
    for (let i = 0; i < tries; i++) {
      const [a, b] = [0, 1].map(() => starts[floor(random() * starts.length)]);
      if (a && apartAndHidden(a, b)) return [a, b];
    }
    return null;
  }
  // The same for one more, or for more of them. A small map has not enough beginnings for three, then the third one stands anywhere else, and if nothing helps, a little nearer
  function findThree() {
    const behind = (a, b) => !clear([a[0], EYES, a[1]], [b[0], EYES, b[1]], sight);   // a step aside may be enough to be seen, better than nothing
    for (const [k, unseen] of [[1, hidden], [0.8, hidden], [0.65, hidden], [0.5, hidden], [0.8, behind], [0.5, behind]]) for (const places of [starts, spots]) for (let i = 0; i < 25; i++) {
      const two = find(200);
      if (!two) break;
      for (let j = 0; j < 25; j++) { const c = places[floor(random() * places.length)]; if (two.every(o => hypot(o[0] - c[0], o[1] - c[1]) > apart * k && unseen(o, c) && unseen(c, o))) return [...two, c]; }
    }
    const two = find() ?? [starts[0], starts.at(-1)], far = c => min(...two.map(o => hypot(o[0] - c[0], o[1] - c[1])));
    return [...two, spots.reduce((a, b) => far(b) > far(a) ? b : a)];
  }
  // Whoever is more than three stands where they fit best: far from everybody and seen by as few as possible
  function findSeveral(n) {
    const all = findThree();
    while (all.length < n) {
      let best = null;
      for (let i = 0; i < 150; i++) {
        const places = i % 2 ? spots : starts, c = places[floor(random() * places.length)], far = min(...all.map(o => hypot(o[0] - c[0], o[1] - c[1]))), score = min(far, apart) - apart * 0.5 * all.filter(o => clear([o[0], EYES, o[1]], [c[0], EYES, c[1]], sight)).length;
        if (!best || score > best.score) best = { c, score };
      }
      all.push(best.c);
    }
    return all;
  }
  // Two teams, each together: [mine, his, the one beside him, the one beside me]. Whoever joins stands a few steps away, seen by the friend and if possible by nobody of the others
  function findTeams() {
    const beside = (a, others) => {
      const near = [...starts, ...spots].map(c => ({ c, d: hypot(c[0] - a[0], c[1] - a[1]) })).filter(({ c, d }) => d > 1.2 && d < 5 && clear([a[0], EYES, a[1]], [c[0], EYES, c[1]], sight)).sort((x, y) => Math.abs(x.d - 2) - Math.abs(y.d - 2)).map(({ c }) => c);
      return near.find(c => others.every(o => hidden(o, c) && hidden(c, o)));
    };
    for (let i = 0; i < 25; i++) {
      const two = find(200);
      if (!two) break;
      const [a, b] = two, his = beside(b, [a]), mine = his && beside(a, [b, his]);
      if (mine) return [a, b, his, mine];
    }
    const [a, b] = find() ?? [starts[0], starts.at(-1)], step = p => spots.filter(c => hypot(c[0] - p[0], c[1] - p[1]) > 1).reduce((c, d) => hypot(d[0] - p[0], d[1] - p[1]) < hypot(c[0] - p[0], c[1] - p[1]) ? d : c);
    return [a, b, step(b), step(a)];
  }
  const facing = ([x, z]) => ({ x, z, yaw: atan2(x - middle[0], z - middle[1]) });
  return {
    flow, spots, sight, lines,
    // Two places far apart that do not see each other, both look to the middle
    pair() {
      return (find() ?? [starts[0], starts.at(-1)]).map(facing);
    },
    // From three to five of them, in any order
    several(n) { const all = findSeveral(n); for (let i = n - 1; i > 0; i--) { const k = floor(random() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; } return all.map(facing); },
    teams: () => findTeams().map(facing),
    // What is wrong with the map, in words, [] = nothing. For whoever makes one
    problems() {
      const list = floorProblems({ ground, floors }), wide = 6;
      if (!flow.free(...start)) list.push('nobody fits at `start`');
      if (spots.length < 30) list.push(`only ${spots.length} places to go to`);
      if (spawns && starts.length < spawns.length) list.push(`${spawns.length - starts.length} of the spawns are in a wall or closed off`);
      for (const [i, line] of lines.entries()) if (!reached(...line[0])) list.push(`line ${i} begins where one cannot walk to`);
      if (!find()) list.push(`no two places ${apart} m apart that do not see each other`);
      // Out through a hole in the walls
      const lo = area.min.map(v => v - wide), hi = area.max.map(v => v + wide), out = createFlow({ min: lo, max: hi, solids, radius: 0.3 });
      out.aim(...start);
      const edge = [];
      for (let k = 0.2; k < max(hi[0] - lo[0], hi[1] - lo[1]); k += 0.35) for (const s of [0, 1]) {
        edge.push([min(hi[0] - 0.1, lo[0] + k), s ? hi[1] - 0.1 : lo[1] + 0.1], [s ? hi[0] - 0.1 : lo[0] + 0.1, min(hi[1] - 0.1, lo[1] + k)]);
      }
      const hole = edge.find(([x, z]) => out.free(x, z) && out.distance(x, z) < Infinity);
      if (hole) list.push(`the map is not closed, one can walk out to ${hole.map(v => v.toFixed(1)).join(', ')}`);
      return list;
    }
  };
}
