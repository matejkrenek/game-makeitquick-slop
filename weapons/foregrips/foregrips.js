// Grips under the handguard of a rifle, as options for `grips` in range/weapons.js and for `attachments` in project.js. The left hand holds them, also when it comes back from loading, and the weapon kicks less. They do nothing to the spread
// The models are in one file by tools/blender/foregrip.py, one group for each. Zero is the middle of the top of the mount, where it touches the wood, muzzle to -Z, up +Y
import { loadModel } from 'engine';
import { idleGrip } from '../../range/idle.js';
import { STATS } from '../stats.js';
import { HOLDS } from './holds.js';

const MODEL = new URL('../../models/foregrip.gltf.json', import.meta.url).href;

// part = the part of the weapon it is under, at = where from the zero of that part. The hold of the hand is that of the grip, moved to the same place, so every weapon with a flat bottom of its handguard only needs this
const under = (id, name, part, at) => ({
  id, name, parent: part, at, files: [MODEL], stats: STATS['grip-' + id], idle: idleGrip,
  // Takes the place of the grip `support` of the weapon as long as it is on
  grips: [{ id: 'support', name: `Hand on the ${name.toLowerCase()}`, hand: 'left', part, way: [-0.05, -0.05, 0], ...HOLDS[id], at: HOLDS[id].at.map((v, i) => +(v + at[i]).toFixed(4)) }],
  build: async () => (await loadModel(MODEL)).part(id)
});
// All of them for one weapon. The angled one is longer, so it may have its own place
const gripsOf = (part, at, angled = at) => [
  under('stubby', 'Stubby grip', part, at),
  under('angled', 'Angled grip', part, angled),
  under('vertical', 'Vertical grip', part, at)
];
export const akGrips = gripsOf('handguard_lower', [0, -0.0262, -0.135], [0, -0.0255, -0.142]), svdGrips = gripsOf('handguard', [0, -0.0142, -0.134]), saigaGrips = gripsOf('handguard_lower', [0, -0.0305, -0.135]), ssgGrips = gripsOf('forend', [0, -0.0512, -0.1]), m4Grips = gripsOf('handguard_lower', [0, -0.027, -0.12], [0, -0.027, -0.128]);

// The Objects view
const alone = (id, name, body, note) => ({
  id: 'grip-' + id, name, row: { table: 'attachments', id: 'grip-' + id }, model: MODEL, only: id, width: 0.03, side: 'Left', groups: { parts: 'Parts' },
  parts: [
    { id: id + '_mount', name: 'Mount', note: 'Holds on to the wood from below.', away: [0, 0.03, 0], group: 'parts' },
    { id: id + '_body', name: body, note, group: 'parts' }
  ]
});
export const foregripObjects = [
  alone('stubby', 'Stubby grip', 'Handle', 'Short, half of the hand is on it. It helps a little against everything and is not in the way.'),
  alone('angled', 'Angled grip', 'Slope', 'The palm lies under it and the thumb goes along the barrel, so the weapon does not jump aside.'),
  alone('vertical', 'Vertical grip', 'Handle', 'The whole hand pulls the weapon down and back, so it climbs the least.')
];
