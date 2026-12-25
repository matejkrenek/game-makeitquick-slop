// Which song comes next and when, so that the music does not repeat itself. Only rules, runs in Node. game/music.js plays by them
const REST = 75, CALM = 120, KEEP = 240, QUIET = 0.25;   // s a song is heard at least before it may change between two rounds, elsewhere when nothing happens, and when the player picked it. Under QUIET of game/tension.js nothing happens

// A random song that was not heard yet. When all were, a new turn begins and only `now` can not come: [id, ids heard in this turn]
export function pick(ids, heard, now, random = Math.random) {
  const free = left => ids.filter(id => id !== now && !left.includes(id));
  let past = heard.filter(id => ids.includes(id)), some = free(past);
  if (!some.length) { past = []; some = free(past); }
  const id = some[Math.floor(random() * some.length)] ?? now;
  return [id, [...new Set([...past, now, id])]];
}
// Whether another song may take over before this one ends. played = s it is heard, endless = it never ends by itself (the main theme), picked = by the player, rest = between two rounds or waves, busy = something must be heard whole
export function mayChange({ played, endless, picked = false, menu = false, paused = false, rest = false, level = 0, busy = false }) {
  if (paused || busy || picked && !endless) return false;
  if (menu) return endless && played >= (picked ? KEEP : CALM);
  if (rest) return played >= (picked ? KEEP : REST);
  return endless && level < QUIET && played >= (picked ? KEEP : CALM);
}
