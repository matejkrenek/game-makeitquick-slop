// Floors of the hospital put together at random, and the lift between them
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createJourney, DOORS, PATIENCE, RIDE } from '../../arena/journey.js';
import { HOSPITAL, hospitalObjects } from '../../arena/maps/hospital-exhibit.js';
import { LAMPS, LIFT, MERCHANT, METAL, PIECES, ROOMS, SHOP, SOUTH, isShop, planFloor, problemsOf } from '../../arena/maps/plan.js';

const plans = Array.from({ length: 60 }, (_, i) => planFloor(1 + i * 104729));

test('every floor is in order, and no two are the same', () => {
  for (const p of plans) assert.deepEqual(problemsOf(p), [], 'floor ' + p.seed);
  assert.equal(new Set(plans.map(p => JSON.stringify(p.zones))).size, plans.length);
  const types = new Set(plans.flatMap(p => p.zones.map(o => o.type)));
  for (const id in ROOMS) assert.ok(types.has(id), id);
  assert.deepEqual(planFloor(5), planFloor(5));
});
test('what a shock jumps into is a piece of the hospital, and every floor has some', () => {
  for (const id in METAL) assert.ok(PIECES[id] && METAL[id] > 0.5 && METAL[id] < 2.4, id);
  for (const p of plans) assert.ok(p.items.filter(it => METAL[it.id]).length > 5, 'floor ' + p.seed);
});
test('there are never more lamps than every floor has', () => {
  for (const { lit, gates, broken } of plans) { assert.ok(lit.length > 3 && lit.length <= LAMPS - 3); assert.ok(gates.length + broken.length >= 6 && gates.length + broken.length <= 12); }
});
test('every piece can be drawn, and every kind of room has a name on its sign and things on its walls and floor', async () => {
  const read = async name => await readFile(new URL(`../../arena/maps/${name}.js`, import.meta.url), 'utf8'), [things, rooms, walls, surfaces] = await Promise.all(['hospital-things', 'hospital-rooms', 'hospital-walls', 'hospital-surfaces'].map(read));
  const drawn = things.slice(things.indexOf('export const DRAW'), things.indexOf('export const quarter')) + rooms.slice(rooms.indexOf('export const MORE'));
  for (const id in PIECES) assert.match(drawn, new RegExp(`(^|[ ,{])${id}(,|:|\\(| \\})`, 'm'), id);
  for (const [id, { name, mid = [], wall = [], line = [], rows, front }] of Object.entries(ROOMS)) {
    assert.ok(surfaces.includes(`'${name}'`), name);
    for (const what of [...mid, ...wall].map(o => o[0]).concat(line, rows ?? [], front ?? [])) assert.ok(PIECES[what], `${id}: ${what}`);
    for (const list of ['const ON =', 'const FLOOR =']) assert.match(walls.slice(walls.indexOf(list), walls.indexOf('\n};', walls.indexOf(list))), new RegExp(`[ {]${id}: \\[`), `${list} ${id}`);
  }
});

