// How the end of a round is cut into a film (film.js): which views follow one another and how fast time runs. Only arithmetic, runs in Node
const { min, max, ceil } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
export const MOST = 6;             // s before the end that are shown at most
const LEAD = 2.4, EARLY = 0.5;     // s of them without a combo, before the beginning of one
export const EYES = 0.75;          // s before the end when the eyes are taken
const IMPACT = 0.07, FALL = 1.25;   // s after the end when they are left, after it when the film ends
const LONG = 3, SLOW = 0.3, SLOWER = 0.26;   // s of one view from the outside at most, how fast time runs at the shot and in the fall

// Which views follow one another: [{ from, to, view: 'eyes', 'who' or 'fall' }] in s of the round. end = when somebody fell, began = when the combo of the winner did, null = none. eyes = false: they are not worth looking through
export function cutOf({ end, began = null, since = 0, until, eyes = true }) {
  const from = max(since, end - MOST, began === null ? end - LEAD : min(end - LEAD, began - EARLY)), last = min(until, end + FALL), cuts = [];
  const turn = eyes ? max(from, end - EYES) : end - 0.15, n = max(1, ceil((turn - from) / LONG - 0.15));
  if (turn - from > 0.3) for (let i = 0; i < n; i++) cuts.push({ view: 'who', from: mix(from, turn, i / n), to: mix(from, turn, (i + 1) / n) });
  const at = cuts.at(-1)?.to ?? from, seen = eyes ? min(last, end + IMPACT) : at;
  if (eyes) cuts.push({ view: 'eyes', from: at, to: seen });
  if (last - seen > 0.05) cuts.push({ view: 'fall', from: seen, to: last });
  return cuts;
}
// How fast it runs at the moment t: as it was, slowly at the shot, more slowly when the other one begins to fall
export function paceOf(t, end) {
  if (t < end + IMPACT) return mix(1, SLOW, soft((t - end + 0.32) / 0.26));
  return mix(SLOWER, 0.85, soft((t - end - 0.16) / 0.4));
}
