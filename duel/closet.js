// All that can be worn, brought near before it is chosen, so that the character screen (ui/wardrobe.js) changes clothes at once.
//   closet.open()             a screen of the loadout is seen: small copies of all pictures come first, then the shapes, then the real pictures, a few at a time. Later only what is still missing
//   closet.rest()             the player went elsewhere, nothing more is downloaded
//   closet.want('mask', id)   the mouse is over this one, its real pictures are made ready. null = over none
import { loadDrafts, loadSpots, preparePiece, warmPiece } from 'engine';
import { boots } from './boots.js';
import { DRAFTS } from './drafts.js';
import { hats } from './hats.js';
import { masks } from './masks.js';
import { tops } from './tops.js';
import { TROUSER_SPOTS, trousers } from './trousers.js';

const LISTS = { mask: masks, hat: hats, top: tops, legs: trousers, shoes: boots }, AT_ONCE = 3, SURE = 60;   // downloads side by side, ms the mouse stays on something that is wanted
const failed = e => console.warn('A piece of clothes could not be made ready', e);

export function createCloset({ drafts = () => loadDrafts(DRAFTS.url, DRAFTS), spots = loadSpots, warm = warmPiece, prepare = preparePiece } = {}) {
  const all = Object.values(LISTS).flat(), first = new Map(all.map(one => [String(one.piece.model), one])), rest = all.filter(one => first.get(String(one.piece.model)) !== one);   // one of every cut brings its shape
  const todo = [...[...new Set([TROUSER_SPOTS, ...all.map(one => one.spots)].filter(Boolean).map(String))].map(url => () => spots(url)), ...[...first.values(), ...rest].map(one => () => warm(one.piece))];
  let awake = false, running = 0, small = null, timer = 0;
  function go() {
    while (awake && running < AT_ONCE && todo.length) {
      running++;
      Promise.resolve(todo.shift()()).catch(failed).then(() => { running--; go(); });
    }
  }
  return {
    get left() { return todo.length + running; },
    open() {
      if (awake) return;
      awake = true;
      (small ??= Promise.resolve(drafts()).catch(e => { small = null; failed(e); })).then(go);
    },
    rest() { awake = false; clearTimeout(timer); },
    want(key, id) {
      clearTimeout(timer);
      const one = LISTS[key]?.find(o => o.id === id);
      if (one) timer = setTimeout(() => prepare(one.piece).catch(failed), SURE);
    }
  };
}
export const closet = createCloset();
