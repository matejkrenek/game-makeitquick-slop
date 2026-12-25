// How the end of a round is cut into a film (film.js): which views follow one another and how fast time runs. Only arithmetic, runs in Node
const { min, max, ceil } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
export const MOST = 6;             // s before the end that are shown at most
const LEAD = 2.4, EARLY = 0.5;     // s of them without a combo, before the beginning of one
export const EYES = 0.75;          // s before the end when the eyes are taken
const IMPACT = 0.07, FALL = 1.25;   // s after the end when they are left, after it when the film ends
const SHORT = { lead: 1.5, early: 0.2, most: 3.4, fall: 0.95 };   // the same in the montage of a match
const LONG = 3, SLOW = 0.3, SLOWER = 0.26;   // s of one view from the outside at most, how fast time runs at the shot and in the fall

// Which views follow one another: [{ from, to, view: 'eyes', 'who' or 'fall' }] in s of the round. end = when somebody fell, began = when the combo of the winner did, null = none. eyes = false: they are not worth looking through, short = for a montage
export function cutOf({ end, began = null, since = 0, until, eyes = true, short = false }) {
  const { lead, early, most, fall } = short ? SHORT : { lead: LEAD, early: EARLY, most: MOST, fall: FALL };
  const from = max(since, end - most, began === null ? end - lead : min(end - lead, began - early)), last = min(until, end + fall), cuts = [];
  const turn = eyes ? max(from, end - EYES) : end - 0.15, n = max(1, ceil((turn - from) / LONG - 0.15));
  if (turn - from > 0.3) for (let i = 0; i < n; i++) cuts.push({ view: 'who', from: mix(from, turn, i / n), to: mix(from, turn, (i + 1) / n) });
  const at = cuts.at(-1)?.to ?? from, seen = eyes ? min(last, end + IMPACT) : at;
  if (eyes) cuts.push({ view: 'eyes', from: at, to: seen });
  if (last - seen > 0.05) cuts.push({ view: 'fall', from: seen, to: last });
  return cuts;
}
// s that views take on the screen
export function lengthOf(cuts, end) { let s = 0; for (let t = cuts[0].from; t < cuts.at(-1).to; t += 1 / 120) s += 1 / 120 / paceOf(t, end); return s; }
// Which kills of a match are worth a montage: the last one always, then those with the most points, and of the same the ones with more moves. list = [{ points, moves }, ...] in their order, gives those that stay, in their order too
export const SCENES = 5, ROUNDS = 23;   // the most kills in a montage and rounds that can be seen once more after a match
export function bestOf(list, most = SCENES) {
  const worth = k => (k.points ?? 0) + (k.moves?.length ?? 0) * 0.1, stay = new Set([...list.slice(0, -1)].sort((a, b) => worth(b) - worth(a)).slice(0, most - 1));
  return list.filter((k, i) => stay.has(k) || i === list.length - 1);
}
// How healthy everybody was at the moment t. track = [{ t, hp: [...] }, ...], one for each time it changed
export function livesAt(track, t) { let now = track[0]; for (const one of track) { if (one.t > t) break; now = one; } return now?.hp ?? []; }
// How fast it runs at the moment t: as it was, slowly at the shot, more slowly when the other one begins to fall
export function paceOf(t, end) {
  if (t < end + IMPACT) return mix(1, SLOW, soft((t - end + 0.32) / 0.26));
  return mix(SLOWER, 0.85, soft((t - end - 0.16) / 0.4));
}
