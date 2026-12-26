// The player with weapons from weapons.js in the hands: shooting, loading, changing weapons, sights and gloves, slow motion, and all their sounds. Used by every place where one shoots.
//   const shooter = createShooter({ room: 'range' }); createStage3d(host, { actions: { ...shooter.actions }, build: s => shooter.arm(s), frame(dt, s) { shooter.update(dt, s); ... shooter.after(dt, s); } })
import { KICKS, SHOVES, glide, onTable, whomStrikes, createFirearm, createIdle, createSampler, createWeaponSound, handOn, handOnWall, openGrips } from 'engine';
import { Euler, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { boom, scorches } from './blast.js';
import { createBench } from './bench.js';
import { createWorkbench } from './workbench.js';
import { createShove, varyOf } from './shove.js';
import { createSwap } from './swap.js';
import { achievements } from '../achievements/own.js';
import { collection } from '../collection/own.js';
import { groundOf, underfoot } from '../sound/grounds.js';
import { FITS, SLOTS, loadout } from './loadout.js';
import { carried } from './weapons.js';
import { createDrops } from './drops.js';
import { FIGHTERS } from './fighters.js';
import { at as tempo } from './tempo.js';
import { packOf } from '../arena/supply.js';
import { STRIKES, kickOf, pushed, shoveOf, STAND, stepTo } from '../arena/strikes.js';
import { clear } from '../duel/brain.js';
import { fitting, fittingAt } from './fitting.js';
import { putBack } from './inspects.js';
import { landing, stepForce } from './moves.js';
import { hang as HANG, lean as LEAN, skins } from '../weapons/glock-19/grips.js';
import { AREAS, finishOf, wrap } from '../weapons/finishes.js';
import { lookOf, sleeves } from '../duel/wardrobe.js';
import { graphicsChoices } from '../ui/graphics.js';
import { FIRST, keys } from '../ui/keys.js';
import { LISTS, settings } from '../ui/settings.js';

const CALM = 4;   // seconds after the last shot when there is time to reload without hurry
const SLOW = [5, 10, 25, 50, 100, 200];   // how many times slower
const BLOWS = Object.fromEntries([...Object.values(KICKS), ...Object.values(SHOVES)].map(k => [k.id, k]));   // strikes from near by their ids, a new one needs a line in arena/strikes.js too
const STYLE = { roll: { ahead: 'roll-forward', back: 'roll-back' }, flip: { ahead: 'frontflip', aside: 'sideflip', back: 'backflip' }, wall: { ahead: 'wall-jump', aside: 'wall-jump', back: 'wall-jump' } };   // what they are in arena/style.js
const DIVE = 2.5;     // m/s from which lying down is a dive
const AGAIN = 0.35;   // s after a strike when another press is still the second one
const PATIENCE = 8000;   // ms, how long a place waits for its sounds before it opens without them
export const KEYS = [   // two columns for the screen of controls, a text alone = the name of a group, @action = its key by ui/keys.js
  ['Moving', [['Mouse'], 'Look around'], [['@up', '@left', '@down', '@right'], 'Walk'], [['@run'], 'Hurry'], [['@jump'], 'Jump, vault and climb onto things'], [['@run', '@jump'], 'Along a wall runs on it'], [['@crouch'], 'Crouch, in a hurry slide'], [['@lie'], 'Lie down, again to get up'], [['@dodge'], 'Dodge'], [['2× @dodge'], 'Roll the way you go'], [['@jump', '@jump'], 'Flip, back if you stand'], [['@jump', '@jump'], 'By a wall: push off it'], [['@leanLeft', '@leanRight'], 'Lean, again to straighten up'], [['@kick'], 'Kick, stomp on heads on the ground'], [['@kick', '@kick'], 'And a spinning back kick'], [['@run', '@jump', '@kick'], 'Kick in a jump, maybe both feet'], [['@shove'], 'Push away or strike with the pistol']],
  ['Weapon', [['@fire'], 'Shoot'], [['@aim'], 'Aim'], ...(carried.some(c => c.data.shooting.pose.scope) ? [[['Wheel'], 'Closer in a scope']] : []), ...Object.values(SLOTS).map((name, i) => [['@weapon' + i], name]), [['@load'], 'Load'], [['@unload'], 'Unload'], ...(carried.some(c => c.modes) ? [[['@mode'], carried.some(c => c.cocks) ? 'Single or automatic, cock a revolver' : 'Single or automatic']] : []), ...(carried.some(c => c.muzzles) ? [[['@muzzle'], 'Next thing on the muzzle']] : []), ...(carried.some(c => c.rails.length) ? [[['@beam'], 'Laser or light on, off']] : []), [['@inspect'], 'Look at the weapon'],
    'Game', [['Esc'], 'Menu and loadout'], [['@slow'], 'Focus: slow time, style fills it'], [['@gloves'], 'Next gloves'], [['@board'], 'Scoreboard, upgrades']]
];
const EFFECTS = ['full', 'mild', 'off'], NAMES = { full: 'Full', mild: 'Mild', off: 'Off' };
// The next one of a list that may be taken
function turned(list, now, by, may = () => true) { let i = list.indexOf(now); do i = (i + by + list.length) % list.length; while (list[i] !== now && !may(list[i])); return list[i]; }
const numbers = n => Array.from({ length: n + 1 }, (_, i) => i);

let changes = 0;   // of numbers in the Database view
onTable(() => { changes++; });

// fighter = 'player' or 'bot': he has the speeds and the clumsiness of FIGHTERS in fighters.js, null = those his person was made with
// clumsy = how often moves of this person go wrong, see fighters.js, null = nothing ever goes wrong
// room = place from sound/cues.js where it sounds. table = there is a table to work at: magazines are filled there, see bench.js, or the weapon is taken apart, see workbench.js
// ground = what is under the feet, a value the sounds step, step-low and jump-land get
// weapons = these ones and nothing on them, otherwise those of `pack`, which is the loadout or something else that answers the same questions, see arena/pack.js. They are loaded by arm() and changed by equip(). sfx = something else that plays sounds, for performance.js
// work = async (stage, gun, kind) => work: something else that the hands do with the weapon, in the place of taking it apart, with the same { on, near, trigger, toggle, update }, see assembly/hands.js
// from = for somebody else than the player: where his sounds are heard from, see createSampler of the engine. He gets a stage by createDouble
export function createShooter({ room = 'range', table = false, from = null, ground = 'concrete', floors = [], weapons = null, pack = loadout, work = null, fighter = null, clumsy = FIGHTERS[fighter]?.clumsy ?? null, sfx = createSampler({ room, from }) } = {}) {
  const picture = graphicsChoices(() => stage), before = {}, nothing = { on: false, near: false, take: () => null, update() {}, toggle() {} };
  const first = weapons ?? pack.weapons(), made = new Map(), making = new Map(), told = [];   // weapons that are here by their ids, see load(), those on their way too, who wants to know of every weapon
  let set = [], around = () => {}, asked = 0, stage = null, voice = null, heard = false, now = 0, gun = null, kind = first[0], swap = null, shove = null, slow = 0, last = 2, script = null, looking = false, carry = null, laid = null, wrist = null, busy = 0, late = 0, drops = null, filling = nothing, stripping = false, picked = null, quiet = 0, fling = 0, balancing = false, sway = 0, pumps = false, hurry = false, spent = false, away = false, dressed = 0, look = null, lit = true;   // away = the right hand is not on the grip, lit = lasers and lights are switched on
  const bodied = () => !!stage.outside || stage.person.embodied;   // the hands belong to a body: somebody who is seen, or true first person
  // Read every frame, not in the fixed steps, those are rare in slow motion
  const pressed = (s, action) => { const now = s.input.down(action), was = before[action]; before[action] = now; return now && !was; };
  // What the player got better at, see `boost` below. Only magazines get larger: a tube and a cylinder are loaded by moves that know how many rounds there are
  let boost = { reload: 1, rounds: 1, steady: 1 };
  const boxed = ({ data: { mechanics } }) => !mechanics.cylinder && !mechanics.magazine.tube, fullOf = kind => boxed(kind) ? Math.round(kind.full * boost.rounds) : kind.full;
  const strengthen = ({ gun, kind }) => { const { steady: k } = boost; gun.weapon.extra = fullOf(kind) - kind.full; gun.boost = k === 1 ? null : { rise: k, side: k, shove: k }; };
  // Moves from now on, as quick as this weapon is tuned
  const quickened = (moves, k = 1) => tempo(moves, k, gun.weapon.spec).map(([t, ...rest]) => [gun.weapon.state.t + t, ...rest]);
  function timesOf(moves, style) {
    const { state, spec, charged } = gun.weapon, rounds = state.magazine?.mag.count ?? 0;
    const open = spec.slide?.sear ? !charged && (!rounds || state.slide.x === 0) : state.stop.held || !state.chamber;   // a bolt that waits at its sear is ready, one on its way with rounds under it gets there
    const { reload, work: pump } = kind.paces, k = moves === kind.pump && !spec.cylinder ? pump : moves === kind.pump || moves === kind.reload || moves === kind.unload || moves === kind.finish ? reload * boost.reload : 1;   // what breaks open is loaded after a shot, not pumped
    return quickened(moves({ had: !!state.magazine, open, held: state.stop.held, calm: quiet > CALM, wastes: !!shooter.supply, rounds, spare: shooter.supply?.left(kind) ?? Infinity, filled: !!state.chambers?.some(Boolean), cocked: !!state.hammer?.cocked, style }), k);
  }
  function begin(moves, style) {
    if (leaning) lean({ vault: null });
    if (looking && moves !== kind.inspect) stopLooking();
    if (script) return;
    const left = gun.weapon.state.magazine?.mag, tube = !!gun.weapon.spec.magazine.tube, rest = moves === kind.reload && !tube && left?.count || 0, lost = Math.ceil(rest * (1 - (shooter.supply?.keeps ?? 0)));
    if (moves === kind.reload && shooter.out) { sfx.play('glove-grip', { force: 0.4 }); return; }
    if (shooter.supply && lost && lost >= Math.min(fullOf(kind), shooter.supply.left(kind))) return;   // nobody throws away more rounds than the new magazine would have
    balance(false);
    if (shooter.supply && !owned) owned = { kind, n: shooter.supply.left(kind) + roundsOf(gun) };
    if (owned && lost) Object.assign(owned, { lost, mag: left });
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
    const mend = kind.mend?.(weapon.state);
    if (mend) { script = mend.map(([t, ...rest]) => [weapon.state.t + t, ...rest]); return; }
    stage.person.working = false;
    hands.hold('left', 'support', { time: 0.3 });
    // The right hand is not on the grip: it goes back and no shot comes before it is there
    const back = [];
    let { t, slide: { x } } = weapon.state;
    // Nothing brings the forend of a pump or a bolt back by itself. The end, where it locks, goes slower
    if (kind.pump && x > 0) {
      const { unlock } = weapon.spec.slide, rest = Math.min(x, unlock), way = (x - rest) / 600;
      back.push([t, 'grab'], [t, 'drag', [rest, 600]], [t + way + 0.01, 'drag', [0, 250]], [t += way + rest / 250 + 0.03, 'let']);
    }
    if (away) back.push([t, 'hand', ['pistol', 0.2, true, 'right']], [t + 0.2, 'grip', 0.3]);
    if (back.length) script = back;
  }
  // In a slide the left hand leaves the weapon and keeps balance over the ground, until the weapon needs both hands
  function balance(on) {
    if (on === balancing) return;
    balancing = on;
    gun.hands.hold('left', on ? 'balance' : 'support', { time: on ? 0.26 : 0.2 });
    if (!on) gun.hands.shift('left', { at: [0, 0, 0], turn: [0, 0, 0], time: 0.2 });
  }
  // Over a thing the left hand leans on it, whoever has it free. A hand that loads the weapon goes on with that
  const ledge = new Object3D(), spot = {}, NEAR = 0.42, LOW = 0.36, ASIDE = 0.46;
  let leaning = false;
  let asks = null, since = 9, lastStrike = '', lastPush = '', lastKick = '';   // 'kick' or 'shove' that is wanted, s since the last one ended, which one it was, the last one by the hands and by the legs
  // From the outside the hand really lies there: it goes for the edge as far as the arm is long, stays until the body is too far ahead of it and comes back around the side of the body.
  // `spot` is where it should be, the place of the ledge itself is found after the body moved, see touch()
  const FLAT = { ...LEAN, at: [0, 0.07, 0.1], turn: [-10, 12, 4], way: [-0.24, 0.02, -0.04] }, BEHIND = { ...FLAT, way: [-0.5, -0.05, 0.02] }, OFF = [-0.16, 0.16, 0.04], LONG = 0.97, LOSES = 0.035;
  const pole = new Vector3(), shifted = new Matrix4(), hung = new Vector3(), reach = new Vector3();
  let hooked = false, loads = false, rungs = [];   // the fingers hang on the edge; what is heard on the way up: [s of the climb, () => it]
  const SLIDES = { ...FLAT, turn: [4, 0, 0] }, up = new Vector3(), side = new Vector3(), ahead = new Vector3(), basis = new Matrix4(), CLIMBS = 0.5;   // on a wall he runs along, the fingers look ahead and up by this
  let landed = false, left = null, over = null;   // left = the plan or the run along a wall whose hand has already let go, over = the one it leans for
  function leanSeen(person) {
    const { vault, wallrun } = person, on = vault?.plan ?? wallrun ?? (calm() ? shooter.tends : null), free = on && on !== left && idle(), { hands } = gun, arm = hands?.arms.left;
    const at = !free ? null : on.tends ? Object.assign(spot, { x: on.x, y: on.y, z: on.z, hooked: 0 }) : vault ? handOn(vault, 0, spot, true) : calm() ? handOnWall(wallrun, person.position, person.height, spot) : null;
    if (!on) left = null;
    if (leaning && on && on !== over) letGo();   // from the wall straight to an edge
    if (at && !leaning) {
      balance(false); hands.add(on.back ? BEHIND : vault ? FLAT : SLIDES); gun.instead.ledge = ledge; over = on; landed = false;
      arm.free = { wrist: arm.wrist, elbow: arm.elbow }; arm.wrist = [80, 40]; arm.elbow = pole.set(...(on.back ? [-0.8, -0.1, 0.6] : vault ? [-0.8, -0.2, 0.6] : [-0.35, -0.8, 0.4]));
      leaning = true; touch();
      hooked = at.hooked > 0.5; if (hooked) hands.add(HANG);
      hands.hold('left', hooked ? 'climb' : 'vault', { time: on.back ? 0.26 : 0.2, free: true });
    } else if (at && hooked && at.hooked < 0.5) { hooked = false; hands.add({ ...FLAT, way: [0, 0.03, 0.02] }); hands.hold('left', 'vault', { time: 0.18, free: true }); }   // over the edge the palm pushes
    else if (!at && leaning) letGo();
  }
  function letGo() {
    const { hands } = gun, arm = hands.arms.left;
    Object.assign(arm, arm.free); leaning = false; left = over.tends ? null : over;
    if (hooked) { hooked = false; hands.hold('left', 'support', { time: 0.24, free: true }); }
    if (hands.gripOf('left') === 'vault') hands.add({ ...FLAT, way: OFF });   // up first, the fingers do not go through what they leave
    if (hands.gripOf('left') === 'vault') hands.hold('left', 'support', { time: over.back ? 0.36 : 0.3, free: true });
    over = null;
  }
  function touch() {
    const { hands } = gun, arm = hands.arms.left, { dx, dz, back } = over, { root } = hands.arms;
    // The body moves the hands with it, so the place is where they come from
    if (over.nx === undefined) ledge.rotation.set(0, back ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz), 0);
    else { up.set(over.nx, 0, over.nz); ahead.set(-over.x * Math.cos(CLIMBS), -Math.sin(CLIMBS), -over.z * Math.cos(CLIMBS)); ledge.quaternion.setFromRotationMatrix(basis.makeBasis(side.crossVectors(up, ahead), up, ahead)); }
    ledge.position.set(spot.x, spot.y, spot.z); ledge.updateMatrix();
    shifted.copy(stage.moved?.() ?? shifted.identity()).invert().multiply(ledge.matrix).decompose(ledge.position, ledge.quaternion, ledge.scale);
    root.updateWorldMatrix(true, false);
    hung.copy(arm.shoulder).applyMatrix4(root.matrixWorld);
    reach.set(...(hooked ? HANG : FLAT).at).applyQuaternion(ledge.quaternion).add(ledge.position).sub(hung);
    const far = reach.length(), long = arm.length * LONG;
    if (far > long) ledge.position.addScaledVector(reach, long / far - 1); else landed = true;
    ledge.updateMatrixWorld();
    if (landed && far > long + LOSES && !over.tends) letGo();
  }
  function lean(person) {
    if (bodied() || shooter.tends || leaning && over?.tends) { leanSeen(person); return; }
    const at = person.vault && idle() ? handOn(person.vault, 0.14, spot) : null, { hands } = gun, arm = hands?.arms.left;
    if (at) {
      const { position } = ledge, { dx, dz, back } = person.vault.plan;
      person.seen(position.set(at.x, at.y, at.z));
      if (!back) {   // the player has to see the hand push, the real place is mostly below the picture. Behind the back it only leaves the weapon
        const { camera } = person;
        position.applyMatrix4(camera.matrixWorldInverse);
        position.z = Math.min(position.z, -NEAR); position.y = Math.max(position.y, position.z * LOW); position.x = Math.max(position.x, position.z * ASIDE);
        position.applyMatrix4(camera.matrixWorld);
      }
      ledge.rotation.y = back ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz); ledge.updateMatrixWorld();
      if (!leaning) { balance(false); hands.add(LEAN); gun.instead.ledge = ledge; hands.hold('left', 'vault', { time: 0.15, free: true }); arm.free = arm.wrist; arm.wrist = [62, 30]; }
    } else if (leaning) { arm.wrist = arm.free; if (hands.gripOf('left') === 'vault') hands.hold('left', 'support', { time: 0.24, free: true }); }
    leaning = !!at;
  }
  // Up onto something high: the palm and the toes hit it, boots and trousers scrape up the wall, then one foot after the other stands on it
  function ladder({ at, bare, speed, time }, top) {
    const ground = top || 'concrete', foot = (t, force) => [t, () => sfx.play('step', { force, ground })], rub = (t, force) => [t, () => sfx.play('crawl', { force, ground })];
    const wall = bare > 0.6 ? [foot(at.catch + 0.06, 0.45), rub(at.catch + 0.14, 0.7), foot(at.pull, 0.3)] : [rub(at.catch + 0.14, 0.4)];
    return [[Math.max(0, at.catch - 0.12), () => sfx.play('vault', { force: 0.5 + 0.08 * Math.min(6, speed), hand: true, ground, top })], ...wall, [at.over, () => did('climb')], rub(at.over + 0.03, 0.55), foot(at.step, 0.6), foot((at.step + time) / 2, 0.45)].sort((a, b) => a[0] - b[0]);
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
  // Sights of a weapon one after another, 0 = its own. They are loaded when they are first wanted
  const chose = (o, what, n) => { if (!weapons) pack.fit(o.kind.id, what, o.kind[FITS[what]][n - 1]?.id ?? null); };
  const chosen = (o, what) => (o.kind[FITS[what]] ?? []).findIndex(x => x.id === pack.fitted(o.kind.id, what)) + 1;
  const putOn = async (o, what, spot, at) => {
    const option = o.kind[FITS[what]]?.[(spot.at = at) - 1];
    if (option && !spot.built.has(option)) spot.built.set(option, option.build());
    const object = option ? await spot.built.get(option) : null;
    if (spot.at === at) o.gun.attach(what, option ?? null, object);
    return option;
  };
  const putSight = (o, at) => putOn(o, 'sight', o.optic, at);
  // The grip under the handguard. The hand is on it at once, and what it does out of boredom is another thing there
  async function putGrip(o, at) {
    await putOn(o, 'grip', o.under, at);
    if (o.under.at === at) o.quirks.splice(0, Infinity, ...o.kind.grips?.[at - 1]?.idle ?? o.kind.idle ?? []);
  }
  function nextOn(slot, by, o) {
    const list = o.kind[FITS[slot]], spot = slot === 'sight' ? o.optic : o.rail, at = turned(numbers(list.length), spot.at, by, n => !n || pack.may(slot, list[n - 1].id));
    chose(o, slot, at);
    return putOn(o, slot, spot, at);
  }
  // Its skins, see AREAS in finishes.js, null = as it was made. Things on it get the same paint by themselves
  const paint = (o, finish) => { o.finish = Object.fromEntries(Object.keys(AREAS).map(area => [area, finishOf(finish?.[area])?.id ?? null])); return wrap(o.gun.coat, finish, texture => stage.picture?.ready(texture)).catch(console.error); };
  // What is on the muzzle of a weapon, `end`: { built: what `muzzles` offers, on: number of the one that is there, wanted: the one the menu asks for }, 0 = the bare barrel. The left hand screws it on and off, see fitting.js
  let fit = null;   // while it goes: { way, option, root, from: time of the weapon when it began, null = not yet }
  const loadEnds = ({ kind, end }) => Promise.all((kind.muzzles ?? []).map((option, n) => option.build().then(root => { end.built[n] = root; }).catch(console.error)));
  const nameOfEnd = ({ kind, end: { on, wanted } }) => kind.muzzles?.[(wanted ?? on) - 1]?.name ?? 'Bare barrel';
  // As it is in the loadout, at once and without the hands
  async function dress(o) {
    if (weapons) return;
    const { end, kind, gun } = o, at = chosen(o, 'sight'), under = chosen(o, 'grip'), beam = chosen(o, 'rail');
    await paint(o, pack.painted(kind.id));
    if (at !== o.optic.at) await putSight(o, at).catch(console.error);
    if (under !== o.under.at) await putGrip(o, under).catch(console.error);
    if (beam !== o.rail.at) await putOn(o, 'rail', o.rail, beam).catch(console.error);
    const n = chosen(o, 'muzzle');
    if (n) await end.ready;
    if (o === set[now]) endFit();
    end.wanted = null;
    if (n === end.on || n && !end.built[n - 1]) return;
    end.on = n;
    gun.attach('muzzle', n ? kind.muzzles[n - 1] : null, end.built[n - 1]);
  }
  // Towards what is wanted: first off with the old one, then on with the new one
  function startFit() {
    const e = set[now].end, way = e.on ? 'off' : 'on', n = (e.on || e.wanted) - 1, option = kind.muzzles[n], root = e.built[n];
    fit = { way, option, root, to: way === 'on' ? n + 1 : 0, from: null };
    if (way === 'on') { gun.attach('muzzle', { ...option, on: false, pose: {} }, root); root.getObjectByName('body').visible = false; }
    gun.nodes.muzzle_hand = root.getObjectByName('muzzle_hand');
    moveFit();
    begin(fitting(way, option));
  }
  function moveFit() {
    if (!fit) return;
    const { root, way, from, option } = fit, body = root.getObjectByName('body'), hand = gun.nodes.muzzle_hand, f = fittingAt(way, from === null ? 0 : gun.weapon.state.t - from, option.turns, option.belt);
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
    set[now].end.on = to; fit = null;
    body.visible = true; body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    gun.extra.open = 0;
    gun.attach('muzzle', to ? option : null, root);
  }
  // n = only so many rounds in all of it, nothing = as full as it can be
  function fill({ gun, kind }, n = null) {
    const { cylinder, slide } = gun.weapon.spec, own = !cylinder && !slide?.sear, auto = n === null ? !!(kind.modes || kind.auto) : gun.weapon.state.auto;   // own = the chamber has a round of its own
    gun.weapon.set(n === null ? { rounds: fullOf(kind), chamber: true, auto } : { rounds: Math.min(fullOf(kind), own && n ? n - 1 : n), chamber: own ? n > 0 : !cylinder, auto });
  }
  // Rounds that are not in the weapon, see `supply`. While the hands load it all of them together stay the same, whatever falls out on the way, only those left in a magazine that is changed are gone with it: owned = { kind, n: all rounds for it, lost: how many are in mag, the old magazine }
  let owned = null;
  const roundsOf = ({ weapon: { state: { chamber, magazine } } }) => (chamber?.kind === 'live' ? 1 : 0) + (magazine?.mag.count ?? 0);
  function count() {
    if (!owned) return;
    if (owned.lost && (gun.weapon.state.magazine?.mag !== owned.mag || !owned.mag.count)) { owned.n -= owned.lost; owned.lost = 0; }   // it is out
    const { state } = gun.weapon, { load } = state, held = carry && carry.magazine !== state.magazine?.mag ? carry.magazine.count : 0;
    shooter.supply?.set(owned.kind, owned.n - roundsOf(gun) - held - (load?.rounds?.length ?? (load?.round ? 1 : 0)));
    if (!script && !carry) owned = null;
  }
  // How many go into a new magazine
  const supplied = () => owned && shooter.supply ? Math.max(0, Math.min(fullOf(kind), owned.n - (owned.lost ?? 0) - (gun.weapon.state.chamber?.kind === 'live' ? 1 : 0))) : fullOf(kind);
  // Everything about one weapon: { kind = its entry in weapons.js, gun, optic = its sight, under = its grip under the handguard, rail = its laser or light, end, idle, quirks = moves of idle, work = taking it apart }. It is loaded once and kept
  async function load(kind, held) {
    const { id, like, data } = kind, { hands: { grips } } = data, gun = await createFirearm(stage, data, { held }), stores = [];
    const o = { kind, gun, optic: { at: 0, built: new Map() }, under: { at: 0, built: new Map() }, rail: { at: 0, built: new Map() }, quirks: [...kind.idle ?? []], end: { built: [], on: 0, wanted: null }, work: null };
    o.idle = createIdle(o.quirks, { person: stage.person, hands: gun.hands, onGrip: force => sfx.play('glove-grip', { force }) });
    // Grips as they were changed in the Objects view. One like another weapon takes the changes of that one first
    const fresh = () => grips.forEach((grip, n) => { const store = stores.find(s => s.changed(grip)); gun.hands.add(store ? store.list()[n] : grip); });
    for (const of of [id, like]) if (of) stores.push(openGrips(of, grips, () => fresh()));
    fresh();
    gun.weapon.on(e => {
      if (e.name === 'fire' && kind.pump) pumps = spent = true;
      if (kind.pull && (e.name === 'fire' || e.name === 'dry-fire')) late = 0;
      if (e.name !== 'magazine-out') return;
      if (o.work?.on) return;   // it is in the hands of the work
      if (!e.byHand) return drop(gun, e);
      gun.carried = carry = { magazine: e.magazine, at: [0, 0, 0] };   // the hand has it now
    });
    // A grenade goes off where it meets something
    if (kind.blast) gun.onStruck = ({ point, normal, object }) => { if (shooter.dud) return; const blast = { at: point.clone(), normal: normal.clone(), id }; shooter.blow(blast, !object.userData.part); shooter.onBlast?.(blast, gun); };
    gun.beam.on = lit;
    strengthen(o); fill(o);
    clothe(o);
    around(gun);
    o.end.ready = loadEnds(o);
    made.set(id, o);
    for (const f of told) f(gun, kind);
    return o;
  }
  let dressing = 0, tuned = 0, stale = false;   // tuned = the change of numbers this shooter knows, stale = they changed since the weapon was taken
  const tune = () => { tuned = changes; stale = true; if (fighter) stage.person.tune(FIGHTERS[fighter]); };
  const clothe = ({ gun }) => sleeves(gun.hands.arms, look ?? settings.now, !stage.outside);
  function make(kind, held = false) {
    const { id } = kind;
    if (!making.has(id)) making.set(id, load(kind, held).catch(e => { making.delete(id); throw e; }));
    return making.get(id);
  }
  // Another weapon into the hand. The sound follows the one that is held
  function hold(i) {
    balance(false); shove.stop(); if (leaning) lean({ vault: null });
    now = i; ({ kind, gun } = set[i]); stripping = false;
    pumps = !!kind.pump && gun.weapon.state.chamber?.kind === 'case';   // it was put away before it was pumped
    gun.take();
    if (voice) { voice.stop(); voice = createWeaponSound(gun.weapon, sfx); }
  }
  // The hands let everything go and hold a loaded weapon. same = every weapon has as many rounds as before
  function fresh(same = false) {
    const had = same && shooter.supply ? [...made.values()].map(o => [o, owned?.kind === o.kind ? owned.n : roundsOf(o.gun)]) : [], was = owned;
    balance(false); shove.stop(); if (leaning) lean({ vault: null }); gun.trigger(false); looking = false; endFit();
    gun.carried = carry = laid = script = null; stripping = pumps = hurry = away = false; busy = late = fling = quiet = 0;
    shooter.refill();   // first, so that no hand has to bring a magazine back
    owned = null;
    for (const [o, n] of had) { fill(o, n); if (was?.kind === o.kind) shooter.supply.set(o.kind, n - roundsOf(o.gun)); }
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
      else if (what === 'hand') { const [grip, time, free, side = 'left'] = value; if (side === 'right') away = grip !== 'pistol'; gun.hands.hold(side, grip, { time, free }); }
      else if (what === 'shift') stage.person.shift(value);
      else if (what === 'settle') gun.hands.shift(value.side, value);
      else if (what === 'fling') fling = value;
      else if (what === 'carry') {
        const [time, off = [0, 0, 0], lean = 1] = [value].flat();
        gun.carried = carry = { magazine: kind.fills && filling.take() || weapon.magazine(supplied()), at: kind.from, from: weapon.state.t, time, off, lean };
      } else if (what === 'stow') Object.assign(carry, { from: weapon.state.t, time: value, off: [0, 0, 0], lean: 1, away: true });
      else if (what === 'show') {
        carry.shown ??= { at: carry.at.map(x => { const g = glide(1); g.set(x); return g; }), turn: (carry.turn ?? [0, 0, 0]).map(x => { const g = glide(1); g.set(x); return g; }) };
        carry.to = value;
        for (const g of [...carry.shown.at, ...carry.shown.turn]) g.time = value.time;
      } else if (what === 'gone') gun.carried = carry = null;
      else if (what === 'loader') weapon.loader(shooter.supply ? supplied() : value);
      else if (what === 'insert') weapon.insert(carry.magazine);
      else if (what === 'push' || what === 'swing' || what === 'rod' || what === 'lid' || what === 'belt') weapon[what](...value);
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
    const node = gun.nodes[e.part ?? 'magazine'], q = node.getWorldQuaternion(node.quaternion.clone()), turned = (x, y, z) => node.position.clone().set(x, y, z).applyQuaternion(q);
    fall(node, turned(fling, -1.1, 0), turned(1.6 + Math.random() * 1.5, 0.6, (Math.random() - 0.5) * 5 + fling * 6), e.rounds);
    fling = 0;
  }
  function fall(node, velocity, spin, rounds) {
    const load = Math.min(1, rounds / gun.weapon.spec.magazine.rounds);
    drops.add(node, velocity, spin, (at, land) => {
      const p = at.applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
      sfx.play('magazine-land', { force: land.force, load, surface: land.surface, distance }, { pan: distance ? 0.8 * p.x / distance : 0 });
    });
  }
  // Two kinds of work at the table: filling magazines and taking the weapon apart, never both at once
  const other = () => set[now]?.work || nothing, working = () => filling.on || other().on;
  const long = () => kind.slot === 'long' && !kind.small ? kind : null;   // what both hands may push somebody with
  const empty = () => { const { magazine, chamber, slide, stop } = gun.weapon.state; return !magazine && !chamber && !stop.held && slide.x === 0; };
  const hangs = () => !!stage.person.climbing;   // both hands are on the edge, whatever needs them waits
  const idle = () => !script && !carry && !working() && !swap.on && !shove.on;
  const calm = () => idle() && busy <= 0 && !stage.input.down('fire') && !stage.input.down('aim');
  const balances = person => (person.sliding || person.wallrun?.kind.hand === 'out') && !person.vault && gun.hands.grips.has('balance') && calm() && !person.focus;
  const handy = () => idle() || looking || shove.on, gripped = () => shooter.melee?.grip?.() ?? null;   // handy = hands that can push
  // F and V: a press during a strike waits for its end
  function strikes(dt, wanted) {
    const { person } = stage, now = person.striking;
    if (now) since = 0; else since += dt;
    if (wanted) asks = wanted;
    if (!asks || now && now.t < now.kind.free) return;
    // Whoever is held gets free also with hands that load: then the leg does it
    if (asks === 'shove' && gripped() && !handy()) { shooter.strike('kick-knee'); asks = null; return; }
    const others = shooter.melee?.others() ?? [], again = since < AGAIN;
    shooter.strike(asks === 'kick' ? kickOf(person, others, { low: !!shooter.melee?.crowd && heads().length > 0, again: again && lastStrike.startsWith('kick') && lastStrike !== 'kick-spin', last: lastKick }) : shoveOf(person, others, { long: !!long(), again: again && lastStrike.startsWith('shove'), last: lastPush }));
    asks = null;
  }
  // Whose head the foot comes down on. It goes there until it lands, wherever that head moves meanwhile
  const STOMP = 'kick-stomp', SOLE = 0.07, crown = new Vector3();   // m over the middle of the head where the sole meets it
  let trodden = null;
  const heads = (more = {}) => { const { person } = stage; return whomStrikes(person, { ...STRIKES[STOMP].reach, ...more }, shooter.melee?.others() ?? shooter.faces(), (a, b) => clear(a, b, person.walls)); };
  const headOf = (one, to) => { crown.set(0, 0.1 * one.scale, -0.02).applyQuaternion(one.turns.head).add(one.parts.head); return Object.assign(to, { x: crown.x, y: Math.max(one.position.y + SOLE, crown.y + SOLE), z: crown.z }); };
  function stomp(how) {
    const { person } = stage, [hit] = heads();
    trodden = hit?.one ?? null;
    if (!trodden) return how;
    const p = person.position, { x, y, z } = headOf(trodden, {}), dx = x - p.x, dz = z - p.z, far = Math.hypot(dx, dz) || 1, nod = Math.atan2(y - p.y - person.height, STAND) - person.pitch;
    return { ...how, go: stepTo(far, how.lands), way: [dx / far, dz / far], view: [Math.max(-0.7, Math.min(how.view[0], nod)), ...how.view.slice(1)] };   // the eyes go down to it
  }
  // Who is under it when it lands: the one it went for, or whoever else is there by then
  const trampled = () => { const all = heads({ wide: 1.2, many: true }), one = all.find(h => h.one === trodden) ?? all[0]; return one ? [one] : []; };
  const soundOf = id => id.startsWith('shove-') ? { kind: id.slice(6) } : null;
  function lands({ id }) {
    const { melee } = shooter, { person } = stage, { reach, push } = STRIKES[id];
    if (!melee) return;
    const whom = reach => id === STOMP ? trampled() : whomStrikes(person, reach, melee.others(), (a, b) => clear(a, b, person.walls)), all = melee.crowd ? pushed(id, whom, gripped(), person.position) : whom(reach).map(hit => ({ hit, id }));
    if (all.length) shooter.combo?.did(soundOf(id) ? 'push' : 'kick');   // first, so that a kill by it counts it too
    for (const { hit, id } of all) melee.onHit(hit, id);
    if (!all.length) return false;
    const how = soundOf(id);
    sfx.play(how ? 'shove-hit' : 'kick-hit', { force: Math.min(1, push / (how ? 1.5 : 2)), ...how ?? { place: all[0].hit.part === 'head' ? 'head' : 'body' } });
    stage.senses.feel({ shake: [0.35, 0.2, 0.4], punch: 0.5 }, 0.6);
    return true;
  }
  // The next key or button of the mouse is for this action, Esc leaves it as it is
  function ask(action) { keys.asking = action; stage.hear(code => { if (code && !keys.may(code)) return false; if (code) keys.bind(action, code); keys.asking = ''; }); }
  // A move begins, its id in arena/style.js
  const did = id => { shooter.focus?.did(id); shooter.combo?.did(id); };
  const shooter = {
    // Strikes from near. melee = { others: () => puppets or `one` of figures that may be hit, onHit({ one, part, at, way }, id) }, set by the place, null = it hits nobody. crowd: true = a push moves more of them at once, grip() = the one that holds the player or null: V gets it off whatever the hands do and wherever the player looks. What it does to them is up to the place, see arena/strikes.js
    melee: null,
    onBlast: null,   // ({ at, normal, id: of the weapon }, gun) = a grenade of this one went off, see blast.js. dud = it does nothing, the game of who shot it says where it was
    dud: false,
    // An explosion as it is seen, also for a friend whose game says where. marks = it burns what is there
    blow(blast, marks = true) {
      const o = made.get(blast.id) ?? [...made.values()][0];
      o?.gun.gunfire.burst(blast.at, blast.normal);
      if (marks) scorches(stage.scene).add(blast, stage.person.walls);
      if (!stage.outside) boom(stage, sfx, blast.at);   // those of others are heard from the place, not from who shot
    },
    faces: () => [],   // others in the way of a push that this one only shows, without `melee`: whoever is a double of the player
    focus: null,   // the slow motion that has to be earned, see focus.js, set by the place. null = T is free, as on the range
    // How many times quicker the hands load, how many times more rounds are in a magazine and the share of the recoil that is left, for a place where the player gets better, see arena/upgrades.js. A magazine that is in a weapon stays as it is
    get boost() { return boost; }, set boost(to) { boost = { reload: 1, rounds: 1, steady: 1, ...to }; for (const o of made.values()) strengthen(o); },
    combo: null,   // moves that multiply the points of a kill, see combo.js, set by the place
    talks: false,     // true = the player stands beside somebody to talk to, the key of a kick is for that
    asked: false,     // true = the player chooses something by keys 1 to 3, they do not change the weapon now
    onStrike: null,   // (id, seed) one began
    onStunt: null,    // (id, seed) a roll or a flip began
    // Where the left hand goes when it is not needed for the weapon, such as to somebody on the ground: { tends: true, x, y, z in the world, dx, dz = the way there }, the same object as long as it goes on. null = nowhere
    tends: null,
    // seed = any number, the same one makes a strike look the same again
    strike(id, seed = Math.random()) {
      const how = BLOWS[id], { person } = stage;
      // Hands that load or change the weapon have no time for it. One who is led did it already in the other game
      if (!how || how.hands && !person.led && !handy()) return false;
      if (!person.strike(id === STOMP ? stomp({ ...how, ...varyOf(how, seed) }) : { ...how, ...varyOf(how, seed) })) return false;
      if (id === STOMP && trodden) person.striking.at = headOf(trodden, {});
      if (looking) stopLooking();
      lastStrike = id;
      if (how.hands) lastPush = id; else lastKick = id;
      shooter.onStrike?.(id, seed);
      return true;
    },
    sfx, pressed,
    actions: { kick: [...FIRST.kick, 'Pad11'], shove: [...FIRST.shove, 'Pad4'], fire: [...FIRST.fire, 'Pad7'], load: [...FIRST.load, 'Pad2'], slow: [...FIRST.slow, 'Pad1'], unload: [...FIRST.unload, 'Pad13'], table: ['KeyU', 'Pad12'], strip: ['KeyN'], help: ['Space', 'Pad0'], gloves: [...FIRST.gloves, 'Pad8'], muzzle: FIRST.muzzle, beam: FIRST.beam, inspect: FIRST.inspect, mode: [...FIRST.mode, 'Pad14'], next: ['Pad15'], ...Object.fromEntries((weapons ?? Object.keys(SLOTS)).map((c, i) => ['weapon' + i, ['Digit' + (i + 1)]])) },
    get guns() { return set.map(o => o.gun); }, get idles() { return set.map(o => o.idle); },
    get every() { return [...made.values()].map(o => o.gun); },   // those that are put away too, what they shot stays
    get gun() { return gun; }, get kind() { return kind; }, get bench() { return other().on ? other() : filling; }, get strips() { return !!set[now].work; }, get busy() { return !idle(); }, get clearing() { return stripping; }, get slow() { return slow; },
    get crates() { return collection.done ? 0 : collection.crates; },   // how many the player can open, for the menu
    get prizes() { return achievements.waiting.length; },   // achievements that wait to be paid
    // Rounds in the weapon, the one in the chamber too
    get rounds() { return roundsOf(gun); },
    // Rounds beside the weapons, { left(kind), set(kind, n), room(kind), add(kinds), keeps: share of a magazine that a reload does not throw away } of arena/supply.js, set by the place. null = there is always another full magazine
    supply: null,
    get out() { return !!shooter.supply && shooter.supply.left(kind) <= 0; },   // nothing is left to load
    // Rounds of all weapons the player has with them, in magazines
    get magazines() { return set.reduce((n, o) => n + (roundsOf(o.gun) + (shooter.supply?.left(o.kind) ?? Infinity)) / packOf(o.kind), 0); },
    // A box of rounds for all of them, most for the one in the hand, part = how much of the box. Returns how many that one got, null = there is no room for any
    restock(part = 1) {
      const { supply } = shooter, kinds = [kind, ...set.map(o => o.kind).filter(k => k !== kind)];
      if (!kinds.some(k => supply.room(k) > 0)) return null;
      const [n] = supply.add(kinds, part);
      if (owned) owned.n += n;
      return n;
    },
    // So many magazines more beside the weapon in the hand, or beside every one, at least a round. Returns how many rounds the one in the hand got
    gain(magazines, every = false) {
      const { supply } = shooter, got = kind => { const n = Math.min(supply.room(kind), Math.max(1, Math.round(magazines * packOf(kind)))); supply.set(kind, supply.left(kind) + n); if (owned?.kind === kind) owned.n += n; return n; };
      if (!supply) return 0;
      if (every) for (const o of set) if (o.kind !== kind) got(o.kind);
      return got(kind);
    },
    // For the screens, see ui/: all weapons, the number of the one in the hand or picked in the menu, how it shoots, what is in it
    get list() { return set.length ? set.map(o => o.kind) : first; },
    // Each weapon with what can be on it, [what, name of what is there or null], and names of its skins
    get carries() {
      return shooter.list.map(one => {
        const skins = [...new Set(Object.values(pack.painted(one.id)).filter(Boolean))].map(id => one.finishes?.find(o => o.id === id)?.name).filter(Boolean);
        return { id: one.id, name: one.name, skins, on: Object.entries(FITS).filter(([what]) => pack.options(one.id, what).length).map(([what, of]) => [what, one[of]?.find(o => o.id === pack.fitted(one.id, what))?.name ?? null]) };
      });
    },
    get end() { return kind.muzzles?.[set[now].end.on - 1] ?? null; },   // what is on the muzzle
    get shown() { return picked ?? now; },
    get lit() { return lit; }, set lit(yes) { if (yes === lit) return; lit = yes; for (const { gun } of made.values()) gun.beam.on = lit; },   // whether the laser or the light on any of the weapons shines
    get mode() { return shooter.shown !== now ? '' : kind.modes ? gun.weapon.state.auto ? 'Automatic' : 'Single shots' : kind.cocks ? gun.weapon.state.hammer.cocked ? 'Hammer cocked' : 'Double action' : ''; },
    // drum = the rounds are in a cylinder, none of them is in a chamber of its own. loaded = the next pull may shoot
    get load() { const { chamber, magazine } = gun.weapon.state, drum = !!gun.weapon.spec.cylinder, live = chamber?.kind === 'live'; return { count: magazine?.mag.count ?? 0, chamber: live ? 1 : 0, magazine: !!magazine, full: fullOf(kind), spare: shooter.supply?.left(kind) ?? null, drum, loaded: drum || gun.weapon.spec.slide?.sear ? gun.weapon.ready : live }; },
    get empty() { return !shooter.rounds && idle(); },
    // What is chosen in the menu, by the names of its rows
    choices: Object.defineProperties({
      get sight() { const { kind: { sights }, optic } = set[shooter.shown]; return sights.length ? sights[optic.at - 1]?.name ?? 'Iron sights' : 'Only its own'; },
      get rail() { const { kind: { rails }, rail } = set[shooter.shown]; return rails[rail.at - 1]?.name ?? 'None'; },
      get muzzle() { return nameOfEnd(set[shooter.shown]); },
      get gloves() { return gun.skin.now.name; },
      get effects() { return NAMES[stage.senses.level]; },
      get eyes() { return settings.say('eyes'); },
      get around() { return settings.say('around'); },
      get aiming() { return settings.say('aiming'); },
      get sprint() { return settings.say('sprint'); },
      get mask() { return settings.say('mask'); },
      get language() { return settings.say('language'); },
      get telemetry() { return settings.say('telemetry'); },
      get level() { return settings.say('level'); },
      get map() { return settings.say('map'); },
      get undead() { return settings.say('undead'); },
      get players() { return settings.say('players'); },
      get points() { return settings.say('points'); },
      get arms() { return settings.say('arms'); }
    }, Object.getOwnPropertyDescriptors(picture.say)),
    // The place it belongs to and the settings, all that a menu needs before there are weapons. arm() does it too
    join(s) {
      if (stage) return;
      stage = s;
      tune();
      const { sense } = s.person;
      const mine = !!s.input.actions;   // an opponent has nothing to press
      if (mine) keys.join(s.input);
      settings.on(now => {
        const loud = now.volume ** 2;   // half of the slider is heard as about half
        for (const one of [sfx, s.sfx, s.uiSounds]) one.volume(loud);
        s.person.sense = sense * now.sense; s.person.around = now.around === 'on'; s.person.truth = now.eyes !== 'free'; s.person.calm = now.eyes === 'calm';
        if (mine) for (const [action, how] of [['aim', now.aiming], ['run', now.sprint]]) if (how === 'toggle') s.input.toggles.add(action); else s.input.toggles.delete(action);
        clearTimeout(dressing);
        dressing = setTimeout(() => { for (const o of made.values()) clothe(o); }, 400);   // nobody sees the hands while clothes are chosen, and trying more of them on goes on smoothly
      });
    },
    // Puts loaded weapons into the hands. surround(gun) says what its bullets and cases hit
    async arm(s, surround) {
      shooter.join(s); around = surround;
      const sounds = Promise.resolve(sfx.prepare()).catch(console.error);   // on their way with the models, so that the first shot is heard. Figures in Objects and in the menu are silent, theirs gives nothing
      set = await Promise.all((weapons ?? pack.weapons()).map((c, i) => make(c, i === 0)));
      ({ gun, kind } = set[0]);
      gun.place();
      swap = createSwap(s.person, hold); shove = createShove(s, () => gun, () => shooter.melee?.others() ?? shooter.faces(), long);
      drops = createDrops(s, gun.bodies.solids);
      if (table) {
        const onGrip = force => sfx.play('glove-grip', { force });
        filling = await createBench(s, (set.find(o => o.kind.fills) ?? set[0]).gun, { onGrip });
        for (const o of made.values()) if (o.kind.stripping) o.work = createWorkbench(s, o.gun, { id: o.kind.id, places: o.kind.stripping, onGrip, onTidy: filling.tidy, onLand: (part, force) => sfx.play('part-land', { part, force }) });
      }
      if (work) for (const o of made.values()) o.work = await work(s, o.gun, o.kind);
      await Promise.all(set.map(dress));
      await Promise.race([sounds, new Promise(done => setTimeout(done, PATIENCE))]);
      if (clumsy) s.person.clumsy = clumsy;
      const under = () => underfoot({ ground, floors }, s.person);
      s.person.onStep = (foot, speed) => sfx.play(s.person.crouch > 0.5 ? 'step-low' : 'step', { force: stepForce(speed), ground: under() }, { pan: foot ? 0.15 : -0.15 });
      s.person.onDodge = () => { sfx.play('dodge', { ground: under() }); did('dodge'); };
      s.person.onDodgeEnd = whole => { if (whole) sfx.play('step', { force: 0.8, ground: under() }); };   // the foot that stops it
      s.person.onStunt = ({ kind, id, seed, fails }) => { if (kind.of !== 'wall') sfx.play('dodge', { ground: under() }); if (kind.of === 'roll' && looking) stopLooking(); if (!fails) did(kind.of === 'wall' && kind.flips ? 'wall-flip' : STYLE[kind.of][kind.way]); shooter.onStunt?.(id, seed); };
      // A foot meets a wall, and the push away from it
      s.person.onWall = ({ wall }, push) => { const ground = wall.surface ? groundOf(wall.surface) : under(); if (push) sfx.play('jump', { ground }); else { sfx.play('step', { force: 1, ground }); s.senses?.feel({ shake: [0.12, 0.08, 0.15], punch: 0.12 }, 0.3); } };
      s.person.onStuntDown = () => { sfx.play('roll', { ground: under() }); s.senses?.feel({ shake: [0.25, 0.15, 0.3], punch: 0.25 }, 0.6); };
      s.person.onStuntLand = (kind, speed) => { if (speed > 1) sfx.play('jump-land', { force: Math.min(0.8, speed / 6), ground: under() }); };
      s.person.onStuntEnd = ({ of }, whole) => { if (whole && of === 'roll') sfx.play('step', { force: 0.7, ground: under() }); };
      // Along a wall: the steps sound as the wall does
      const walled = () => { const { surface } = s.person.wallrun?.box ?? {}; return surface ? groundOf(surface) : under(); };
      s.person.onWallRun = ({ id, seed }) => { sfx.play('dodge', { ground: walled() }); if (looking) stopLooking(); did('wallrun'); shooter.onStunt?.(id, seed); };
      s.person.onWallStep = ({ speed, side }) => sfx.play('step', { force: Math.min(1, stepForce(speed) * 1.15), ground: walled() }, { pan: 0.25 * side });
      s.person.onSlide = () => { sfx.play('body-slide', { ground: under() }); did('slide'); };
      s.person.onSlideEnd = () => sfx.fade('body-slide', 0.2);
      s.person.onLie = speed => {
        sfx.play('lie', { force: Math.min(1, 0.45 + speed / 8), ground: under() });
        if (speed > DIVE) { s.senses?.feel({ shake: [0.25, 0.15, 0.3], punch: 0.25 }, 0.6); did('dive'); }
      };
      s.person.onCrawl = ({ pace }) => sfx.play('crawl', { force: 0.25 + 0.35 * pace, ground: under() }, { pan: Math.random() * 0.3 - 0.15 });
      s.person.onVault = plan => {
        const top = plan.thing?.surface ? groundOf(plan.thing.surface) : false;
        if (plan.climb) { rungs = ladder(plan, top); if (!plan.air) sfx.play('jump', { ground: under() }); return; }
        did('vault');
        sfx.play('vault', { force: 0.4 + 0.1 * Math.min(6, plan.speed), hand: plan.hand, ground: under(), top });
        if (top && plan.kind === 'step') sfx.play('step', { force: 0.6, ground: top }, { delay: (plan.at.near + plan.at.far) / 2 });
      };
      s.person.onLetGo = () => sfx.play('crawl', { force: 0.6, ground: under() });
      s.person.onVaultEnd = plan => plan.falls || sfx.play('jump-land', { force: Math.min(0.8, 0.3 + 0.3 * Math.max(0, plan.peak - plan.floor)), ground: under() });
      s.person.onJump = () => { sfx.play('jump', { ground: under() }); if (!s.person.stunting) did('jump'); };   // a flip out of the ground is one move
      s.person.onLand = speed => sfx.play('jump-land', { force: Math.min(1, speed / 4), ground: under() });
      s.person.onStrike = ({ id }) => sfx.play(soundOf(id) ? 'shove' : 'kick', { force: Math.min(1, 0.35 + STRIKES[id].push / 3), ...soundOf(id) });
      s.person.onStrikeLand = lands;
      s.person.onSlam = speed => sfx.play('kick-hit', { force: Math.min(0.8, speed / 9), place: 'body' });
      s.person.onFall = name => { shooter.combo?.drop(); sfx.play('body-fall', { force: name === 'crash' ? 1 : 0.85, ground: under() }); s.senses?.feel({ shake: [0.5, 0.25, 0.5], punch: 0.6 }, 0.8); };
      if (heard) shooter.sound(true);
    },
    // f(gun, kind) for every weapon that is here and for each that comes later by equip(): what it hits, who hears it
    each(f) { told.push(f); for (const { gun, kind } of made.values()) f(gun, kind); },
    // The weapons and the things on them as they are in the loadout now. The game has to stand. Those that were not here yet are loaded, so wait for it before the game goes on
    async equip(list = weapons ?? pack.weapons()) {
      if (!set.length) return;   // arm() takes them
      const mine = ++asked, wanted = await Promise.all(list.map(c => make(c)));
      if (mine !== asked) return;
      const held = set[now], at = wanted.indexOf(held);
      if (wanted.some((o, i) => o !== set[i])) {
        if (at < 0) { swap.to(null); shooter.renew({ keep: true, same: true }); }   // whatever the hands were doing with it
        picked = null; set = wanted;
        if (at < 0) hold(0); else { swap.stop(); now = at; }   // a change that was on its way led to a weapon of the old ones
      }
      await Promise.all(set.map(dress));
      // Other gloves and sights may have been chosen while this place was not drawn
      for (const { gun: { root, hands } } of set) for (const o of [root, hands.arms.root]) await stage.picture?.upload(o);
    },
    // Loads the weapons of the loadout and changes nothing yet, the game may go on. Returns them for equip()
    async fetch(list = pack.weapons()) { await Promise.all(list.map(c => make(c))); return list; },
    // One of its moves at once and in this way, not by chance: what = 'reload', 'unload', 'inspect' or 'idle', style = see reloads.js, inspects.js and ids in idle.js
    // Puts a grip of `grips` in weapons.js under the weapon in the hand, nothing = none, whatever the loadout says
    grip: id => putGrip(set[now], (kind.grips ?? []).findIndex(g => g.id === id) + 1),
    perform(what, style) { if (what === 'idle') set[now].idle.start(style); else begin(kind[what], style); },
    // Another place: how it sounds there and what is under the feet. surround(gun) as in arm(), old = what bullets hit until now
    move({ room, ground: under, floors: parts = [], old, surround }) { sfx.room(room); ground = under; floors = parts; drops.clear(); around = surround; for (const { gun: g } of made.values()) { g.forget(old); surround(g); } },
    get dropped() { return drops.list.map(d => d.root); },   // what fell out of the hands
    // Full weapons again, for a new game. false = the hands are busy
    refill() {
      if (looking) stopLooking();
      if (script || carry) return false;   // the hands finish what they do, that ends with a full magazine too
      count(); owned = null;
      for (const o of made.values()) fill(o);
      pumps = false;
    },
    // Everything at once as at the start, whatever the hands were doing. keep = what fell out of them stays on the ground, same = nobody gets rounds for it
    renew({ keep = false, same = false } = {}) {
      fresh(same);
      if (!keep) drops.clear();
    },
    // What this one left behind is gone: things on the ground, cases, and all holes, also those of others
    tidy() { drops.clear(); for (const { gun } of made.values()) gun.tidy(); },
    // --- A friend in a duel, see duel/friend.js
    onBegin: null,   // ('reload', 'unload' or 'inspect') the hands began to do it
    prompt: false,   // true = his shots were already fired in the other game, so the finger takes no time
    // What this player has, wear() gives the same to somebody else. held = the one in the hand, look = the clothes, see duel/wardrobe.js, without it those of this player. sight, muzzle, grip and rail = ids of what is on a weapon, null = nothing, finish = the same for each of its areas
    get kit() {
      const idOf = (kind, what, n) => kind[FITS[what]]?.[n - 1]?.id ?? null;
      return { held: set[swap.next ?? picked ?? now].kind.id, gloves: gun.skin.now.id, look: look ?? lookOf(settings.now), weapons: set.map(({ kind, end, optic, under, rail, finish = null }) => ({ id: kind.id, sight: idOf(kind, 'sight', optic.at), muzzle: idOf(kind, 'muzzle', end.wanted ?? end.on), grip: idOf(kind, 'grip', under.at), rail: idOf(kind, 'rail', rail.at), finish })) };
    },
    async wear({ held, gloves, look: worn = null, weapons: list }) {
      look = worn;
      for (const o of made.values()) clothe(o);
      const mine = ++dressed, kinds = list.map(w => carried.find(c => c.id === w.id)).filter(Boolean);
      if (!kinds.length) return;
      await shooter.equip(kinds);
      if (mine !== dressed) return;
      for (const o of set) {
        const on = list.find(w => w.id === o.kind.id), numberOf = what => (o.kind[FITS[what]] ?? []).findIndex(x => x.id === on[what]) + 1, sight = numberOf('sight'), under = numberOf('grip'), beam = numberOf('rail');
        o.gun.skin.only(gloves);
        paint(o, on.finish);
        if (sight !== o.optic.at) putSight(o, sight).catch(console.error);
        if (under !== o.under.at) putGrip(o, under).catch(console.error);
        if (beam !== o.rail.at) putOn(o, 'rail', o.rail, beam).catch(console.error);
        o.end.wanted = numberOf('muzzle');   // the hands screw it on, or settle()
      }
      const i = set.findIndex(o => o.kind.id === held);
      if (i >= 0) picked = i;
    },
    // Whatever the hands were doing, now they hold this weapon loaded, with everything on it
    settle(id = kind.id) {
      const i = set.findIndex(o => o.kind.id === id);
      endFit(); swap.stop(); picked = null;
      if (i >= 0 && i !== now) { gun.trigger(false); gun.carried = carry = laid = script = null; hold(i); }
      fresh();
      const { end: e } = set[now], n = e.wanted;
      if (n !== null && n !== e.on && (!n || e.built[n - 1])) { gun.attach('muzzle', n ? kind.muzzles[n - 1] : null, n ? e.built[n - 1] : null); e.on = n; }
    },
    // After a replay: what this one has now is in the hand again, whatever was there in the picture
    regrip() { if (gun && !gun.held) gun.take(); },
    // The weapon falls out of the hands, renew() gives it back. way = its speed, m/s
    letFall(way) {
      endFit(); shove.stop();
      gun.trigger(false); script = null; looking = pumps = away = false; gun.carried = carry = laid = null;
      if (!gun.root.visible) return;
      fall(gun.root, way, new Vector3(4 * Math.random() - 2, 3 * Math.random(), 5 + 3 * Math.random()), kind.full);
      gun.root.visible = false;
    },
    // dt = time of the player: that of frame() times stage.pace. Once a picture: first this, then the place moves what is its own, then after()
    update(dt, s) {
      if (tuned !== changes) tune();
      if (stale && idle() && gun.held) { stale = false; gun.take(); }   // how it lies in the hand
      shove.update(script || carry || swap.on || working() ? null : s.person.striking);
      balance(balances(s.person)); lean(s.person);
      const { climbing } = s.person;
      if (!climbing) rungs = []; else while (rungs.length && climbing.t >= rungs[0][0]) rungs.shift()[1]();
      const { striking } = s.person;
      if (striking?.at && !striking.landed && trodden) headOf(trodden, striking.at);
      const kicks = !shooter.talks && pressed(s, 'kick'), shoves = pressed(s, 'shove');
      strikes(dt, !working() && (kicks ? 'kick' : shoves && (handy() || gripped()) ? 'shove' : null));
      if (balancing) {   // it shakes with the ground and rises as the slide slows down
        sway += dt;
        const slower = Math.max(0, 1 - s.person.speed / 6);
        gun.hands.shift('left', { at: [Math.sin(sway * 7) * 0.005, 0.03 * slower - 0.012 + Math.sin(sway * 13) * 0.004, 0.02 * slower], turn: [12 * slower + Math.sin(sway * 9) * 3, 0, -8 * slower + Math.sin(sway * 11) * 3], time: 0.12 });
      }
      if (looking && (s.input.down('fire') || s.input.down('aim'))) stopLooking();
      set.forEach((c, i) => { if (pressed(s, 'weapon' + i) && i !== now && !shooter.asked) { if (looking) stopLooking(); if (idle()) picked = i; } });
      if (pressed(s, 'next') && !shooter.asked && set.length > 1 && idle()) picked = (now + 1) % set.length;
      if (picked !== null && idle() && !hangs()) { if (picked !== now) swap.to(picked); picked = null; }
      swap.update(dt * kind.paces.draw);
      const mode = pressed(s, 'mode') && !shooter.asked;
      if (mode && kind.cocks && idle() && !hangs()) begin(kind.cocks);
      if (mode && kind.modes && idle()) { gun.weapon.state.auto = !gun.weapon.state.auto; sfx.play('selector', {}); }
      if (pressed(s, 'load')) loads = true; else if (!hangs()) loads = false;   // asked for on the way up it comes when the hands are free
      if (loads && !hangs() && !working() && !swap.on) { loads = false; begin(kind.reload); }
      if (pressed(s, 'unload') && !shooter.asked && !hangs() && !working() && !swap.on) begin(kind.unload);
      if (pressed(s, 'inspect') && kind.inspect && !hangs() && !working() && !swap.on) begin(kind.inspect);
      if (table && pressed(s, 'table') && kind.fills && !other().on && !swap.on) { if (looking) stopLooking(); if (!script) filling.toggle(); }
      if (pressed(s, 'strip') && set[now].work && !filling.on && !swap.on) {
        if (looking) stopLooking();
        // A weapon must be empty before it is taken apart, so it is unloaded first
        if (!script) { if (!other().on && other().near && !empty()) { stripping = true; begin(kind.unload); } else other().toggle(); }
      }
      if (stripping && !script && !carry && empty()) { stripping = false; other().toggle(); }   // the slide may still be on its way
      const does = { hold: s.input.down('fire'), push: s.input.down('aim'), pull: s.input.down('aim'), help: s.input.down('help') };
      filling.update(dt, filling.on ? does : {});
      other().update(dt, does);
      if (pressed(s, 'gloves')) shooter.use('gloves-next');
      const { end: e } = set[now];
      if (pressed(s, 'muzzle')) shooter.use('muzzle-next');
      if (pressed(s, 'beam') && gun.beam.spec) { shooter.lit = !lit; sfx.play('selector', {}); }
      if (!fit && e.wanted === e.on) e.wanted = null;
      if (!fit && e.wanted !== null && e.built[(e.on || e.wanted) - 1] && !hangs() && !working()) { if (looking) stopLooking(); if (idle()) startFit(); }   // it waits until the hands are free
      const free = !shooter.focus || shooter.focus.free;
      if (pressed(s, 'slow')) { if (free) slow = slow ? 0 : SLOW[last]; else shooter.focus.press(); }
      if (!free) slow = 0;
      if (s.input.wheel && s.person.scoped) { if (s.person.magnify(-Math.sign(s.input.wheel))) sfx.play('scope-zoom', {}); }
      else if (s.input.wheel && slow) { last = Math.max(0, Math.min(SLOW.length - 1, last - Math.sign(s.input.wheel))); slow = SLOW[last]; }
      s.input.wheel = 0;
      // In a hurry the weapon is lowered: a press of the trigger brings it up first and the shot follows
      const fresh = pressed(s, 'fire');
      if (!s.input.down('fire')) spent = false;   // after pumping the finger must let go before the next shot
      const wanted = s.input.down('fire') && !spent && idle(), up = s.person.carry < 0.12 && s.person.work < 0.1 && s.person.tucked < 0.3;
      if (wanted && !up) late = 0.12; else if (up) late -= dt;
      if (kind.pull && fresh && wanted && up) late = Math.max(late, kind.pull);   // a short click pulls it through too
      const fire = up && (wanted || late > 0) && idle();
      s.person.ready = wanted || late > 0 || busy > 0 || !!script || swap.on || !!s.person.led?.ready;
      gun.trigger(fire || !!other().trigger, shooter.prompt);
      busy = fire ? 0.6 : busy - dt;
      quiet = fire ? 0 : quiet + dt;
      gun.hands.finger = idle() ? busy > 0 || s.person.aim > 0.3 : !!other().trigger;   // otherwise straight along the frame
      if (kind.finish && script && fresh && shooter.load.count) hurry = true;   // no more shells, there is something to shoot at
      if (pumps && idle() && !hangs()) { pumps = false; begin(kind.pump); }
      play(gun.weapon, dt);
      count();
      // A firmer hold now and then, when nothing else goes on
      const { person } = s, needed = !idle() || busy > 0 || wanted || person.aim > 0.02 || person.carry > 0.1 || person.airborne || person.sliding || person.dodging || person.stunting || person.striking || person.lying?.pace > 0.1 || balancing || leaning || person.vaulting > 0.02;
      set[now].idle.update(dt, person.speed < 0.3, needed);
    },
    after(dt, s) {
      if (leaning && over) touch();
      for (const o of set) o.gun.update(dt);
      drops.update(dt);
      voice?.update(dt / (s.loop.speed * s.pace));
      if (voice) sfx.ears(s.senses.ears, s.senses.ringing);
      if (!shooter.focus || shooter.focus.free) s.loop.speed = slow ? 1 / slow : 1;
    },
    letGo() { gun?.trigger(false); sfx.fade('body-slide'); sfx.calm(); },
    // What the menu asks for: weapon-<number>, or a row of `choices` with -next or -back. true = it was one of them
    use(id) {
      const at = id.indexOf('-'), what = id.slice(0, at), value = id.slice(at + 1), by = value === 'back' ? -1 : 1;
      if (what === 'bind') ask(value);
      else if (id === 'keys-reset') keys.reset();
      else if (what === 'weapon') { if (set[value]) picked = +value; }   // it comes up when the game goes on
      else if (what === 'sight' || what === 'rail') nextOn(what, by, set[shooter.shown]).catch(console.error);
      else if (what === 'muzzle') { const o = set[shooter.shown], e = o.end, ends = o.kind.muzzles ?? []; e.wanted = turned(numbers(ends.length), e.wanted ?? e.on, by, n => !n || pack.may('muzzle', ends[n - 1].id)); if (ends.length) chose(o, 'muzzle', e.wanted); }   // the hands do it when the game goes on
      else if (what === 'gloves') gun.skin.pick(turned(skins, gun.skin.now, by, s => collection.owns('gloves', s.id)).id);
      else if (what === 'effects') stage.senses.setLevel(turned(EFFECTS, stage.senses.level, by));
      else if (id === 'graphics' || id === 'keys') stage.show(stage.ui.screen.replace(/settings$/, id));
      else if (picture.turn(what, by)) return true;
      else if (LISTS[what]) settings.set(what, turned(Object.keys(LISTS[what]), settings.now[what], by, id => collection.owns(what, id)));
      else return false;
      return true;
    },
    sound(on) {
      heard = on;
      voice?.stop(); voice = null;
      if (on && !gun) return;   // arm() turns it on
      if (on) { voice = createWeaponSound(gun.weapon, sfx); Promise.resolve(sfx.prepare()).catch(console.error); }   // recordings that did not arrive are asked for once more
      else sfx.stop();
    }
  };
  return shooter;
}
