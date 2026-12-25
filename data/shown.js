// Maps, weapons and attachments that are finished but not offered to the player. They stay in the editors, in what the player has saved and in matches with an older version of the game, only nothing offers them: neither menus, crates and chance nor the flights behind the menu.
//   isShown('maps', 'hall')   // false
//   shownOf('weapons', ['svd', 'colt-1911'])   // those of them that are shown, all of them when none is
//   offered('sight', 'micro')   // the same for a kind and a value of the collection: a weapon or what is put on it
//   onShown(() => ...)   // after a change
// Here is what is hidden for everybody. The eye in the Maps and Objects views and the Database view (tuning.js) change it only in the artifact and after `npm start`. What is not named here is shown, so a new map, weapon or attachment is there by itself. Runs in Node
const HIDDEN = {
  maps: ['hall', 'sand', 'christmas', 'garage', 'hotel', 'park', 'cemetery', 'station'],   // of the duel and of the zombies
  weapons: ['cz-p10c', 'walther-pdp', 'colt-1911'],   // never the first pistol: everybody has it from the start and the opponent fights with it
  attachments: ['sight-peep', 'sight-notch', 'sight-drum', 'sight-window', 'sight-wide', 'sight-box', 'sight-slim', 'muzzle-brake', 'muzzle-weight']   // kind-id, the kind as in FITS of range/loadout.js
};
const states = { maps: new Map(), weapons: new Map(), attachments: new Map() }, heard = new Set();
export const onShown = f => { heard.add(f); };
// { shown }, writing into it is the change
export function stateOf(of, id) {
  if (!states[of].has(id)) {
    let shown = !HIDDEN[of].includes(id);
    states[of].set(id, { get shown() { return shown; }, set shown(v) { if (v === shown) return; shown = v; for (const f of heard) f(); } });
  }
  return states[of].get(id);
}
export const isShown = (of, id) => stateOf(of, id).shown;
export const offered = (kind, value) => kind === 'weapon' ? isShown('weapons', value) : isShown('attachments', `${kind}-${value}`);
export function shownOf(of, ids) { const some = ids.filter(id => isShown(of, id)); return some.length ? some : ids; }
