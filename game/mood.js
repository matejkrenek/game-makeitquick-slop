// Which music of the zombies belongs to what happens. Only rules, runs in Node. game/music.js plays by them, songs are ZOMBIES in sound/songs.js
//   quiet = between waves and until somebody comes near, fight = zombies are near, boss = as long as a boss lives
const UP = 0.42, DOWN = 0.3, STAY = 20;   // tension (game/tension.js) from which a fight is heard and under which it ends, s it is heard at least while a wave goes on
export const TAKES = { quiet: 5, fight: 1.2, boss: 0.8 };   // s in which it takes over from the music before

// now = mood that is heard, lasted = s for which it is
export function moodOf(now, { tension = 0, rest = false, boss = false, lasted = 0 }) {
  if (boss) return 'boss';
  if (rest) return 'quiet';
  if (tension >= UP) return 'fight';
  return now === 'fight' && (tension >= DOWN || lasted < STAY) ? 'fight' : 'quiet';
}
