// Parts of the SSG 10 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/ssg10.gltf.json, made by tools/blender/ssg10.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - bolt, bolt_handle and bolt_shroud slide along Z, the first two also turn about Z in the axis of the bore. bolt_knob goes with the handle, striker with the shroud
// - rounds stand on the empty nodes mag_round_01 (top) to mag_round_05, one to the left, one to the right
// - scope holds everything of the scope, the middle of its rear lens is `sight` in shooting.js
const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });
export const ROUNDS = 5;
const filled = n => Object.fromEntries(Array.from({ length: ROUNDS }, (_, i) => [`mag_round_${String(i + 1).padStart(2, '0')}`, { pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], visible: i < n, kind: 'live' }]));
const fill = { name: 'Rounds', max: ROUNDS, start: ROUNDS, pose: filled };

export const ssg10 = {
  id: 'ssg10', name: 'SSG 10',
  model: base + 'ssg10.gltf.json', round: base + 'round-300.gltf.json',
  width: 0.02, fill,
  groups: { receiver: 'Receiver and barrel', bolt: 'Bolt', chassis: 'Chassis', stock: 'Stock', scope: 'Scope', magazine: 'Magazine' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'A round tube with a rail on top. The bolt slides in it.', [0, 0.05, 0]),
    part('barrel', 'receiver', 'Barrel', 'Thick and heavy, so it stays still and cool. The flutes that turn around it save weight.', [0, 0.02, -0.14]),
    part('bolt', 'bolt', 'Bolt', 'Two lugs lock it behind the round. A groove along it keeps dirt away.', [0, 0.05, 0.16], { whole: true }),
    part('bolt_handle', 'bolt', 'Bolt handle', 'Lifted it unlocks the bolt and cocks the striker.', [0.03, 0.05, 0.16], { whole: true }),
    part('bolt_knob', 'bolt', 'Knob', 'Long, so that a glove finds it without looking.', [0.03, -0.03, 0], { whole: true }),
    part('bolt_shroud', 'bolt', 'Bolt shroud', 'Closes the bolt at the back and guides the striker.', [0, 0.05, 0.21], { whole: true }),
    part('striker', 'bolt', 'Striker', 'Its end is seen at the back when it is cocked.', [0, 0, 0.05], { whole: true }),
    part('chassis', 'chassis', 'Chassis', 'One block of aluminium that holds everything together.', [0, -0.03, 0]),
    part('forend', 'chassis', 'Forend', 'The left hand holds it. The barrel does not touch it anywhere.', [0, -0.02, -0.07]),
    part('grip', 'chassis', 'Grip', 'Ribs on its back, shallow places for fingers in front.', [0, -0.05, 0.02], { whole: true }),
    part('trigger', 'chassis', 'Trigger', 'Short and light, it breaks like glass.', [0, -0.03, 0], { whole: true }),
    part('mag_catch', 'chassis', 'Magazine catch', 'A lever between the guard and the magazine.', [0, -0.05, 0], { whole: true }),
    part('safety', 'chassis', 'Safety', 'A slider beside the bolt.', [0.04, 0, 0], { whole: true }),
    part('stock_hinge', 'stock', 'Hinge', 'The stock folds to the left for carrying.', [0, 0, 0.05]),
    part('stock', 'stock', 'Stock', 'A skeleton, light but stiff.', [0, 0, 0.06]),
    part('butt_pad', 'stock', 'Butt pad', 'Ribbed rubber against the shoulder.', [0, 0, 0.05], { whole: true }),
    part('cheek_rest', 'stock', 'Cheek rest', 'Moves up and down, so that the eye is right behind the scope.', [0, 0.04, 0], { whole: true }),
    part('scope_body', 'scope', 'Scope', 'Shows things three and a half or seven times closer.', [0, 0.09, 0]),
    part('scope_zoom', 'scope', 'Zoom ring', 'The wheel of the mouse turns it.', [0, 0.09, 0.03], { whole: true }),
    part('scope_elevation', 'scope', 'Elevation turret', 'Moves the cross up and down.', [0, 0.13, 0], { whole: true }),
    part('scope_windage', 'scope', 'Windage turret', 'Moves the cross to the sides.', [0.04, 0.09, 0], { whole: true }),
    part('scope_focus', 'scope', 'Focus', 'Makes near and far things sharp.', [-0.04, 0.09, 0], { whole: true }),
    part('scope_mount', 'scope', 'Rings', 'Two rings clamped to the rail.', [0, 0.065, 0], { whole: true }),
    part('scope_glass', 'scope', 'Lenses', 'Coated, that is why they shine violet.', [0, 0.09, 0], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Five rounds, one to the left, one to the right.', [0, -0.11, 0]),
    part('mag_body', 'magazine', 'Magazine body', 'A steel box.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds.', undefined, { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Slides off when the magazine is cleaned.', [0, -0.03, 0]),
    part('markings_chassis', 'chassis', 'Writing on the chassis', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const ssg10Magazine = {
  id: 'ssg10-magazine', name: 'SSG 10 magazine', model: ssg10.model, round: ssg10.round, only: 'magazine', width: 0.017, side: 'Left', fill,
  groups: { magazine: 'Parts' }, parts: ssg10.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine')
};
export const round300 = {
  id: 'round-300', name: '.300 round', model: ssg10.round, without: ['case_fired'], width: 0.007, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Brass, with a belt over the groove for the claw.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The striker hits it and it lights the powder.', [0, 0, 0.02]),
    part('bullet', 'round', 'Bullet', 'Long and slim, it keeps its speed far away.', [0, 0, -0.04])
  ]
};
export const firedCase300 = { id: 'case-300', name: '.300 fired case', model: ssg10.round, only: 'case_fired', width: 0.007, side: 'Right' };
