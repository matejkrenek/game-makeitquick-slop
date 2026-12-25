// The best score on each map of the zombie mode, remembered in this browser. Without a map the best of all of them
const KEY = 'zombies-best';
const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
export function bestScore(map = null) { const known = all(); return (map ? +known[map] : Math.max(0, ...Object.values(known).map(Number))) || 0; }
export function keepBest(map, score) { try { localStorage.setItem(KEY, JSON.stringify({ ...all(), [map]: score })); } catch {} }
