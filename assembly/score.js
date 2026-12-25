// A score of hands and things over the time: who moves where and when, what the weapon does and what is heard. Only data and numbers, runs in Node.
//   const s = createScore();
//   s.go('slide', { to: [x, y, z], turn: [yaw, pitch, roll], in: 0.5 });     from the cursor `s.t`, which stays. s.wait(0.5) moves it
// A thing goes from wherever it is then, also in the middle of another way, so ways that overlap run into one another without a stop.
// go(): to = metres in the world, or in the space of the thing `on`; turn = degrees, yaw to the left, pitch of the muzzle up, roll of the top to the left, or a quaternion [x, y, z, w]; in = s; late = how much later it begins than the cursor;
//   arc = [x, y, z] metres it bows out on the way; what is not given stays as it was the last time it was said
// hand('right', 'pistol', 0.4, { free, late }) = a grip and how long the hand goes there; cue(what, value, late) = everything else; line(name, to, in, late) = a number that follows the same rule, such as the way of the slide in mm
// act('Pull the magazine out', [0, 1], 'left', () => {...}) = what is said inside is done by the player: the time stands at its beginning until the mouse goes that way, [0, 1] = towards the player, null = a click. side = the hand it is seen at. What follows goes into {0}, {1}... of the text
const { max, min } = Math;

// From rest to rest without a jerk, a hand slows down longer than it speeds up
export const ease = k => { k = max(0, min(1, k)); k = 1 - (1 - k) ** 1.16; return k * k * k * (10 + k * (6 * k - 15)); };

export function createScore() {
  const s = {
    t: 0, ways: [], lines: {}, cues: [], chapters: [], acts: [],
    wait(d) { s.t += d; return s; },
    chapter(name) { s.chapters.push({ t: s.t, name }); return s; },
    go(thing, { to, turn, on, in: time = 0.4, late = 0, arc = null, lead = 0.88 } = {}) {
      const last = s.ways.findLast(w => w.thing === thing), stays = last && (on ?? last.on) === last.on;
      s.ways.push({ thing, t: s.t + late, time, to: to ?? (stays ? last.to : [0, 0, 0]), turn: turn ?? (stays ? last.turn : [0, 0, 0]), on: on === undefined ? last?.on ?? '' : on, arc, lead });
      return s;
    },
    line(name, to, time = 0.2, late = 0) { (s.lines[name] ??= []).push({ t: s.t + late, time, to }); return s; },
    hand(side, grip, time = 0.35, { late = 0, free = false } = {}) { s.cues.push({ t: s.t + late, what: 'hand', value: [side, grip, time, free] }); return s; },
    act(text, way, side, does, ...fill) { const t = s.t; does(); s.acts.push({ t, end: s.t, text, with: fill, way, side }); return s; },
    cue(what, value, late = 0) { s.cues.push({ t: s.t + late, what, value }); return s; },
    // Everything in the order of time. What was written first stays first at the same moment
    done() {
      const sort = list => list.map((x, i) => [x, i]).sort(([a, i], [b, j]) => a.t - b.t || i - j).map(([x]) => x);
      s.ways = sort(s.ways); s.cues = sort(s.cues);
      for (const name in s.lines) s.lines[name] = sort(s.lines[name]);
      return { ways: s.ways, lines: s.lines, cues: s.cues, chapters: s.chapters, acts: s.acts, length: s.t };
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

// The time of a score. It runs by itself between the acts, inside of one it goes as far as the player has pushed: push(0.2) = a fifth of the act. Nearly at its end the act finishes by itself.
//   const clock = createClock(score); clock.update(dt); clock.t, clock.speed = seconds of the score in one of the world; clock.act = the one that waits or goes on, k = 0 to 1 how much of it is pushed; clock.alone = true does the acts too
const BEFORE = 1e-4, QUICK = 1.7, ENOUGH = 0.86, EARLY = 0.2;
export function createClock({ acts }) {
  let at = 0;
  const clock = {
    t: 0, speed: 1, k: 0, alone: false,
    get act() { const a = acts[at]; return a && clock.t >= a.t - BEFORE - 1e-9 ? a : null; },
    // The act that is on, or so near that a quick player is already pushing
    get near() { const a = acts[at]; return a && clock.t >= a.t - EARLY ? a : null; },
    // Back only to where the hand is by now
    push(by) { const a = clock.near; if (a) clock.k = min(1, max(clock.k + by, min(clock.k, max(0, (clock.t - a.t) / (a.end - a.t))))); },
    update(dt) {
      const { t, act } = clock;
      if (!act) { const next = acts[at]; clock.t = next ? min(t + dt, max(t, next.t - BEFORE)) : t + dt; }
      else {
        const long = act.end - act.t;
        if (clock.alone) clock.k = 1;
        const left = act.t + clock.k * long - t;
        if (clock.k >= ENOUGH) clock.t += dt * (clock.alone ? 1 : 1.35);
        else if (clock.k > 0) clock.t += max(0, min(QUICK * dt, left * (1 - Math.exp(-dt * 20))));
        if (clock.t >= act.end) { at++; clock.k = 0; const next = acts[at]; if (next) clock.t = min(clock.t, next.t - BEFORE); }
      }
      clock.speed = dt > 0 ? (clock.t - t) / dt : 1;
    }
  };
  return clock;
}
