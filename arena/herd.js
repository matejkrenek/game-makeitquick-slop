// Where the zombies of the host are, for a game that only shows them: short messages many times a second, and between them a movement as smooth as the connection allows. No three.js here, runs in Node too.
//   the host: party.herd(pack(enemies.live));   the others: herd.add(time, list, now); in every picture for (const [id, s] of herd.at(now)) ...
// A zombie is known to all by one number `net`, given by the host in the order they came. One that is no longer in the messages is gone
const KEYS = ['net', 'x', 'y', 'z', 'yaw', 'climb', 'hunch', 'runs'], MOUNT = 5, CM = 100, { round, max, min, PI } = Math;
const turn = d => d - 2 * PI * round(d / (2 * PI));
export const MANY = 48;   // zombies in one message at most

// Whole numbers are short on the way: cm, 1/100 rad. One that gets onto a thing has five more: high, edge, far, over, deep of `mount`, see 3d/moves/clamber.js of the engine, `climb` is how far it is then. The last one: 1 = it runs, 2 = it hangs from the ceiling, 4 = it leaps
export const pack = list => list.map(({ net, x, y, z, yaw, climb = 1, hunch = 0, runs = false, over = 0, leaps = 0, mount = null }) => [net, round(x * CM), round(y * CM), round(z * CM), round(turn(yaw) * CM), round(climb * CM), round(hunch * CM), +runs + 2 * (over > 0.5) + 4 * (leaps > 0.5), ...mount ? [round(mount.high * CM), round(mount.edge * CM), round(mount.far * CM), +mount.over, round(mount.deep * CM)] : []]);
// What came from another browser, null = it is not what it should be
export function unpack(list) {
  if (!Array.isArray(list) || list.length > MANY || !list.every(l => Array.isArray(l) && (l.length === KEYS.length || l.length === KEYS.length + MOUNT) && l.every(v => Number.isInteger(v)) && l[0] >= 0 && l.slice(1).every(v => Math.abs(v) < 50000))) return null;
  return new Map(list.map(([net, x, y, z, yaw, climb, hunch, runs, high = 0, edge, far, over, deep]) => [net, { x: x / CM, y: y / CM, z: z / CM, yaw: yaw / CM, climb: max(0, min(1, climb / CM)), hunch: hunch / CM, runs: !!(runs & 1), over: runs >> 1 & 1, leaps: runs >> 2 & 1, mount: high ? { high: max(-4, min(4, high / CM)), edge: max(0, min(1, edge / CM)), far: max(0, min(3, far / CM)), over: !!over, deep: max(0, min(1, deep / CM)) } : null }]));
}

export function createHerd(createTrail) {
  const clock = createTrail();   // it only finds out how late the picture has to be
  let kept = [];                 // { time, all: Map }, the oldest first
  return {
    get delay() { return clock.delay; },
    // time = when it was so, now = when it came
    add(time, all, now) {
      if (!all || !Number.isFinite(time) || kept.some(k => k.time === time)) return;
      clock.add(time, { t: time }, now);
      kept.push({ time, all }); kept.sort((a, b) => a.time - b.time);
      while (kept.length > 40) kept.shift();
    },
    // The newest message of all, null = none has come yet
    get newest() { return kept.at(-1) ?? null; },
    // Where they are now, with the speed vx and vz in m/s. Everybody who was in the last message known for that moment
    at(now) {
      const t = clock.at(now)?.t, found = new Map();
      if (t === undefined || !kept.length) return found;
      let i = kept.length - 1;
      while (i > 0 && kept[i].time > t) i--;
      const a = kept[i], b = kept[i + 1] ?? null, before = b ? a : kept[i - 1] ?? null, after = b ?? a;
      for (const [net, s] of a.all) {
        const p = before?.all.get(net), q = after.all.get(net);
        if (!p || !q || after === before) { found.set(net, { ...s, vx: 0, vz: 0 }); continue; }
        const gap = after.time - before.time, k = max(0, min(b ? 1 : 1 + 0.1 / gap, (t - before.time) / gap)), one = { ...s, vx: (q.x - p.x) / gap, vz: (q.z - p.z) / gap };   // when nothing comes it goes on for a moment
        for (const key of ['x', 'y', 'z', 'hunch', 'climb']) one[key] = p[key] + (q[key] - p[key]) * k;
        if (!p.mount !== !q.mount || p.mount && q.climb < p.climb) one.climb = p.mount ? min(1, p.climb + (1 - p.climb) * k) : 1;   // it has just begun or is up there already
        one.climb = max(0, min(1, one.climb)); one.yaw = p.yaw + turn(q.yaw - p.yaw) * k;
        found.set(net, one);
      }
      return found;
    },
    clear() { kept = []; }
  };
}
