// The laser and the light: who is dazzled by the light and what the one on the computer makes of it, and that every weapon has a place for both
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Group, Scene } from 'three';
import { createBrain } from '../../duel/brain.js';
import { torchOf } from '../../engine/3d/beams.js';
import { BEAMS, DAZZLE, dazzled } from '../../weapons/rail/beams.js';

const read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
const lamp = [0, 1.5, 0], north = [0, 0, -1], south = [0, 0, 1];

test('a light dazzles who looks into it from near, nobody else', () => {
  assert.equal(dazzled(lamp, north, [0, 1.6, -3], south), 1);
  assert.equal(dazzled(lamp, north, [0, 1.6, -3], north), 0, 'he looks away');
  assert.equal(dazzled(lamp, north, [3, 1.6, -3], south), 0, 'it shines beside him');
  assert.equal(dazzled(lamp, north, [0, 1.6, 3], north), 0, 'it shines the other way');
  assert.equal(dazzled(lamp, north, [0, 1.5, -DAZZLE.far - 0.1], south), 0, 'too far');
  let last = 1;
  for (let far = 1; far <= DAZZLE.far; far++) { const now = dazzled(lamp, north, [0, 1.5, -far], south); assert.ok(now <= last && now >= 0); last = now; }
});

test('an opponent with a light in the eyes aims worse, and soon as well as before', () => {
  const seeded = (a = 7) => () => (a = (a * 16807) % 2147483647) / 2147483647, STEP = 1 / 60;
  // How far from the middle of the target it looks, on average, rad
  const error = (dazed, from, to) => {
    const brain = createBrain({ flow: { free: () => true, aim() {}, way: () => [0, 0], distance: () => 1 }, solids: [], random: seeded() }), me = { x: 0, y: 0, z: 0, eye: 1.6, yaw: 0, pitch: 0, aim: 1, rounds: 9, full: 9, dodging: null, lying: false }, foe = { x: 0, z: -8, eye: 1.6, chest: 1.3 };
    let sum = 0, n = 0;
    for (let t = 0; t < to; t += STEP) {
      const wish = brain.think(STEP, { ...me, dazed: dazed(t) }, foe);
      me.yaw = wish.yaw; me.pitch = wish.pitch;
      if (t > from) { sum += Math.abs(me.yaw); n++; }
    }
    return sum / n;
  };
  const plain = error(() => 0, 2, 12), lit = error(() => 1, 2, 12), after = error(t => t < 2 ? 1 : 0, 6, 12);
  assert.ok(lit > plain * 2, `${lit} against ${plain}`);
  assert.ok(after < plain * 1.3, `${after} against ${plain}`);
});

const BARE = ['m249'];   // nothing goes on these
test('every weapon has a place for both, and the model has what the beams need', () => {
  const places = read('weapons/rail/rails.js').split('export const RAILS = {')[1].split('\n};')[0], model = JSON.parse(read('models/rail.gltf.json')), names = new Set(model.nodes.map(n => n.name));
  for (const [, id] of read('range/weapons.js').matchAll(/^    id: '([^']+)'(?:, slot: '\w+')?, name:/gm)) assert.equal(places.includes(`'${id}': railsOf(`), !BARE.includes(id), `${id}: a place for a laser`);
  for (const { from, lens } of Object.values(BEAMS)) for (const name of [from, lens]) assert.ok(names.has(name), name);
});

// One more light in a scene makes all of its programs again and the page stands for seconds: the man of the menu and of the loadout did that
test('somebody made in a group of his own brings no light to a scene', () => {
  const lights = o => { let n = 0; o.traverse(one => { n += !!one.isLight; }); return n; };
  const scene = new Scene(), there = new Group(), later = new Group();
  assert.ok(torchOf(scene)); assert.equal(lights(scene), 1);
  scene.add(there);
  assert.equal(torchOf(there), torchOf(scene), 'he shares the one that is there');
  torchOf(later); scene.add(later);
  assert.equal(lights(scene), 1);
});
