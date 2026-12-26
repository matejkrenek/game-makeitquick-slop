// Focus of the player in a fight: style fills the bar (arena/style.js), T spends the whole of it on about a second in which time runs slower, for the player less (3d/focus.js of the engine).
//   const focus = shooter.focus = createFocusing(shooter, { may: () => yes }); in frame(): focus.update(real, dt of the player, stage), after everything moved focus.apply(stage, foe)
//   focus.hit(harm, { part, far, strike, share }) the player hit somebody, focus.did('frontflip') a move began, focus.fresh() a new round, focus.reset() a new game
// A friend in a duel shares the time: `ask` is then what a press does, begin(who, from) comes from the network and `clock` is the one of the room
import { createFocus } from 'engine';
import { createStyle } from '../arena/style.js';

export const FOCUS = createFocus().lasts;   // s one takes
const SAYS = 1.3, FIRST = 0.5;   // s for which it is said what paid, how full it is at the start of a game

// free() = T is the slow motion of the range for now and there is no Focus, for tuning of moves. may() = whether a press starts it now. pays() = less than 1 where there is a lot to hit
export function createFocusing({ sfx }, { may = () => true, pays = () => 1, ask = null, clock = null, free = () => false } = {}) {
  const focus = createFocus({ begins: FIRST }), style = createStyle();
  let time = 0, now = focus.at(0), said = [], told = focus.full, heard = false;
  function earn(worth, names) {
    const got = focus.add(worth * pays());
    if (!got || !names.length) return;
    const text = names.join(' + '), last = said[0];
    if (last?.text === text) last.age = 0; else said = [{ text, age: 0 }, ...said].slice(0, 2);
  }
  const focusing = {
    get free() { return free(); },
    get energy() { return focus.energy; }, get full() { return focus.full; }, get who() { return focus.who; }, get left() { return focus.left; },
    get deep() { return now.deep; },   // 0 to 1, how slow the time is
    get said() { return said; },       // [{ text, age: 0 to 1 }], the newest first
    // T
    press() {
      if (focus.who || !may()) return;
      if (!focus.full) { sfx.play('focus-none', {}); return; }
      if (!ask?.()) focusing.begin('me');
    },
    begin(who, from = clock?.() ?? time) {
      if (!focus.start(who, from)) return;
      sfx.play('focus-on', { mine: who === 'me' }); heard = true;
    },
    did(id) { if (!free()) earn(style.did(id), []); },
    // strike = it was not a shot, a kick opens the way for shots after it
    hit(harm, { part = '', far, strike = null } = {}) {
      if (free()) return;
      const { worth, names } = style.hit({ harm, head: part === 'head', far });
      earn(worth, names);
      if (strike) style.did('kick');
    },
    fresh() { focus.stop(); style.clear(); said = []; },
    reset() { focus.reset(); focusing.fresh(); told = focus.full; },
    update(real, mine, person) {
      time += real;
      if (free() && focus.who) focus.stop();
      style.update(mine, person);
      for (const s of said) s.age += real / SAYS;
      while (said.at(-1)?.age > 1) said.pop();
      if (focus.full && !told) sfx.play('focus-full', {});
      told = focus.full;
      now = focus.at(clock?.() ?? time);
      if (heard && !focus.who) heard = false;
      else if (heard && focus.left < 0.27) { heard = false; sfx.play('focus-off', {}); }   // as the time comes back
    },
    // foe = the stage of the other one in a duel
    apply(stage, foe = null) {
      const { world, me, foe: his } = now;
      if (!free()) stage.loop.speed = world;   // otherwise the shooter says it
      stage.pace = me / world;
      stage.person.sharp = 1 / me;
      if (foe) foe.pace = his / world;
      sfx.pace(me ** 0.6);
    }
  };
  return focusing;
}
