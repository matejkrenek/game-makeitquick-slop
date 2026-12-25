// Rounds of a duel as numbers: who has how many points and what goes on now. Points come only for a kill, a combo before it multiplies them (arena/combo.js). Runs in Node.
//   const match = createMatch(); match.update(dt); match.won('me' | 'foe', combo.play(), by); match.phase
// With `onFallen` the next round can wait while something else is shown, such as the end once more (film.js): it returns true and match.go() goes on, phase is 'replay' meanwhile
// With more than two there are 'rival', 'third' and 'fourth' too, everybody against everybody: a kill pays at once and the round goes on until one is left, won(who, play, by, true). who = null: nobody gets anything for it. In teams 'me' and 'foe' are the sides, and the last value of won() is who of them did it. leave() ends a round in which nobody else has to fall
// With `follows` somebody else decides, the host of a duel with friends: take(n, points) a round, fell(points, who, play, by, goesOn, hand) when somebody did, as won() has it, finish() at the end. onRound(n, whether it is the first one here), points = { me, foe, ... } of the sides that play
// The value after the hand is who fell. men = what each fighter did in this match, for the scoreboard: a kill that pays nobody is only a death
import { PLAIN, pointsOf } from '../arena/combo.js';

export const OTHERS = ['foe', 'rival', 'third', 'fourth'], SIDES = ['me', ...OTHERS];   // everybody against everybody, in this order
const none = () => ({ points: 0, kills: 0, deaths: 0 }), nobody = () => Object.fromEntries([...SIDES, 'mate'].map(id => [id, none()])), zeros = () => Object.fromEntries(SIDES.map(id => [id, 0]));
export const FIRST_TO = 1000, READY = 1.6, AFTER = 1.5;   // points to win unless the player chose others, s before a round starts, s after somebody fell

export function createMatch({ onRound = () => {}, onFight = () => {}, onEnd = () => {}, onFallen = () => false } = {}) {
  let left = 0;
  const match = {
    phase: 'idle',   // idle, ready = both stand and wait, fight, fallen = somebody lies there, replay = it is shown once more, done
    to: FIRST_TO,    // points that win
    round: 0, ...zeros(), kills: zeros(), follows: false, men: nobody(),   // me, foe and the others of SIDES = points
    last: null,      // the last kill: { who: one of SIDES or 'mate', points, times: what the combo multiplied them by, by: 'head', 'melee' or '', see FINISH in arena/combo.js, ago: s before it when its combo began, moves: ids of STYLES in arena/style.js }
    get left() { return left; },
    // Who has the most points, null = more of them have the same
    get first() { const most = Math.max(...SIDES.map(who => match[who])), all = SIDES.filter(who => match[who] === most); return all.length === 1 ? all[0] : null; },
    start() { Object.assign(match, { round: 0, ...zeros() }); next(); },
    // play = the combo it came from, see play() there, none = a kill without one. by = what the last hit was, see finishOf() there, goesOn = there are still two sides that fight
    won(who, play = PLAIN, by = '', goesOn = false, hand = who, whom = null) {
      if (match.phase !== 'fight') return false;
      const points = who ? pointsOf(play.times, { by }) : 0;
      if (who) match[who] += points;
      fallen(who, points, play, by, goesOn, hand, whom);
      return true;
    },
    leave() { if (match.phase === 'fight') { match.phase = 'fallen'; left = 0; } },
    // more = { kills, men } so far, of a match that this player may have come into later
    take(round, points, more = {}) { const first = round === 1 || match.phase === 'idle' || match.phase === 'done'; Object.assign(match, { round, ...zeros(), ...points }); ready(first, more); },
    fell(points, who, play = PLAIN, by = '', goesOn = false, hand = who, whom = null) { const more = who ? Math.max(0, points[who] - match[who]) : 0; Object.assign(match, points); fallen(who, more, play, by, goesOn, hand, whom); },
    finish() { match.phase = 'done'; onEnd(match.first === 'me'); },
    update(dt) {
      if (match.phase !== 'ready' && match.phase !== 'fallen') return;
      if ((left -= dt) > 0) return;
      if (match.phase === 'ready') { match.phase = 'fight'; onFight(); return; }
      if (onFallen()) match.phase = 'replay'; else match.go();
    },
    // After somebody fell. Who follows waits for the other one
    go() {
      if (match.phase !== 'fallen' && match.phase !== 'replay') return;
      if (match.follows) { match.phase = 'replay'; return; }
      if (match.first && match[match.first] >= match.to) match.finish(); else next();
    }
  };
  function fallen(who, points, play, by, goesOn = false, hand = who, whom = null) { if (who) { match.kills[who]++; match.men[hand].kills++; match.men[hand].points += points; } if (whom) match.men[whom].deaths++; match.last = { who: hand, points, by, ...play }; if (goesOn) return; match.phase = 'fallen'; left = AFTER; }
  function ready(first = match.round === 1, more = {}) { if (first) { match.kills = zeros(); match.men = nobody(); } Object.assign(match.kills, more.kills); Object.assign(match.men, more.men); match.last = null; match.phase = 'ready'; left = READY; onRound(match.round, first); }
  function next() { match.round++; ready(); }
  return match;
}
