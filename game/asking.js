// When the player is asked how the game was (menu/after.js): back in the main menu after every third game to its end, and only who shares their progress. Who closes it is asked half as often each time in a row. Runs in Node, `asking` of game/telemetry.js is the one of the game.
//   asking.played('zombies')   // a game came to its end; asking.due = the mode to ask about or ''; asking.ends(answered)
export const EVERY = 3;   // games
const KEY = 'asking', MOST = 3;   // closing it more times in a row changes nothing

// able() = this player may be asked here
export function createAsking({ able, store = globalThis.localStorage }) {
  let kept = { games: 0, closed: 0 }, due = '';
  try { const was = JSON.parse(store.getItem(KEY)); if (['games', 'closed'].every(k => Number.isInteger(was?.[k]) && was[k] >= 0)) kept = { games: was.games, closed: was.closed }; } catch {}
  const keep = () => { try { store.setItem(KEY, JSON.stringify(kept)); } catch {} };
  return {
    played(mode) {
      kept.games++; keep();
      if (kept.games >= EVERY * 2 ** Math.min(MOST, kept.closed)) due = mode;
    },
    get due() { return able() ? due : ''; },
    // It was answered or closed, the next games are counted from here
    ends(answered) { due = ''; kept = { games: 0, closed: answered ? 0 : kept.closed + 1 }; keep(); },
    // For the debug menu
    now(mode) { due = mode; }
  };
}
