// Ambient music of the game, written and computed by tools/sound/music.py. Songs are loops of layers, situations with a `level` say how the layers are mixed
// when nothing happens (0) and when it is the worst (1), everything between is mixed from both (engine/sound/score.js). game/music.js chooses the song and the level
const DIR = new URL('./music/', import.meta.url).href;
const STEMS = { pad: ['Pads', '#5fd0c5'], air: ['Air', '#9aa7b4'], keys: ['Keys', '#4ea1ff'], low: ['Deep tones', '#ff9d5c'], pulse: ['Pulse', '#ff6464'], edge: ['Unease', '#b58cff'] };
const song = (id, name, title, bpm, names, fights = true) => ({ id, dir: DIR, file: id + '-', name, title, bpm, credit: 'original music', stems: Object.entries(STEMS).filter(([s]) => fights || s !== 'pulse' && s !== 'edge').map(([s, [name, color]]) => ({ id: s, name: names[s] ?? name, color })) });

export const songs = [
  song('table', 'Before Hours', 'Main menu', 60, { keys: 'Felt piano' }, false),
  song('lanes', 'Empty Lanes', 'Range', 56, { keys: 'Electric piano' }, false),
  song('concrete', 'Concrete', 'Fight: bare hall', 72, { keys: 'Bowed metal, far bells' }),
  song('sodium', 'Sodium Light', 'Fight: orange lamps', 84, { keys: 'Plucked synth' }),
  song('undertow', 'Undertow', 'Fight: under water', 66, { keys: 'Voices and glass' }),
  song('pane', 'Thin Pane', 'Fight: glass', 78, { keys: 'Glass bells' })
];
export const FIGHTS = ['concrete', 'sodium', 'undertow', 'pane'];   // songs that take turns wherever somebody fights
const mix = (song, m) => ({ song, pad: 0, air: 0, keys: 0, low: 0, pulse: 0, edge: 0, tone: 18000, pixel: 0, ...m });
export const situations = [
  { id: 'table', name: 'Main menu', level: 0, mix: mix('table', { pad: 0.85, air: 0.8, keys: 1, low: 0.3 }) },
  { id: 'lanes', name: 'Range: standing', level: 0, mix: mix('lanes', { pad: 0.8, air: 0.9, keys: 0.95, low: 0.25, tone: 12000 }) },
  { id: 'lanes-busy', name: 'Range: shooting', level: 1, mix: mix('lanes', { pad: 0.9, air: 0.6, keys: 0.45, low: 0.7 }) },
  ...FIGHTS.flatMap(id => [
    { id: id + '-calm', name: 'Fight: quiet', level: 0, mix: mix(id, { pad: 0.9, air: 0.9, keys: 0.9, low: 0.2, tone: 9000 }) },
    { id: id + '-tense', name: 'Fight: they are coming', level: 0.5, mix: mix(id, { pad: 0.85, air: 0.7, keys: 0.6, low: 0.75, pulse: 0.35, edge: 0.15, tone: 13000 }) },
    { id: id + '-close', name: 'Fight: they are here', level: 1, mix: mix(id, { pad: 0.65, air: 0.5, keys: 0.3, low: 1, pulse: 0.9, edge: 0.6 }) }
  ])
];
