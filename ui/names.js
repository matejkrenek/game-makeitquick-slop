// What the player is called and how the two teams of a 2 v 2 are, remembered in this browser. No DOM here, runs in Node too.
//   names.now = { me: '' until the player writes one, mine: 'Vipers', theirs: 'Wolves' }; names.set('me', 'Matěj'); names.on(now => ...) after every change
const KEY = 'names';
export const LONG = 14, TEAMS = ['Vipers', 'Wolves'];   // letters of a name, what teams are called until somebody writes something else
const FIRST = { me: '', mine: TEAMS[0], theirs: TEAMS[1] };
// Also from another browser, so it may be anything: one line without signs that cannot be seen, '' = it is no name
export const cleaned = v => typeof v !== 'string' ? '' : [...v.slice(0, 200).replace(/\s+/g, ' ').replace(/\p{C}/gu, '').trim()].slice(0, LONG).join('').trim();

export function createNames(store = globalThis.localStorage) {
  const now = { ...FIRST }, heard = new Set();
  try { const kept = JSON.parse(store.getItem(KEY)) ?? {}; for (const k in FIRST) now[k] = cleaned(kept[k]) || FIRST[k]; } catch {}
  return {
    now,
    // Nothing written = the first one again
    set(which, text) {
      if (!Object.hasOwn(FIRST, which)) return;
      const next = cleaned(text) || FIRST[which];
      if (next === now[which]) return;
      now[which] = next;
      try { store.setItem(KEY, JSON.stringify(now)); } catch {}
      for (const f of heard) f(now);
    },
    on(f) { heard.add(f); return () => heard.delete(f); }
  };
}
export const names = createNames();
