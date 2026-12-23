// The best score of the arena, remembered in this browser
const KEY = 'arena-best';
export function bestScore() { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } }
export function keepBest(score) { try { localStorage.setItem(KEY, score); } catch {} }
