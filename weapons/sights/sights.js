// Sights to put on weapons: three iron ones and three holographic ones. Models by tools/blender/sights.py, the shining mark by 3d/optics.js of the engine.
// Zero of a sight is the middle of the top of the rail, muzzle to -Z, up +Y. `line` = height of the line of sight over the rail, `glass` = where the pane is along the barrel.
// A new weapon: put options from onRail() into its `attachments` (format in engine/3d/weapons.js)
import { Group } from 'three';
import { fitOptic, loadModel } from 'engine';

const load = name => loadModel(new URL(`../../models/sight-${name}.gltf.json`, import.meta.url).href);
const RED = '#ff1c0a', GREEN = '#2cff3a';
const part = (id, name, note, away, more) => ({ id, name, note, away, group: 'parts', ...more });
const ends = (n, rear, front) => [part(n + '_rear', 'Rear sight', rear, [0, 0.02, 0]), part(n + '_front', 'Front sight', front, [0, 0.02, 0])];
const MOA = 0.29089;   // milliradians
const ticks = (a, b, width) => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, y]) => ({ line: [x * a, y * a, x * b, y * b], width }));

export const sights = [
  { id: 'peep', name: 'Peep sight', kind: 'iron', line: 0.036,
    parts: ends('peep', 'A wide ring. The eye finds its middle by itself, so only the front post matters. Folds down.', 'A thin post between two ears. The wheel under it moves it up and down.') },
  { id: 'notch', name: 'Fibre notch sight', kind: 'iron', line: 0.022,
    parts: ends('notch', 'A low U notch with two green fibres.', 'A red fibre that gathers light from the sides. It belongs between the green ones.') },
  { id: 'drum', name: 'Drum sight', kind: 'iron', line: 0.036,
    parts: ends('drum', 'A drum with holes of four sizes, turned by hand. The large one is quick, the small ones are for far targets.', 'A post in a round hood. Seen from behind, the hood fits into the hole of the drum.') },
  { id: 'window', name: 'Window holo sight', kind: 'holographic', line: 0.0385, glass: 0,
    optic: { glass: 'window_glass', panes: ['window_front'], tint: '#a9b9ff', mark: { colour: RED, power: 4.5, shapes: [{ dot: [0, 0], size: 2.5 * MOA }, { ring: 34 * MOA, width: 0.75 }, ...ticks(34 * MOA, 43 * MOA, 0.75)] } },
    parts: [part('window_hood', 'Hood', 'A metal frame that guards the glass.', [0, 0.035, 0]), part('window_body', 'Body', 'Holds the laser, the battery and the foot with a lever.'),
      part('window_buttons', 'Buttons', 'Make the mark brighter or darker.', [0, 0, 0.02]), part('window_glass', 'Rear glass', 'The hologram. The mark hangs far away, not on the glass.', [0, 0.035, 0], { whole: true }), part('window_front', 'Front glass', 'Keeps dust and water out.', [0, 0.035, -0.02], { whole: true })] },
  { id: 'wide', name: 'Wide holo sight', kind: 'holographic', line: 0.039, glass: -0.0014,
    optic: { glass: 'wide_glass', panes: ['wide_front'], tint: '#ffd9a6', mark: { colour: GREEN, power: 4, shapes: [{ line: [-3.2, -4.4, 0, 0], width: 0.8 }, { line: [0, 0, 3.2, -4.4], width: 0.8 }, { ring: 15, width: 0.7 }, { line: [-22, 0, -15, 0], width: 0.7 }, { line: [15, 0, 22, 0], width: 0.7 }, { dot: [0, -8], size: 0.9 }] } },
    parts: [part('wide_body', 'Body', 'One piece with a low wide window, so more of the surroundings is seen.'), part('wide_wheel', 'Wheel', 'Changes the brightness.', [0.02, 0, 0]),
      part('wide_glass', 'Rear glass', 'The mark is an arrow: its tip is where the bullet goes, the dot under it is for far targets.', [0, 0.045, 0], { whole: true }), part('wide_front', 'Front glass', 'Keeps dust and water out.', [0, 0.045, -0.02], { whole: true })] },
  { id: 'micro', name: 'Micro holo sight', kind: 'holographic', line: 0.0362, glass: -0.0144, lift: 0.022,
    optic: { glass: 'micro_glass', tint: '#ffb9a0', clear: 0.9, mark: { colour: RED, power: 3, shapes: [{ dot: [0, 0], size: 4 * MOA }, { ring: 16 * MOA, width: 0.9 }] } },
    parts: [part('micro_body', 'Body', 'Small enough to ride on the slide of a pistol.'), part('micro_buttons', 'Buttons', 'Make the mark brighter or darker.', undefined),
      part('micro_glass', 'Glass', 'The only pane. The lamp behind it shines on it from below.', [0, 0.025, 0], { whole: true }), part('micro_riser', 'Riser', 'Lifts it to the eye on a rifle. A pistol does not need it.', [0, -0.03, 0])] }
];

