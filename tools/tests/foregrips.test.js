// Grips under the handguard: which weapons have them, how the left hand holds them and that they only help against recoil
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createHands } from '../../engine/3d/grips.js';

registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'data:text/javascript,export const loadModel=0,extend=0,openSkin=()=>({now:{}}),loadPicture=0', shortCircuit: true } : next(name, context) });
const { idleGrip, idleRifle } = await import('../../range/idle.js'), { STATS, effectOf, sayEffect } = await import('../../weapons/stats.js'), { akGrips, m4Grips, foregripObjects, saigaGrips, ssgGrips, svdGrips } = await import('../../weapons/foregrips/foregrips.js');
const load = async id => ({ hands: (await import(`../../weapons/${id}/grips.js`)).hands, shooting: (await import(`../../weapons/${id}/shooting.js`)).shooting, mechanics: (await import(`../../weapons/${id}/mechanics.js`)).mechanics });
const model = name => JSON.parse(readFileSync(new URL(`../../models/${name}.gltf.json`, import.meta.url))), ON = { 'ak-47': akGrips, svd: svdGrips, ssg10: ssgGrips, 'saiga-12': saigaGrips, m4: m4Grips };

test('only the rifles have them', () => {
  const lists = [...readFileSync(new URL('../../range/weapons.js', import.meta.url), 'utf8').matchAll(/^    id: '([^']+)'[^]*?(?=^  }|^    id:)/gm)].filter(m => / grips: /.test(m[0])).map(m => m[1]);
  assert.deepEqual(lists.sort(), Object.keys(ON).sort());
});
test('the model has each of them and the Objects view shows it', () => {
  const names = new Set(model('foregrip').nodes.map(n => n.name));
  for (const { id } of akGrips) assert.ok([id, id + '_mount', id + '_body'].every(n => names.has(n)), id);
  assert.deepEqual(foregripObjects.map(o => o.only), akGrips.map(g => g.id));
});
for (const [name, list] of Object.entries(ON)) test(`${name}: the left hand holds each and is not further from its shoulder than the arm reaches`, async () => {
  const { hands, shooting: { pose } } = await load(name), { nodes } = model(name), own = hands.grips.find(g => g.id === hands.left);
  for (const { id, parent, at, grips } of list) {
    assert.ok(nodes.some(n => n.name === parent), parent);
    const [hold] = grips, place = [...hold.at];
    assert.equal(grips.length, 1); assert.equal(hold.id, hands.left); assert.equal(hold.hand, 'left'); assert.equal(hold.part, parent);
    assert.deepEqual(Object.keys(hold.fingers).sort(), Object.keys(own.fingers).sort());
    for (let i = nodes.findIndex(n => n.name === parent); i >= 0; i = nodes.findIndex(n => n.children?.includes(i))) nodes[i].translation?.forEach((v, k) => { place[k] += v; });
    assert.ok(Math.hypot(...hold.at.map((v, i) => v - at[i])) < 0.14, id);
    // As in grips.test.js
    const [x, y, z] = place.map((v, i) => v - pose.butt[i]), far = Math.hypot(x + 0.32 * Math.cos(pose.blade), y, z + 0.32 * Math.sin(pose.blade));
    assert.ok(far < 0.45, `${id}: ${far.toFixed(3)} m from the left shoulder`);
  }
});
test('less recoil and no other spread', async () => {
  for (const [name, list] of Object.entries(ON)) for (const o of list) {
    const data = await load(name), e = effectOf(o, data);
    assert.ok(STATS['grip-' + o.id] && e.rise < 1 && e.side < 1 && e.shove <= 1, o.id); assert.deepEqual([e.spread, e.hip], [1, 1]);
    assert.match(sayEffect(o, data), /^recoil -\d+ %(, aside -\d+ %)?$/);
  }
});
test('while it is on, the hand gets its hold by the same name, then its own again', () => {
  const grip = (id, x) => ({ id, hand: 'left', part: 'a', at: [x, 0, 0], turn: [0, 0, 0], fingers: {} }), hands = createHands({}, [grip('support', 0), grip('magazine', 1)], () => null), at = () => hands.sides.left.grip.at[0];
  hands.hold('left', 'support', { time: 0 });
  hands.replace([grip('support', 5)]); assert.equal(at(), 5);
  hands.hold('left', 'magazine', { time: 0 }); assert.equal(at(), 1);
  hands.hold('left', 'support', { time: 0 }); assert.equal(at(), 5); assert.equal(hands.gripOf('left'), 'support');
  hands.add(grip('support', 2)); assert.equal(at(), 5);   // a change saved in the Objects view is under it
  hands.replace([]); assert.equal(at(), 2);
});
test('the hand does not slide along a grip, but the moves have the same names', () => {
  assert.deepEqual(idleGrip.map(m => m.id), idleRifle.map(m => m.id));
  for (const { steps } of idleGrip) for (const [, what, value] of steps) if (what === 'left') assert.ok(!value.at);
});
