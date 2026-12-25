// Everything hands do with a weapon in the game, to be looked at in the Objects view: `moves: movesOf('glock-19')` beside a weapon in project.js.
// The same shooter as in the game does it alone in an empty place and it is recorded, so what is seen there is what is in the game, and a new weapon or a new way in reloads.js, inspects.js or idle.js is there by itself.
// Every time it is done again, so it is a little different as in the game too
import { TAKE_STEP, createDouble, createTake } from 'engine';
import { Group, Scene } from 'three';
import { createShooter } from './shooter.js';
import { arsenal } from './weapons.js';

const SETTLE = 0.8, REST = 0.45, MOST = 12, BATCH = 14;   // s before and after a move, the longest one, ms of work before the browser may do something else
const WHERE = { person: { eye: 1.68, fov: 46, heldFov: 46, zoom: 1, scopes: false, slip: { wide: 0 } }, outside: false };   // one angle of view for all, the thing in the hand is seen among other things there
const AHEAD = { x: 0, y: -1 }, FULL = { chamber: true };

// One move: { id, name, group, set: how the weapon is loaded, shot: its last round is shot first, so the slide is open, start(shooter, actor), keys(t) = what is held then: { fire, aim, walk, run, jump, duck, dodge: which way }, wall: [m in front, how deep, how high] something to go over, time: s, otherwise until the hands are free }
function listOf(kind) {
  const list = [], add = (group, id, name, how) => list.push({ group, id, name, ...how }), { full } = kind, does = (what, style) => ({ start: shooter => shooter.perform(what, style) });
  const press = (...times) => t => times.some(from => t >= from && t < from + 0.1);
  const once = press(0.15), twice = press(0.7, 1.05), empty = { set: { rounds: 0, ...FULL }, shot: true }, some = { set: { rounds: Math.ceil(full / 2), ...FULL } };
  add('Shooting', 'shoot', 'From the hip', { time: 0.9, keys: t => ({ fire: once(t) }) });
  add('Shooting', 'aim', 'Aimed', kind.pump ? { time: 2.9, keys: t => ({ aim: t > 0.1 && t < 2.3, fire: press(0.7, 1.55)(t) }) } : { time: 2.2, keys: t => ({ aim: t > 0.1 && t < 1.6, fire: twice(t) }) });
  add('Shooting', 'last', 'Last round', { set: { rounds: 0, ...FULL }, time: 0.9, keys: t => ({ fire: once(t) }) });
  if (kind.reload.ways) {
    const { out: OUT, into: INTO, close: CLOSE } = kind.reload.ways;
    const { cases = 'Reload, the empty one', loader = 'Reload, the full one', shut = 'Reload, the slide' } = kind.reload.names ?? {};
    for (const id in OUT) add(cases, 'out-' + id, OUT[id].name, { ...id === 'keep' ? some : empty, ...does('reload', { out: id }) });
    for (const id in INTO) add(loader, 'into-' + id, INTO[id].name, { ...empty, ...does('reload', { into: id }) });
    for (const id in CLOSE) add(shut, 'close-' + id, CLOSE[id].name, { ...empty, ...does('reload', { close: id }) });
  } else {
    add('Reload', 'reload', 'Empty', { ...empty, ...does('reload') });
    add('Reload', 'reload-some', 'Rounds left', { ...some, ...does('reload') });
  }
  if (kind.cocks) add('Shooting', 'cocked', 'Hammer cocked by the thumb', { time: 1.5, start: shooter => shooter.perform('cocks'), keys: t => ({ fire: t > 0.7 && t < 0.85 }) });
  add('Unload', 'unload', 'Unload', { ...some, ...does('unload') });
  for (const [id, { name }] of Object.entries(kind.inspect?.ways ?? {})) add('Look it over', 'look-' + id, name, does('inspect', id));
  for (const { id, name } of kind.idle ?? []) add('Standing still', 'idle-' + id, name, { time: 3.2, ...does('idle', id) });
  add('On the way', 'walk', 'Walk', { time: 2.6, keys: () => ({ walk: true }) });
  add('On the way', 'run', 'Run', { time: 3, keys: t => ({ walk: t < 2.3, run: t < 2.3 }) });
  add('On the way', 'slide', 'Slide', { time: 3, keys: t => ({ walk: t < 1.1, run: t < 1.1, duck: t > 1 && t < 1.05 }) });
  add('On the way', 'dodge', 'Dodge', { time: 1.6, keys: t => ({ dodge: t > 0.2 && t < 0.25 && { x: 1, y: 0 }, fire: press(0.32)(t) }) });
  add('On the way', 'lie', 'Lie down, crawl and get up', { time: 4.4, keys: t => ({ lie: t > 0.2 && t < 0.25 || t > 3.3 && t < 3.35, walk: t > 1.2 && t < 3 }) });
  add('On the way', 'jump', 'Jump', { time: 1.4, keys: t => ({ jump: t > 0.2 && t < 0.25 }) });
  add('On the way', 'vault', 'Over a wall', { time: 2, wall: [2.6, 0.3, 0.95], keys: t => ({ walk: true, run: true, jump: t > 0.35 && t < 0.4 }) });
  return list;
}

