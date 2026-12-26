// How the film at the end of a zombie game is cut (film.js): which views follow one another in a scene and how fast time runs in each. Only arithmetic, runs in Node
//   const cuts = cutsOf(scene, since, until);   scene = one of scenesOf() in moments.js. Gives [{ view, from, to, ... }] in s of the game, one right after another
//   views of a kill: 'low' = whoever shoots, from near the ground, 'eyes' = through their eyes, 'bullet' = with the bullet to the zombie, 'fall' = the zombie goes down
//   views of a fall: 'eyes', 'them' = through the eyes of a zombie that comes, 'down' = from the ground up at those who stand over, 'above' = from over it all, the camera rises
//   paceAt(cut, t) = how fast time runs then, lengthOf(cuts) = s they take on the screen
export const FELL = 1.95, BEFORE = 2.6;    // s after a fall and before it that are kept
export const DIES = 0.95;                  // s after the last kill
const { min, max } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const LEAD = 1.5, TAKES = 0.6, LONG = 2.8, FLIES = 0.045, STRIKES = 0.05;   // s before the first kill, of them through the eyes, s through the eyes at most, s of the game in which a bullet flies and is seen to strike
const DIP = 0.3, BEFORE_DIP = 0.16, AFTER_DIP = 0.2;                       // how slowly a kill before the last one goes, s around it

// Too short pieces belong to the one before them
function joined(list, since, until) {
  const cuts = [];
  for (const cut of list) {
    const from = max(since, cuts.at(-1)?.to ?? cut.from), to = min(until, cut.to);
    if (to - from < (cut.least ?? 0.12)) { if (cuts.length && to > from) cuts.at(-1).to = to; continue; }
    cuts.push({ ...cut, from, to });
  }
  return cuts;
}
export function cutsOf({ kind, t, from = t, kills = [], eyes = true, bullet = false, short = false }, since, until) {
  if (kind === 'fall') {
    const lead = short ? 1.1 : BEFORE, seen = eyes ? 'eyes' : 'low';
    return joined([
      { view: seen, from: t - lead, to: t - (short ? 0.7 : 1), pace: [1, 0.8] },
      { view: 'them', from: t - 1, to: t - 0.28, pace: [0.62, 0.42] },
      { view: seen, from: t - 0.28, to: t + 0.06, pace: [0.45, 0.2] },
      { view: 'down', from: t + 0.06, to: t + (short ? 0.95 : 0.9), pace: [0.36, 0.55] },
      ...short ? [] : [{ view: 'above', from: t + 0.9, to: t + FELL, pace: [0.5, 0.28] }]
    ], since, until);
  }
  const first = from - TAKES, takes = max(first, t - LONG), ends = bullet ? t - FLIES : t + 0.05;
  return joined([
    ...eyes ? [] : [{ view: 'low', from: max(from - LEAD, t - LONG - 1), to: ends, pace: [0.9, 0.4], slow: kills }],
    ...eyes && !short ? [{ view: 'low', from: takes - (LEAD - TAKES), to: takes, pace: [0.85, 0.6] }] : [],
    ...eyes ? [{ view: 'eyes', from: takes, to: ends, pace: [0.9, 0.42], slow: kills }] : [],
    ...bullet ? [{ view: 'bullet', from: t - FLIES, to: t + STRIKES, hits: t, pace: [0.055, 0.12], least: 0.02 }] : [],
    { view: 'fall', from: t, to: t + DIES, pace: [0.2, 0.75] }
  ], since, until);
}
export function paceAt({ from, to, pace: [a, b], slow = [], hits }, t) {
  if (hits !== undefined) return t < hits ? a : b;
  let pace = mix(a, b, soft((t - from) / (to - from || 1)));
  for (const k of slow) if (k < to - 0.02) pace = min(pace, mix(DIP, 1, t < k ? soft((k - t) / BEFORE_DIP) : soft((t - k - 0.04) / AFTER_DIP)));
  return pace;
}
export function lengthOf(cuts) { let s = 0; for (const cut of cuts) { const n = max(1, Math.ceil((cut.to - cut.from) * 240)), step = (cut.to - cut.from) / n; for (let i = 0; i < n; i++) s += step / paceAt(cut, cut.from + (i + 0.5) * step); } return s; }
