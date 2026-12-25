// The aim of every weapon after a shot: it climbs, a burst can be held by who pulls it down, and one careful shot is exact
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import * as machines from '../../engine/weapon/index.js';
import { createAfterkick } from '../../engine/3d/afterkick.js';

// Weapons take from the engine more than their mechanics, but nothing of that is needed here
const root = new URL('../../', import.meta.url), names = new Set();
for (const folder of ['weapons', 'range']) for (const file of readdirSync(new URL(folder, root), { recursive: true })) if (file.endsWith('.js')) for (const [, list] of readFileSync(new URL(`${folder}/${file}`, root), 'utf8').matchAll(/import \{([^}]*)\} from 'engine'/g)) for (const n of list.split(',')) names.add(n.trim().split(' as ')[0]);
const engine = `export * from '${new URL('engine/weapon/index.js', root)}';` + [...names].filter(n => n && !(n in machines)).map(n => `export const ${n} = null;`).join('');
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true } : next(name, context) });
const { carried } = await import('../../range/weapons.js'), { STATS, STAT_NAMES, effectOf, sayEffect } = await import('../../weapons/stats.js');

const DEG = 180 / Math.PI, FPS = 144;
// n shots, `gap` s between them, pull = rad/s of the mouse down
function burst({ data: { shooting } }, n, gap, pull = 0, after = 0) {
  const climb = createAfterkick(() => shooting, { random: () => 0.5 }), person = { pitch: 0, yaw: 0, aim: 1 };
  const run = s => { for (let i = 0; i < Math.round(s * FPS); i++) { person.pitch = Math.max(pull ? 0 : -9, person.pitch - pull / FPS); climb.step(1 / FPS, person); } };
  for (let i = 0; i < n; i++) { climb.kick(); run(gap); }
  const top = person.pitch * DEG;
  run(after);
  return { top, end: person.pitch * DEG, side: Math.abs(person.yaw) * DEG };
}

test('every weapon has it', () => {
  for (const { id, data: { shooting: s } } of carried) {
    assert.ok(s.climb && s.loose > 0 && s.climb.up > 0 && s.climb.back <= 1, id);
    const { top, end } = burst({ data: { shooting: s } }, 1, 0.1, 0, 2);
    assert.ok(top > 0.4 && top < 2.2 && end > 0 && end < top / 1.9, `${id} ${top} ${end}`);
  }
});
test('a whole magazine of automatic fire climbs far, and a hand that pulls holds it on a body', () => {
  for (const [id, gap] of [['ak-47', 0.096], ['mac-10', 0.055]]) {
    const kind = carried.find(k => k.id === id), free = burst(kind, 30, gap), held = burst(kind, 30, gap, 0.13);
    assert.ok(free.top > 8 && free.top < 16, `${id} ${free.top}`);
    assert.ok(held.top < free.top / 3 && free.side < 6, `${id} ${held.top} ${free.side}`);
  }
});
test('one careful shot goes where the sights point, the hip is good only for a room', () => {
  for (const { id, data: { shooting: s } } of carried) {
    const climb = createAfterkick(() => s), at = aim => climb.spread({ aim, speed: 0 });
    assert.equal(at(1), s.spread, id);
    assert.ok(at(0) > 0.008 && at(0) < 0.03, id);
  }
});
test('everything on the muzzle lowers recoil or spread and says so, sights are only looks', () => {
  assert.deepEqual(Object.keys(STATS), Object.keys(STAT_NAMES));
  for (const { id, data, muzzles = [], sights = [] } of carried) {
    for (const o of muzzles) { const e = effectOf(o, data); assert.ok(e.rise < 1 || e.spread < 1, `${id} ${o.id}`); assert.ok(e.rise <= 1 && e.spread <= 1 && e.side <= 1, `${id} ${o.id} ${JSON.stringify(e)}`); assert.match(sayEffect(o, data), /(recoil|spread) -\d+ %/); }
    for (const o of sights) assert.equal(sayEffect(o, data), '');
  }
});
