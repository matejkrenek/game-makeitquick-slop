// Lines of a map: ways on which one move goes over into the next one, such as over a wall, under a duct, onto a box and with a flip off it. The opponent runs them, see brain.js.
// Only numbers, no three.js, runs in Node.
//   lines: [[[x, z], [x, z, 'vault'], [x, z, 'slide'], [x, z]], ...] of a map = points on the way, each with what is done from there towards the next one:
//     'vault' over the thing in front, or up onto it, 'jump', 'slide', 'roll' also over a thing, 'flip' = a jump and the flip in it, 'drop' = over an edge and a roll where it comes down
// The first point is on the ground, where one can walk to, and so should be the last one
//   const runner = createRunner(lines); runner.take(line); const go = runner.step(dt, me);   { x, z: which way, run, jump, slide, flip, roll } or null = it is over or did not work out
const { hypot, min } = Math, NEAR = 0.45, LATE = 1.1, LONG = 3;   // m to a point that is enough, s in which a move has to begin, s to a point at most without a move on the way

export const longOf = line => line.slice(1).reduce((sum, [x, z], i) => sum + hypot(x - line[i][0], z - line[i][1]), 0);

export function createRunner(lines = []) {
  const known = lines.map(points => ({ points, long: longOf(points), start: points[0], end: points.at(-1) }));
  let line = null, last = null, at = 0, what = '', since = 0, took = 0, begun = false;
  const stop = () => { line = null; what = ''; };
  const runner = {
    lines: known, stop,
    get on() { return !!line; },
    // Whether it stands on the ground between two moves, so it can as well do something else
    get loose() { return !what && at <= 1; },
    get done() { return last; },
    // The lines that begin near, the nearest first, never the one it ran last
    from(x, z, most = Infinity) { const far = l => hypot(l.start[0] - x, l.start[1] - z); return known.filter(l => l !== last && far(l) < most).sort((a, b) => far(a) - far(b)); },
    take(l) { line = last = l; at = 0; what = ''; since = took = 0; begun = false; },
    step(dt, me) {
      if (!line) return null;
      since += dt; took += dt;
      const go = { x: 0, z: 0, run: true, jump: false, slide: false, flip: null, roll: null }, { points } = line;
      let [x, z] = points[at];
      // There, or already past it on the way from the one before
      const [px, pz] = points[at - 1] ?? [me.x, me.z], bx = x - px, bz = z - pz, busy = me.vaulting || me.stunting;
      if (!busy && !(me.air && what === 'flip') && (hypot(x - me.x, z - me.z) < NEAR || at && (me.x - x) * bx + (me.z - z) * bz > 0 && hypot(x - me.x, z - me.z) < 2.2)) {
        if (at === points.length - 1) { stop(); return null; }
        what = points[at][2] ?? ''; begun = false; since = took = 0;
        [x, z] = points[++at];
      }
      const far = hypot(x - me.x, z - me.z) || 1, way = { x: (x - me.x) / far, z: (z - me.z) / far };
      go.x = way.x; go.z = way.z;
      if (busy) { took = 0; if (what !== 'flip' || me.stunting) what = ''; return go; }
      if (what) {
        if (what === 'vault') { if (me.over(way.x, way.z)) go.jump = true; }
        else if (what === 'jump') { if (me.air) what = ''; else go.jump = true; }
        else if (what === 'slide') { if (me.sliding) what = ''; else go.slide = !me.air && me.speed > 4; }
        else if (what === 'roll') { if (!me.air) go.roll = way; }
        else if (what === 'drop') { if (me.air) go.roll = way; }
        else if (what === 'flip') { if (!me.air) go.jump = !begun; else { begun = true; go.flip = way; } if (begun && !me.air) what = ''; }
        if (since > LATE) what = '';
      }
      if (took > LONG + min(3, far / 4)) { stop(); return null; }
      return go;
    }
  };
  return runner;
}
