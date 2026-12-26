// The zombie mode: waves of them come out of the gates of a map, the player shoots them with the weapons of the range, is hurt, heals by boxes and upgrades and starts again after falling.
// It begins on a screen where the map is chosen, some of them stand there already
import { PerspectiveCamera, Vector3 } from 'three';
import { createBlood, createStage3d } from 'engine';
import { tr } from '../lang/index.js';
import { achieve } from '../achievements/own.js';
import { createWitness } from '../achievements/witness.js';
import { collection } from '../collection/own.js';
import { forArena, forBoss, forWave } from '../collection/rewards.js';
import { makeMap, surroundOf } from '../duel/maps/make.js';
import { pairOf } from '../duel/pair.js';
import { createVeil } from '../duel/veil.js';
import { createOwnBody, shootsSelf } from '../game/body.js';
import { LOOK } from '../game/look.js';
import { createHeat, tensionOf } from '../game/tension.js';
import { createComboing } from '../range/combo.js';
import { FIGHTERS } from '../range/fighters.js';
import { createFocusing } from '../range/focus.js';
import { KEYS, createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { showWay, slowed } from '../ui/hud.js';
import { CRATES, also, at, behind, controlsScreen, deadScreen, graphicsScreen, keysScreen, overScreen, pauseScreen, screen, settingsScreen } from '../ui/menu.js';
import { LISTS, settings } from '../ui/settings.js';
import { READY } from '../ui/levels.js';
import { createWounds } from '../ui/wounds.js';
import { sayEffect } from '../weapons/stats.js';
import { bestScore, bestWave, keepBest, keepWave } from './best.js';
import { finishOf, pointsOf } from './combo.js';
import { createEnemies } from './enemies.js';
import { gearOf } from './gear.js';
import { AT, createJourney } from './journey.js';
import { createLevels } from './levels.js';
import * as maps from './maps/list.js';
import { createBoxes } from './boxes.js';
import { SUPPLY, createNeed, createSupply } from './supply.js';
import { createPack } from './pack.js';
import { createPowers } from './powers.js';
import { createTesting } from './testing.js';
import { UPGRADES, createUpgrades } from './upgrades.js';
import { BOSSES, KINDS, PLAYER, REST, WEAPONS, bossRound, harmOf, isBossAfter, mended, waveOf } from './waves.js';

const others = () => Object.keys(LISTS.undead).length > 1 ? [['Change map', 'do:setup']] : [];   // only when there is another map
export const screens = () => [
  screen('arena', 'Zombies', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: '{round}', value: 'left', under: 'left', show: 'fighting' }],
    ['hud-boss', { a: 'ct', x: 0, y: 51, w: 220, h: 14 }],
    ['text', { name: 'Message', a: 'ct', x: 0, y: 66, w: 420, h: 24, text: '{message}', font: 'num', align: 0.5 }],
    ['text', { name: 'Next wave', a: 'ct', x: 0, y: 90, w: 420, h: 14, text: '{hint}', font: 'text', align: 0.5 }],
    ['hud-score', { a: 'lb', x: 11, y: -8, w: 120, h: 16 }],
    ['hud-level', { a: 'lb', x: 11, y: -36, w: 92, h: 14 }],
    ['hud-upgrades', { a: 'cc', x: 0, y: -12, w: 464, h: 160 }],
    ['hud-brass', { a: 'lb', x: 11, y: -54, w: 90, h: 14 }],
    ['hud-health', { a: 'cb', x: -76, y: -10, w: 92, h: 30 }],
    ['hud-rounds', { a: 'cb', x: 76, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['hud-focus', { a: 'cb', x: 0, y: -10, w: 44, h: 30 }],
    ['hud-combo', { a: 'cc', x: 150, y: 24, w: 120, h: 72 }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 300, h: 14 }],
    ['hud-taken', { a: 'lt', x: 10, y: 24, w: 124, h: 100 }]
  ]),
  deadScreen('arena-ready', 'Zombies', 'Zombies'),
  also(pauseScreen('arena-away', 'Zombies', [['Start again', 'do:again'], ...others()], [['Gloves', 'gloves']], undefined, [], '', false), ['upgrades-taken', at(50, 252, 190, 90)]),
  settingsScreen('arena-settings', 'Zombies, settings'),
  graphicsScreen('arena-graphics', 'Zombies, graphics'),
  keysScreen('arena-keys', 'Zombies, keys'),
  controlsScreen('arena-controls', 'Zombies, controls', KEYS),
  also(overScreen('arena-over', 'Zombies, over', '{result}', [['Wave', 'wave'], ['Bosses down', 'bosses'], ['Level', 'level'], ['Zombies down', 'kills'], ['Score', 'score'], ['Best score here', 'best'], ['Furthest wave here', 'furthest'], ['Best combo', 'combo'], ['Brass', 'earned']], [CRATES, ...others()]), ['upgrades-taken', at(254, 298, 336, 56)])
];
const PICKS = { pick0: ['Digit1', 'Numpad1', 'Pad14'], pick1: ['Digit2', 'Numpad2', 'Pad12'], pick2: ['Digit3', 'Numpad3', 'Pad15'], swap: ['Digit4', 'Numpad4', 'Pad13'] };   // one of the upgrades, or others instead, as ui/levels.js says
const BREATH = 1.1, AFTER = 4;   // s from the last zombie to the upgrades, s at least from the choice to the next wave
const REST_OF_CHOICE = 250, FAR = 9, FEW = 5, BURNS = 0.4;   // ms a choice of a map has to stay before it is loaded, m from the player to a gate that is used, how many of the nearest ones are, s between two burns by acid
const LOBBY = ['walker', 'runner', 'brute', 'bloater'];   // who stands beside the first screen

