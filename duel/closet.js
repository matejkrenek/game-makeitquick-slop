// All that can be worn or held, brought near before it is chosen, so that the loadout changes clothes (ui/wardrobe.js) and weapons (ui/loadout.js) at once.
//   closet.add('gloves', [{ id, files: [models] }], 'character')   more things made of whole models, or { id, files: [], go() } that downloads by itself, and the screen that wants them first
//   closet.open('character')  this screen of the loadout is seen: small copies of all pictures come first, then the shapes, then the real pictures, a few at a time. Later only what is still missing
//   closet.rest()             the player went elsewhere, nothing more is downloaded
//   closet.want('mask', id)   the mouse is over this one, its real pictures are made ready. null = over none
import { loadDrafts, loadSpots, prepareModel, preparePiece, warmModel, warmPiece } from 'engine';
import { boots } from './boots.js';
import { DRAFTS } from './drafts.js';
import { hats } from './hats.js';
import { masks } from './masks.js';
import { tops } from './tops.js';
import { TROUSER_SPOTS, trousers } from './trousers.js';

const LISTS = { mask: masks, hat: hats, top: tops, legs: trousers, shoes: boots }, AT_ONCE = 3, SURE = 60;   // downloads side by side, ms the mouse stays on something that is wanted
const failed = e => console.warn('A piece of clothes could not be made ready', e);

export function createCloset({ drafts = () => loadDrafts(DRAFTS.url, DRAFTS), spots = loadSpots, warm = warmPiece, prepare = preparePiece, bring = warmModel, unpack = prepareModel } = {}) {
  const all = Object.entries(LISTS).flatMap(([key, list]) => list.map(one => ({ ...one, key }))), first = new Map(all.map(one => [String(one.piece.model), one])), rest = all.filter(one => first.get(String(one.piece.model)) !== one);   // one of every cut brings its shape
  const todo = [...[...new Set([TROUSER_SPOTS, ...all.map(one => one.spots)].filter(Boolean).map(String))].map(url => ({ go: () => spots(url) })), ...[...first.values(), ...rest].map(({ key, id, piece }) => ({ key, id, go: () => warm(piece) }))].map(one => ({ ...one, of: 'character' }));
  const more = new Map(), known = new Set();   // things of whole models, files that are asked for
  let place = '', awake = false, running = 0, small = null, timer = 0;
  const may = t => !t.key || closet.owns(t.key, t.id);
  function next() { const here = todo.findIndex(t => t.of === place && may(t)), i = here < 0 ? todo.findIndex(may) : here; return i < 0 ? null : todo.splice(i, 1)[0]; }
  function go() {
    for (let one; awake && running < AT_ONCE && (one = next());) {
      running++;
      Promise.resolve(one.go()).catch(failed).then(() => { running--; go(); });
    }
  }
  const closet = {
    owns: () => true,   // (kind, id) only what the player may put on is brought near
    get left() { return todo.filter(may).length + running; },
    add(key, list, of) {
      more.set(key, list);
      for (const url of list.flatMap(one => one.files)) if (!known.has(url)) { known.add(url); todo.push({ go: () => bring(url), of }); }
      for (const { id, go: itself } of list) if (itself && !known.has(`${key} ${id}`)) { known.add(`${key} ${id}`); todo.push({ go: itself, of }); }
    },
    open(screen = 'character') {
      place = screen;
      if (awake) return;
      awake = true;
      (small ??= Promise.resolve(drafts()).catch(e => { small = null; failed(e); })).then(go);
    },
    rest() { awake = false; clearTimeout(timer); },
    want(key, id) {
      clearTimeout(timer);
      const one = LISTS[key]?.find(o => o.id === id), files = more.get(key)?.find(o => o.id === id)?.files;
      if (one || files) timer = setTimeout(() => (one ? prepare(one.piece) : Promise.all(files.map(unpack))).catch(failed), SURE);
    }
  };
  return closet;
}
export const closet = createCloset();
