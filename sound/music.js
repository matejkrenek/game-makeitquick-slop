// Rap songs of the game, cut into layers by tools/sound/music.py. Songs are loops, situations with a `level` say how the layers are mixed
// when nothing happens (0) and when it is the worst (1), everything between is mixed from both (engine/sound/score.js). game/music.js chooses the song and the level
const DIR = new URL('./music/', import.meta.url).href;
const STEMS = [{ id: 'melody', name: 'Melody', color: '#4ea1ff' }, { id: 'drums', name: 'Drums and bass', color: '#ff9d5c' }, { id: 'voice', name: 'Rapper', color: '#ff6464' }];
export const AUTHOR = 'HoliznaRAPS', LICENCE = 'CC BY 4.0', PAGE = 'https://freemusicarchive.org/music/holiznaraps/';   // the author must be named wherever the songs are played
const song = (id, name, title, bpm, page, licence = LICENCE) => ({ id, dir: DIR, file: id + '-', name, title, bpm, credit: `by ${AUTHOR}, ${licence}, ${PAGE}${page}, cut into a loop and layers`, stems: STEMS });

export const songs = [
  song('holizna', 'H O L I Z N A', 'Main menu', 90, 'h-o-l-i-z-n-a'),
  song('phases', 'Phases', 'Range', 95, 'phases'),
  song('ptsd', 'PTSD', 'Fight', 72, 'ptsd'),
  song('flatline', 'Flat Lining', 'Fight', 87, 'flat-lining'),
  song('seeme', 'When You See Me Now', 'Fight', 90, 'when-you-see-me-now', 'CC0 1.0'),
  song('curtain', 'Peaking Through The Curtain', 'Fight', 82.5, 'peaking-through-the-curtain'),
  song('pastries', 'Pastries Behind The Glass', 'Fight', 86, 'pastries-behind-the-glass'),
  song('goodkids', 'Good Kids', 'Fight', 119, 'good-kids')
];
export const FIGHTS = ['ptsd', 'flatline', 'seeme', 'curtain', 'pastries', 'goodkids'];   // songs that take turns wherever somebody fights
const mix = (song, melody, drums, voice, tone = 18000) => ({ song, melody, drums, voice, tone, pixel: 0 });
export const situations = [
  { id: 'holizna', name: 'Main menu', level: 0, mix: mix('holizna', 1, 1, 1) },
  { id: 'phases', name: 'Range: standing', level: 0, mix: mix('phases', 0.9, 0.7, 0.7, 7000) },
  { id: 'phases-busy', name: 'Range: shooting', level: 1, mix: mix('phases', 1, 1, 1) },
  ...FIGHTS.flatMap(id => [
    { id: id + '-calm', name: 'Fight: quiet, only a muffled beat', level: 0, mix: mix(id, 0.9, 0.5, 0, 2200) },
    { id: id + '-tense', name: 'Fight: they are coming, the rapper is in', level: 0.5, mix: mix(id, 0.95, 0.85, 0.85, 11000) },
    { id: id + '-close', name: 'Fight: they are here, everything', level: 1, mix: mix(id, 1, 1, 1) }
  ])
];
