// Rules of the pistol's sounds, run by `npm test`: every event is heard, follows what happened and is never quite the same
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { CUES, ROOMS, TAKES, TARGETS, addAdaptive, createBag, plan, settle } from '../../engine/sound/adaptive.js';
import { EVENTS, createPistol, createWeaponSound, record } from '../../engine/weapon/index.js';
import { LASTING, soundName, soundValues } from '../../engine/weapon/sound.js';
import { createFall } from '../../sound/fall.js';
import { createFlesh, forceOf } from '../../sound/flesh.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { mechanics as colt } from '../../weapons/colt-1911/mechanics.js';
import { mechanics as pump } from '../../weapons/pump-shotgun/mechanics.js';
import { mechanics as sniper } from '../../weapons/ssg10/mechanics.js';
import { mechanics as marksman } from '../../weapons/svd/mechanics.js';
import { mechanics as launcher } from '../../weapons/m79/mechanics.js';
import { mechanics as saiga } from '../../weapons/saiga-12/mechanics.js';
import { mechanics as mac } from '../../weapons/mac-10/mechanics.js';
import { mechanics as saw } from '../../weapons/m249/mechanics.js';
import { mechanics as mp5 } from '../../weapons/mp5/mechanics.js';
import { mechanics as carbine } from '../../weapons/m4/mechanics.js';
import { mechanics as rifle } from '../../weapons/ak-47/mechanics.js';
import { mechanics as eagle } from '../../weapons/desert-eagle/mechanics.js';
import { mechanics as revolver } from '../../weapons/r8-revolver/mechanics.js';

// The whole engine needs a browser, the sounds take only the building parts from it
const parts = new URL('../../engine/sound/parts.js', import.meta.url).href;
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: `data:text/javascript,export * as soundParts from '${parts}'`, shortCircuit: true } : next(name, context) });
const { adaptive, rooms, soundFolders } = await import('../../sound/cues.js');
const { takes } = await import('../../sound/takes.js');
addAdaptive({ takes, adaptive, rooms });

const cue = id => CUES.find(c => c.id === id), computed = new Set(Object.values(soundFolders).flat().map(s => s.id));
// Loudness of all layers together, without anything random
const loud = (id, values) => plan(cue(id), { ...ROOMS.range, ...values }, { random: () => 0.5 }).reduce((sum, p) => sum + p.vol, 0);
const demo = id => record(mechanics, mechanics.demos.find(d => d.id === id)).events;

