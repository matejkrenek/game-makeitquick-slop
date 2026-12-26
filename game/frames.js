// How evenly the pictures came, from the first one of a game to now. No DOM here, runs in Node too.
//   const frames = createFrames(); frames.add(0.0056)   // seconds of one picture
//   frames.average, frames.low(0.01), frames.slowest     // pictures per second, per second in the slowest 1 % of them, seconds of the slowest one
// The whole game is in at most COLUMNS columns: once they are full, every two become one and a new one takes twice as long. Nothing is allocated while the game runs
export const COLUMNS = 120;
const { ceil, floor, max, min } = Math, FIRST = 0.1, FINE = 0.0001, BINS = 1001;   // seconds of a column at the beginning and of a bin. The last bin has everything over 0.1 s

export function createFrames() {
  const many = new Uint32Array(BINS), long = new Float64Array(BINS);
  const count = new Uint32Array(COLUMNS), time = new Float64Array(COLUMNS), worst = new Float64Array(COLUMNS);
  const frames = {
    count: 0, time: 0, slowest: 0, used: 0,   // used = columns with something in them
    clear() { for (const a of [many, long, count, time, worst]) a.fill(0); frames.count = frames.time = frames.slowest = frames.used = 0; span = FIRST; },
    add(s) {
      if (!(s > 0)) return;
      const bin = min(BINS - 1, floor(s / FINE));
      many[bin]++; long[bin] += s;
      frames.count++; frames.time += s; frames.slowest = max(frames.slowest, s);
      if (!frames.used || time[frames.used - 1] >= span) { if (frames.used === COLUMNS) halve(); frames.used++; }
      const i = frames.used - 1;
      count[i]++; time[i] += s; worst[i] = max(worst[i], s);
    },
    get average() { return frames.count ? frames.count / frames.time : 0; },
    low(share) {
      const wanted = ceil(frames.count * share);
      let left = wanted, sum = 0;
      for (let i = BINS - 1; i >= 0 && left; i--) if (many[i]) { const n = min(left, many[i]); sum += long[i] / many[i] * n; left -= n; }
      return sum ? wanted / sum : 0;
    },
    // Pictures per second in a column, and in its slowest picture
    at: i => count[i] / time[i],
    dip: i => 1 / worst[i]
  };
  let span = FIRST;
  function halve() {
    for (let i = 0; i < COLUMNS / 2; i++) { const a = i * 2, b = a + 1; count[i] = count[a] + count[b]; time[i] = time[a] + time[b]; worst[i] = max(worst[a], worst[b]); }
    for (const a of [count, time, worst]) a.fill(0, COLUMNS / 2);
    frames.used = COLUMNS / 2; span *= 2;
  }
  return frames;
}

// How long the last picture took, null = it does not count: the game was paused, hidden or has just begun. dt = seconds by the loop, never more than MOST, now = ms of the clock that the loop goes by
export function createClock() {
  const MOST = 0.1;
  let last = null, away = false;
  return {
    hide() { away = true; },
    took(dt, now) {
      const real = last === null ? null : (now - last) / 1000, hidden = away;
      last = now; away = false;
      if (real === null || hidden) return null;
      return dt >= MOST ? real >= MOST - 0.002 && real < 3 ? real : null : Math.abs(real - dt) < 0.002 ? real : null;
    }
  };
}

// Of the game that is played now, see hud-fps in ui/play.js. A new match or a new game against zombies clears it
export const frames = createFrames();