// menu() = back to the main menu, or to the screen of it that is given, crates() = opens them and comes back, see game/view.js
export function createArenaStage(host, { menu, crates, music }) {
  const testing = createTesting();   // only for developers
  const supply = createSupply(), need = createNeed();   // rounds beside the weapons, and when more of them come
  const heat = createHeat(), pack = createPack(), shooter = createShooter({ room: 'arena', fighter: 'player', pack }), from = new Vector3(), wounds = createWounds(shooter), veil = createVeil(maps), places = new Map(), camera = new PerspectiveCamera(40, 1, 0.05, 250);
  shooter.supply = supply;
  const upgrades = createUpgrades({ health: () => PLAYER.health, wounded: () => stage.data.hp < stage.data.max_hp * 0.9, table: { ...UPGRADES, ...gearOf(pack, carried, { ready: kind => shooter.fetch([kind]).catch(console.error), say: sayEffect }) } });
  let powers = null, place = null, enemies = null, body = null, blood = null, wave = null, waiting = 2.5, gap = 0, over = false, changing = null, soon = 0, lobby = false, last = 0, burnt = 0, burning = 0, harmed = 0, rested = 0, mending = 0, before = 0, boxes = null, wanted = [], again = 0, told = 0, fought = 0, climb = false, flash = 0;   // before = the best score when this game began, wanted = boxes that wait for a place, s to the next look for one, s for which it is said what was in one, fought = the wave after which a boss is already dead, climb = the lift comes as soon as the upgrades are chosen, flash = s a message stays
  const focus = shooter.focus = createFocusing(shooter, { may: () => !over, pays: () => 0.35 * upgrades.focus });   // there is always somebody to hit
  const combo = shooter.combo = createComboing(shooter, { may: () => !over, longer: () => upgrades.sum('combo') });
  const achieved = achieve(shooter.sfx), tell = (...what) => { if (testing.counts) achieved(...what); }, witness = createWitness(shooter, { tell });   // for achievements
  // Points of this run bring levels, and each of them one of the upgrades after the wave
  const levels = createLevels({
    upgrades,
    onUp(level) { stage.data.level = level; shooter.sfx.play('level-up', {}); },
    onOffer() { shooter.sfx.play('upgrade-offer', {}); },
    onTake({ rarity }) { waiting = Math.max(waiting, AFTER); shooter.sfx.play('upgrade-taken', { rarity: rarity === 'epic' ? 2 : rarity === 'rare' ? 1 : 0 }); }
  });
  function choose() {   // by keys, the mouse keeps looking around
    const keys = Object.keys(PICKS).filter(key => shooter.pressed(stage, key));
    if (levels.offer && !over && levels.age > READY && keys.length) if (keys[0] === 'swap') levels.swap(); else levels.pick(+keys[0].slice(4));
    shooter.asked = !!levels.offer && !over;
    stage.data.peek = stage.input.down('board') && !over ? stage.data.peek ?? [8, 8] : null;   // the mouse goes over the upgrades in the corner, see ui/levels.js
  }
  // What was won goes into the hands at once, a new weapon comes up by itself. Only the bare pistol is left for a new game
  pack.on(got => shooter.equip().then(() => { const i = shooter.list.findIndex(w => w.id === got); if (i >= 0) shooter.use('weapon-' + i); }).catch(console.error));
  const journey = createJourney({
    person: { get position() { return stage.person.position; } }, others: () => enemies.live, say: (...a) => say(...a), may: () => !over, feel: force => stage.senses.feel({ shake: [0.1, 0.55, 0.05] }, force),
    build: seed => nextFloor(seed), arrive: floor => arrive(floor),
    onRide() { stage.data.hint = stage.data.message = ''; },
    onFloor(n) { stage.data.floor = n; if (stage.data.wave) stage.data.round = tr('Floor {0}', n); if (stage.data.wave) waiting = REST; else waiting = 5; stage.data.message = tr('Floor {0}', n); flash = 2.6; }
  });
  const chosen = () => settings.now.undead;
  const ear = at => { const p = from.copy(at).applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length(); return { distance, pan: distance ? 0.8 * p.x / distance : 0 }; };
  const say = (id, values, at) => { const { distance, pan } = ear(at.isVector3 ? at : from.set(at.x ?? at[0], at.y ?? at[1], at.z ?? at[2])); shooter.sfx.play(id, { ...values, distance }, { pan }); };
  // The game has no end but the fall, so the best is kept on the way: whoever closes the page in the thirtieth wave does not lose it
  function keep() {
    const { score, wave: n } = stage.data;
    if (!testing.counts) return;
    if (score > bestScore(place.id)) keepBest(place.id, score);
    keepWave(place.id, n);
  }
  // What the whole game brings, also to those who leave it before they fall
  function settle() {
    const { data } = stage, record = testing.counts && data.score > before;
    keep();
    pay(forArena({ waves: wave && !wave.boss ? data.wave - 1 : data.wave, record }));
    return record;
  }
  function reset() {
    unstand();
    if (stage.data.begun && !over && stage.data.wave) settle();
    testing.reset();
    before = bestScore(place.id);
    enemies.clear(); wave = null; waiting = 3; over = false; wounds.clear(); blood.clear(); place.crumble.clear(); place.panes.clear(); shooter.tidy(); upgrades.reset(); powers.reset(); levels.reset(); shooter.asked = false; burnt = burning = rested = mending = 0;
    Object.assign(stage.data, { hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, round: tr('Wave {0}', 1), boss: null, bosses: 0, floor: 1, level: 1, left: 0, kills: 0, score: 0, earned: 0, message: '', hint: '' }); fought = 0; climb = false;
    const { person } = stage, [x, z] = place.start;
    person.position.set(x, 0, z); person.yaw = place.map.yaw ?? 0; person.pitch = 0; person.leaning = 0; person.crouching = false;
    boxes.clear(); need.reset(); supply.reset(); wanted = ['ammo']; again = told = 0; stage.data.hints = [];
    pack.reset(); shooter.renew(); focus.reset(); combo.reset();
  }
  // ---- Maps are made when they are wanted, and kept
  async function make(id, calm = null, seed = 1 + Math.floor(Math.random() * 1e9), storey = 1) {   // seed = the number a floor is made from, place.map.plan.seed
    const { map, place: made, kit } = await makeMap(id, { calm, load: id => maps.loadMap(id, seed, storey) });
    kit.panes.onBurst = ({ point, area }) => say('glass-break', { force: Math.min(1, 0.5 + area / 8) }, point);
    const { old, surround } = surroundOf(made.made?.surround ?? kit.surround);
    return Object.assign(made, { map, old, surround, crumble: kit.crumble, panes: kit.panes, floors: [...made.floors ?? [], ...made.made?.floors ?? []] });
  }
  function prepare(id) {
    if (!places.has(id)) { const made = make(id); places.set(id, made); made.catch(() => places.delete(id)); }
    return places.get(id);
  }
  const wet = () => blood.surround({ things: [...place.old.filter(o => !o.userData.pane), ...place.made?.seen ?? []], walls: place.walls });
  function into(next) {
    const { old } = place, there = stage.visit(next);
    place = stage.map = next; stage.air = next.air;
    journey.begin(place);
    shooter.move({ ...next, old }); journey.opened(() => enemies.enter(place.map)); boxes.enter(place.map); wet();
    return there;
  }
  // ---- Floors: the next one is made while the lift goes, the one before is gone for ever
  async function nextFloor(seed) { const { id } = place, floor = await make(id, () => new Promise(done => setTimeout(done)), seed, journey.floor); await stage.prepare(floor); return Object.assign(floor, { leave: () => stage.drop(floor) }); }
  async function arrive(floor) {
    const before = place, there = into(floor);
    places.set(place.id, Promise.resolve(place));
    blood.clear(); shooter.tidy();
    await there;
    stage.drop(before);
  }
  async function change() {
    for (let id; (id = chosen()) !== place.id;) {
      const next = await prepare(id);
      if (chosen() !== id) continue;
      const there = into(next);
      reset(); stand();
      await there;
    }
  }
  function follow() {
    clearTimeout(soon);
    stage.data.record = record();
    if (stage.data.begun) return;   // the game that goes on keeps its map
    stage.data.loading = !!changing || chosen() !== place.id;
    if (changing || !stage.data.loading) return;
    soon = setTimeout(() => { changing = change().catch(e => { console.error(e); settings.set('undead', place.id); }).finally(() => { changing = null; follow(); }); }, REST_OF_CHOICE);
  }
  const record = () => { const best = bestScore(chosen()), wave = bestWave(chosen()); return best ? wave ? tr('Best here: {0} points, wave {1}', best, wave) : tr('Best score here {0}', best) : 'Hold out as long as you can'; };
  // ---- Before it begins: some of them look at whoever chooses the map
  function stand() {
    enemies.clear(); lobby = true; body.show(false); journey.rest();
    const { eye, look, fov, left, right, back } = pairOf({ show: place.map.show, walls: place.walls, fighters: 4 }), wide = stage.person.camera.aspect;
    [left, right, ...back].forEach(([x, z], i) => { const a = Math.atan2(x - eye[0], z - eye[2]) + (i % 2 ? -0.3 : 0.3); enemies.add(LOBBY[i], { at: [x, z], way: [-Math.sin(a), -Math.cos(a)], wide: 0 }); });
    camera.position.set(...eye); camera.lookAt(...look); camera.fov = fov; camera.aspect = wide;
    camera.setViewOffset(wide, 1, -Math.max(0, Math.min(0.41, wide / 2 - 0.4)), 0.03, wide, 1);   // as in duel/lobby.js: they stand right of the menu
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    for (let i = 0; i < 15; i++) enemies.update(1 / 30, false);
    stage.eyes = camera;
  }
  function unstand() { if (!lobby) return; lobby = false; body.show(true); if (stage.eyes === camera) stage.eyes = null; }
  // What the player took changes what does not ask by itself
  upgrades.onTake = id => {
    const { data, person } = stage, { player } = FIGHTERS, { speed: k, health, reload, rounds, steady } = upgrades, more = health - data.max_hp;
    data.max_hp = health; data.hp = Math.min(health, data.hp + Math.max(0, more));
    if (id === 'patch-up') data.hp = health;
    if (id === 'second-wind') mending += health * UPGRADES[id].gives.mends;   // it was taken after a wave, so it helps at once
    person.tune({ speed: player.speed * k, runSpeed: player.runSpeed * k, aimSpeed: player.aimSpeed * k, lowSpeed: player.lowSpeed * k });
    const larger = rounds > shooter.boost.rounds;
    shooter.boost = { reload, rounds, steady };
    if (larger) shooter.refill();
    supply.more = upgrades.carry;
  };
  const pay = all => { if (!testing.counts) return; const n = Math.round(all * upgrades.brass); stage.data.earned += collection.earn(n); if (n) shooter.sfx.play('brass-earned', { much: Math.min(1, n / 60) }); };
  // one = who did it, null = the player or `acid` on the ground
  function hurt(harm, one = null, by = '') {
    if (over || testing.peace && (one || by)) return;
    if (one || by) { if (powers.saves(by !== 'acid')) return; harm *= upgrades.hurts; }
    harmed += harm;
    if (by === 'acid') { burnt += harm; if (burning > 0) return; harm = burnt; burnt = 0; burning = BURNS; }
    const { data, person } = stage;
    data.hp = Math.max(testing.immortal ? 1 : 0, data.hp - harm);
    wounds.hurt(stage, (one ?? person).position, harm);
    if (data.hp > 0 || powers.rises()) return;
    over = true;
    if (!one && !by) tell('own');
    const record = settle();
    data.result = one || by ? 'They got you' : 'You shot yourself';
    data.combo = combo.best > 1 ? `×${combo.best.toFixed(1)}` : tr('none');
    data.best = record ? tr('{0}, a new one', data.score) : before;
    data.furthest = bestWave(place.id);
    shooter.letGo();
    stage.show('arena-over');
    music.end(record);
  }
  // A box is taken when there is room for what is in it
  function take(what) {
    const { data } = stage;
    if (over) return false;
    let text = '';
    if (what === 'aid') {
      const heal = Math.min(data.max_hp - data.hp, data.max_hp * SUPPLY.heals * upgrades.aid);
      if (heal < 1) return false;
      data.hp += heal; text = tr('+{0} health', Math.round(heal));
    } else {
      const n = shooter.restock();
      if (n === null) return false;
      text = n ? tr('+{0} rounds', n) : tr('Rounds for the other weapon');
    }
    data.hints = [['', text]]; told = 1.6;
    shooter.sfx.play(what === 'aid' ? 'box-aid' : 'box-ammo', { force: 1 });
    return true;
  }
  function bring(dt) {
    const { data } = stage;
    if (told > 0 && (told -= dt) <= 0) data.hints = [];
    if (over) return;
    for (const { what, near } of need.update(dt, { on: !!wave, magazines: shooter.magazines, health: data.hp / data.max_hp, ammo: boxes.count('ammo') + wanted.filter(w => w !== 'aid').length, aid: boxes.count('aid') + wanted.filter(w => w === 'aid').length })) wanted.push(near ? 'near' : what);
    if (!wanted.length || (again -= dt) > 0) return;
    again = 0.4;
    const [what] = wanted;
    if (boxes.put(what === 'near' ? 'ammo' : what, enemies.flow, what === 'near')) wanted.shift();
  }
  // From where: one of the nearest gates the player does not stand in front of, so that nobody walks for a minute
  function gateFor(kind) {
    const { x, z } = stage.person.position, far = place.map.gates.filter(g => g.kind !== 'window' || kind !== 'crawler' && !BOSSES[kind]).map(g => ({ g, d: Math.hypot(g.at[0] - x, g.at[1] - z) })).filter(o => o.d > FAR).sort((a, b) => a.d - b.d).slice(0, FEW);
    return far[Math.floor(Math.random() * far.length)]?.g;
  }
  // A curse calls more of the same ones
  function more(list) { for (let n = Math.round(list.length * (upgrades.crowd - 1)); n > 0; n--) list.splice(Math.floor(Math.random() * (list.length + 1)), 0, list[Math.floor(Math.random() * list.length)]); }
  function send(dt) {
    const { data } = stage;
    if (testing.holds) { if (wave) { wave = null; data.message = ''; } waiting = rested = BREATH; data.hint = ''; levels.open(); return; }
    if (!wave) {
      // The next wave waits until all upgrades are chosen
      if (data.wave && (rested += dt) > BREATH && levels.open()) { data.hint = ''; return; }
      // After a boss the lift comes, and nobody else before the player is on the next floor
      if (climb) { if (rested > BREATH) { climb = false; journey.call(); } return; }
      if (journey.busy) { if (journey.open) data.hint = tr('The lift is waiting'); return; }
      const boss = isBossAfter(data.wave) && fought !== data.wave;
      waiting -= dt;
      data.hint = boss ? tr('Something big is coming in {0}', Math.max(1, Math.ceil(waiting))) : data.wave ? tr('Next one in {0}', Math.max(1, Math.ceil(waiting))) : '';
      if (waiting > 0) return;
      wave = boss ? bossRound(data.wave) : waveOf(++data.wave); gap = 0.8; wave.shown = 2.4; enemies.wave = wave; if (!boss) more(wave.list); powers.wave(); witness.fresh(); harmed = 0;
      data.round = boss ? tr('Boss') : tr('Wave {0}', data.wave); data.message = boss ? tr(BOSSES[wave.boss].name) : data.round; data.hint = '';
      shooter.sfx.play('wave-start', { force: 1 });
    }
    if ((wave.shown -= dt) < 0) data.message = '';
    gap -= dt;
    if (wave.list.length && gap <= 0 && enemies.live.length < wave.alive) {
      const gate = gateFor(wave.list[0]);
      const one = gate && enemies.add(wave.list[0], gate);
      if (one) {
        if (BOSSES[wave.list.shift()]) { one.data.health = wave.hurt ?? one.data.health; wave.whole ??= one.data.health; wave.big = one; data.boss = { name: BOSSES[wave.boss].name, hp: one.data.health, whole: wave.whole }; }
        gate.alarm?.(); gap = wave.gap * (0.6 + Math.random() * 0.8);
      } else gap = 0.3;
    }
    if (wave.big) {   // others come as long as it lives
      data.boss.hp = Math.max(0, wave.big.data.health);
      if (data.boss.hp > 0 && !wave.list.length && enemies.live.length <= wave.helpers) wave.list.push(wave.others[Math.floor(Math.random() * wave.others.length)]);
      if (data.boss.hp <= 0 && !wave.fell) { wave.fell = true; wave.list.length = 0; }
    }
    enemies.last = !wave.list.length;
    if (wave.boss && !wave.list.length && !enemies.live.length) {
      fought = data.wave; climb = true; wave = null; waiting = REST; rested = 0; mending = data.max_hp * upgrades.mends; levels.prize(); data.boss = null; data.bosses++; keep(); pay(forBoss(data.bosses)); data.message = tr('The boss is dead'); flash = 1; enemies.sweep();
    } else if (!wave.list.length && !enemies.live.length) { wave = null; waiting = REST; rested = 0; mending = data.max_hp * upgrades.mends; keep(); pay(forWave(data.wave)); tell('wave', { n: data.wave, shots: witness.shots, used: witness.used, harm: harmed }); data.message = tr('Clear'); enemies.sweep(); }
  }
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['arena'], guard: true, away: 'arena-away', person: { x: 0, z: 0 },
    data: { hints: [], fps: 0, hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, round: '', boss: null, bosses: 0, floor: 1, level: 1, levels, left: 0, kills: 0, score: 0, earned: 0, message: '', hint: '', result: '', best: 0, furthest: 0, record: '', loading: false, begun: false, shooter },
    actions: { ...shooter.actions, ...PICKS, board: ['Tab'], ...testing.actions },
    async build(s) {
      const { person } = s, turn = person.look;
      person.look = (dx, dy) => { const at = s.data.peek, k = 360 / (globalThis.innerHeight || 720); if (at) { at[0] += dx * k; at[1] += dy * k; } else turn(dx, dy); };
      place = s.map = await prepare(chosen());
      await s.visit(place);
      s.air = place.air;
      const [x, z] = place.start;
      s.person.position.set(x, 0, z);
      await shooter.arm(s, () => {});
      shooter.move({ ...place, old: [] });
      body = await createOwnBody(s);
      witness.join(s.person);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(); }));
      blood = createBlood(s.scene); wet(); blood.follow(body);
      shootsSelf(shooter, body, ({ part, id, share, way, place }) => { if (over) return; body.hit(part, way, WEAPONS[id].push, place); hurt(harmOf(id, part, share)); });
      powers = createPowers({ stage: s, shooter, upgrades, particles: blood.particles, say });
      enemies = powers.enemies = await createEnemies(s, shooter, blood, {
        powers,
        say, ear, onHurt: hurt,
        onHit(one, part, dead, strike = null) { wounds.mark(dead); focus.hit(harmOf(strike ?? shooter.kind.id, part), { part, far: Math.hypot(one.position.x - s.person.position.x, one.position.z - s.person.position.z), strike }); },
        onKill(one, part, strike, doing) {
          const play = combo.play(), by = finishOf(strike ?? shooter.kind.id, part), points = Math.round(pointsOf(play.times, { by, base: one.data.kind.points }) * upgrades.points);
          need.killed(one.data.kind.health * one.data.grown.health);
          s.data.kills++; s.data.score += points; combo.pays(points, { ...play, by });
          if (doing) witness.kill({ ...doing, headless: one.gone.has('head'), strike, part, play, far: one.position.distanceTo(s.person.position), hp: s.data.hp / s.data.max_hp, foe: Object.keys(KINDS).find(id => KINDS[id] === one.data.kind) });
        },
        onLost(id, health) { if (!wave || BOSSES[id] && !wave.boss) testing.lost(id); else if (BOSSES[id]) { wave.hurt = health; wave.list.unshift(id); } else wave.list.push(id); },
        onCall(n) { if (wave?.others && enemies.live.length < 16) { for (let i = 0; i < n; i++) wave.list.push(wave.others[Math.floor(Math.random() * wave.others.length)]); gap = 0.5; } else testing.helped(n); },
        onShake(force) { stage.senses.feel({ shake: [0.35, 0.9, 0.18], punch: 0.5 }, force); },
        onBurst(one, kills, mine) { tell('burst', { kills, mine }); }
      });
      journey.begin(place); enemies.enter(place.map);
      boxes = createBoxes(s, { say, onTake: take }); boxes.enter(place.map);
      shooter.melee = { others: () => enemies.live, onHit: enemies.strike };
      Object.assign(stage, { boxes, enemies, body, blood, shooter, pack, upgrades, powers, levels, testing, reset, journey, send: n => { stage.data.wave = fought = n - 1; wave = null; waiting = rested = 0; }, boss: n => { stage.data.wave = n; fought = 0; wave = null; waiting = rested = 0; } });   // for tests
      testing.join({ stage, enemies, upgrades, powers, levels, shooter, journey });
      stand();
      settings.on(follow);
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, mine = dt * s.pace, { data } = s;
      focus.update(real, mine, s.person); combo.update(real, mine, s.person); witness.update(real, s.person);
      shooter.update(mine, s);
      place.made?.update?.(dt, s);
      place.crumble.update(dt); place.panes.meet([s.person], dt); place.panes.update(dt);
      body.pose(mine, shooter.gun.hands.arms);
      journey.update(dt);
      levels.update(data.score, real);
      choose();
      send(dt);
      if (!wave && flash > 0 && (flash -= dt) <= 0) data.message = '';
      bring(dt); boxes.update(dt);
      burning -= dt;
      testing.frame(dt, over);
      enemies.update(dt, !over && !testing.stands);
      powers.update(dt);
      shooter.after(mine, s);
      body.draw(mine);
      blood.update(dt);
      focus.apply(s);
      if (!wave && !over && mending > 0) { const some = mended(mending, data.max_hp, dt); mending -= some; data.hp = Math.min(data.max_hp, data.hp + some); }   // mending = how much is still to come back
      wounds.update(real);
      heat.update(real);
      music.feel(tensionOf({ on: !!wave, health: data.hp / data.max_hp, heat: heat.now, foes: enemies.live.map(({ position: p, data: { kind } }) => ({ far: Math.hypot(p.x - s.person.position.x, p.z - s.person.position.z), weight: kind.harm / 14 })) }), !wave);
      music.update(real);
      data.left = enemies.live.length + (wave?.list.length ?? 0);
      data.fps = s.loop.fps;
    },
    paint(g, w, h, s) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), { screen } = s.ui;
      last = now;
      if (screen === 'arena-ready' && enemies) {
        if (lobby && !s.arriving && !s.still) { enemies.update(dt, false); blood.update(dt); place.made?.update?.(dt, s); }
        veil.paint(g, w, h, dt, chosen(), !s.data.loading);
        s.still = s.data.loading && veil.covers;
        return;
      }
      s.still = false;
      if (screen !== 'arena') return;
      slowed(g, w, h, focus.deep);
      if (!over && !shooter.asked) boxes.paint(g, w, h);
      wounds.paint(g, w, h, s.data.hp);
      testing.paint(g, w);
      if (journey.open && !over) showWay(g, w, h, s.person, AT, 'Lift');
    },
    onScreen(id, s) {
      music.menu(id !== 'arena', s.data.begun && !over);
      behind(s, id !== 'arena' && id !== 'arena-ready');
      if (id === 'arena') s.data.begun = true; else { shooter.letGo(); if (id === 'arena-away') keep(); }
      if (id === 'arena-ready') follow();
      testing.screen(id);
    },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('arena');
      else if (id === 'again') { reset(); journey.start(true); s.enter('arena'); }
      else if (id === 'setup') { reset(); s.data.begun = false; stand(); s.show('arena-ready'); }
      else if (id === 'settings' || id === 'controls') s.show('arena-' + id);
      else if (id === 'crates') crates();
      else if (id === 'music') music.toggle();
      else if (id === 'play') { if (!s.data.loading) { reset(); journey.start(false); s.enter('arena'); } }
      else if (id === 'menu') menu();
      else if (id === 'modes') menu('menu-modes');
      else if (id === 'back') s.show(over ? 'arena-over' : 'arena-away');
      else shooter.use(id);
      return false;
    }
  });
  return Object.assign(stage, {
    sound: shooter.sound,
    equip: () => shooter.equip(),
    home: () => !stage.data.begun ? 'arena-ready' : over ? 'arena-over' : 'arena-away'
  });
}
