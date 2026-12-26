// Is this the first time somebody plays here? Then the menu offers the tutorial once. No three.js or DOM here, runs in Node too
const KEY = 'tutorial', PLAYED = ['settings', 'collection', 'achievements', 'loadout', 'keys', 'names', 'zombies-points'];   // what the game remembers of those who already played

// Asked before the game saves anything. A browser that remembers nothing would ask every time, so there it is never asked
export function isNew(store) {
  try { store ??= localStorage; return [KEY, ...PLAYED].every(key => store.getItem(key) === null); } catch { return false; }
}
// It was begun or refused
export function known(store) { try { (store ?? localStorage).setItem(KEY, 'known'); } catch {} }
