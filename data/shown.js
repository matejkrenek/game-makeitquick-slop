// Maps, weapons, attachments and songs that are finished but not offered to the player. They stay in the editors, in what the player has saved and in matches with an older version of the game, only nothing offers them: neither menus, crates and chance nor the flights behind the menu.
//   isShown('maps', 'hall')   // false
//   shownOf('weapons', ['svd', 'colt-1911'])   // those of them that are shown, all of them when none is
//   offered('sight', 'micro')   // the same for a kind and a value of the collection: a weapon or what is put on it
//   offered('sight', 'micro', 'mac-10')   // on this weapon: kind-id@weapon in the lists below hides it only there
//   offeredDead('weapon', 'colt-1911')   // as offered(), in the zombie mode: also what FOR_ZOMBIES names
//   onShown(() => ...)   // after a change
// Here is what is hidden for everybody. The eye in the Maps and Objects views and the Database view (tuning.js) change it only in the artifact and after `npm start`. What is not named here is shown, so a new map, weapon, attachment or song is there by itself. Songs have no eye, they change only here. Runs in Node
const HIDDEN = {
  maps: ['hall', 'sand', 'christmas', 'garage', 'hotel', 'park', 'cemetery', 'station'],   // of the duel and of the zombies
  weapons: ['cz-p10c', 'walther-pdp', 'colt-1911'],   // never the first pistol: everybody has it from the start and the opponent fights with it
  attachments: ['sight-peep', 'sight-notch', 'sight-drum', 'sight-window', 'sight-wide', 'sight-box', 'sight-slim', 'muzzle-brake', 'muzzle-weight',
    'sight-micro@pump-shotgun', 'sight-micro@mac-10', 'sight-micro@r8-revolver'],   // kind-id, the kind as in FITS of range/loadout.js, with @weapon only on that one
  songs: ['phxntxm', 'no-chance', 'moonlit', 'shots-fired', 'accelerated-mind', 'special-forces', 'overpower', 'heartless', 'dont-go', 'new-mercedes', 'all-of-me', 'seeing-you-out', 'motor-on', 'northern-lights', 'zombie-incident', 'zombie-zim']   // of sound/songs.js and sound/zombies.js. Their files and credits stay
};
// Of what is hidden above, what the merchant of the zombie mode sells all the same. Nothing else in the game offers it: neither the loadout, crates nor a duel
const FOR_ZOMBIES = {
  weapons: ['colt-1911'],
  attachments: ['sight-wide', 'sight-micro@pump-shotgun', 'sight-micro@mac-10', 'sight-micro@r8-revolver']   // kind-id, on every weapon it fits, or kind-id@weapon
};
const states = { maps: new Map(), weapons: new Map(), attachments: new Map(), songs: new Map() }, heard = new Set();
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
const namesOf = (kind, value, weapon) => [`${kind}-${value}`, ...weapon ? [`${kind}-${value}@${weapon}`] : []];
export const offered = (kind, value, weapon = null) => kind === 'weapon' ? isShown('weapons', value) : namesOf(kind, value, weapon).every(id => isShown('attachments', id));
export const offeredDead = (kind, value, weapon = null) => kind === 'weapon' ? isShown('weapons', value) || FOR_ZOMBIES.weapons.includes(value) : namesOf(kind, value, weapon).every(id => isShown('attachments', id) || FOR_ZOMBIES.attachments.includes(id));
export function shownOf(of, ids) { const some = ids.filter(id => isShown(of, id)); return some.length ? some : ids; }
