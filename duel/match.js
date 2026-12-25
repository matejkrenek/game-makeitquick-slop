// Rounds of a duel as numbers: who has how many points and what goes on now. Points come only for a kill, a combo before it multiplies them (arena/combo.js). Runs in Node.
//   const match = createMatch(); match.update(dt); match.won('me' | 'foe', combo.play(), by); match.phase
// With `onFallen` the next round can wait while something else is shown, such as the end once more (film.js): it returns true and match.go() goes on, phase is 'replay' meanwhile
// With `follows` somebody else decides, the host of a duel with a friend: take() a round, fell() when somebody did, finish() at the end
import { PLAIN, pointsOf } from '../arena/combo.js';

export const FIRST_TO = 1000, READY = 1.6, AFTER = 1.5;   // points to win unless the player chose others, s before a round starts, s after somebody fell

export function createMatch({ onRound = () => {}, onFight = () => {}, onEnd = () => {}, onFallen = () => false } = {}) {
  let left = 0;
  const match = {
    phase: 'idle',   // idle, ready = both stand and wait, fight, fallen = somebody lies there, replay = it is shown once more, done
    to: FIRST_TO,    // points that win
    round: 0, me: 0, foe: 0, kills: { me: 0, foe: 0 }, follows: false,   // me, foe = points
    last: null,      // the last kill: { who: 'me' or 'foe', points, times: what the combo multiplied them by, by: 'head', 'melee' or '', see FINISH in arena/combo.js, ago: s before it when its combo began, moves: ids of STYLES in arena/style.js }
    get left() { return left; },
    start() { match.round = match.me = match.foe = 0; next(); },
    // play = the combo it came from, see play() there, none = a kill without one. by = what the last hit was, see finishOf() there
    won(who, play = PLAIN, by = '') {
      if (match.phase !== 'fight') return false;
      const points = pointsOf(play.times, { by });
      match[who] += points; fallen(who, points, play, by);
      return true;
    },
    take(round, me, foe) { Object.assign(match, { round, me, foe }); ready(); },
    fell(me, foe, play = PLAIN, by = '') { const who = me > match.me ? 'me' : 'foe', points = Math.max(me - match.me, foe - match.foe); Object.assign(match, { me, foe }); fallen(who, points, play, by); },
    finish() { match.phase = 'done'; onEnd(match.me > match.foe); },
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
      if (Math.max(match.me, match.foe) >= match.to) match.finish(); else next();
    }
  };
  function fallen(who, points, play, by) { match.kills[who]++; match.last = { who, points, by, ...play }; match.phase = 'fallen'; left = AFTER; }
  function ready() { if (match.round === 1) match.kills = { me: 0, foe: 0 }; match.last = null; match.phase = 'ready'; left = READY; onRound(match.round); }
  function next() { match.round++; ready(); }
  return match;
}
