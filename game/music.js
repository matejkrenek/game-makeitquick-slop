// Music of the whole game: one for all places, so that it goes from one to another without a break. What plays is in sound/music.js
//   music.enter('fight'); every frame music.feel(tensionOf(...)), music.update(dt); music.next() = another song for a fight, music.behind(true) = from behind a menu
import { createScore } from 'engine';
import { FIGHTS } from '../sound/music.js';
import { settings } from '../ui/settings.js';
import { createTurns } from './tension.js';

const LOUD = 0.55;   // at the top of both sliders, so that steps and weapons are heard over it
export function createGameMusic() {
  const score = createScore({ rise: 1.5, fall: 7, blend: 4 }), turns = createTurns(FIGHTS);
  settings.on(now => score.volume(LOUD * (now.volume * now.music) ** 2));
  return {
    score,
    // 'menu', 'range' or 'fight'
    enter(place) {
      const id = place === 'menu' ? 'holizna' : place === 'range' ? 'phases' : FIGHTS.includes(score.song) ? score.song : turns.take();
      score.muffle(false);
      if (id !== score.song) score.play(id, 0); else score.play(id);   // back from a pause it is as tense as before
    },
    next() { score.play(turns.take()); },
    // The song after this one, loaded in time
    ready() { score.prepare(turns.next); },
    feel: score.level, update: score.update, behind: score.muffle, stop: score.stop
  };
}
