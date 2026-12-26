// How the film at the end of a zombie game is cut (film.js): which views follow one another in a scene. Time runs as it did in the game, never slower. Only arithmetic, runs in Node
//   const cuts = cutsOf(scene, since, until);   scene = one of scenesOf() in moments.js. Gives [{ view, from, to }] in s of the game, one right after another
//   views of a kill: 'low' = whoever shoots, from near the ground, 'eyes' = through their eyes, 'fall' = the zombie goes down
//   views of a fall: 'eyes', 'them' = through the eyes of a zombie that comes, 'down' = from the ground up at those who stand over, 'above' = from over it all, the camera rises
//   lengthOf(cuts) = s they take
export const FELL = 2.4, BEFORE = 3;       // s after a fall and before it that are kept
export const DIES = 1.5;                   // s after the last kill
const { min, max } = Math;
const LEAD = 1.2, TAKES = 0.6, LONG = 2.8, SEEN = 0.12, LEAST = 0.4;   // s from near the ground, s through the eyes before the first kill and at most, s for which a hit is seen through them, a shorter piece belongs to the one before it

function joined(list, since, until) {
  const cuts = [];
  for (const cut of list) {
    const from = max(since, cuts.at(-1)?.to ?? cut.from), to = min(until, cut.to);
    if (to - from < LEAST) { if (cuts.length && to > from) cuts.at(-1).to = to; continue; }
    cuts.push({ ...cut, from, to });
  }
  return cuts;
}
export function cutsOf({ kind, t, from = t, eyes = true, short = false }, since, until) {
  if (kind === 'fall') return joined([
    { view: eyes ? 'eyes' : 'low', from: t - (short ? 1.8 : BEFORE), to: t - (short ? 0.9 : 1.1) },
    { view: 'them', from: t - (short ? 0.9 : 1.1), to: t },
    { view: 'down', from: t, to: t + 1.1 },
    ...short ? [] : [{ view: 'above', from: t + 1.1, to: t + FELL }]
  ], since, until);
  const takes = max(from - TAKES, t - LONG), begins = short ? takes : takes - LEAD;
  return joined([
    ...eyes ? [{ view: 'low', from: begins, to: takes }, { view: 'eyes', from: takes, to: t + SEEN }] : [{ view: 'low', from: begins, to: t + SEEN }],
    { view: 'fall', from: t + SEEN, to: t + DIES }
  ], since, until);
}
export const lengthOf = cuts => cuts.length ? cuts.at(-1).to - cuts[0].from : 0;
