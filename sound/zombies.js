// Phonk of the zombies, heard only there. Each song is cut into phases that follow what happens: calm = between waves, tense = a wave has begun, fight = its drop, zombies are near, fury = the hardest part.
// tools/sound/zombies.py cuts them into one file, songs/<id>.mp4, game/drops.js plays them. A number is how many bars of four beats a phase has, in the order they are in the file, as in the tool
import { BY, BY3, STOCK, song } from './songs.js';

export const PRE = 0.05;   // s of the song in the file before each phase
const loud = (boss, bpm, bars, id, title, by, licence, page) => {
  const phases = {};
  let at = 0;
  for (const [name, n] of Object.entries(bars)) { const long = n * 240 / bpm; phases[name] = { from: at + PRE, long }; at += PRE + long; }
  return { ...song('zombie-' + id, title, by, licence, STOCK + page + '.html'), boss, bpm, phases, long: at };
};
export const ZOMBIES = [
  loud(false, 150, { calm: 4, tense: 4, fight: 16, fury: 16 }, 'metaphonk', 'Metaphonk', 'Alex-Productions', BY3, 'alex-productions-metaphonk'),
  loud(false, 135, { calm: 4, tense: 8, fight: 16, fury: 16 }, 'phxntxm', 'Phxntxm', 'Mehul Choudhary', BY3, 'mehul-choudhary-phxntxm'),
  loud(false, 140, { calm: 8, tense: 8, fight: 16, fury: 16 }, 'fear', 'Fear', 'MAITTRE', BY3, 'maittre-fear'),
  loud(false, 150, { calm: 7, tense: 8, fight: 16, fury: 16 }, 'incident', 'incident', 'Rexlambo', BY3, 'rexlambo-incident'),
  loud(false, 145, { calm: 8, tense: 8, fight: 16, fury: 16 }, 'zim', 'Zim', 'Yuey', BY, 'yuey-zim'),
  loud(false, 190, { calm: 8, tense: 8, fight: 32, fury: 32 }, 'dark-web', 'Dark Web', 'yoitrax', BY3, 'yoitrax-dark-web'),
  loud(true, 154, { calm: 4, tense: 4, fight: 16, fury: 16 }, 'acceleration', 'Acceleration', 'FSM Team', BY, 'fsm-team-acceleration'),
  loud(true, 122, { calm: 4, fight: 16, fury: 8 }, 'demons', 'Demons', 'Alex-Productions', BY3, 'alex-productions-demons')
];
