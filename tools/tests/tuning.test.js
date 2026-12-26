// The Database view: numbers go where the game reads them and nowhere else, and weapons still work when they are quicker or slower
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import * as machines from '../../engine/weapon/index.js';
import { createRecoil } from '../../engine/3d/recoil.js';
import { COMBO, chains } from '../../arena/combo.js';
import { STYLES } from '../../arena/style.js';
import { WEAPONS, harmOf, PLACES } from '../../arena/waves.js';
import { TIERS, shareOf } from '../../collection/tiers.js';
import { isShown } from '../../data/shown.js';
import { FIGHTERS } from '../../range/fighters.js';
import { at as tempo } from '../../range/tempo.js';

// Weapons take from the engine more than their mechanics, but nothing of that is needed here
const root = new URL('../../', import.meta.url), names = new Set(), { createWeapon, createPistol } = machines;
for (const folder of ['weapons', 'range']) for (const file of readdirSync(new URL(folder, root), { recursive: true })) if (file.endsWith('.js')) for (const [, list] of readFileSync(new URL(`${folder}/${file}`, root), 'utf8').matchAll(/import \{([^}]*)\} from 'engine'/g)) for (const n of list.split(',')) names.add(n.trim().split(' as ')[0]);
const engine = `export * from '${new URL('engine/weapon/index.js', root)}';` + [...names].filter(n => n && !(n in machines)).map(n => `export const ${n} = null;`).join('');
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true } : next(name, context) });
const { tables } = await import('../../data/tuning.js'), { carried } = await import('../../range/weapons.js');

const table = id => tables.find(t => t.id === id), kind = id => carried.find(k => k.id === id), numbers = () => JSON.stringify([carried.map(k => [k.full, k.paces, k.data.shooting, k.data.mechanics.bullet, k.data.mechanics.slide]), WEAPONS, FIGHTERS, PLACES, TIERS]);
const change = (id, row, values) => table(id).apply({ id: row, ...values }), back = (id, row) => table(id).apply({ id: row });

