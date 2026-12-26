// Combos: moves right after each other multiply the points of the kill that comes out of them. Only data and arithmetic, runs in Node.
//   const combo = createCombo(); combo.did('slide'); combo.update(dt, { busy, real }); combo.times; combo.play(); combo.drop();
// What each move adds is `combo` in STYLES of style.js, the same table that fills Focus. Points come only for a kill, a move alone brings none
import { STRIKES } from './strikes.js';
import { STYLES } from './style.js';

// Whoever repeats loses the combo: the third trick of one kind in a row, or a sequence of two or three tricks right after itself (flip, roll, flip, roll). Jumps between them do not count, and a frontflip and a backflip are the same kind. Until something else comes, more of the same brings nothing.
// Moves with `chains` in STYLES are the exception: when a repeated sequence is made only of them, it goes on, so one can go from wall to wall. They still add less each time, so they keep a combo and hardly raise it
// lasts = s from the end of a move to the next one or to the kill. The same kind again in one combo adds `again` of what it did before and leaves `fewer` of the time, so nobody keeps a combo by one key. holds = share of the time that a move with `chains` always leaves
export const COMBO = { most: 4, lasts: 3, again: 0.5, fewer: 0.6, holds: 0.5 };
export const KILL = 75;    // points for one without a combo, in a duel. Kinds of dummies have their own, see waves.js
// What the last hit was, if it brings more: times = on top of the combo, short and many = what the screen says. Only one counts, a kick into the head is a kick
export const FINISH = {
  head: { times: 1.5, short: 'headshot', many: 'headshots' },
  melee: { times: 2, short: 'melee', many: 'melee kills' }
};
const MOVES = 12;          // of one combo that are remembered

const tenths = v => Math.round(v * 10) / 10;
export const pointsOf = (times, { by = '', base = KILL } = {}) => Math.round(base * times * (FINISH[by]?.times ?? 1));
// weapon = of the last hit, or the id of a strike from near: a kick, a push, a blow with the pistol. '' = nothing special
export const finishOf = (weapon, part) => Object.hasOwn(STRIKES, weapon) ? 'melee' : part === 'head' ? 'head' : '';
// Of match.last, for a title
export const finishName = ({ by }) => by && FINISH[by].short[0].toUpperCase() + FINISH[by].short.slice(1);
// What another browser says about a combo: { times, ago, moves: ids }, whatever is wrong is a kill without one
export function playOf(d) {
  if (!d || !Number.isFinite(d.times) || !Number.isFinite(d.ago)) return PLAIN;
  const moves = (Array.isArray(d.moves) ? d.moves : []).filter(id => typeof id === 'string' && Object.hasOwn(STYLES, id)).slice(0, MOVES);
  return { times: tenths(Math.max(1, Math.min(COMBO.most, d.times))), ago: Math.max(0, Math.min(30, d.ago)), moves };
}
export const PLAIN = Object.freeze({ times: 1, ago: 0, moves: Object.freeze([]) });
export const trickOf = id => STYLES[id].trick ?? STYLES[id].name;
export const kindOf = id => STYLES[id].kind ?? id;
const NAMES = { flip: 'Flip', roll: 'Roll' };
// Whether every move of this kind may be repeated
export const chains = kind => Object.keys(STYLES).every(id => kindOf(id) !== kind || !!STYLES[id].chains);
// Whether the end of a list of kinds only repeats what was just before it. free = kinds that may do it among themselves
export const repeats = (list, free = () => false) => [[1, 3], [2, 2], [3, 2]].some(([long, times]) => list.length >= long * times && !list.slice(-long).every(free) && list.slice(-long * (times - 1)).every((k, i) => k === list[list.length - long * times + i]));

// onStep(times, n: how many different kinds are in it, more: how much it added), onWarn(kind) = one more of this kind would end it, onLost(times, repeated) = the time ran out, the player fell or only repeated, longer() = s more than COMBO.lasts
export function createCombo({ longer = () => 0, onStep = () => {}, onWarn = () => {}, onLost = () => {} } = {}) {
  let sum = 1, left = 0, most = COMBO.lasts, age = 0, moves = [], used = {}, trail = [], idle = 0, risk = null;   // trail = kinds in their order, idle = s since the last one
  const empty = () => { sum = 1; left = age = 0; moves = []; used = {}; risk = null; }, clear = () => { empty(); trail = []; };
  const end = (repeated, wipe) => { const t = combo.times, was = moves.length; wipe(); if (was) onLost(t, repeated); };
  const combo = {
    get on() { return moves.length > 0; },
    get times() { return tenths(sum); },
    get left() { return moves.length ? Math.min(1, left / most) : 0; },   // 0 to 1, how much of the time is left
    get moves() { return moves; },   // [{ id, more: what it added, at: s of the combo }], the first one first
    get risk() { return risk && (NAMES[risk] ?? trickOf(risk)); },   // null, or the name of what would end the combo if it came next
    // A move begins
    did(id) {
      const s = STYLES[id];
      if (!s?.combo || s.follows && !moves.length) return 0;
      const kind = kindOf(id), n = used[kind] ?? 0, was = combo.times, time = (COMBO.lasts + longer()) * Math.max(COMBO.fewer ** n, chains(kind) ? COMBO.holds : 0);
      idle = 0;
      if (!s.follows) {
        trail = [...trail, kind].slice(-6);
        if (repeats(trail, chains)) { end(true, empty); return 0; }
      }
      used[kind] = n + 1;
      sum = Math.min(COMBO.most, sum + s.combo * COMBO.again ** n);
      if (time > left) left = most = time;
      const more = tenths(combo.times - was);
      moves.push({ id, more, at: age });
      if (moves.length > MOVES) moves.splice(1, 1);   // the first one says when it began
      onStep(combo.times, Object.keys(used).length, more);
      const before = risk;
      risk = [...new Set(trail)].find(k => repeats([...trail, k], chains)) ?? null;
      if (risk && risk !== before) onWarn(risk);
      return more;
    },
    // dt = time of the player, busy = a move still goes on, the time waits for its end. real = time of the watch, without the slow motion
    update(dt, { busy = false, real = dt } = {}) {
      if (!moves.length) { if (trail.length && !busy && (idle += dt) > COMBO.lasts + longer()) trail = []; return; }
      age += real;
      if (!busy && (left -= dt) <= 0) combo.drop();
    },
    // The kill takes this: how many times the points, s since the combo began, ids of its moves. The combo goes on, so more kills may come out of it
    play: () => moves.length ? { times: combo.times, ago: Math.round(age * 1000) / 1000, moves: moves.map(m => m.id) } : PLAIN,
    // The player fell or was too slow
    drop() { end(false, clear); },
    clear
  };
  return combo;
}
// Whether a move of somebody still goes on
export const moving = person => !!(person.sliding || person.dodging || person.stunting || person.vault || person.wallrun);
