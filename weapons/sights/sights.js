// Sights to put on weapons: three iron ones and three holographic ones for a rail, the same number for the slide of a pistol. Models by tools/blender/sights.py, the shining mark by 3d/optics.js of the engine.
// Zero of a sight is the middle of the top of the rail, muzzle to -Z, up +Y. `line` = height of the line of sight over the rail, `glass` = where the pane is along the barrel.
// `files` of an option = the models it is built from, so that the loadout can have them ready
// A new weapon: put options from onRail() into its `attachments` (format in engine/3d/weapons.js)
import { CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, Vector2 } from 'three';
import { fitOptic, loadModel } from 'engine';

const file = name => new URL(`../../models/sight-${name}.gltf.json`, import.meta.url).href, load = name => loadModel(file(name));
const RED = '#ff1c0a', GREEN = '#2cff3a', AMBER = '#ff9a12';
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
  return { id: s.id, name: s.name, parent, at, hide, files: [file(s.id), ...rail ? [file(rail)] : []], build: rail ? () => onItsRail(s.id, rail) : () => buildSight(s.id), pose: { sight: line, relief }, eye: { at: line, far: relief } };
});

// Sights made for pistols: three pairs of iron ones that go into the two dovetails of a slide and three holographic ones that stand on its top.
// Models by tools/blender/pistol_sights_parts.py, all in one file with one set of pictures: models/sight-pistol. They fit any slide with the inside of the Glock (Glock 19, CZ P-10 C, Walther PDP), others say where they go, see slideSightsOf().
// `line` = height of the line of sight in metres, over the axis of the bore for the iron ones, over the top of the slide for the holographic ones
const UP = [0, 0.02, 0], TOP = [0, 0.0106, 0.033];   // the middle of the bottom of a holographic one, just in front of the rear sight of the slide
export const pistolSights = [
  { id: 'fibre', name: 'Fibre sights', kind: 'iron', line: 0.017, parts: [
    part('fibre_rear', 'Rear sight', 'A plain black notch. Grooves on its back keep it from shining.', UP),
    part('fibre_front', 'Front sight', 'The only bright thing there, so the eye finds it at once.', UP),
    part('fibre_front_light', 'Fibre', 'Gathers light along its open middle and shines at its end.', [0, 0.012, 0])] },
  { id: 'night', name: 'Tall night sights', kind: 'iron', line: 0.0205, parts: [
    part('night_rear', 'Rear sight', 'Tall enough to look over a suppressor.', UP),
    part('night_rear_light', 'Rear lamps', 'Shine in the dark without a battery.', [0, 0, 0.012]),
    part('night_front', 'Front sight', 'As tall as the rear one. Its lamp belongs between the two at the back.', UP),
    part('night_front_light', 'Front lamp', 'The orange ring around it tells it from the others by day.', [0, 0, 0.012])] },
  { id: 'ring', name: 'Ghost ring sights', kind: 'iron', line: 0.0182, parts: [
    part('ring_rear', 'Ring', 'The eye looks through it and finds its middle by itself. Close to the eye it is only a blurred ghost.', UP),
    part('ring_front', 'Front sight', 'A narrow post. Its top belongs into the middle of the ring.', UP),
    part('ring_front_light', 'Bright end', 'Painted, so that it is seen on a dark target.', [0, 0, 0.012])] },
  { id: 'box', name: 'Closed holo sight', kind: 'holographic', line: 0.016, glass: 0.0196,
    optic: { glass: 'box_glass', panes: ['box_front'], tint: '#b7c4ff', clear: 0.93, mark: { colour: GREEN, power: 3.2, shapes: [{ dot: [0, 0], size: 3 * MOA }, { line: [-13, 0, -5, 0], width: 0.8 }, { line: [5, 0, 13, 0], width: 0.8 }, { line: [0, -13, 0, -5], width: 0.8 }] } },
    parts: [part('box_body', 'Body', 'Closed all around, so rain and dust cannot cover the lamp.'), part('box_buttons', 'Buttons', 'Make the mark brighter or darker.', [-0.015, 0, 0]),
      part('box_glass', 'Rear glass', 'The mark hangs far behind it.', [0, 0, 0.02], { whole: true }), part('box_front', 'Front glass', 'Keeps dust and water out.', [0, 0, -0.02], { whole: true })] },
  { id: 'round', name: 'Round holo sight', kind: 'holographic', line: 0.0175, glass: -0.013,
    optic: { glass: 'round_glass', tint: '#ffb9a0', clear: 0.91, mark: { colour: RED, power: 3.2, shapes: [{ dot: [0, 0], size: 2.5 * MOA }, { ring: 9, width: 0.8 }, { line: [-14, 0, -9, 0], width: 0.8 }, { line: [9, 0, 14, 0], width: 0.8 }, { line: [0, -14, 0, -9], width: 0.8 }] } },
    parts: [part('round_body', 'Body', 'A thick hoop that can take a fall.'), part('round_buttons', 'Buttons', 'Make the mark brighter or darker.'), part('round_glass', 'Glass', 'The lamp behind it shines on it from below.', UP, { whole: true })] },
  { id: 'slim', name: 'Slim holo sight', kind: 'holographic', line: 0.0156, glass: -0.011,
    optic: { glass: 'slim_glass', tint: '#a9d4ff', clear: 0.93, mark: { colour: AMBER, power: 3.4, shapes: [{ line: [0, 0, -3.4, -5.8], width: 0.8 }, { line: [0, 0, 3.4, -5.8], width: 0.8 }, { line: [-3.4, -5.8, 3.4, -5.8], width: 0.8 }] } },
    parts: [part('slim_body', 'Body', 'A thin hoop on two struts, so it hides as little as it can.'), part('slim_buttons', 'Buttons', 'Make the mark brighter or darker.'), part('slim_glass', 'Glass', 'The tip of the triangle is where the bullet goes.', UP, { whole: true })] }
];