// The sight itself. bare = without the riser, its zero is then the bottom of its body
export async function buildSight(id, { bare = false } = {}) {
  const s = sights.find(x => x.id === id), { root } = await load(id);
  if (s.optic) fitOptic(root, s.optic);
  if (bare) root.getObjectByName(id + '_riser')?.removeFromParent();
  else if (s.lift) for (const o of root.children) o.position.y += s.lift;
  return root;
}
export const buildRail = async (name = 'rail') => (await load(name)).root;
async function onItsRail(id, rail) {
  const g = new Group();
  g.add(await buildRail(rail), await buildSight(id));
  return g;
}

// All sights for a weapon with a rail: parent = its part, at = the middle of the top of the rail from the zero of that part, zero = the zero of that part on the weapon, rail = model of a rail that comes with the sight when the weapon has none
export const onRail = ({ parent, at, zero = [0, 0, 0], hide = [], relief = 0.3, rail = null }) => sights.map(s => {
  const line = [0, zero[1] + at[1] + s.line, zero[2] + at[2] + (s.glass ?? 0.05)];
  return { id: s.id, name: s.name, parent, at, hide, build: rail ? () => onItsRail(s.id, rail) : () => buildSight(s.id), pose: { sight: line, relief }, eye: { at: line, far: relief } };
});

// The Glock carries the micro one on the slide, just in front of its own rear sight
const LINE = [0, 0.0248, 0.0186];
export const glockSights = [{
  id: 'micro', name: 'Micro holo sight', parent: 'slide', at: [0, 0.0106, 0.033], build: () => buildSight('micro', { bare: true }), pose: { sight: LINE, relief: 0.44 }, eye: { at: LINE, far: 0.44 }
}];

// The AK-47 has a rail over its dust cover, 9.5 mm above the place for sights. Its own sights stay, all lines of sight go over them
export const akSights = onRail({ parent: 'dust_cover', at: [0, 0.0433, 0.0773], relief: 0.24, rail: 'ak-rail' });

// The Desert Eagle has a rail on its barrel. Held in stretched arms, so the eye is far from the glass
export const deagleSights = onRail({ parent: 'barrel', at: [0, 0.0157, -0.0835], relief: 0.52 });

// The Objects view: every sight on a piece of rail
export const sightObjects = sights.map(s => ({
  id: 'sight-' + s.id, name: s.name, build: () => onItsRail(s.id), width: 0.027, side: 'Back', groups: { parts: 'Parts' },
  parts: [...s.parts, part('rail', 'Rail', 'Grooves of one size, so any sight fits any weapon that has it.', [0, -0.03, 0])],
  eye: { at: [0, s.line, s.glass ?? 0.05], far: s.kind === 'iron' ? 0.19 : 0.24 }
}));
