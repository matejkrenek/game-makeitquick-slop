// Rounds of a duel as numbers: who won how many and what goes on now. Runs in Node.
//   const match = createMatch(); match.update(dt); match.won('me' | 'foe'); match.phase
// With `follows` somebody else decides, the host of a duel with a friend: take() a round, fell() when somebody did, finish() at the end
export const FIRST_TO = 5, READY = 1.6, AFTER = 3.2;   // rounds to win, s before a round starts, s after somebody fell

export function createMatch({ to = FIRST_TO, onRound = () => {}, onFight = () => {}, onEnd = () => {} } = {}) {
  let left = 0;
  const match = {
    phase: 'idle',   // idle, ready = both stand and wait, fight, fallen = somebody lies there, done
    round: 0, me: 0, foe: 0, follows: false,
    get left() { return left; },
    start() { match.round = match.me = match.foe = 0; next(); },
    won(who) {
      if (match.phase !== 'fight') return false;
      match[who]++; match.phase = 'fallen'; left = AFTER;
      return true;
    },
    take(round, me, foe) { Object.assign(match, { round, me, foe, phase: 'ready' }); left = READY; onRound(round); },
    fell(me, foe) { Object.assign(match, { me, foe, phase: 'fallen' }); left = AFTER; },
    finish() { match.phase = 'done'; onEnd(match.me > match.foe); },
    update(dt) {
      if (match.phase !== 'ready' && match.phase !== 'fallen') return;
      if ((left -= dt) > 0) return;
      if (match.phase === 'ready') { match.phase = 'fight'; onFight(); return; }
      if (match.follows) return;
      if (Math.max(match.me, match.foe) >= to) match.finish(); else next();
    }
  };
  function next() { match.round++; match.phase = 'ready'; left = READY; onRound(match.round); }
  return match;
}
