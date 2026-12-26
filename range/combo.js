// The combo of the player in a fight: moves multiply the points of the next kill (arena/combo.js), this adds sounds and what the screen shows.
// In the zombie mode they keep the player safer instead (`guards`, arena/guard.js): harm of a hit times combo.harm.
//   const combo = shooter.combo = createComboing(shooter, { may: () => yes }); in frame(): combo.update(real, dt of the player, person); combo.pays(points, play) after a kill, combo.clear() a new round
import { FINISH, createCombo, moving } from '../arena/combo.js';
import { GUARD, escapeOf, guardOf, leftOf } from '../arena/guard.js';

const SHOWN = 2.2, TOGETHER = 0.9, HEARD = 1.3, VOID = 1.1;   // s the points of a kill are seen, s in which more kills are added up, a smaller combo ends without a sound, s it is seen that a combo ended by repeating
const STAIRS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];   // half tones of the pentatonic scale: every new kind of move sounds higher than the one before, a repeated one does not, and nothing is out of tune
const stair = n => STAIRS[Math.min(STAIRS.length, n) - 1];

// may() = whether moves count now, longer() = s more to continue one than usual, guards = moves take harm away and do not multiply points
export function createComboing({ sfx }, { may = () => true, longer = () => 0, guards = false } = {}) {
  const combo = createCombo({
    longer,
    onStep(times, n, more) { beat = 0; const { id } = combo.moves.at(-1); if (escapeOf(id)) { away = id; since = 0; } best = Math.max(best, times); sfx.play('combo-step', { note: stair(n), much: Math.min(1, (times - 1) / 1.5), big: more >= 0.4 }); },
    onWarn() { sfx.play('combo-warn', {}); },
    onLost(times, repeated) { if (repeated || fell) away = null; lost = { times, repeated, age: 0 }; if (repeated) sfx.play('combo-void', {}); else if (times >= HEARD) sfx.play('combo-lost', {}); }
  });
  let beat = 9, best = 1, lost = null, paid = null, away = null, since = 0, fell = false;   // away = the last move that helps to get out, since = s from its end
  return {
    get times() { return combo.times; }, get left() { return combo.left; }, get on() { return combo.on; }, get moves() { return combo.moves; }, get risk() { return combo.risk; },
    get beat() { return beat; },   // s since the last move
    get best() { return best; },   // the highest one of this game
    get lost() { return lost; },   // null, or { times, repeated, age: s } of one that has just ended
    get paid() { return paid; },   // null, or { points, times, by: how many of each FINISH, kills, age: 0 to 1 }
    guards,
    get harm() { return guards ? leftOf(guardOf(combo.times), away ? escapeOf(away, since) : 0) : 1; },   // share of the harm of a hit that is left
    play: combo.play,
    did(id) { if (may()) combo.did(id); },
    drop() { fell = true; combo.drop(); fell = false; },   // a fall
    pays(points, { times, by = '' }) {
      const more = paid && paid.age * SHOWN < TOGETHER ? paid : { points: 0, times: 1, by: {}, kills: 0 };
      paid = { points: more.points + points, times: Math.max(times, more.times), by: by ? { ...more.by, [by]: (more.by[by] ?? 0) + 1 } : more.by, kills: more.kills + 1, age: 0 };
      sfx.play('combo-pays', { much: Math.min(1, (times * (FINISH[by]?.times ?? 1) - 1) / 3), by });
    },
    clear() { combo.clear(); paid = lost = away = null; beat = 9; },
    reset() { this.clear(); best = 1; },
    update(real, mine, person) {
      beat += real;
      if (lost && (lost.age += real) > (lost.repeated ? VOID : 0.5)) lost = null;
      if (paid && (paid.age += real / SHOWN) > 1) paid = null;
      if (away) { if (moving(person)) since = 0; else if ((since += mine) > GUARD.after) away = null; }
      combo.update(mine, { busy: moving(person), real });
    }
  };
}
