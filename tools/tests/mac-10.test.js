// Rules of the MAC-10, run by `npm test`: it shoots from an open bolt, so nothing waits in its chamber
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, record } from '../../engine/weapon/index.js';
import { openBolt } from '../../range/openbolt.js';
import { SEAR, mechanics as spec } from '../../weapons/mac-10/mechanics.js';
import { shooting } from '../../weapons/mac-10/shooting.js';

const run = id => record(spec, spec.demos.find(d => d.id === id));
const times = (r, name) => r.events.filter(e => e.name === name).map(e => e.t);
const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/mac-10.gltf.json', import.meta.url))).nodes.map(n => n.name));

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= spec.magazine.rounds; i++) assert.ok(nodes.has(spec.magazine.round(i)), String(i));
  for (const n of [shooting.muzzle, shooting.port, 'round_chamber']) assert.ok(n === 'round_chamber' || nodes.has(n), n);
});
test('the pull lets the bolt go and the shot comes when it is closed, then the sear holds it again', () => {
  const r = run('shot'), at = name => times(r, name)[0];
  for (const name of ['fire', 'eject', 'sear-break', 'sear-catch']) assert.equal(times(r, name).length, 1, name);
  assert.ok(at('fire') - at('sear-break') > 0.02 && at('fire') - at('sear-break') < 0.05, 'the bolt is on its way');
  assert.ok(at('eject') > at('fire') && at('sear-catch') > at('eject'));
  assert.equal(r.frames.at(-1).slide.x, SEAR);
});
test('it shoots about eighteen rounds a second and slams shut on the empty magazine', () => {
  const w = createPistol(spec, { random: () => 0.5 }).set({ rounds: 30, chamber: true, auto: true }), shots = [], said = [];
  w.on(e => { said.push(e.name); if (e.name === 'fire') shots.push(e.t); });
  w.pull();
  for (let i = 0; i < 2500; i++) w.update(0.001);
  assert.equal(shots.length, 30);
  const rate = 29 / (shots.at(-1) - shots[0]);
  assert.ok(rate > 16 && rate < 20, rate.toFixed(1));
  assert.ok(said.includes('dry-fire') && w.state.slide.x === 0 && !w.charged && !w.ready);
  for (let i = 0; i < 3; i++) { said.length = 0; w.free(); w.update(0.3); w.pull(); w.update(0.3); assert.ok(said.includes('trigger-dead') && !said.includes('dry-fire'), 'the bolt is closed, so it only clicks'); }
});
test('the selector stops it after every round', () => {
  const w = createPistol(spec).set({ rounds: 30, chamber: true }); w.pull(); w.update(0.6);
  assert.equal(w.state.shots, 1);
  assert.ok(w.charged && w.ready && !w.state.chamber);
});

function perform(set, moves, more = {}) {
  const w = createPistol(spec).set(set), said = [];
  w.on(e => said.push(e.name));
  const script = moves({ had: !!w.state.magazine, open: !w.charged, rounds: w.state.magazine?.mag.count, ...more }), length = script.at(-1)[0] + 0.6;
  for (let t = 0; t < length; t += 0.001) {
    while (script.length && t >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'insert') w.insert(w.magazine(value ?? 5)); else if (what === 'push') w.push(...value); else if (/^(catch|letMagazine|grab|drag|let|pull|free)$/.test(what)) w[what](...[value].flat());
    }
    w.update(0.001);
  }
  return { w, said };
}
test('every way to reload ends ready to shoot, and it is cocked only when the bolt lies in front', () => {
  const { out: OUT, into: INTO, close: CLOSE } = openBolt.reload.ways;
  for (const out in OUT) for (const into in INTO) for (const close in CLOSE) for (const set of [{ rounds: 0 }, { rounds: 7, chamber: true }, { magazine: false }]) {
    if (out === 'keep' && set.magazine === false) continue;
    const { w, said } = perform(set, openBolt.reload, { style: { out, into, close } }), name = [out, into, close, JSON.stringify(set)].join(' ');
    assert.ok(w.ready && !w.state.slide.hand && w.state.slide.x === SEAR && w.state.magazine.seated && w.state.magazine.mag.count === 30, name);
    assert.ok(!said.includes('refused') && !said.includes('fire'), name);
    assert.equal(said.includes('slide-grab'), !set.chamber, name);
  }
});
test('it is unloaded without a shot, the hand eases the bolt forward', () => {
  for (const set of [{ rounds: 9, chamber: true }, { rounds: 0 }, { magazine: false }, { magazine: false, chamber: true }]) {
    const { w, said } = perform(set, openBolt.unload), name = JSON.stringify(set);
    assert.ok(!w.state.magazine && w.state.slide.x === 0 && !w.state.slide.hand && !w.charged, name);
    assert.ok(!said.some(e => /fire|refused|sear-catch/.test(e)), `${name} ${said}`);
  }
});
