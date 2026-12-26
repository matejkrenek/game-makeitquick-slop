// The plaster patient: what his crust takes, how it breaks and when he runs, and that all games agree about it
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Vector3 } from 'three';
import { createCasts } from '../../arena/cast.js';
import { lookOf } from '../../arena/party.js';
import { CAST, KINDS, WEAPONS } from '../../arena/waves.js';

const model = JSON.parse(await readFile(new URL('../../models/zombie-cast.gltf.json', import.meta.url), 'utf8')), { plates } = model.nodes.find(n => n.extras?.plates)?.extras ?? model.meshes.find(m => m.extras?.plates).extras;
const number = name => plates.findIndex(p => p.name === name), count = bits => plates.filter((_, i) => bits >> i & 1).length;
function patient(broken = 0) {
  const said = [], freed = [], casts = createCasts({ say: id => said.push(id), particles: { emit() {} }, frees: one => freed.push(one) });
  const body = { plates, broken: 0, plateOf: (part, face) => face, plateNear: part => plates.findIndex((p, i) => !(body.broken >> i & 1) && p.parts.includes(part)), plateAt: () => new Vector3(), chip() {}, shed(i) { body.broken |= 1 << i; return true; } };
  const one = { manner: { gait: 'shamble' }, data: { body, kind: KINDS.cast, health: KINDS.cast.health, grown: { health: 1 } } };
  casts.dress(one, 1, broken);
  const shoot = (plate, o = {}) => { const h = { part: plates[plate]?.parts[0] ?? 'head', raw: WEAPONS['glock-19'].harm, harm: WEAPONS['glock-19'].harm, push: 1, power: 1, with: 'glock-19', way: new Vector3(0, 0, 1), at: new Vector3(), tears: null, ...o }; casts.meets(one, h, plate); casts.wears(one, h); one.data.health -= h.harm; return h; };
  return { one, body, casts, said, freed, shoot };
}

test('every plate is on a part of the body and knows those beside it', () => {
  assert.ok(plates.length <= 24);
  plates.forEach(({ name, near, parts }, i) => { assert.ok(parts.length && near.length, name); for (const n of near) assert.ok(n !== i && plates[n].near.includes(i), name); });
});
test('the crust takes a bullet instead of the body, a few of them break one plate', () => {
  const { shoot, body, one, said } = patient(), chest = number('chest_L');
  let shots = 0;
  while (!(body.broken >> chest & 1)) { assert.equal(shoot(chest).harm, 0); shots++; assert.ok(shots < 9); }
  assert.ok(shots >= 2 && shots <= 4, `${shots} shots`);
  assert.equal(one.data.health, KINDS.cast.health);
  assert.equal(count(body.broken), 1);
  assert.ok(said.includes('plaster-hit') && said.includes('plaster-break'));
  assert.ok(shoot(chest).harm > 0, 'it is bare there');
  const face = shoot(-1);
  assert.ok(face.harm > 0, 'the mouth and the eyes are never covered');
});
test('much at once also breaks what is beside it', () => {
  const { shoot, body } = patient();
  shoot(number('belly'), { raw: CAST.holds * 5, harm: CAST.holds * 5 });
  assert.ok(count(body.broken) >= 3);
});
test('without half of it he gets rid of the rest on his knees and elbows and runs, once', () => {
  const { shoot, body, freed } = patient();
  for (let i = 0; i < plates.length && !freed.length; i++) while (!(body.broken >> i & 1) && !freed.length) shoot(i);
  assert.equal(freed.length, 1);
  for (const [i, { name }] of plates.entries()) if (/^(knee|elbow)/.test(name)) assert.ok(body.broken >> i & 1, name);
  for (let i = 0; i < plates.length; i++) if (!(body.broken >> i & 1)) shoot(i);
  assert.equal(freed.length, 1);
});
test('no limb comes off while there is plaster around it', () => {
  const arm = number('arm_R'), whole = patient(), bare = patient(1 << arm), torn = { tears: 'arm_R', part: 'arm_R' };
  assert.equal(whole.shoot(arm, torn).tears, null);
  assert.equal(bare.shoot(arm, torn).tears, 'arm_R');
});
test('who joins later is told what is broken', () => {
  const told = { net: 1, id: 'cast', x: 0, y: 0, z: 0, yaw: 0, voice: 1, scale: 1, pace: 1, body: 'cast', dye: 0, tone: 0, health: 50, from: 'here', manner: { gait: 'shamble', cast: 1, splint: -1 }, grown: { haste: 1, health: 1, harm: 1, eager: 1 }, gone: [], bare: 5 };
  assert.equal(lookOf(told)?.bare, 5);
  assert.equal(lookOf({ ...told, bare: -1 })?.bare, 0);
  assert.equal(lookOf(told)?.manner.splint, -1);
});
