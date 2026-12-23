// Grips as data: every one is complete and holds a part that the model has, reloading uses only grips that exist
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hands as glock, skins } from '../../weapons/glock-19/grips.js';
import { hands as ak } from '../../weapons/ak-47/grips.js';
import { hands as colt } from '../../weapons/colt-1911/grips.js';
import { hands as eagle } from '../../weapons/desert-eagle/grips.js';
import { inspecting } from '../../range/inspects.js';
import { reloading, reloadingBig, reloadingColt, reloadingRifle, unloading, unloadingBig, unloadingColt, unloadingRifle } from '../../range/moves.js';

const model = name => JSON.parse(readFileSync(new URL(`../../models/${name}.gltf.json`, import.meta.url))), nodes = file => new Set(file.nodes.map(n => n.name));
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'], idsOf = ({ grips }) => grips.map(g => g.id);
const WEAPONS = [['glock-19', glock, [reloading, unloading, inspecting]], ['ak-47', ak, [reloadingRifle, unloadingRifle]], ['desert-eagle', eagle, [reloadingBig, unloadingBig]], ['colt-1911', colt, [reloadingColt, unloadingColt]]];

for (const [name, hands] of WEAPONS) test(`${name}: every grip has a place, a turn and five fingers`, () => {
  const { grips } = hands, ids = idsOf(hands);
  assert.equal(new Set(ids).size, ids.length);
  for (const g of grips) {
    assert.match(g.hand, /^(left|right)$/);
    assert.ok([g.at, g.turn].every(a => a.length === 3 && a.every(Number.isFinite)), g.id);
    for (const f of FINGERS) {
      const x = g.fingers[f], shapes = Array.isArray(x) ? [x] : [x.off, ...x.poses.map(p => p[1])].filter(Boolean);
      for (const s of shapes) assert.ok(s.length === 5 && s.every(v => Math.abs(v) <= 95), `${g.id}: ${f}`);
    }
    for (const t of g.touch ?? []) assert.ok(ids.includes(t) && grips.find(x => x.id === t).hand !== g.hand, g.id);
  }
});
for (const [name, { grips }] of WEAPONS) test(`${name}: grips hold parts of the model`, () => {
  const parts = nodes(model(name)).add('round_chamber').add('hand');   // rounds are added by the engine, the place of an empty hand by range/workbench.js
  for (const g of grips) for (const p of [g.part, ...g.show ?? []]) assert.ok(!p || parts.has(p), `${g.id}: ${p}`);
});
test('the arm has all bones', () => {
  const bones = nodes(model('arm'));
  for (const b of ['upper', 'fore', 'twist', 'hand', ...FINGERS.flatMap(f => [1, 2, 3].map(k => f + k))]) assert.ok(bones.has(b), b);
});
test('every skin of the hands is a glove on the same bones', () => {
  const place = file => Object.fromEntries(file.nodes.filter(n => !('mesh' in n)).map(n => [n.name, [...n.translation ?? [0, 0, 0], ...n.rotation ?? [0, 0, 0, 1]]])), own = place(model('arm'));
  for (const s of skins.filter(s => s.model)) {
    const file = model(s.model.match(/([^/]+)\.gltf\.json$/)[1]), bones = place(file);
    assert.deepEqual(file.nodes.filter(n => 'mesh' in n).map(n => n.name), ['glove'], s.id);
    assert.deepEqual(Object.keys(bones).sort(), Object.keys(own).sort(), s.id);
    for (const b in own) own[b].forEach((v, i) => assert.ok(Math.abs(v - bones[b][i]) < 1e-4, `${s.id}: ${b}`));
  }
});
for (const [name, hands, moves] of WEAPONS) test(`${name}: hands on the range use grips that exist and end where they began`, () => {
  const ids = idsOf(hands);
  for (const id of [hands.right, hands.left]) assert.ok(ids.includes(id));
  for (const move of moves) for (const set of [{ had: true, open: true }, { had: false, open: false }, { had: false, open: true }]) {
    const last = { ...hands };
    for (const [, , [id, , , side = 'left'] = []] of move(set).filter(([, what]) => what === 'hand')) { assert.ok(ids.includes(id), id); last[side] = id; }
    assert.deepEqual([last.right, last.left], [hands.right, hands.left]);
  }
});