test('every row has values within the limits of its fields', () => {
  for (const { id, rows, fields, about } of tables) for (const row of rows) for (const f of fields) {
    if (f.type === 'title' || !f.when(row)) continue;
    if (f.type === 'check') { assert.equal(typeof row[f.k], 'boolean', `${id} ${row.id} ${f.k}`); continue; }
    const end = typeof f.max === 'function' ? f.max(row) : f.max;
    assert.ok(row[f.k] >= f.min && row[f.k] <= end, `${id} ${row.id} ${f.k} ${row[f.k]}`);
    if (about) assert.equal(typeof about(row), 'string');
  }
  assert.deepEqual(table('weapons').rows.map(r => r.id), carried.map(k => k.id));
});
test('each field changes only its own row, and everything can go back', () => {
  const before = numbers();
  for (const t of tables) for (const row of t.rows) t.apply(row);
  assert.equal(numbers(), before, 'original rows change nothing');
  const shoots = id => JSON.stringify([kind(id).data.shooting, kind(id).data.mechanics.bullet, WEAPONS[id]]), others = carried.filter(k => k.id !== 'glock-19').map(k => k.id), was = others.map(shoots);
  const glock = table('weapons').rows.find(r => r.id === 'glock-19');
  table('weapons').apply(Object.fromEntries(Object.entries(glock).map(([k, v]) => [k, typeof v === 'number' ? v * 0.9 + 0.1 : v])));
  assert.deepEqual(others.map(shoots), was);
  assert.notEqual(numbers(), before);
  back('weapons', 'glock-19');
  assert.equal(numbers(), before);
});
test('what is changed is what the game reads', () => {
  change('weapons', 'glock-19', { harm: 50 }); change('body', 'head', { times: 2 }); change('characters', 'player', { flip: 40 }); change('crates', 'mythic', { odds: 99 });
  assert.equal(harmOf('glock-19', 'head'), 100); assert.equal(FIGHTERS.player.clumsy.flip, 0.4); assert.equal(FIGHTERS.bot.clumsy.flip, 0.15); assert.equal(shareOf(TIERS.at(-1)), 0.5);
  change('weapons', 'glock-19', { harm: 1e9 }); assert.equal(WEAPONS['glock-19'].harm, 300);
  change('weapons', 'glock-19', { harm: 'x' }); assert.equal(WEAPONS['glock-19'].harm, 32);
  back('body', 'head'); back('characters', 'player'); back('crates', 'mythic');
});
test('a map and a weapon can be hidden and shown, the first pistol always stays', () => {
  for (const [id, row, of] of [['maps', 'mall', 'maps'], ['weapons', 'svd', 'weapons'], ['attachments', 'sight-micro', 'attachments'], ['attachments', 'muzzle-suppressor', 'attachments']]) { change(id, row, { shown: false }); assert.equal(isShown(of, row), false); back(id, row); assert.ok(isShown(of, row)); }
  change('weapons', 'colt-1911', { shown: true }); assert.ok(isShown('weapons', 'colt-1911')); back('weapons', 'colt-1911');
  assert.ok(!table('weapons').fields.find(f => f.k === 'shown').when(table('weapons').rows[0]));
});
test('moves of a combo and its rules can be tuned', () => {
  change('combos', 'vault', { adds: 0.6, chains: true }); assert.equal(STYLES.vault.combo, 0.6); assert.ok(chains('vault')); assert.equal(chains('slide'), false);
  back('combos', 'vault'); assert.equal(STYLES.vault.combo, 0.2); assert.equal(chains('vault'), false);
  change('combos', 'wallrun', { chains: false }); assert.equal(chains('wallrun'), false); back('combos', 'wallrun'); assert.ok(chains('wallrun'));
  const { most } = COMBO; change('combo-rules', 'all', { most: 2 }); assert.equal(COMBO.most, 2); back('combo-rules', 'all'); assert.equal(COMBO.most, most);
});
test('recoil of a weapon that is already in the hand changes', () => {
  const r = createRecoil(kind('glock-19').data.shooting.recoil, { random: () => 0.5 }), most = () => { let m = 0; r.reset(); r.kick('fire'); for (let i = 0; i < 300; i++) { r.update(0.001); m = Math.max(m, r.turn[0]); } return m; };
  const usual = most();
  change('weapons', 'glock-19', { rise: 16.8 }); assert.ok(Math.abs(most() / usual - 2) < 0.01);
  change('weapons', 'glock-19', { stiff: 1800 }); assert.ok(most() < usual * 0.9);
  back('weapons', 'glock-19'); assert.equal(most(), usual);
});
test('automatic fire is as quick as the table says', () => {
  for (const id of ['ak-47', 'mac-10', 'm249', 'mp5', 'm4']) for (const rate of [300, table('weapons').rows.find(r => r.id === id).rate, 900, 1400]) {
    change('weapons', id, { rate });
    const { mechanics } = kind(id).data, w = createWeapon(mechanics, { random: () => 0.5 }), shots = [];
    w.set({ rounds: 20, chamber: true, auto: true }); w.on(e => { if (e.name === 'fire') shots.push(e.t); }); w.pull(mechanics.trigger.travel, 250);
    for (let i = 0; i < 8000; i++) w.update(0.001);
    assert.ok(shots.length >= 20, `${id} ${rate}: ${shots.length} shots`);
    const real = 60 * (shots.length - 1) / (shots.at(-1) - shots[0]);
    assert.ok(Math.abs(real / rate - 1) < 0.04, `${id} ${rate} is ${real}`);
    back('weapons', id);
  }
});
test('loading, pumping and the bolt end ready at every speed', () => {
  for (const k of carried.filter(c => !c.data.mechanics.cylinder)) for (const pace of [0.5, 0.8, 1, 1.4, 2]) for (let n = 0; n < 12; n++) for (const what of k.pump ? ['reload', 'pump'] : ['reload']) {
    const { mechanics } = k.data, w = createPistol(mechanics), name = `${k.id} ${what} ${pace}`, said = [];
    if (what === 'pump') { w.set({ rounds: 3, chamber: true }); w.pull(mechanics.trigger.travel, 250); w.update(0.2); w.free(); w.update(0.2); } else if (mechanics.magazine.tube) w.set({ rounds: 2, chamber: true }); else w.set({ rounds: 0, chamber: false });
    w.on(e => said.push(e));
    const start = w.state.t, s = w.state, script = tempo(k[what]({ had: !!s.magazine, open: mechanics.slide.sear ? !w.charged : s.stop.held || !s.chamber, held: s.stop.held, rounds: s.magazine?.mag.count ?? 0 }), pace, mechanics);
    for (let i = 0, rest = 0; i < 20000 && rest < 700; i++, rest = script.length ? 0 : rest + 1) {
      while (script.length && w.state.t - start >= script[0][0]) {
        const [, does, value] = script.shift();
        if (does === 'insert') w.insert(w.magazine(k.full));
        else if (does === 'push' || does === 'feed' || does === 'lid' || does === 'belt') w[does](...value);
        else if (does === 'drag') w.drag(...[value].flat());
        else if (['grab', 'let', 'catch', 'thumb', 'letMagazine', 'shell'].includes(does)) w[does](value);
      }
      w.update(0.001);
    }
    assert.ok(w.state.magazine?.seated && (mechanics.slide.sear ? w.charged : w.state.chamber?.kind === 'live') && !w.state.slide.hand, `${name}: ${said.map(e => e.name).join(' ')}`);
    assert.equal(said.some(e => e.name === 'refused'), false, `${name} refused`);
    if (what === 'reload') assert.ok(w.state.magazine.mag.count >= k.full - 1, name);
  }
});
test('what an attachment does can be tuned, a sight has nothing to tune', () => {
  const suppressor = kind('glock-19').muzzles.find(o => o.id === 'suppressor'), was = { ...suppressor.stats };
  change('attachments', 'muzzle-suppressor', { spread: 50, rise: 90 }); assert.equal(suppressor.stats.spread, 0.5); assert.equal(suppressor.stats.rise, 0.9);
  back('attachments', 'muzzle-suppressor'); assert.deepEqual(suppressor.stats, was);
  assert.equal(table('attachments').rows.find(r => r.id === 'sight-micro').spread, undefined);
});
