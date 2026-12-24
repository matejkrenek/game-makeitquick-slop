// The main theme of the game, the music of the teaser. It has phases that follow what happens, tools/sound/theme.py computes them and game/theme.js plays them.
// All of them go in the same beat, so one can take over from another at any beat. `bars` = how long a loop is, `once` = it is heard once and ends
const DIR = new URL('./theme/', import.meta.url).href;
export const BEAT = 60 / 128, LEAD = 0.25;   // s of one beat, s that are in a file before its first beat
const phase = (id, bars, once = false) => [id, { url: `${DIR}${id}.mp3`, long: bars * 4 * BEAT, once }];

export const PHASES = Object.fromEntries([
  phase('menu', 32),     // the whole song
  phase('calm', 16),     // nobody is near
  phase('breath', 4),    // between two rounds or waves
  phase('tense', 16), phase('fight', 16), phase('fury', 16),
  phase('hit', 2, true), // over the change when a fight begins
  phase('won', 3, true), phase('lost', 3, true)
]);
export const THEME = { id: 'theme', title: 'Make It Quick', by: 'RATOS', about: 'Main theme, adapts', phases: PHASES };