test('recordings are there and layers use only what exists', () => {
  for (const [id, t] of Object.entries(TAKES)) for (const f of t.files) assert.ok(existsSync(new URL(f)), id);
  for (const c of CUES) for (const l of c.layers) {
    assert.ok(l.take ? TAKES[l.take] : computed.has(l.sound), `${c.id}: ${l.take ?? l.sound}`);
    for (const b of l.by ?? []) {
      assert.ok(TARGETS[b.to], `${c.id}: ${b.to}`);
      assert.ok(b.curve.every((p, i) => !i || p[0] > b.curve[i - 1][0]), `${c.id}: curve by ${b.value} goes back`);
    }
  }
});
test('every event of the weapon has its sound', () => {
  const silent = ['bullet-exit', 'barrel-lock', 'function-check', 'lid-open', 'lid-shut', 'belt-laid'];   // the same moment as the shot, the closed slide and the fallen striker, and a belt that no weapon of the game has yet
  const belt = ['lid-open', 'lid-shut', 'belt-laid'];   // only a weapon with a belt has them, under sounds of its own
  for (const name of Object.keys(EVENTS).filter(name => !belt.includes(name))) assert.equal(!!cue(name), !silent.includes(name), name);
  for (const name of LASTING.filter(n => n !== 'spring-move')) assert.ok(cue(name).loop, name);
  for (const d of mechanics.demos) for (const e of demo(d.id)) if (!silent.includes(e.name)) assert.ok(plan(cue(e.name), { ...ROOMS.range, ...soundValues(e, mechanics) }).length, `${d.id}: ${e.name}`);
});
for (const [name, own] of [['the rifle', rifle], ['the M4', carbine], ['the Desert Eagle', eagle], ['the Colt', colt], ['the shotgun', pump], ['the Saiga', saiga], ['the sniper rifle', sniper], ['the Dragunov', marksman], ['the revolver', revolver], ['the MAC-10', mac], ['the M249', saw], ['the MP5', mp5], ['the M79', launcher]]) test(name + ' has its own sounds and every event is heard', () => {
  for (const [event, id] of Object.entries(own.sounds)) { assert.ok(EVENTS[event] || LASTING.includes(event) || /^(quiet|compensator|brake|weight|choke|duckbill)-fire$/.test(event), event); assert.ok(!id || cue(id), id); }   // '' = nothing is heard
  for (const d of own.demos) for (const e of record(own, d).events) if (!['bullet-exit', 'barrel-lock', 'function-check'].includes(e.name) && soundName(own, e.name)) assert.ok(plan(cue(soundName(own, e.name)), { ...ROOMS.range, ...soundValues(e, own) }).length, `${d.id}: ${e.name}`);
});
test('every take is a piece of the file of its set', () => {
  for (const [id, span] of Object.values(TAKES).flatMap(t => t.files.map(f => f.split('#t=')))) {
    if (!span) continue;
    const [from, to] = span.split(',').map(Number), file = readFileSync(new URL(id)), at = file.indexOf('mdhd'), length = file.readUInt32BE(at + 20) / file.readUInt32BE(at + 16);   // the header of its track: samples in a second, samples
    assert.ok(from >= 0 && to > from + 0.02 && to <= length + 0.001, `${id} ${span}`);
  }
});
for (const [name, own] of [['Glock', mechanics], ['rifle', rifle], ['M4', carbine], ['Desert Eagle', eagle], ['Colt', colt], ['shotgun', pump], ['Saiga', saiga], ['sniper rifle', sniper], ['Dragunov', marksman], ['MP5', mp5]]) test(`${name} without rounds clicks at every pull`, () => {
  for (const state of [{ chamber: false }, { chamber: true, rounds: 0 }]) {
    const weapon = createPistol(own, { random: () => 0.5 }).set(state), heard = [];
    weapon.on(e => heard.push(e.name));
    const pull = () => { heard.length = 0; weapon.pull(); weapon.update(0.4); weapon.free(); weapon.update(0.4); return heard.filter(n => ['fire', 'dry-fire', 'trigger-dead'].includes(n)); };
    assert.deepEqual(pull(), [state.chamber ? 'fire' : 'dry-fire'], 'first');
    if (state.chamber && (own === rifle || own === marksman || own === saiga || own === mp5)) pull();   // it closes on the empty chamber, its hammer falls once more
    for (let i = 0; i < 3; i++) assert.deepEqual(pull(), ['trigger-dead']);
  }
});
test('harder is louder, a fuller magazine is lower and heavier', () => {
  for (const id of ['slide-rear', 'slide-front', 'slide-catch', 'magazine-seat', 'case-hit', 'round-press', 'part-land']) {
    const more = Object.fromEntries(Object.entries(cue(id).test).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
    assert.ok(loud(id, { ...more, force: 1 }) > loud(id, { ...more, force: 0.2 }) * 1.3, id);
  }
  const layer = name => cue('round-in').layers.find(l => l.name === name);
  for (let i = 1; i <= 15; i++) {
    const now = { load: i / 15 }, before = { load: (i - 1) / 15 };
    assert.ok(settle(layer('Click'), now).pitch < settle(layer('Click'), before).pitch);
    assert.ok(settle(layer('Weight of rounds'), now).vol > settle(layer('Weight of rounds'), before).vol);
  }
});
test('the shotgun: every value it can get is heard, the pump follows the hand and more pellets knock more', () => {
  const shotgun = CUES.filter(c => c.id.startsWith('shotgun-'));
  for (const c of shotgun.filter(c => !c.loop)) for (const [value, list] of Object.entries(c.test)) if (Array.isArray(list)) for (const one of list) {
    const values = Object.fromEntries(Object.entries(c.test).map(([k, v]) => [k, k === value ? one : Array.isArray(v) ? v[0] : v]));
    assert.ok(loud(c.id, values) > 0.01, `${c.id}: ${value} ${one}`);
  }
  for (const id of ['shotgun-pump-rear', 'shotgun-pump-front']) assert.ok(loud(id, { force: 1 }) > loud(id, { force: 0.3 }) * 1.3, id);
  const knocks = pellets => plan(cue('shotgun-pellets-hit'), { pellets, distance: 5, surface: 'paper' }).length;
  assert.deepEqual([1, 2, 5, 9].map(knocks), [1, 2, 4, 5]);
});
test('the last shot and the slide that stays open sound different', () => {
  const layers = (id, v) => plan(cue(id), { ...ROOMS.range, ...v }).length;
  assert.ok(layers('fire', { last: true }) > layers('fire', { last: false }));
  assert.ok(demo('last').some(e => e.name === 'slide-catch') && !demo('last').some(e => e.name === 'slide-front'));
});
test('two same actions are never the same', () => {
  const pick = createBag();
  for (const c of CUES.filter(c => !c.loop)) {
    const values = Object.fromEntries(Object.entries(c.test ?? {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
    let last = null;
    for (let i = 0; i < 40; i++) {
      const p = plan(c, { ...ROOMS.range, ...values }, { pick });
      assert.ok(p.length, c.id);
      assert.notDeepEqual(p, last, c.id);
      last = p;
    }
  }
  const one = createBag();
  for (let i = 0, before = -1; i < 300; i++) { const n = one('shot', 6); assert.notEqual(n, before); assert.ok(n >= 0 && n < 6); before = n; }
});
test('events keep their distances inside a frame and slow motion spreads them', () => {
  for (const slow of [1, 0.05]) {
    const played = [], sfx = { play: (id, v, o) => played.push([id, o.delay]), loop: () => ({ set() {}, stop() {} }) }, weapon = createPistol(mechanics, { random: () => 0.5 }).set({ rounds: 5, chamber: true }), voice = createWeaponSound(weapon, sfx), at = {}, real = {};
    weapon.on(e => { at[e.name] ??= e.t; });
    weapon.pull(12.5, 250);
    let time = 0;
    for (let i = 0; i < 12 / slow; i++) {
      const dt = 1 / 60;
      weapon.update(dt * slow); voice.update(dt);
      for (const [id, delay] of played.splice(0)) { assert.ok(delay >= 0 && delay <= dt); real[id] ??= time + delay; }
      time += dt;
    }
    const gap = (list, a, b) => list[b] - list[a];
    assert.ok(Math.abs(gap(real, 'fire', 'slide-rear') * slow - gap(at, 'fire', 'slide-rear')) < 0.0005, 'slow ' + slow);
  }
});
test('a hit into a body is a quiet knock: the head is another one, more power is louder, far away is quieter', () => {
  const at = (place, force, distance) => loud('body-hit', { place, force, distance });
  for (const place of ['body', 'head']) {
    assert.ok(at(place, 1, 3) > at(place, 0.3, 3) * 1.2);
    assert.ok(at(place, 0.8, 25) < at(place, 0.8, 2) * 0.6);
    assert.ok(at(place, 1, 0) < loud('fire', { last: false }) * 0.7);
  }
});
test('a hit into a body is told once, whatever flew into it', () => {
  const heard = [], at = { clone: () => at }, flesh = createFlesh({ play: (id, v) => heard.push([id, v.place, v.force]), ear: () => ({ distance: 5, pan: 0 }) });
  let before = 0;
  const figure = { onHit: () => before++ }, blow = (part, more) => figure.onHit({ part, power: 1, at, ...more }), wait = s => { for (let i = 0; i < s * 60; i++) flesh.update(1 / 60); return heard.splice(0); };
  flesh.follow(figure);
  for (const part of ['arm_L', 'chest', 'head', 'arm_R']) blow(part, { power: 0.4 });   // pellets of one shell
  const got = wait(1);
  assert.deepEqual(got.map(h => h[1]), ['head']);
  assert.ok(got[0][2] > forceOf(0.4));
  assert.equal(before, 4);
  blow('thigh_L'); flesh.update(1 / 60); blow('chest');   // a pellet that comes a frame later
  assert.deepEqual(wait(1).map(h => h[1]), ['body']);
  blow('chest', { at: null, deadly: true });
  assert.deepEqual(wait(1), []);
});
test('a body that falls lands once or twice with its weight, not with every joint', () => {
  // Parts of the fighter as his ragdoll touched the ground after a shot in the chest: seconds, part, m/s
  const touches = [[0.45, 'foot_R', 0.9], [0.5, 'thigh_L', 3.34], [0.517, 'thigh_R', 1.65], [0.533, 'hand_L', 3.94], [0.55, 'hand_R', 3.93], [0.583, 'hand_L', 1.99], [0.633, 'shin_L', 1.61], [0.817, 'fore_L', 1.31], [0.9, 'foot_R', 2.19], [1.033, 'arm_L', 1.9], [1.083, 'head', 3.8], [1.15, 'fore_R', 1.98], [1.2, 'arm_R', 1.33], [1.233, 'hand_L', 2.38], [1.45, 'foot_R', 1.05]];
  const heard = [], fall = createFall((id, values) => heard.push({ id, ...values }));
  let time = 0;
  for (const [t, part, speed] of touches) { fall.update(t - time); time = t; fall.thud(part, speed); }
  const heavy = heard.filter(h => h.id === 'body-fall');
  assert.equal(heavy.length, 2);
  assert.ok(heavy[0].force >= 0.75 && heard.length <= 6, `${heard.length} sounds`);
  for (const { id, ...values } of heard) assert.ok(loud(id, values) > 0, id);
  assert.ok(loud('body-fall', heavy[0]) > 2.5 * loud('limb-fall', { force: 0.5 }));
});
test('nothing hard is heard in a falling body', () => {
  for (const id of ['body-fall', 'limb-fall', 'lie', 'roll']) for (const l of cue(id).layers) assert.ok(!['polymer', 'mag-knock', 'steel'].includes(l.take), `${id}: ${l.take}`);
});
test('one that sinks down from a crouch is heard too', () => {
  const heard = [], fall = createFall(id => heard.push(id));
  fall.update(0.4); fall.thud('hand_L', 3.4); fall.thud('foot_L', 8);
  for (let i = 0; i < 60; i++) fall.update(1 / 60);
  assert.deepEqual(heard, ['limb-fall', 'body-fall']);
});
