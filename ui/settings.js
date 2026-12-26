// What the player sets for all places at once, remembered in this browser. No three.js or DOM here, runs in Node too.
//   settings.now.volume; settings.set('volume', 0.5); settings.turn('map', 1); const off = settings.on(now => ...)   // called at once and after every change
import { LANGUAGES, language } from '../lang/index.js';
import { shownOf } from '../data/shown.js';
import { offeredArms } from '../duel/arms.js';
import { MAPS as DEAD } from '../arena/maps/list.js';
import { MAPS } from '../duel/maps/list.js';
import { LOOK, START } from '../duel/wardrobe.js';

const KEY = 'settings', { min, max, round } = Math;
// Sliders: from, to, one step, how it is written
export const RANGES = {
  volume: { from: 0, to: 1, step: 0.05, say: v => round(v * 100) + ' %' },
  music: { from: 0, to: 1, step: 0.05, say: v => v ? round(v * 100) + ' %' : 'Off' },   // against the rest, `volume` is over both
  sense: { from: 0.1, to: 3, step: 0.05, say: v => v.toFixed(2) }   // times the speed of the engine
};
export const LISTS = {
  ...LOOK,   // what the fighter wears
  eyes: { body: 'In the body', calm: 'In the body, steady', free: 'Classic' },   // where the player sees from, see person.truth in the engine
  around: { on: 'Goes around', off: 'Stays level' },   // what the player sees in rolls and flips
  aiming: { hold: 'Hold', toggle: 'Toggle' },   // the key of aiming is held, or one press begins and another one ends
  sprint: { hold: 'Hold', toggle: 'Toggle' },
  language: Object.fromEntries(Object.entries(LANGUAGES).map(([id, { name }]) => [id, name])),
  telemetry: { off: 'Off', on: 'On' },   // the player lets the game send how far they got, see game/reports.js
  counter: { on: 'On', off: 'Off' },   // how many pictures a second are drawn, in the corner of a game
  asked: { no: '', yes: '' },   // whether they have answered that question, it is on no screen
  level: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },   // of the opponent, numbers in duel/brain.js
  get map() { return { random: 'Random', ...Object.fromEntries(shownOf('maps', Object.keys(MAPS)).map(id => [id, MAPS[id].name])) }; },   // of the duel, random = another one for every match
  get undead() { return Object.fromEntries(shownOf('maps', Object.keys(DEAD)).map(id => [id, DEAD[id].name])); },   // the map of the zombie mode
  players: { 2: '2', 3: '3', 4: '4', 5: '5' },   // of Free for all
  access: { public: 'Public', friends: 'Friends', private: 'Private' },   // who may come into an own room, see duel/friend.js
  points: { 500: '500', 1000: '1000', 1500: '1500', 2000: '2000', 3000: '3000' },   // that win a duel
  get arms() { return offeredArms(); }   // what a duel is fought with
};
const FIRST = { volume: 1, music: 0.8, sense: 1, ...START, eyes: 'body', around: 'on', aiming: 'hold', sprint: 'hold', language: 'en', telemetry: 'off', counter: 'off', asked: 'no', level: 'normal', map: 'hall', undead: 'hospital', players: '3', points: '1000', access: 'public', arms: 'own' };
// What is chosen may be hidden (data/shown.js): then this counts instead, and the choice is still kept for when it comes back
const INSTEAD = { map: () => Object.keys(LISTS.map)[1], undead: () => Object.keys(LISTS.undead)[0], arms: () => 'own' };

// Anything that is not a value of `key` gives null
export function valid(key, value) {
  if (LISTS[key]) return Object.hasOwn(LISTS[key], value) ? value : null;
  const r = RANGES[key];
  return r && Number.isFinite(value) ? min(r.to, max(r.from, +(round(value / r.step) * r.step).toFixed(4))) : null;
}
export function createSettings(store = globalThis.localStorage) {
  const now = { ...FIRST }, heard = new Set();
  const kept = {};   // the choices behind INSTEAD as they were made
  for (const key in INSTEAD) { kept[key] = FIRST[key]; Object.defineProperty(now, key, { enumerable: true, get: () => valid(key, kept[key]) ?? INSTEAD[key](), set(v) { kept[key] = v; } }); }
  try { for (const [key, value] of Object.entries(JSON.parse(store.getItem(KEY)) ?? {})) if (Object.hasOwn(FIRST, key)) now[key] = INSTEAD[key] ? value : valid(key, value) ?? now[key]; } catch {}
  const settings = {
    now,
    set(key, value) {
      const next = valid(key, value);
      if (next === null || next === now[key]) return;
      now[key] = next;
      try { store.setItem(KEY, JSON.stringify({ ...now, ...kept })); } catch {}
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
settings.on(now => language.set(now.language));
