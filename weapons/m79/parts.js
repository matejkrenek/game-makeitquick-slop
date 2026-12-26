// Parts of the M79 for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/m79.gltf.json, made by tools/blender/m79.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the face the barrel closes against. How they move is in mechanics.js.
// - crane turns about X in the pin of the hinge and takes the barrel with everything on it, extractor slides back along the barrel, latch turns about Y
// - the grenade in the barrel stands on the empty node mag_round_01, the one in the hand on load_round_01 of loader
const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const m79 = {
  id: 'm79', name: 'M79',
  model: base + 'm79.gltf.json', round: base + 'round-40mm.gltf.json',
  width: 0.0266,
  groups: { receiver: 'Receiver', barrel: 'Barrel', sights: 'Sights', wood: 'Stock' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'A short block with the hinge in front. The barrel closes against its round face.'),
    part('latch', 'receiver', 'Latch', 'The thumb pushes it aside and the barrel falls open.', [0, 0.04, 0.01], { whole: true }),
    part('safety', 'receiver', 'Safety', 'Goes on by itself on the real one whenever it is opened. Here it does not.', [0, 0.03, 0.04], { whole: true }),
    part('trigger_guard', 'receiver', 'Trigger guard', 'It can be turned aside for thick gloves.', [0, -0.05, 0], { whole: true }),
    part('trigger', 'receiver', 'Trigger', 'One pull, one grenade.', [0, -0.03, 0], { whole: true }),
    part('hammer', 'receiver', 'Hammer', 'Inside, hits the firing pin.', [0, 0.06, 0.05], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Forty millimetres wide, with six shallow grooves that make the grenade spin.', [0, 0, -0.12]),
    part('extractor', 'barrel', 'Extractor', 'Lifts the empty case by its rim when the barrel opens.', [0, 0, 0.03], { whole: true }),
    part('forend', 'barrel', 'Forend', 'The left hand holds it and pulls the barrel open by it.', [0, -0.05, -0.12]),
    part('forend_screw', 'barrel', 'Screw', 'Holds the wood on the barrel.', [0, -0.08, -0.12], { whole: true }),
    part('front_sight', 'sights', 'Front sight', 'A blade between two ears.', [0, 0.03, -0.12]),
    part('rear_sight', 'sights', 'Foot of the rear sight', 'The frame lies down on it when it is not needed.', [0, 0.03, -0.12]),
    part('leaf', 'sights', 'Rear sight', 'A frame that stands up. The higher the notch, the further the grenade goes.', [0, 0.05, -0.12], { whole: true }),
    part('stock', 'wood', 'Stock', 'Walnut with pressed diamonds where the hand is.', [0, 0, 0.09]),
    part('recoil_pad', 'wood', 'Recoil pad', 'Rubber against the shoulder.', [0, 0, 0.13]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' })
  ]
};
export const round40 = {
  id: 'round-40mm', name: '40 mm grenade, M79', model: m79.round, without: ['case_fired'], width: 0.0223, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Aluminium. Only a little powder is in it, that is why the grenade is so slow.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.02]),
    part('bullet', 'round', 'Grenade', 'Goes off at the first thing it meets. The copper band fits the grooves of the barrel.', [0, 0, -0.06])
  ]
};
export const firedCase40 = { id: 'case-40mm', name: '40 mm fired case, M79', model: m79.round, only: 'case_fired', width: 0.0223, side: 'Right' };
