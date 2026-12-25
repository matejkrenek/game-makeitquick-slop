// A score of hands and things over the time: who moves where and when, what the weapon does and what is heard. Only data and numbers, runs in Node.
//   const s = createScore();
//   s.go('slide', { to: [x, y, z], turn: [yaw, pitch, roll], in: 0.5 });     from the cursor `s.t`, which stays. s.wait(0.5) moves it
// A thing goes from wherever it is then, also in the middle of another way, so ways that overlap run into one another without a stop.
// go(): to = metres in the world, or in the space of the thing `on`; turn = degrees, yaw to the left, pitch of the muzzle up, roll of the top to the left, or a quaternion [x, y, z, w]; in = s; late = how much later it begins than the cursor;
//   arc = [x, y, z] metres it bows out on the way; what is not given stays as it was the last time it was said
// hand('right', 'pistol', 0.4, { free, late }) = a grip and how long the hand goes there; cue(what, value, late) = everything else; line(name, to, in, late) = a number that follows the same rule, such as the way of the slide in mm
const { max, min } = Math;

// From rest to rest without a jerk, a hand slows down longer than it speeds up
export const ease = k => { k = max(0, min(1, k)); k = 1 - (1 - k) ** 1.16; return k * k * k * (10 + k * (6 * k - 15)); };

export function createScore() {
  const s = {
    t: 0, ways: [], lines: {}, cues: [], chapters: [],
    wait(d) { s.t += d; return s; },
    chapter(name) { s.chapters.push({ t: s.t, name }); return s; },
    go(thing, { to, turn, on, in: time = 0.4, late = 0, arc = null, lead = 0.88 } = {}) {
      const last = s.ways.findLast(w => w.thing === thing), stays = last && (on ?? last.on) === last.on;
      s.ways.push({ thing, t: s.t + late, time, to: to ?? (stays ? last.to : [0, 0, 0]), turn: turn ?? (stays ? last.turn : [0, 0, 0]), on: on === undefined ? last?.on ?? '' : on, arc, lead });
      return s;
    },
    line(name, to, time = 0.2, late = 0) { (s.lines[name] ??= []).push({ t: s.t + late, time, to }); return s; },
    hand(side, grip, time = 0.35, { late = 0, free = false } = {}) { s.cues.push({ t: s.t + late, what: 'hand', value: [side, grip, time, free] }); return s; },
    cue(what, value, late = 0) { s.cues.push({ t: s.t + late, what, value }); return s; },
    // Everything in the order of time. What was written first stays first at the same moment
    done() {
      const sort = list => list.map((x, i) => [x, i]).sort(([a, i], [b, j]) => a.t - b.t || i - j).map(([x]) => x);
      s.ways = sort(s.ways); s.cues = sort(s.cues);
      for (const name in s.lines) s.lines[name] = sort(s.lines[name]);
      return { ways: s.ways, lines: s.lines, cues: s.cues, chapters: s.chapters, length: s.t };
    }
  };
  return s;
}

// Where a number is at the time t and how quickly it moves, per second. null = nobody holds it yet
export function lineAt(list, t) {
  const at = time => { let v = null; for (const l of list) { if (time < l.t) break; v = v === null || !l.time ? l.to : v + (l.to - v) * ease((time - l.t) / l.time); } return v; };
  const now = at(t), before = at(t - 0.004);
  return now === null ? null : { x: now, v: before === null ? 0 : (now - before) / 0.004 };
}