// The lift without a picture: person walks, floors are made at once or later
function ride({ slow = 0, stop } = {}) {
  const person = { position: { x: 0, y: 0, z: SOUTH + 1.4 } }, others = [], log = [], near = z => Math.abs(z - SOUTH) < 0.55, lift = () => ({ light: { intensity: 0 }, dim: 1, open: 1, call(go) { this.go = go; }, inside: ({ z }) => z > SOUTH + 0.5, between: ({ z }) => near(z) });
  const place = () => ({ made: { lift: lift(), number: { show() {} } } });
  let here = place();
  const journey = createJourney({ stop, people: () => [person], others: () => others, say: id => log.push(id), onFloor: n => log.push('floor ' + n), build: () => new Promise(done => setTimeout(() => done(place()), slow)), arrive: async next => { here = next; journey.begin(next); } });
  journey.begin(here);
  const go = async s => { for (let t = 0; t < s; t += 0.05) { journey.update(0.05); if (Math.round(t * 20) % 10 === 0) await new Promise(done => setTimeout(done)); } };
  return { journey, person, others, log, go, get lift() { return here.made.lift; } };
}
const OUT = SOUTH - 4, IN = SOUTH + 1.4;
test('the lift lets the player out, shuts, waits for the boss and goes up', async () => {
  const r = ride();
  r.journey.start(false);
  assert.equal(r.lift.open, 0);
  await r.go(DOORS + 3);
  assert.equal(r.lift.open, 1);          // it never shuts with the player inside, that would be a safe place
  r.person.position.z = OUT; await r.go(DOORS + 2);
  assert.ok(r.lift.open === 0 && !r.journey.busy);
  r.person.position.z = OUT; r.journey.call(); await r.go(DOORS + 3);
  assert.ok(r.journey.open && r.journey.busy && r.lift.open === 1);
  r.person.position.z = SOUTH; await r.go(2);
  assert.equal(r.lift.open, 1);          // somebody in the doorway
  r.person.position.z = IN; await r.go(DOORS + 0.8);
  assert.ok(r.journey.riding && r.lift.open === 0);
  await r.go(RIDE + DOORS + 0.6);
  assert.ok(r.journey.floor === 2 && r.lift.open === 1 && !r.journey.busy && r.log.includes('floor 2'));
});
test('it stops at the merchant without counting a floor, and waits there for who is still buying', async () => {
  let at = 0;
  const seeds = [], r = ride({ stop: () => at++ ? 0 : SHOP + 1 }), { journey } = r;
  journey.start(false); await r.go(DOORS + 0.2); journey.call(); await r.go(DOORS + RIDE + DOORS + 2.4);
  assert.ok(journey.floor === 1 && r.log.includes('floor 1') && !journey.busy && !journey.out);
  r.person.position.z = OUT; await r.go(0.2); assert.ok(journey.out);
  journey.call(); await r.go(PATIENCE * 2); assert.ok(journey.open);
  r.person.position.z = IN; await r.go(DOORS + RIDE + DOORS + 2.4);
  assert.ok(journey.floor === 2 && r.log.includes('floor 2'));
});
test('only a lift that says so is too high for a new game, and it hears which ride goes to the first floor', async () => {
  const r = ride(); assert.ok(!r.journey.high); r.lift.high = true; assert.ok(r.journey.high);
  const rides = []; r.lift.ride = (gone, first, to) => { if (gone !== null) rides.push([gone, first, to]); };
  r.journey.start(true); await r.go(RIDE); assert.ok(rides.length && rides.every(o => o[1]) && rides.at(-1)[2] >= rides.at(-1)[0]);
  await r.go(2); const { length } = rides; r.lift.ride = (gone, first) => { if (gone !== null) rides.push([gone, first]); };
  r.journey.go(2, 5); await r.go(1); assert.ok(rides.length > length && !rides.at(-1)[1]);
});
test('the merchant has a room of his own: no gates, the lift where it is on every floor', () => {
  const shop = planFloor(SHOP + 3), floor = planFloor(3);
  assert.ok(isShop(shop.seed) && !isShop(floor.seed) && shop.gates.length === 0 && shop.lit.length <= LAMPS);
  assert.deepEqual(shop.start, floor.start);
  const [x, , z] = MERCHANT.face; assert.ok(MERCHANT.at[1] < z && z < SOUTH && Math.abs(x) < 5);
});
test('a zombie in the cabin keeps the doors open, and a new game ends a ride', async () => {
  const r = ride({ slow: 30 });
  r.journey.start(false); await r.go(DOORS + 0.2);
  r.person.position.z = OUT; r.others.push({ position: { x: 0, y: 0, z: IN } }); await r.go(4);
  assert.equal(r.lift.open, 1);
  r.others.length = 0; await r.go(DOORS + 2);
  assert.equal(r.lift.open, 0);
  r.person.position.z = IN; r.journey.start(true);
  assert.ok(r.journey.riding);
  r.journey.start(false); await r.go(RIDE + 2); await new Promise(done => setTimeout(done, 60)); await r.go(1);
  assert.ok(r.journey.floor === 1 && !r.log.includes('floor 2') && LIFT.door < LIFT.wide);
});
// What has no name there finds itself, see duel/maps/found.js, only the lists of pictures and screens are complete
test('every name in the Objects view belongs to something in the hospital', async () => {
  const read = async name => await readFile(new URL(`../../arena/maps/${name}.js`, import.meta.url), 'utf8'), [walls, floor, pictures, screens] = await Promise.all(['hospital-walls', 'hospital-floor', 'hospital-pictures', 'hospital-screens'].map(read));
  const named = kind => Object.values(HOSPITAL).flatMap(o => Object.keys(o[kind] ?? {})).sort(), inside = (text, from) => text.slice(text.indexOf(from), text.indexOf('\n};', text.indexOf(from)));
  const keys = (text, from) => [...inside(text, from).matchAll(/^  (\w+)(?:: |\()/gm)].map(m => m[1]), listed = name => [...pictures.match(new RegExp(name + ' = \\{([^}]*)\\}'))[1].matchAll(/(\w+):/g)].map(m => m[1]).sort();
  const real = (kind, ids) => assert.deepEqual(named(kind).filter(id => !ids.includes(id)), [], kind);
  real('piece', Object.keys(PIECES));
  real('wall', keys(walls, 'export const HANG')); real('floor', keys(floor, 'export const LIE'));
  assert.deepEqual(named('sheet'), listed('SHEETS')); assert.deepEqual(named('lit'), [...listed('LIT'), ...listed('FILMS')].sort());
  assert.deepEqual(named('screen'), [...screens.match(/SCREENS = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]).sort());
  for (const id of named('screen')) assert.match(screens.slice(screens.indexOf('const DRAWN')), new RegExp(`[ ,]${id}[(:]`), id);
  const ids = hospitalObjects().map(o => o.id);
  assert.equal(new Set(ids).size, ids.length);
});
