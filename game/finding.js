// The one search for players of the game, for all places and for the menu, see find.js. game/view.js says with find.found = (room, game) => ... where it leads
import { findAny } from 'engine';
import { draw } from '../duel/arms.js';
import { GAME, ZOMBIES } from '../duel/friend.js';
import { MAPS } from '../duel/maps/list.js';
import { RELAY } from '../duel/relay.js';
import { shownOf } from '../data/shown.js';
import { settings } from '../ui/settings.js';
import { createFind, isHorde } from './find.js';

const any = list => list[Math.floor(Math.random() * list.length)];
export const find = createFind({
  look: (list, signal) => findAny(list.map(({ game, max, data }) => ({ ...GAME, ...game !== 'duel' && { game: GAME.game + game }, relay: RELAY, max, data })), { signal }),
  offers(game) {
    const { undead, map, points, arms } = settings.now;
    return isHorde(game) ? { game: ZOMBIES, map: undead, seed: 0 } : { game, map: map === 'random' ? any(shownOf('maps', Object.keys(MAPS))) : map, to: +points, arms: draw(arms) };
  },
  done: (room, game) => find.found(room, game)
});
find.found = room => room.leave();
