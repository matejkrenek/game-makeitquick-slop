// The quickest time without help for each weapon, s, remembered in this browser
const KEY = 'assembly-best-';
// Returns the one that stands now, 0 = none
export function keepBest(id, took) {
  try {
    const old = +localStorage.getItem(KEY + id) || 0;
    if (!took || old && old <= took) return old;
    localStorage.setItem(KEY + id, took.toFixed(2));
  } catch {}
  return took;
}
// Of all the weapons, 0 = none
export function bestTime() {
  try { const all = Object.keys(localStorage).filter(k => k.startsWith(KEY)).map(k => +localStorage.getItem(k)).filter(t => t > 0); return all.length ? Math.min(...all) : 0; } catch { return 0; }
}
