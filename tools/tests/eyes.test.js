// True first person: the player chooses it, the person can go into its body and out of it, and how it walks does not change. three.js is replaced by the little of it the body needs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const fake = `
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } add(o) { return this.set(this.x + o.x, this.y + o.y, this.z + o.z); } }
class Q { copy() { return this; } }
class R { set() { return this; } }
class O { constructor() { this.position = new V(); this.rotation = new R(); this.quaternion = new Q(); this.layers = { set() {} }; } add() {} updateProjectionMatrix() {} updateMatrixWorld() {} }
export { V as Vector3, Q as Quaternion, R as Euler, R as Matrix4, O as Group, O as PerspectiveCamera };
export class Box3 { constructor(min, max) { this.min = min; this.max = max; } }
export class Ray { constructor() { this.origin = new V(); this.direction = new V(); } }`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { createPerson } = await import('../../engine/3d/person.js');
const read = name => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');

test('the player sees out of the body unless the classic view is chosen', () => {
  assert.match(read('ui/settings.js'), /eyes: \{ body: .*calm: .*free: /); assert.match(read('ui/settings.js'), /eyes: 'body'/);
  assert.match(read('range/shooter.js'), /person\.truth = now\.eyes !== 'free'; s\.person\.calm = now\.eyes === 'calm'/);
  assert.match(read('ui/menu.js'), /\['First person', 'eyes'\]/);
});

test('in the body and out of it the person walks, jumps and lies the same', () => {
  const way = into => {
    const p = createPerson(), seen = [];
    for (let i = 0; i < 360; i++) {
      p.inhabit(into(i)); assert.equal(p.embodied, into(i));
      if (i === 60) p.jump(); if (i === 200) p.lie();
      p.update(1 / 60, { x: 0, y: -1 }, false, i < 180); const { x, y, z } = p.position; seen.push([x, y, z, p.height, p.speed].map(v => v.toFixed(6)).join());
    }
    return seen;
  };
  const classic = way(() => false);
  assert.deepEqual(way(() => true), classic); assert.deepEqual(way(i => i % 90 > 45), classic);
});

test('somebody seen from the outside is never the body of the player', () => {
  const p = createPerson({ outside: true });
  p.inhabit(true); assert.equal(p.embodied, false); p.inhabit(false); p.update(1 / 60); assert.equal(p.embodied, false);
});