// The sight with nothing else of the file, stand = on a piece of a slide
async function buildForSlide(s, stand = false) {
  const { root } = await load('pistol'), g = new Group();
  for (const o of [...root.getObjectByName('sight_pistol').children]) {
    if (o.name.startsWith(s.id + '_')) { if (stand && s.optic) { o.position.y += TOP[1]; o.position.z += TOP[2]; } g.add(o); }
    else if (stand && o.name === 'stand') g.add(o);
  }
  if (s.optic) fitOptic(g, s.optic);
  return g;
}
// Where they are on the Glock. top = the middle of the bottom of a holographic one, rear = where the notches are along the slide, front, back = how far both iron ones stand from their place on the Glock along the slide,
// eye = the eye behind the zero of the slide, metres, under = builds what a holographic one stands on, hide = parts that make room for a holographic one
const GLOCK = { top: TOP, rear: 0.0663, eye: 0.4663, eyeOptic: 0.4597, front: 0, back: 0, under: null, hide: [] };
const lineOf = (s, on = GLOCK) => s.optic ? { at: [0, on.top[1] + s.line, on.top[2] + s.glass], far: on.eyeOptic - on.top[2] - s.glass } : { at: [0, s.line, on.rear], far: on.eye - on.rear };

// Options for `attachments` and for `sights` in range/weapons.js. The iron ones take the place of those of the pistol, the holographic ones leave them there
const slideSightsOf = on => pistolSights.map(s => {
  const eye = lineOf(s, on);
  async function build() {
    const g = await buildForSlide(s);
    if (s.optic) { if (on.under) g.add(on.under()); } else for (const o of g.children) o.position.z += o.name.startsWith(s.id + '_front') ? on.front : on.back;
    return g;
  }
  return { id: s.id, name: s.name, parent: 'slide', at: s.optic ? on.top : [0, 0, 0], hide: s.optic ? on.hide : ['front_sight', 'rear_sight'], files: [file('pistol')], build, pose: { sight: eye.at, relief: eye.far }, eye };
});
export const slideSights = slideSightsOf(GLOCK);

