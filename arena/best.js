// The best score on each map of the zombie mode, remembered in this browser. Without a map the best of all of them
const KEY = 'zombies-points';   // not zombies-best, those were multiplied by combos and nobody could beat them now
const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
export function bestScore(map = null) { const known = all(); return (map ? +known[map] : Math.max(0, ...Object.values(known).map(Number))) || 0; }
// The furthest wave somebody got to on that map
const WAVES = 'zombies-wave', waves = () => { try { return JSON.parse(localStorage.getItem(WAVES)) ?? {}; } catch { return {}; } };
export const bestWave = map => +waves()[map] || 0;
export function keepWave(map, wave) { if (wave > bestWave(map)) try { localStorage.setItem(WAVES, JSON.stringify({ ...waves(), [map]: wave })); } catch {} }
export function keepBest(map, score) { try { localStorage.setItem(KEY, JSON.stringify({ ...all(), [map]: score })); } catch {} }
