// The same moves of the hands quicker or slower, for tuning. Only numbers, runs in Node. The format of the moves is described in moves.js
//   at(moves, 1.2, spec)   a fifth quicker. spec = mechanics of the weapon, it knows how quickly a hand goes when the moves do not say it
// Every move that takes time or has a speed needs a line here, the others are only moments
const time = i => (v, k) => v.map((x, n) => n === i && typeof x === 'number' ? x / k : x), speed = i => (v, k) => v.map((x, n) => n === i && typeof x === 'number' ? x * k : x), timed = (v, k) => v && { ...v, time: v.time / k };
const HOW = {
  hand: time(1), ease: (v, k) => time(2)([v[0], v[1], v[2] ?? 0.2], k), carry: (v, k) => Array.isArray(v) ? time(0)(v, k) : v / k, stow: (v, k) => v / k, lay: (v, k) => v / k,
  shift: timed, settle: timed, show: timed,
  push: speed(1), lid: speed(1), belt: speed(1), feed: speed(1), swing: speed(1), rod: speed(1), cock: (v, k) => v * k, lower: (v, k) => v * k,
  drag: (v, k, spec) => { const [to, by = spec.slide.hand] = [v].flat(); return [to, by * k]; }
};
export const at = (moves, k, spec) => k === 1 ? moves : moves.map(([t, what, value, ...rest]) => [t / k, what, HOW[what] && value !== undefined ? HOW[what](value, k, spec) : value, ...rest]);