// What a sight stands on where there is no rail: `outline` across the barrel, mm from the middle of the bottom of the sight, `long` along it, `from` its front end, screws = [side, height, along] of their heads on its sides
function mount(outline, long, from, screws = []) {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x / 1000, y / 1000))), edge = 0.0004, steel = new MeshStandardMaterial({ color: '#36383b', metalness: 0.35, roughness: 0.5 });
  const geometry = new ExtrudeGeometry(shape, { depth: long / 1000 - 2 * edge, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 2 }).translate(0, 0, from / 1000 + edge);
  const mesh = new Mesh(geometry, steel);
  mesh.name = 'saddle'; mesh.castShadow = mesh.receiveShadow = true;
  for (const [x, y, z] of screws) {
    const head = new Mesh(new CylinderGeometry(0.0027, 0.003, 0.0012, 18).rotateZ(-Math.sign(x) * Math.PI / 2), steel);
    head.position.set((x + Math.sign(x) * 0.5) / 1000, y / 1000, z / 1000); mesh.add(head);
  }
  return mesh;
}

// Pistols with the slide of the Glock carry the micro one just in front of their own rear sight, and all that are made for a slide
const LINE = [0, 0.0248, 0.0186];
export const glockSights = [{
  id: 'micro', name: 'Micro holo sight', parent: 'slide', at: TOP, files: [file('micro')], build: () => buildSight('micro', { bare: true }), pose: { sight: LINE, relief: 0.44 }, eye: { at: LINE, far: 0.44 }
}, ...slideSights];

// The slide of the Colt is round on its top, so the holographic ones stand on a saddle in the place of its rear sight. Its dovetails are further forward
const saddle = () => mount([[-12.4, -7.2], [-12.4, -1.4], [-11, 0], [11, 0], [12.4, -1.4], [12.4, -7.2]], 44.4, -21.7);
const COLT = { top: [0, 0.0128, 0.0332], rear: 0.0493, eye: 0.4655, eyeOptic: 0.4655, front: -0.0258, back: -0.017, under: saddle, hide: ['rear_sight'] }, COLT_LINE = [0, COLT.top[1] + 0.0142, COLT.top[2] - 0.0144];
async function microOnColt() { const root = await buildSight('micro', { bare: true }); root.add(saddle()); return root; }
export const coltSights = [{
  id: 'micro', name: 'Micro holo sight', parent: 'slide', at: COLT.top, hide: COLT.hide, files: [file('micro')], build: microOnColt, pose: { sight: COLT_LINE, relief: COLT.eye - COLT_LINE[2] }, eye: { at: COLT_LINE, far: COLT.eye - COLT_LINE[2] }
}, ...slideSightsOf(COLT)];

// The AK-47 has a rail over its dust cover, 9.5 mm above the place for sights. Its own sights stay, all lines of sight go over them
export const akSights = onRail({ parent: 'dust_cover', at: [0, 0.0433, 0.0773], relief: 0.24, rail: 'ak-rail' });

// The M249 has a rail on its feed cover, so the sight goes up with it. Its own sights stay, all lines of sight go over them
export const sawSights = onRail({ parent: 'feed_cover', at: [0, 0.0494, -0.118], relief: 0.24 });

// The MP5 has the same rail on the top of its receiver, high enough to look over the drum and the hood of its own sights
export const mp5Sights = onRail({ parent: 'receiver', at: [0, 0.0482, 0.056], relief: 0.24, rail: 'ak-rail' });
// The M4 has a rail along its whole top. Its own sights go away, the frame of the front one stays under the line
export const m4Sights = onRail({ parent: 'upper', at: [0, 0.0302, 0.06], relief: 0.24, hide: ['rear_sight', 'front_sight'] });

