// Looking for players nobody knows: more modes and numbers of players at once, the first game that is found counts. No DOM and no engine here, runs in Node too. The one the game has is in finding.js
//   const find = createFind({ look, offers, done }); find.start(); find.start(['duel']); find.stop(); find.on; find.since; const off = find.hear(() => ...)
// look(list, signal) = findAny() of the engine, list = [{ game, max, data }]. offers(game) = the data of a room if this player becomes its host, done(room, game) = found
// find.wants = what the player looks for, remembered in this browser: { modes, men }. A room is called by a game of duel/friend.js or by one of HORDES
export const HORDES = { zombies2: 2, zombies3: 3, zombies: 4 };
const DUELS = { duel: 2, trio: 3, four: 4, five: 5 };
export const MODES = { arena: [2, 4], free: [2, 5], teams: [4, 4] }, MEN = [2, 3, 4, 5];   // with how many players each can be played
const KEY = 'find';

export const isHorde = game => Object.hasOwn(HORDES, game);
export const fits = (mode, men) => men.some(n => n >= MODES[mode][0] && n <= MODES[mode][1]);
// Every game that fits: what is chosen and cannot be played by so many is left out
export function gamesOf({ modes, men }) {
  const some = all => Object.keys(all).filter(game => men.includes(all[game]));
  return [...modes.includes('arena') ? some(HORDES) : [], ...modes.includes('free') ? some(DUELS) : [], ...modes.includes('teams') && men.includes(4) ? ['teams'] : []];
}

export function createFind({ look, offers, done, store = globalThis.localStorage }) {
  const heard = new Set(), wants = { modes: Object.keys(MODES), men: [...MEN] };
  let now = null, failed = '';   // { games, list, ends, since }, why the last search ended without a game
  try { const kept = JSON.parse(store.getItem(KEY)) ?? {}; for (const [k, all] of [['modes', Object.keys(MODES)], ['men', MEN]]) { const some = all.filter(v => kept[k]?.includes(v)); if (some.length) wants[k] = some; } } catch {}
  const tell = () => { for (const f of heard) f(); };
  const find = {
    wants,
    get on() { return !!now; }, get since() { return now?.since ?? 0; }, get games() { return now?.games ?? []; }, get failed() { return failed; },
    // Changes only what is looked for, a search that goes on takes it over without losing its time. The last one of each stays
    turn(kind, value) {
      const list = wants[kind], left = list.includes(value) ? list.filter(v => v !== value) : [...list, value];
      if (!left.length) return false;
      wants[kind] = left;
      try { store.setItem(KEY, JSON.stringify(wants)); } catch {}
      tell();
      return true;
    },
    start(games = gamesOf(wants), since = Date.now()) {
      now?.ends.abort(); now = null; failed = '';
      if (!games.length) { tell(); return; }
      const mine = now = { games, since, ends: new AbortController(), list: games.map(game => ({ game, max: HORDES[game] ?? DUELS[game] ?? 4, data: offers(game) })) };
      tell();
      look(mine.list, mine.ends.signal).then(({ room, at }) => {
        if (now !== mine) { room.leave(); return; }   // found in the very moment it was called off
        now = null; tell(); done(room, games[at]);
      }, e => { if (now !== mine) return; now = null; failed = e.code ?? 'server'; if (!e.code) console.error(e); tell(); });
    },
    // Other modes or numbers were chosen meanwhile
    follow() { if (!now) return; const games = gamesOf(wants); if (games.length && games.join() !== now.games.join()) find.start(games, now.since); },
    // The player would now play something else as the host. Only until somebody comes, then the room itself says what changes
    offer(yes, data) { for (const one of now?.list ?? []) if (yes(one.game)) Object.assign(one.data, data); },
    stop() { if (!now && !failed) return; now?.ends.abort(); now = null; failed = ''; tell(); },
    hear(f) { heard.add(f); return () => heard.delete(f); }
  };
  return find;
}
// Somebody was found and nobody looks at the page: its title says so until they do
export function calls(text) {
  if (!document.hidden) return;
  const was = document.title;
  document.title = text;
  document.addEventListener('visibilitychange', () => { document.title = was; }, { once: true });
}
