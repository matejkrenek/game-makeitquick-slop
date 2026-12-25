// Languages of the game. Texts are written in English where they are used, and the English text is also the key under which the other languages have theirs (cs.js), so a text without a translation is still shown, in English.
//   tr('Round {0}', n)    in the language of the player, {0}, {1}... are the other arguments
//   tr('Back|walk')       what follows | is never shown: it tells apart two meanings of one English text, each has its own line in cs.js
// Whole texts need no tr(): write(), small(), measure() and keycap() of ui/ do it with whatever they get. Only what is put together from more of them does, and what is drawn by something else.
// A new language = a file like cs.js and a line in LANGUAGES. `npm run lang` says what has no translation yet. No DOM is needed, runs in Node too
// Which one it is belongs to the settings (`language` in ui/settings.js). Ask for texts when they are shown, never when a file is loaded, so that the language can be switched at any moment
import cs from './cs.js';

// name = as the player reads it in the settings, texts = null: as they are written
export const LANGUAGES = { en: { name: 'English', texts: null }, cs: { name: 'Čeština', texts: cs } };
export const FIRST = 'en';
let now = FIRST, texts = null;

export function tr(text, ...fill) {
  if (typeof text !== 'string') return text;
  let found = texts && Object.hasOwn(texts, text) ? texts[text] : text;
  if (found === text) { const at = text.indexOf('|'); if (at > 0) found = text.slice(0, at); }
  return fill.length ? found.replace(/\{(\d)\}/g, (all, i) => fill[i] ?? all) : found;
}
export const language = {
  get id() { return now; },
  set(id) {
    if (!Object.hasOwn(LANGUAGES, id)) return;
    now = id; texts = LANGUAGES[id].texts;
    if (globalThis.document) document.documentElement.lang = id;
  }
};
