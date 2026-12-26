// The whole progress of the player as one file, so that it can go to another browser or address. No DOM here, runs in Node too
//   const carry = createCarry(); carry.text() = what is in the file; const got = carry.open(text) = { data, version, saved } or null; carry.put(got) = false when it did not fit and nothing changed
// What is saved under a new name has to be named here, otherwise it stays behind. Left out on purpose: what belongs to one computer (quality of the picture, fullscreen, own songs in IndexedDB)
// and what the player has said about sharing the progress, a file may be given to somebody else
import { storage as files } from '../engine/storage/index.js';

const GAME = 'deadstunt', FORMAT = 1, PRIVATE = { telemetry: 'off', asked: 'no' };   // PRIVATE = of the settings, with what counts when nothing was said yet
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o), parsed = text => { try { return JSON.parse(text); } catch { return undefined; } };
const object = text => plain(parsed(text)), word = text => /^[\w-]{1,40}$/.test(text), time = text => +text > 0;
// name in localStorage: whether a text can be what is kept there
const KEPT = {
  collection: object, settings: object, loadout: object, keys: object, names: object, find: object, 'zombies-points': object, 'zombies-wave': object,
  'music-2': text => object(text) && Array.isArray(parsed(text).heard ?? []),
  playtime: time, skin: word, senses3d: word, tutorial: word
};
const EACH = { 'assembly-best-': time, 'strip-': object };   // one for every weapon, beginnings of the names
const SAVES = { achievements: object };                       // those kept by openSave() of the engine, they have names of their own on some addresses
const fits = name => Object.hasOwn(KEPT, name) ? KEPT[name] : Object.hasOwn(SAVES, name) ? SAVES[name] : /^[\w-]+$/.test(name) ? EACH[Object.keys(EACH).find(start => name.startsWith(start))] : undefined;

export function createCarry({ store = globalThis.localStorage, saves = files, version = '', now = () => new Date() } = {}) {
  const names = () => [...new Set([...Object.keys(KEPT), ...Object.keys(SAVES), ...Array.from({ length: store.length }, (_, i) => store.key(i)).filter(fits)])];
  const read = name => SAVES[name] ? saves.read(name) : store.getItem(name);
  function write(name, text) {
    if (SAVES[name]) { if (text === null) saves.remove(name); else saves.write(name, text); }
    else if (text === null) store.removeItem(name); else store.setItem(name, text);
  }
  const all = () => Object.fromEntries(names().map(name => [name, read(name)]).filter(([, text]) => text !== null));
  return {
    text() {
      const data = Object.fromEntries(Object.entries(all()).filter(([name, text]) => fits(name)(text)));
      if (data.settings) data.settings = JSON.stringify(Object.fromEntries(Object.entries(parsed(data.settings)).filter(([key]) => !Object.hasOwn(PRIVATE, key))));
      return JSON.stringify({ game: GAME, format: FORMAT, version, saved: now().toISOString(), data }, null, 1);
    },
    // null = it is not a file of this game, or is damaged, or a newer version of the game made it differently. Names it does not know are left out
    open(text) {
      const file = parsed(text);
      if (!plain(file) || file.game !== GAME || !(file.format <= FORMAT) || !plain(file.data)) return null;
      const data = Object.fromEntries(Object.entries(file.data).filter(([name]) => fits(name)));
      if (!Object.keys(data).length || Object.entries(data).some(([name, one]) => typeof one !== 'string' || !fits(name)(one))) return null;
      return { data, version: String(file.version ?? ''), saved: Number.isNaN(Date.parse(file.saved)) ? null : new Date(file.saved) };
    },
    // Instead of everything that is here. The game has to be loaded anew right after it, otherwise it would write over it what it remembers
    put({ data }) {
      try {
        const was = all(), mine = parsed(was.settings) ?? {}, next = { ...data };
        next.settings = JSON.stringify({ ...parsed(data.settings ?? '{}'), ...Object.fromEntries(Object.entries(PRIVATE).map(([key, first]) => [key, mine[key] ?? first])) });
        const touched = new Set([...Object.keys(was), ...Object.keys(next)]);
        try { for (const name of touched) write(name, next[name] ?? null); return true; }
        catch (e) {
          console.error(e);
          for (const name of touched) write(name, null);   // makes room first
          for (const [name, text] of Object.entries(was)) write(name, text);
          return false;
        }
      } catch (e) { console.error(e); return false; }
    },
    // What the player knows it by: brass, things from crates, finished achievements. Of a file, or without it of what is here
    sum(data = all()) {
      const { brass, own } = parsed(data.collection ?? '{}') ?? {}, kept = parsed(data.achievements ?? '{}') ?? {}, done = (kept.data ?? kept).done;
      return { brass: brass > 0 ? Math.floor(brass) : 0, things: Array.isArray(own) ? own.length : 0, achievements: plain(done) ? Object.keys(done).length : 0 };
    }
  };
}
