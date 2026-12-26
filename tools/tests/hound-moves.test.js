// How a dog moves, see 3d/hound.js of the engine: its paws stay where they stand, it falls down and lies still
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { createHounds } from '../../engine/3d/hound.js';

const model = JSON.parse(await readFile(new URL('../../models/zombie-hound.gltf.json', import.meta.url))), { rest: joints } = [...model.nodes, ...model.meshes].find(n => n.extras?.rest).extras;
const rest = Object.fromEntries(Object.entries(joints).map(([part, at]) => [part, new THREE.Vector3(...at)])), PAWS = ['hand_L', 'hand_R', 'foot_L', 'foot_R'], DT = 1 / 60;
function dog(how) { const hounds = createHounds(rest, how), one = hounds.add({ x: 0, z: 0, yaw: 0 }); one.manner = { gait: 'hound', hunch: 0 }; return { one, step(seconds, each = () => {}) { for (let t = 0; t < seconds; t += DT) { each(t); hounds.update(DT); } } }; }
const sole = (one, part) => new THREE.Vector3(0, -rest[part].y, 0).applyMatrix4(one.frames[part]), fine = one => PAWS.concat('head', 'chest').every(p => one.frames[p].elements.every(Number.isFinite));

test('paws do not slide on the ground, however it goes', () => {
  for (const [name, speed, turn, hunch] of [['sneak', 1.2, 0, 1], ['walk', 1.4, 0, 0], ['trot', 3.7, 0, 0], ['gallop', 6, 0, 0], ['trot in a circle', 3, 2.5, 0], ['turn on the spot', 0, 2, 0]]) {
    const { one, step } = dog(), before = {}, still = [];
    one.manner.hunch = hunch;
    step(5, t => {
      if (t > 1.5) for (const part of PAWS) {
        const at = sole(one, part), old = before[part];
        assert.ok(fine(one) && at.y > -0.06, `${name}: ${part} at ${at.y}`);
        if (old && at.y < 0.004 && old.y < 0.004) still.push(Math.hypot(at.x - old.x, at.z - old.z) / DT);
        before[part] = at;
      }
      one.yaw += turn * DT; one.move(-Math.sin(one.yaw) * speed, -Math.cos(one.yaw) * speed, DT);
    });
    still.sort((a, b) => a - b);
    assert.ok(still.length > 40 && still[Math.floor(still.length * 0.75)] < Math.max(0.35, speed * 0.14), `${name}: ${still[Math.floor(still.length * 0.75)]} m/s`);
  }
});
test('a leap lifts it, a push in the air throws it down and it gets up again', () => {
  let landed = 0;
  const { one, step } = dog({ onLand: () => landed++ });
  one.strike({ name: 'pounce', time: 1.05, lands: 0.6, go: 0.3 });
  step(0.55); assert.ok(one.lift > 0.3 && one.striking);
  step(0.6); assert.ok(landed === 1 && one.lift < 0.01 && !one.striking);
  one.strike({ name: 'pounce', time: 1.05, lands: 0.6, go: 0.3 });
  step(0.5); one.knock(2, 1);
  step(0.5); assert.ok(one.down && landed === 1 && one.frames.chest.elements[13] < 0.4);
  step(2); assert.ok(!one.down && one.frames.chest.elements[13] > 0.5);
});
test('it falls to the ground from every hit and with any legs gone, and comes to rest', () => {
  for (const part of ['head', 'chest', 'thigh_L']) for (const gone of [[], ['arm_L', 'fore_L', 'hand_L'], ['shin_R', 'foot_R', 'shin_L', 'foot_L']]) {
    const { one, step } = dog();
    gone.forEach(p => one.gone.add(p));
    step(0.5, () => one.move(0, -5, DT));
    one.fall({ part, way: new THREE.Vector3(1, 0.1, 0.3).normalize(), power: 1.6 });
    step(6);
    assert.ok(fine(one) && one.limp && one.frames.chest.elements[13] < 0.35 && one.frames.chest.elements[13] > 0, `${part} without ${gone}: ${one.frames.chest.elements[13]}`);
  }
});