// The Desert Eagle has a rail on its barrel. Held in stretched arms, so the eye is far from the glass
export const deagleSights = onRail({ parent: 'barrel', at: [0, 0.0133, -0.071], relief: 0.52 });

// Weapons with a bare top carry the micro one, each on its own mount. at = the middle of the bottom of the sight, on = the mount from there, eye = the eye behind the zero of the weapon
const microOn = ({ parent, at, on, eye, hide = [] }) => {
  const line = [0, at[1] + 0.0142, at[2] - 0.0144], far = eye - line[2];
  async function build() { const root = await buildSight('micro', { bare: true }); root.add(on()); return root; }
  return [{ id: 'micro', name: 'Micro holo sight', parent, at, hide, files: [file('micro')], build, pose: { sight: line, relief: far }, eye: { at: line, far } }];
};
// The pump shotgun: a bridge over the round top of the receiver, screwed to its sides
export const pumpSights = microOn({ parent: 'receiver', at: [0, 0.0196, 0.111], eye: 0.42, on: () => mount([
  [-19.3, -17], [-19.3, -9.6], [-16.4, -4.6], [-12.6, -1.2], [-10.4, 0], [10.4, 0], [12.6, -1.2], [16.4, -4.6], [19.3, -9.6], [19.3, -17], [17.4, -17], [17.4, -12.4], [16, -9.6], [14, -7.2], [11, -5.3], [8, -4.6], [-8, -4.6], [-11, -5.3], [-14, -7.2], [-16, -9.6], [-17.4, -12.4], [-17.4, -17]
], 58, -29, [-19, 19].flatMap(z => [[-19.3, -13.2, z], [19.3, -13.2, z]])) });
// The MAC-10: a block between the front sight and the way of the cocking knob, high enough to look over the knob and both sights
export const macSights = microOn({ parent: 'upper_receiver', at: [0, 0.0405, -0.0495], eye: 0.476, on: () => mount([[-15.5, -8.3], [-15.5, -6], [-11.6, -2], [-11.6, -1], [-10.6, 0], [10.6, 0], [11.6, -1], [11.6, -2], [15.5, -6], [15.5, -8.3]], 50, -25) });
// The revolver: a plate along the top of the frame in the place of its rear sight
export const r8Sights = microOn({ parent: 'frame', at: [0, 0.0172, -0.0195], eye: 0.4298, hide: ['rear_sight'], on: () => mount([[-8.6, -7], [-8.6, -4], [-10.4, -2.2], [-10.4, -0.8], [-9.6, 0], [9.6, 0], [10.4, -0.8], [10.4, -2.2], [8.6, -4], [8.6, -7], [7.2, -7], [7.2, -4.8], [-7.2, -4.8], [-7.2, -7]], 58, -26) });

// The Objects view: every sight on a piece of rail
export const sightObjects = sights.map(s => ({
  id: 'sight-' + s.id, name: s.name, row: { table: 'attachments', id: 'sight-' + s.id }, build: () => onItsRail(s.id), width: 0.027, side: 'Back', groups: { parts: 'Parts' },
  parts: [...s.parts, part('rail', 'Rail', 'Grooves of one size, so any sight fits any weapon that has it.', [0, -0.03, 0])],
  eye: { at: [0, s.line, s.glass ?? 0.05], far: s.kind === 'iron' ? 0.19 : 0.24 }
}));
export const pistolSightObjects = pistolSights.map(s => ({
  id: 'sight-' + s.id, name: s.name, row: { table: 'attachments', id: 'sight-' + s.id }, build: () => buildForSlide(s, true), width: 0.016, side: 'Back', groups: { parts: 'Parts' }, eye: lineOf(s),
  parts: [...s.parts, part('stand', 'Slide', 'A piece of a slide, only to stand on.', [0, -0.03, 0])]
}));
