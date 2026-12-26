// How long the player has been in the game, in all modes and the menu together. Only while the page can be seen counts, so a tab left behind or the app in the bar adds nothing. Runs in Node too
//   playtime.begin() once when the game starts; playtime.seconds = all of it so far
const KEY = 'playtime', EVERY = 15;   // s between two savings, at most so much is lost when the browser falls

export function createPlaytime({ store = globalThis.localStorage, now = () => performance.now() / 1000 } = {}) {
  let since = null, unsaved = 0;   // since = when it was counted last, null = it is not seen; unsaved = what the browser refused to keep
  const kept = () => { try { const n = +store.getItem(KEY); return n > 0 && Number.isFinite(n) ? n : 0; } catch { return 0; } };
  // Longer than two savings means that the computer slept meanwhile
  const fresh = () => since === null ? 0 : Math.max(0, Math.min(EVERY * 2, now() - since));
  // Added to what is there now, because the game may be open twice
  function save() {
    const more = unsaved + fresh();
    if (since !== null) since = now();
    try { store.setItem(KEY, String(Math.round((kept() + more) * 10) / 10)); unsaved = 0; } catch { unsaved = more; }
  }
  const seen = yes => { if (yes) since ??= now(); else if (since !== null) { save(); since = null; } };
  return {
    get seconds() { return kept() + unsaved + fresh(); },
    save, seen,
    begin(page = document) {
      seen(!page.hidden);
      page.addEventListener('visibilitychange', () => seen(!page.hidden));
      addEventListener('pagehide', () => seen(false)); addEventListener('pageshow', () => seen(!page.hidden));
      setInterval(() => { if (since !== null) save(); }, EVERY * 1000);
    }
  };
}
export const playtime = createPlaytime();
// [text for tr(), number]: whole minutes, from an hour on hours with one place
export const playedFor = seconds => seconds < 3600 ? ['{0} min played', Math.floor(seconds / 60)] : ['{0} h played', Math.floor(seconds / 360) / 10];
