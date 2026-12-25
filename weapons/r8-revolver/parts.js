// Parts of the R8 revolver for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/r8-revolver.gltf.json, made by tools/blender/revolver.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the face the rounds stand on. How they move is in mechanics.js.
// - crane turns about Z in its pin and takes the cylinder out to the left, cylinder turns about Z in its middle, ejector slides back along Z with the rounds
// - trigger and hammer turn about X in their origins, latch slides forward
// - rounds stand on the empty nodes mag_round_01 (on top) to mag_round_08, clockwise as the shooter sees them, those in the loader on load_round_01 to load_round_08
const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const r8Revolver = {
  id: 'r8-revolver', name: 'R8 Revolver',
  model: base + 'r8-revolver.gltf.json', round: base + 'round-357.gltf.json',
  width: 0.0192,
  groups: { frame: 'Frame', cylinder: 'Cylinder', barrel: 'Barrel', trigger: 'Trigger and hammer', loader: 'Speedloader' },
  parts: [
    part('frame', 'frame', 'Frame', 'One piece around the cylinder. The round shield behind it keeps the rounds in.'),
    part('grips', 'frame', 'Rubber grip', 'One piece with a place for every finger.', [0, -0.012, 0.055]),
    part('latch', 'frame', 'Thumb latch', 'Pushed forward it lets the cylinder out.', [-0.03, 0, 0], { whole: true }),
    part('pins', 'frame', 'Pins and screws', 'The trigger and the hammer turn on them.', [0.05, 0, 0], { whole: true }),
    part('rear_sight', 'frame', 'Rear sight', 'Two screws move the notch.', [0, 0.025, 0]),
    part('crane', 'cylinder', 'Crane', 'The arm the cylinder swings out on.', [-0.05, 0, -0.03], { whole: true }),
    part('cylinder', 'cylinder', 'Cylinder', 'Eight chambers. Every pull of the trigger turns the next one behind the barrel.', [-0.02, 0, 0]),
    part('ejector', 'cylinder', 'Ejector', 'Push the rod and the star lifts all the cases out by their rims.', [0, 0, 0.06], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Five inches in a flat shroud, with a rail under the front.', [0, 0, -0.06]),
    part('front_sight', 'barrel', 'Front sight', 'Belongs into the middle of the rear notch, level with it.', [0, 0.02, 0]),
    part('sight_insert', 'barrel', 'Orange insert', 'Easy to find in a hurry.', [0, 0.032, 0], { whole: true }),
    part('trigger', 'trigger', 'Trigger', 'Its long pull turns the cylinder, draws the hammer back and lets it go.', [0, -0.03, 0], { whole: true }),
    part('hammer', 'trigger', 'Hammer', 'A thumb may cock it, then the pull is short and light.', [0, 0.03, 0.03], { whole: true }),
    part('loader', 'loader', 'Speedloader', 'Brings eight rounds at once.', [-0.09, -0.02, 0.07]),
    part('loader_body', 'loader', 'Body', 'Holds the rounds by their rims.'),
    part('loader_knob', 'loader', 'Knob', 'Turned it lets all the rounds go.', [0, 0, 0.03], { whole: true }),
    part('markings_barrel', 'barrel', 'Writing on the barrel', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const r8Loader = {
  id: 'r8-loader', name: 'R8 speedloader', model: r8Revolver.model, round: r8Revolver.round, only: 'loader', width: 0.0185, side: 'Right',
  groups: { loader: 'Parts' }, parts: r8Revolver.parts.filter(p => p.group === 'loader' && p.id !== 'loader')
};
export const round357 = {
  id: 'round-357', name: '.357 Magnum round', model: r8Revolver.round, without: ['case_fired'], width: 0.005, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Long brass with a wide rim, that is what the star takes it by.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The hammer hits it and it lights the powder.', [0, 0, 0.016]),
    part('bullet', 'round', 'Bullet', 'Copper with a hollow tip. The only part that flies out of the barrel.', [0, 0, -0.024])
  ]
};
export const firedCase357 = { id: 'case-357', name: '.357 Magnum fired case', model: r8Revolver.round, only: 'case_fired', width: 0.005, side: 'Right' };
