// What the player sets for all places at once, remembered in this browser. No three.js or DOM here, runs in Node too.
//   settings.now.volume; settings.set('volume', 0.5); settings.turn('shape', 1); const off = settings.on(now => ...)   // called at once and after every change
import { MAPS } from '../duel/maps/list.js';

const KEY = 'settings', { min, max, round } = Math;
// Sliders: from, to, one step, how it is written
export const RANGES = {
  volume: { from: 0, to: 1, step: 0.05, say: v => round(v * 100) + ' %' },
  music: { from: 0, to: 1, step: 0.05, say: v => v ? round(v * 100) + ' %' : 'Off' },   // against the rest, `volume` is over both
  sense: { from: 0.1, to: 3, step: 0.05, say: v => v.toFixed(2) },   // times the speed of the engine
  length: { from: 0.5, to: 10, step: 0.5, say: v => v.toFixed(1) },   // of the crosshair, game pixels
  gap: { from: 0, to: 8, step: 0.5, say: v => v.toFixed(1) }
};
export const LISTS = {
  shape: { cross: 'Cross', dotted: 'Cross with a dot', dot: 'Dot', circle: 'Circle', off: 'Off' },
  colour: { '#c9ff5e': 'Lime', '#ffffff': 'White', '#4dfff0': 'Cyan', '#ff5ad1': 'Pink', '#ffd23d': 'Yellow', '#ff4a38': 'Red' },
  // The ski mask of the fighter, multiplies the light grey of the model
  hood: { '#1d1e20': 'Black', '#4b4f3a': 'Olive', '#a08a66': 'Sand', '#6d7278': 'Grey', '#f2f2ee': 'White', '#a01c18': 'Red', '#24427c': 'Blue', '#d8691a': 'Orange' },
  level: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },   // of the opponent, numbers in duel/brain.js
  map: Object.fromEntries(Object.entries(MAPS).map(([id, { name }]) => [id, name]))   // of the duel
};
const FIRST = { volume: 1, music: 0.8, sense: 1, length: 3, gap: 2, shape: 'cross', colour: '#c9ff5e', hood: '#1d1e20', level: 'normal', map: 'hall' };

// Anything that is not a value of `key` gives null
export function valid(key, value) {
  if (LISTS[key]) return value in LISTS[key] ? value : null;
  const r = RANGES[key];
  return r && Number.isFinite(value) ? min(r.to, max(r.from, +(round(value / r.step) * r.step).toFixed(4))) : null;
}
export function createSettings(store = globalThis.localStorage) {
  const now = { ...FIRST }, heard = new Set();
  try { for (const [key, value] of Object.entries(JSON.parse(store.getItem(KEY)) ?? {})) now[key] = valid(key, value) ?? now[key]; } catch {}
  const settings = {
    now,
    set(key, value) {
      const next = valid(key, value);
      if (next === null || next === now[key]) return;
      now[key] = next;
      try { store.setItem(KEY, JSON.stringify(now)); } catch {}
      for (const f of heard) f(now);
    },
    // The next one of a list, or one step of a slider
    turn(key, by) {
      const list = LISTS[key] && Object.keys(LISTS[key]);
      settings.set(key, list ? list[(list.indexOf(now[key]) + by + list.length) % list.length] : now[key] + by * RANGES[key].step);
    },
    say: key => LISTS[key]?.[now[key]] ?? RANGES[key].say(now[key]),
    on(f) { heard.add(f); f(now); return () => heard.delete(f); }
  };
  return settings;
}
export const settings = createSettings();