const pause = () => new Promise(done => setTimeout(done));

export function movesOf(id) {
  const kind = arsenal.find(w => w.id === id), list = listOf(kind);
  let ready = null, last = Promise.resolve(), take = null;
  // Somebody with this weapon alone in an empty place, made when the first move is wanted
  async function prepare() {
    const quiet = () => {}, sfx = { play(name, values, options) { take?.sound(name, values, options); }, loop: () => ({ set: quiet, stop: quiet }), fade: quiet, prepare: quiet, volume: quiet, ears: quiet, calm: quiet, stop: quiet };
    const actor = createDouble({ scene: new Scene(), person: { walls: [] }, picture: null, loop: { speed: 1 } }, WHERE), shooter = createShooter({ weapons: [kind], sfx });
    await shooter.arm(actor, () => {});
    return { actor, shooter };
  }
  async function perform({ set, shot, start, keys = () => ({}), time, wall }, { grip = null } = {}) {
    const { actor, shooter } = await (ready ??= prepare().catch(e => { ready = null; throw e; })), { person, input } = actor, { gun } = shooter;
    let before = {};
    const step = (dt, held = {}) => {
      for (const what of ['fire', 'aim']) input.press(what, !!held[what]);
      if (held.jump && !before.jump) person.jump();
      if (held.dodge && !before.dodge) person.dodge(held.dodge);
      if (held.lie && !before.lie) person.lie();
      if (held.duck && !before.duck) person.duck();
      before = held;
      person.update(dt, held.walk ? AHEAD : undefined, !!held.aim, !!held.run);
      shooter.update(dt, actor);
      shooter.after(dt, actor);
    };
    // Everything as at the start, whatever was done before
    input.clear(); person.stand(); person.crouching = false; person.pitch = 0; person.position.set(0, 0, 0); person.walls.length = 0;
    shooter.renew();
    gun.attach('grip', grip, grip && new Group());   // only the hold of the hand, the thing itself is in the view already
    gun.weapon.set({ rounds: kind.full, ...FULL, auto: false, ...set });
    if (shot) for (let t = 0; t < 0.3; t += TAKE_STEP) step(TAKE_STEP, { fire: t < 0.1 });
    for (let t = 0; t < SETTLE; t += 0.01) step(0.01);
    shooter.idles[0].stop();
    const dropped = shooter.dropped.length;
    if (wall) { const [near, deep, high] = wall, { x, z } = person.position; person.solid({ min: [x - 1, 0, z - near - deep], max: [x + 1, high, z - near] }); }
    take = createTake(gun, { loose: () => shooter.dropped.slice(dropped) });
    try {
      start?.(shooter, actor);
      take.add();
      let since = performance.now(), free = 0;
      for (let t = 0; t < (time ?? MOST) && free < REST; t += TAKE_STEP) {
        step(TAKE_STEP, keys(t));
        take.add();
        if (!time) free = shooter.busy ? 0 : free + TAKE_STEP;
        if (performance.now() - since > BATCH) { await pause(); since = performance.now(); }
      }
      return take.done();
    } finally { take = null; }
  }
  return {
    list: list.map(({ id, name, group }) => ({ id, name, group })),
    // One after another, they share the hands
    // on = { slot: option } on the weapon there
    play(wanted, on) { const move = list.find(m => m.id === wanted); return last = last.catch(() => {}).then(() => perform(move, on)); }
  };
}
