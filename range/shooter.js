// The player with weapons from weapons.js in the hands: shooting, loading, changing weapons, sights and gloves, slow motion, and all their sounds. Used by every place where one shoots.
//   const shooter = createShooter({ room: 'range' }); createStage3d(host, { actions: { ...shooter.actions }, build: s => shooter.arm(s), frame(dt, s) { shooter.update(dt, s); ... shooter.after(dt, s); } })
import { glide, createFirearm, createIdle, createSampler, createWeaponSound, openGrips } from 'engine';
import { Euler, Quaternion, Vector3 } from 'three';
import { createBench } from './bench.js';
import { createWorkbench } from './workbench.js';
import { createSwap } from './swap.js';
import { carried } from './weapons.js';
import { createDrops } from './drops.js';
import { fitting, fittingAt } from './fitting.js';
import { putBack } from './inspects.js';
import { landing, stepForce } from './moves.js';
import { skins } from '../weapons/glock-19/grips.js';
import { LISTS, settings } from '../ui/settings.js';

const CALM = 4;   // seconds after the last shot when there is time to reload without hurry
const SLOW = [5, 10, 25, 50, 100, 200];   // how many times slower
export const KEYS = [   // two columns for the screen of controls
  [[['W', 'A', 'S', 'D'], 'Walk'], [['Shift'], 'Hurry'], [['Space'], 'Jump'], [['C'], 'Crouch, in a hurry slide'], [['Q', 'E'], 'Lean'], [['Left button'], 'Shoot'], [['Right button'], 'Aim']],
  [...(carried.length > 1 ? [[carried.map((c, i) => String(i + 1)), 'Weapons']] : []), [['R'], 'Load'], [['X'], 'Unload'], ...(carried.some(c => c.modes) ? [[['B'], 'Single or automatic']] : []), [['V'], 'Next sight'], ...(carried.some(c => c.muzzles) ? [[['K'], 'Next thing on the muzzle']] : []), [['H'], 'Next gloves'], [['I'], 'Look at the weapon'], [['T'], 'Slow motion, wheel changes it']]
];
const EFFECTS = ['full', 'mild', 'off'], PICTURES = ['auto', 'high', 'medium', 'low'], NAMES = { full: 'Full', mild: 'Mild', off: 'Off', auto: 'Automatic', high: 'High', medium: 'Medium', low: 'Low' };
const turned = (list, now, by) => list[(list.indexOf(now) + by + list.length) % list.length];

// room = place from sound/cues.js where it sounds. table = there is a table to work at: magazines are filled there, see bench.js, or the weapon is taken apart, see workbench.js
// ground = what is under the feet, a value the sounds step, step-low and jump-land get
// weapons = other ones than those of the game, sfx = something else that plays sounds, for performance.js
// from = for somebody else than the player: where his sounds are heard from, see createSampler of the engine. He gets a stage by createDouble
export function createShooter({ room = 'range', table = false, from = null, ground = 'floor', weapons = carried, sfx = createSampler({ room, from }) } = {}) {
  const before = {}, nothing = { on: false, near: false, take: () => null, update() {}, toggle() {} };
  let stage = null, guns = [], voice = null, now = 0, gun = null, kind = weapons[0], swap = null, slow = 0, last = 2, script = null, looking = false, carry = null, laid = null, wrist = null, busy = 0, late = 0, drops = null, filling = nothing, works = [], stripping = false, idles = [], picked = null, quiet = 0, fling = 0, balancing = false, sway = 0, pumps = false, hurry = false, spent = false;
  // Read every frame, not in the fixed steps, those are rare in slow motion
  const pressed = (s, action) => { const now = s.input.down(action), was = before[action]; before[action] = now; return now && !was; };
  function timesOf(moves, style) {
    const { state } = gun.weapon;
    return moves({ had: !!state.magazine, open: state.stop.held || !state.chamber, held: state.stop.held, calm: quiet > CALM, rounds: state.magazine?.mag.count ?? 0, style }).map(([t, ...rest]) => [state.t + t, ...rest]);
  }
  function begin(moves, style) {
    if (looking && moves !== kind.inspect) stopLooking();
    if (script) return;
    balance(false);
    looking = moves === kind.inspect; hurry = false;
    script = timesOf(moves, style);
    const what = ['reload', 'unload', 'inspect'].find(k => kind[k] === moves);
    if (what) shooter.onBegin?.(what);
  }
  // Looking at the weapon can be broken off at any moment, everything goes on from where it is
  function stopLooking() {
    const { weapon, hands } = gun;
    script = null; looking = false;
    weapon.let(); bend(null); weapon.catch(false); gun.ease('latch', 0, 0.2);
    stage.person.tilt = [0, 0, 0];
    stage.person.shift(null); hands.shift('left', null); hands.shift('right', null);
    // Never without its magazine: first it goes back in
    if (carry || weapon.state.magazine && !weapon.state.magazine.seated) { script = putBack(!weapon.state.magazine).map(([t, ...rest]) => [weapon.state.t + t, ...rest]); return; }
    stage.person.working = false;
    hands.hold('left', 'support', { time: 0.3 });
    // Nothing brings the forend of a pump back by itself
    if (kind.pump && weapon.state.slide.x > 0) { const { t } = weapon.state; script = [[t, 'grab'], [t, 'drag', [0, 600]], [t + weapon.state.slide.x / 600 + 0.02, 'let']]; }
  }
  // In a slide the left hand leaves the weapon and keeps balance over the ground, until the weapon needs both hands
  function balance(on) {
    if (on === balancing) return;
    balancing = on;
    gun.hands.hold('left', on ? 'balance' : 'support', { time: on ? 0.26 : 0.2 });
    if (!on) gun.hands.shift('left', { at: [0, 0, 0], turn: [0, 0, 0], time: 0.2 });
  }
  function bend(to) { const arm = gun.hands.arms.right; wrist ??= arm.wrist; arm.wrist = to ?? wrist; }
  // Where the magazine goes after unloading: onto the table in front of the player, otherwise it is thrown aside
  function layTo() {
    const { person } = stage, { x, z } = person.position, s = Math.sin(person.yaw), c = Math.cos(person.yaw), place = (side, ahead) => [x + side * c - ahead * s, 1.3, z - side * s - ahead * c];
    for (let ahead = 0.4; ahead < 0.85; ahead += 0.05) {
      const near = landing(place(-0.13, ahead - 0.08), gun.bodies.solids), p = place(-0.13, ahead), there = landing(p, gun.bodies.solids);
      if (Math.min(near.y, there.y) > 0.6) return { at: new Vector3(p[0], there.y + 0.05, p[2]), turn: new Quaternion().setFromEuler(new Euler(0, person.yaw + 0.9, -Math.PI / 2, 'YXZ')), table: true };
    }
    const p = place(-0.42, 0.34);
    return { at: new Vector3(p[0], person.position.y + person.height - 0.56, p[2]), turn: new Quaternion().setFromEuler(new Euler(0.5, person.yaw + 0.7, 0.6, 'YXZ')), table: false, way: new Vector3(-1.5 * c - 0.5 * s, 0.9, 1.5 * s - 0.5 * c) };
  }
  // Sights of every weapon one after another, the first one is its own. They are loaded when they are first wanted
  const optics = weapons.map(() => ({ at: 0, built: new Map() }));
  async function nextSight(by = 1, i = now) {
    const o = optics[i], { sights } = weapons[i], target = guns[i], at = o.at = (o.at + by + sights.length + 1) % (sights.length + 1), option = sights[at - 1];
    if (option && !o.built.has(option)) o.built.set(option, option.build());
    const object = option ? await o.built.get(option) : null;
    if (o.at === at) target.attach('sight', option ?? null, object);
  }
  // What is on the muzzle of every weapon: { built: what `muzzles` offers, on: number of the one that is there, wanted: the one the menu asks for }, 0 = the bare barrel. The left hand screws it on and off, see fitting.js
  const ends = weapons.map(() => ({ built: [], on: 0, wanted: null }));
  let fit = null;   // while it goes: { way, option, root, from: time of the weapon when it began, null = not yet }
  const loadEnds = i => (weapons[i].muzzles ?? []).forEach((o, n) => o.build().then(root => { ends[i].built[n] = root; }).catch(console.error));
  const nameOfEnd = i => { const { on, wanted } = ends[i]; return weapons[i].muzzles?.[(wanted ?? on) - 1]?.name ?? 'Bare barrel'; };
  // Towards what is wanted: first off with the old one, then on with the new one
  function startFit() {
    const e = ends[now], way = e.on ? 'off' : 'on', n = (e.on || e.wanted) - 1, option = kind.muzzles[n], root = e.built[n];
    fit = { way, option, root, to: way === 'on' ? n + 1 : 0, from: null };
    if (way === 'on') { gun.attach('muzzle', { ...option, on: false, pose: {} }, root); root.getObjectByName('body').visible = false; }
    gun.nodes.muzzle_hand = root.getObjectByName('muzzle_hand');
    moveFit();
    begin(fitting(way, option));
  }
  function moveFit() {
    if (!fit) return;
    const { root, way, from, option } = fit, body = root.getObjectByName('body'), hand = gun.nodes.muzzle_hand, f = fittingAt(way, from === null ? 0 : gun.weapon.state.t - from, option.turns);
    if (from !== null) body.visible = true;
    body.position.set(...f.at); body.rotation.set(...f.turn, 'YXZ');
    hand.position.copy(body.position); hand.rotation.set(f.turn[0], f.turn[1], f.hand, 'YXZ');
    gun.extra.open = f.open;
    if (f.done) endFit();
  }
  // On the barrel or gone, also when the move was broken off
  function endFit() {
    if (!fit) return;
    const { root, option, to } = fit, body = root.getObjectByName('body');
    ends[now].on = to; fit = null;
    body.visible = true; body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    gun.extra.open = 0;
    gun.attach('muzzle', to ? option : null, root);
  }
  // Another weapon into the hand. The sound follows the one that is held
  function hold(i) {
    balance(false);
    now = i; kind = weapons[i]; gun = guns[i]; stripping = false;
    pumps = !!kind.pump && gun.weapon.state.chamber?.kind === 'case';   // it was put away before it was pumped
    gun.take();
    if (voice) { voice.stop(); voice = createWeaponSound(gun.weapon, sfx); }
  }
  // The hands let everything go and hold a loaded weapon
  function fresh() {
    balance(false); gun.trigger(false); looking = false; endFit();
    gun.carried = carry = laid = script = null; stripping = pumps = hurry = false; busy = late = fling = quiet = 0;
    shooter.refill();   // first, so that no hand has to bring a magazine back
    stopLooking();
    script = null;
    for (const name in gun.extra) gun.ease(name, 0, 0.1);
    gun.hands.hold('right', 'pistol', { time: 0 }); gun.hands.hold('left', 'support', { time: 0 });
    gun.root.visible = true;
  }
  function play(weapon, dt) {
    while (script?.length && weapon.state.t >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'work') stage.person.working = value;
      else if (what === 'ease') gun.ease(...value);
      else if (what === 'say') sfx.play(...value);
      else if (what === 'fit') { fit.from = weapon.state.t; if (value === 'off') gun.attach('muzzle', { ...fit.option, on: false, pose: {} }, fit.root); }
      else if (what === 'tilt') stage.person.tilt = value;
      else if (what === 'grip') sfx.play('glove-grip', { force: value });
      else if (what === 'hand') { const [grip, time, free, side = 'left'] = value; gun.hands.hold(side, grip, { time, free }); }
      else if (what === 'shift') stage.person.shift(value);
      else if (what === 'settle') gun.hands.shift(value.side, value);
      else if (what === 'fling') fling = value;
      else if (what === 'carry') {
        const [time, off = [0, 0, 0], lean = 1] = [value].flat();
        gun.carried = carry = { magazine: kind.fills && filling.take() || weapon.magazine(kind.full), at: kind.from, from: weapon.state.t, time, off, lean };
      } else if (what === 'stow') Object.assign(carry, { from: weapon.state.t, time: value, off: [0, 0, 0], lean: 1, away: true });
      else if (what === 'show') {
        carry.shown ??= { at: carry.at.map(x => { const g = glide(1); g.set(x); return g; }), turn: (carry.turn ?? [0, 0, 0]).map(x => { const g = glide(1); g.set(x); return g; }) };
        carry.to = value;
        for (const g of [...carry.shown.at, ...carry.shown.turn]) g.time = value.time;
      } else if (what === 'gone') gun.carried = carry = null;
      else if (what === 'insert') weapon.insert(carry.magazine);
      else if (what === 'push') weapon.push(...value);
      else if (what === 'wrist') bend(value);
      else if (what === 'lay') laid = { ...layTo(), time: value };
      else if (what === 'leave') leave();
      else if (what === 'feed') weapon.feed(...value);
      else if (what === 'breath') { if (hurry) { hurry = false; script = timesOf(kind.finish); } }
      else if (what === 'drag') weapon.drag(...[value].flat());
      else weapon[what](value);
    }
    moveFit();
    if (script?.length === 0) { script = null; looking = false; }
    if (laid && carry) {
      const { root, nodes } = gun, { position, quaternion } = nodes.magazine;
      if (laid.from === undefined) Object.assign(laid, { from: weapon.state.t, start: position.clone(), rest: quaternion.clone().invert() });
      const t = Math.min(1, (weapon.state.t - laid.from) / laid.time), k = t * t * (3 - 2 * t);
      root.updateWorldMatrix(true, false);
      const to = root.worldToLocal(laid.at.clone()).sub(laid.start), turn = laid.rest.clone().multiply(root.getWorldQuaternion(new Quaternion()).invert()).multiply(laid.turn);
      // Straight down out of the grip first, then to its place
      carry.at = [to.x, to.y, to.z].map((x, i) => k * k * x + 2 * k * (1 - k) * kind.under[i]);
      const e = new Euler().setFromQuaternion(new Quaternion().slerp(turn, k), 'YXZ');
      carry.turn = [e.x, e.y, e.z];
    } else if (carry?.shown) {
      for (const of of ['at', 'turn']) carry[of] = carry.shown[of].map((g, i) => g.step(carry.to[of][i], dt));
      if (weapon.state.magazine?.seated) gun.carried = carry = null;
    } else if (carry?.time) {
      const { off, away } = carry, t = Math.min(1, (weapon.state.t - carry.from) / carry.time), there = t * t * (3 - 2 * t), k = away ? 1 - there : there;
      carry.at = kind.from.map((x, i) => (1 - k) ** 2 * (x + off[i]) + 2 * k * (1 - k) * (kind.under[i] + 0.4 * off[i]));   // the end of the way is straight up into the weapon
      const lean = carry.lean * Math.max(0, 1 - k / 0.92) ** 1.4;                                      // the wrist turns it up on the way
      carry.turn = [0.75 * lean, 0.35 * lean, -0.5 * lean + 0.12 * Math.sin(Math.PI * Math.min(1, k / 0.92))];
      if (t === 1 && weapon.state.magazine?.seated) gun.carried = carry = null;
    }
  }
  // The hand lets the magazine go
  function leave() {
    if (!carry) return;
    const { table, way } = laid, node = gun.nodes.magazine;
    fall(node, table ? new Vector3(0, -0.2, 0) : way, table ? new Vector3() : new Vector3(3, 2, 4), carry.magazine.count);
    gun.carried = carry = laid = null;
  }
  // The magazine falls out along its way and is heard where it lands
  function drop(gun, e) {
    const node = gun.nodes.magazine, q = node.getWorldQuaternion(node.quaternion.clone()), turned = (x, y, z) => node.position.clone().set(x, y, z).applyQuaternion(q);
    fall(node, turned(fling, -1.1, 0), turned(1.6 + Math.random() * 1.5, 0.6, (Math.random() - 0.5) * 5 + fling * 6), e.rounds);
    fling = 0;
  }
  function fall(node, velocity, spin, rounds) {
    const load = rounds / gun.weapon.spec.magazine.rounds;
    drops.add(node, velocity, spin, (at, land) => {
      const p = at.applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
      sfx.play('magazine-land', { force: land.force, load, surface: land.surface, distance }, { pan: distance ? 0.8 * p.x / distance : 0 });
    });
  }
  // Two kinds of work at the table: filling magazines and taking the weapon apart, never both at once
  const other = () => works[now] || nothing, working = () => filling.on || other().on;
  const empty = () => { const { magazine, chamber, slide, stop } = gun.weapon.state; return !magazine && !chamber && !stop.held && slide.x === 0; };
  const idle = () => !script && !carry && !working() && !swap.on;
  const balances = person => person.sliding && gun.hands.grips.has('balance') && idle() && busy <= 0 && !stage.input.down('fire') && !stage.input.down('aim') && !person.focus;
  const shooter = {
    sfx, pressed,
    actions: { fire: ['Mouse0', 'Pad7'], load: ['KeyR', 'Pad2'], slow: ['KeyT', 'Pad1'], unload: ['KeyX', 'Pad13'], table: ['KeyF', 'Pad12'], strip: ['KeyN'], help: ['Space', 'Pad0'], gloves: ['KeyH', 'Pad8'], sight: ['KeyV', 'Pad11'], muzzle: ['KeyK'], inspect: ['KeyI'], mode: ['KeyB', 'Pad14'], next: ['Pad15'], ...Object.fromEntries(weapons.map((c, i) => ['weapon' + i, ['Digit' + (i + 1)]])) },
    get guns() { return guns; }, get gun() { return gun; }, get kind() { return kind; }, get bench() { return other().on ? other() : filling; }, get strips() { return !!works[now]; }, get busy() { return !idle(); }, get clearing() { return stripping; }, get slow() { return slow; },
    // Rounds in the weapon, the one in the chamber too
    get rounds() { const { chamber, magazine } = gun.weapon.state; return (chamber?.kind === 'live' ? 1 : 0) + (magazine?.mag.count ?? 0); },
    // For the screens, see ui/: all weapons, the number of the one in the hand or picked in the menu, how it shoots, what is in it
    list: weapons,
    get end() { return kind.muzzles?.[ends[now].on - 1] ?? null; },   // what is on the muzzle
    get shown() { return picked ?? now; },
    get mode() { return kind.modes && shooter.shown === now ? gun.weapon.state.auto ? 'Automatic' : 'Single shots' : ''; },
    get load() { const { chamber, magazine } = gun.weapon.state; return { count: magazine?.mag.count ?? 0, chamber: chamber?.kind === 'live' ? 1 : 0, magazine: !!magazine, full: kind.full }; },
    get empty() { return !shooter.rounds && idle(); },
    // What is chosen in the menu, by the names of its rows
    choices: {
      get sight() { const i = shooter.shown, { sights } = weapons[i]; return sights.length ? sights[optics[i].at - 1]?.name ?? 'Iron sights' : 'Only its own'; },
      get muzzle() { const i = shooter.shown; return nameOfEnd(i); },
      get gloves() { return gun.skin.now.name; },
      get effects() { return NAMES[stage.senses.level]; },
      get quality() { return NAMES[stage.quality]; },
      get shape() { return settings.say('shape'); },
      get colour() { return settings.say('colour'); },
      get hood() { return settings.say('hood'); },
      get level() { return settings.say('level'); },
      get map() { return settings.say('map'); }
    },
    // Puts loaded weapons into the hands. surround(gun, i) says what its bullets and cases hit
    async arm(s, surround) {
      stage = s;
      guns = await Promise.all(weapons.map((c, i) => createFirearm(s, c.data, { held: i === 0 })));
      gun = guns[0];
      guns.forEach((g, i) => { g.weapon.set({ rounds: weapons[i].full, chamber: true, auto: !!weapons[i].modes }); surround(g, i); });
      gun.place();
      weapons.forEach((w, i) => loadEnds(i));
      swap = createSwap(s.person, hold);
      drops = createDrops(s, gun.bodies.solids);
      if (table) {
        const onGrip = force => sfx.play('glove-grip', { force });
        filling = await createBench(s, gun, { onGrip });
        works = guns.map((g, i) => weapons[i].stripping && createWorkbench(s, g, { id: weapons[i].id, places: weapons[i].stripping, onGrip, onTidy: filling.tidy, onLand: (part, force) => sfx.play('part-land', { part, force }) }));
      }
      sfx.prepare();
      const { sense } = s.person;
      settings.on(now => {
        const loud = now.volume ** 2;   // half of the slider is heard as about half
        for (const one of [sfx, s.sfx, s.uiSounds]) one.volume(loud);
        s.person.sense = sense * now.sense;
      });
      idles = shooter.idles = guns.map((g, i) => createIdle(weapons[i].idle ?? [], { person: s.person, hands: g.hands, onGrip: force => sfx.play('glove-grip', { force }) }));
      guns.forEach((g, i) => {
        // As they were changed in the Objects view. One like another weapon takes the changes of that one first
        const { id, like, data: { hands: { grips } } } = weapons[i], stores = [], fresh = () => grips.forEach((grip, n) => { const store = stores.find(s => s.changed(grip)); g.hands.add(store ? store.list()[n] : grip); });
        for (const of of [id, like]) if (of) stores.push(openGrips(of, grips, () => fresh()));
        fresh();
        g.weapon.on(e => {
          if (e.name === 'fire' && weapons[i].pump) pumps = spent = true;
          if (e.name !== 'magazine-out') return;
          if (!e.byHand) return drop(g, e);
          g.carried = carry = { magazine: e.magazine, at: [0, 0, 0] };   // the hand has it now
        });
      });
      s.person.onStep = (foot, speed) => sfx.play(s.person.crouch > 0.5 ? 'step-low' : 'step', { force: stepForce(speed), ground }, { pan: foot ? 0.15 : -0.15 });
      s.person.onSlide = () => sfx.play('body-slide', {});
      s.person.onSlideEnd = () => sfx.fade('body-slide', 0.2);
      s.person.onJump = () => sfx.play('jump', {});
      s.person.onLand = speed => sfx.play('jump-land', { force: Math.min(1, speed / 4), ground });
    },
    // One of its moves at once and in this way, not by chance: what = 'reload', 'unload', 'inspect' or 'idle', style = see reloads.js, inspects.js and ids in idle.js
    perform(what, style) { if (what === 'idle') idles[now].start(style); else begin(kind[what], style); },
    // Another place: how it sounds there and what is under the feet. surround(gun) as in arm(), old = what bullets hit until now
    move({ room, ground: under, old, surround }) { sfx.room(room); ground = under; drops.clear(); for (const g of guns) { g.forget(old); surround(g); } },
    get dropped() { return drops.list.map(d => d.root); },   // what fell out of the hands
    // Full weapons again, for a new game
    refill() {
      if (looking) stopLooking();
      if (script || carry) return;   // the hands finish what they do, that ends with a full magazine too
      guns.forEach((g, i) => g.weapon.set({ rounds: weapons[i].full, chamber: true, auto: !!weapons[i].modes }));
    },
    // Everything at once as at the start, whatever the hands were doing
    renew() {
      fresh();
      drops.clear();
    },
    // --- A friend in a duel, see duel/friend.js
    onBegin: null,   // ('reload', 'unload' or 'inspect') the hands began to do it
    steady: false,   // true = time runs the same for everybody, no slow motion
    // What is in the hands and on every weapon, wear() gives somebody else the same. on = [[weapon, number of its sight, number of the thing on its muzzle], ...], 0 = its own
    get kit() { return { weapon: weapons[swap.next ?? picked ?? now].id, gloves: gun.skin.now.id, on: weapons.map((w, i) => [w.id, optics[i].at, ends[i].wanted ?? ends[i].on]) }; },
    wear({ weapon, gloves, on }) {
      for (const g of guns) g.skin.only(gloves);
      for (const [id, sight, end] of on) {
        const i = weapons.findIndex(w => w.id === id);
        if (i < 0) continue;
        if (sight >= 0 && sight <= weapons[i].sights.length && sight !== optics[i].at) nextSight(sight - optics[i].at, i).catch(console.error);
        if (end >= 0 && end <= (weapons[i].muzzles?.length ?? 0)) ends[i].wanted = end;
      }
      const i = weapons.findIndex(w => w.id === weapon);
      if (i >= 0) picked = i;
    },
    // Whatever the hands were doing, now they hold this weapon loaded, with everything on it
    settle(id = kind.id) {
      const i = weapons.findIndex(w => w.id === id);
      endFit(); swap.stop(); picked = null;
      if (i >= 0 && i !== now) { gun.trigger(false); gun.carried = carry = laid = script = null; hold(i); }
      fresh();
      const e = ends[now], n = e.wanted;
      if (n !== null && n !== e.on && (!n || e.built[n - 1])) { gun.attach('muzzle', n ? kind.muzzles[n - 1] : null, n ? e.built[n - 1] : null); e.on = n; }
    },
    // The weapon falls out of the hands, renew() gives it back. way = its speed, m/s
    letFall(way) {
      endFit();
      gun.trigger(false); script = null; looking = pumps = false; gun.carried = carry = laid = null;
      if (!gun.root.visible) return;
      fall(gun.root, way, new Vector3(4 * Math.random() - 2, 3 * Math.random(), 5 + 3 * Math.random()), kind.full);
      gun.root.visible = false;
    },
    // Once a picture: first this, then the place moves what is its own, then after()
    update(dt, s) {
      balance(balances(s.person));
      if (balancing) {   // it shakes with the ground and rises as the slide slows down
        sway += dt;
        const slower = Math.max(0, 1 - s.person.speed / 6);
        gun.hands.shift('left', { at: [Math.sin(sway * 7) * 0.005, 0.03 * slower - 0.012 + Math.sin(sway * 13) * 0.004, 0.02 * slower], turn: [12 * slower + Math.sin(sway * 9) * 3, 0, -8 * slower + Math.sin(sway * 11) * 3], time: 0.12 });
      }
      if (looking && (s.input.down('fire') || s.input.down('aim'))) stopLooking();
      weapons.forEach((c, i) => { if (pressed(s, 'weapon' + i) && i !== now) { if (looking) stopLooking(); if (idle()) swap.to(i); } });
      if (picked !== null && idle()) { if (picked !== now) swap.to(picked); picked = null; }
      if (pressed(s, 'next') && weapons.length > 1 && idle()) swap.to((now + 1) % weapons.length);
      swap.update(dt);
      if (pressed(s, 'mode') && kind.modes && idle()) { gun.weapon.state.auto = !gun.weapon.state.auto; sfx.play('selector', {}); }
      if (pressed(s, 'load') && !working() && !swap.on) begin(kind.reload);
      if (pressed(s, 'unload') && !working() && !swap.on) begin(kind.unload);
      if (pressed(s, 'inspect') && kind.inspect && !working() && !swap.on) begin(kind.inspect);
      if (table && pressed(s, 'table') && kind.fills && !other().on && !swap.on) { if (looking) stopLooking(); if (!script) filling.toggle(); }
      if (pressed(s, 'strip') && works[now] && !filling.on && !swap.on) {
        if (looking) stopLooking();
        // A weapon must be empty before it is taken apart, so it is unloaded first
        if (!script) { if (!other().on && other().near && !empty()) { stripping = true; begin(kind.unload); } else other().toggle(); }
      }
      if (stripping && !script && !carry && empty()) { stripping = false; other().toggle(); }   // the slide may still be on its way
      const does = { hold: s.input.down('fire'), push: s.input.down('aim'), pull: s.input.down('aim'), help: s.input.down('help') };
      filling.update(dt, filling.on ? does : {});
      other().update(dt, does);
      if (pressed(s, 'gloves')) gun.skin.next();
      if (pressed(s, 'sight') && idle()) nextSight().catch(console.error);
      const e = ends[now];
      if (pressed(s, 'muzzle')) shooter.use('muzzle-next');
      if (!fit && e.wanted === e.on) e.wanted = null;
      if (!fit && e.wanted !== null && e.built[(e.on || e.wanted) - 1] && !working()) { if (looking) stopLooking(); if (idle()) startFit(); }   // it waits until the hands are free
      if (pressed(s, 'slow')) slow = slow ? 0 : SLOW[last];
      if (shooter.steady) slow = 0;
      if (s.input.wheel && slow) { last = Math.max(0, Math.min(SLOW.length - 1, last - Math.sign(s.input.wheel))); slow = SLOW[last]; }
      s.input.wheel = 0;
      // In a hurry the weapon is lowered: a press of the trigger brings it up first and the shot follows
      const fresh = pressed(s, 'fire');
      if (!s.input.down('fire')) spent = false;   // after pumping the finger must let go before the next shot
      const wanted = s.input.down('fire') && !spent && idle(), up = s.person.carry < 0.12 && s.person.work < 0.1;
      if (wanted && !up) late = 0.12; else if (up) late -= dt;
      const fire = up && (wanted || late > 0) && idle();
      s.person.ready = wanted || late > 0 || busy > 0 || !!script || swap.on;
      gun.trigger(fire || !!other().trigger);
      busy = fire ? 0.6 : busy - dt;
      quiet = fire ? 0 : quiet + dt;
      gun.hands.finger = idle() ? busy > 0 || s.person.aim > 0.3 : !!other().trigger;   // otherwise straight along the frame
      if (kind.finish && script && fresh && shooter.load.count) hurry = true;   // no more shells, there is something to shoot at
      if (pumps && idle()) { pumps = false; begin(kind.pump); }
      play(gun.weapon, dt);
      // A firmer hold now and then, when nothing else goes on
      const { person } = s, needed = !idle() || busy > 0 || wanted || person.aim > 0.02 || person.carry > 0.1 || person.airborne || person.sliding || balancing;
      idles[now].update(dt, person.speed < 0.3, needed);
    },
    after(dt, s) {
      for (const g of guns) g.update(dt);
      drops.update(dt);
      voice?.update(dt / s.loop.speed);
      if (voice) sfx.ears(s.senses.ears, s.senses.ringing);
      s.loop.speed = slow ? 1 / slow : 1;
    },
    letGo() { gun?.trigger(false); sfx.fade('body-slide'); sfx.calm(); },
    // What the menu asks for: weapon-<number>, or a row of `choices` with -next or -back. true = it was one of them
    use(id) {
      const at = id.indexOf('-'), what = id.slice(0, at), value = id.slice(at + 1), by = value === 'back' ? -1 : 1;
      if (what === 'weapon') picked = +value;   // it comes up when the game goes on
      else if (what === 'sight') nextSight(by, shooter.shown).catch(console.error);
      else if (what === 'muzzle') { const i = shooter.shown, e = ends[i], all = (weapons[i].muzzles?.length ?? 0) + 1; e.wanted = ((e.wanted ?? e.on) + by + all) % all; }   // the hands do it when the game goes on
      else if (what === 'gloves') gun.skin.pick(turned(skins, gun.skin.now, by).id);
      else if (what === 'effects') stage.senses.setLevel(turned(EFFECTS, stage.senses.level, by));
      else if (what === 'quality') stage.setQuality(turned(PICTURES, stage.quality, by));
      else if (LISTS[what]) settings.turn(what, by);
      else return false;
      return true;
    },
    sound(on) {
      voice?.stop(); voice = null;
      if (on) voice = createWeaponSound(gun.weapon, sfx); else sfx.stop();
    }
  };
  return shooter;
}
