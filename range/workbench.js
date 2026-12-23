// A weapon is taken apart and put together over the table: the right hand holds it in front of the eyes, the mouse is the left one, units lie on the mat.
//   const bench = createWorkbench(stage, gun, { onLand(unit, force) {}, onGrip(force) {} }); bench.toggle(); bench.update(dt, { hold, pull, help });   before gun.update()
// The rules and the time are in stripping.js. A weapon needs `strip` and `takedown` in its mechanics, the grips `strip-ready`, `strip-lock` and `strip-<unit>`, and `stripping` in weapons.js:
//   { unit: { grip: [x, y, z] the place the hand takes, in metres of the weapon, lies: [x, z] on the mat, turn: [x, y, z] how it lies there, high: its middle over the mat, way: [x, y, z] metres it leaves its place by, first: how much of z comes before the rest,
//   over: the grip of the part 'hand' for a unit that lies upside down and turns over in the fingers } }, lock: [x, y, z] }
import * as THREE from 'three';
import { glide } from 'engine';
import { better, createStripping } from './stripping.js';

const { min, max, exp, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const TOP = 0.9825, STAND = [0, -0.31];                          // the mat on the table, where the player stands
const FOCUS = { eye: [0.03, 1.44, -0.48], yaw: 0, pitch: -0.8, fov: 40 };
const HELD = { at: V(0.09, 1.1, -0.79), turn: Q(0, PI / 2 - 0.12, 0).multiply(Q(0, 0, -0.45)) };   // the muzzle to the left, the top a little to the eyes
const AREA = { x: [-0.27, 0.27], z: [-1.12, -0.7] }, MOUSE = 0.00062, REACH = 0.075, SEAT = 0.045, AWAY = 0.075;
const WRISTS = { right: [32, 26], left: [40, 30] };
const PACE = 260;                                                // pixels a second of the hands that go on alone
// Which way of the mouse takes a thing out of its place: [to the right, down]
const WAYS = { turn: [0, 1], path: [0, -1], rails: [-1, 0], rack: [1, 0] };
const recall = id => { try { return JSON.parse(localStorage.getItem('strip-' + id)); } catch { return null; } }, remember = (id, r) => { try { localStorage.setItem('strip-' + id, JSON.stringify(r)); } catch {} };

export function createWorkbench(stage, gun, { id, places, onLand = () => {}, onGrip = () => {}, onTidy = () => {} }) {
  const { person } = stage, { weapon, hands, nodes, root } = gun, { spec } = weapon, work = createStripping(weapon), usual = {}, { latch } = work;
  const NAMES = { lock: latch ? 'slide lock' : 'barrel lock', barrel: 'barrel', slide: 'slide', recoil: latch ? 'spring' : 'springs' };
  // The hand while it holds nothing, and a group for each unit that has left the weapon. A group has the coordinates of the weapon
  const free = new THREE.Group();
  stage.reach(free);
  const rests = new Map(), units = Object.fromEntries(spec.strip.map(name => {
    const g = new THREE.Group();
    stage.reach(g);
    for (const n of spec.units[name]) rests.set(n, { position: nodes[n].position.clone(), quaternion: nodes[n].quaternion.clone(), scale: nodes[n].scale.clone(), parent: nodes[n].parent });
    return [name, { name, g, place: places[name], at: V(), turn: Q(0, 0, 0), ways: [glide(0.12), glide(0.12), glide(0.12)], on: null, fall: null }];
  }));
  const cursor = { x: 0, z: -0.9 }, moved = { x: 0, y: 0 }, was = {}, hand = [glide(0.1), glide(0.1), glide(0.1)];
  let phase = 'away', time = 0, steps = [], target = null, wait = 0, note = '', noted = 0, pulling = 0, best = recall(id), last = null, run = 0, rest = false;
  const focus = { ...FOCUS, look(dx, dy) { moved.x += dx; moved.y += dy; } };
  const after = (...list) => { time = 0; steps = list; };
  const a = V(), b = V(), q = new THREE.Quaternion(), m = new THREE.Matrix4();

  // The hand moves on a slope from the mat behind up to the weapon in front
  const slope = (x, z, out = V()) => out.set(x, TOP + 0.05 + (HELD.at.y + 0.02 - TOP - 0.05) * soft((z + 1.0) / 0.2), z);
  const seen = p => { b.copy(p).project(person.camera); return [b.x * person.camera.aspect, b.y]; };
  const apart = (p, r) => { const [x, y] = seen(p), [u, v] = seen(r); return Math.hypot(x - u, y - v) * 0.19; };   // about metres
  const now = V(), here = () => slope(cursor.x, cursor.z, now);
  const gunPoint = (list, out = V()) => out.set(...list).applyMatrix4(root.matrixWorld);
  // Where a unit is on the last piece of its way: straight out of its place in `from`, first along z
  function onWay({ place }, k, from, out = a) {
    const [x, y, z] = place.way, first = place.first ?? 0;
    return out.set(x * soft((k - first) / (1 - first)), y * soft((k - first) / (1 - first)), z * soft(k / max(first, 0.3))).applyMatrix4(from);
  }
  const home = u => u.name !== 'slide' && u.name !== weapon.spec.takedown.frees ? units.slide.g : root;   // units after the slide lie in it
  const lying = u => ({ at: V(u.place.lies[0], TOP + u.place.high, u.place.lies[1]), turn: Q(...u.place.turn) });
  // Where the hand would take a thing now, null = it cannot be seen
  function pointOf(what) {
    if (what === 'lock') return work.lockable ? gunPoint(places.lock) : null;
    const u = units[what], w = work.where(what);
    if (!w) return null;
    if (w === 'gun') { const p = V(...u.place.grip); if (what === 'slide') p.z += weapon.state.slide.x * 0.001; return p.applyMatrix4(root.matrixWorld); }
    return V(...u.place.grip).applyMatrix4((w === 'slide' ? units.slide : u).g.matrixWorld);
  }
  function nearest() {
    // What comes next wins over a thing right beside it, as the spring that lies on the barrel
    let found = null, d = REACH;
    for (const what of ['lock', ...spec.strip]) { const p = pointOf(what), l = p ? apart(p, here()) - (what === work.next ? 0.025 : 0) : Infinity; if (l < d) { d = l; found = what; } }
    return found;
  }
  // Parts go to the group of the unit that carries them, or back to the weapon
  function sort() {
    for (const [name, u] of Object.entries(units)) {
      const { off } = weapon.state, on = off[name] ? u.g : off.slide && home(u) !== root ? units.slide.g : root;
      if (on === u.on) continue;
      for (const n of spec.units[name]) {
        const o = nodes[n], r = rests.get(n);
        (on === root ? r.parent : on).add(o);
        o.position.copy(r.position); o.quaternion.copy(r.quaternion); o.scale.copy(r.scale);
      }
      if (on === u.g) {   // it starts where it was
        const from = home(u) === root ? root : units.slide.g;
        from.updateWorldMatrix(true, false);
        from.matrixWorld.decompose(u.at, u.turn, a);
        if (name === 'slide') u.at.copy(a.set(0, 0, weapon.state.slide.x * 0.001 * (spec.size ?? 1)).applyMatrix4(root.matrixWorld));
        u.ways.forEach((g, i) => g.set(u.at.getComponent(i))); u.fall = null;
        set(u);
      }
      u.on = on;
    }
  }
  const set = u => { u.g.position.copy(u.at); u.g.quaternion.copy(u.turn); u.g.updateMatrixWorld(true); };
  function lay(u) { u.fall = { from: u.at.clone(), turn: u.turn.clone(), k: 0, long: 0.22 + u.at.distanceTo(lying(u).at) * 0.9 }; }

  const gripFor = name => units[name]?.place.over ?? 'strip-' + name, holds = u => hands.gripOf('left') === gripFor(u.name);

  function letGo() {
    const what = work.id, said = work.release();
    if (!what) return;
    wait = 0;
    if (said === 'mat') lay(units[what]);
    if (said !== 'mat') hands.hold('left', 'strip-ready', { time: 0.24, free: true });
    follow(what === 'lock' ? gunPoint(places.lock) : null);
  }
  // The cursor stays where the hand is now
  function follow(p) {
    if (!p) return;
    p = p.clone();
    // On the slope at the same place of the picture
    let least = Infinity;
    for (let x = AREA.x[0]; x <= AREA.x[1]; x += 0.01) for (let z = AREA.z[0]; z <= AREA.z[1]; z += 0.01) { const d = apart(p, slope(x, z, now)); if (d < least) { least = d; cursor.x = x; cursor.z = z; } }
  }
  const say = text => { note = text; noted = 2.2; };
  const REASONS = { lock: `Open the ${NAMES.lock} first`, barrel: 'The barrel comes first', slide: 'The slide comes first', recoil: latch ? 'The spring comes first' : 'The springs come first', striker: 'Pull the trigger first' };
  weapon.on(e => { if (phase === 'on' && e.name === 'refused') say(REASONS[e.why] ?? 'It does not go now'); });

  function enter() {
    onTidy(false);
    person.focus = focus; person.lay = { ...HELD, k: 0 };
    gun.instead.hand = free;
    for (const side in WRISTS) { usual[side] ??= [...hands.arms[side].wrist]; hands.arms[side].wrist = [...WRISTS[side]]; }
    Object.assign(cursor, { x: -0.13, z: -0.86 }); here();
    hand.forEach((g, i) => g.set(now.getComponent(i))); free.position.copy(now);
    phase = 'coming'; last = null; note = '';
    after([0.1, () => hands.hold('left', 'strip-ready', { time: 0.6 })], [0.8, () => { phase = 'on'; }]);
  }
  function leave() {
    if (!work.whole) { say('Put it together first, Space helps'); return; }
    letGo(); work.stop(); phase = 'going';
    after([0.02, () => { person.focus = null; hands.hold('left', 'support', { time: 0.6, free: true }); }], [0.7, () => { person.lay = null; phase = 'away'; onTidy(true); delete gun.instead.hand; for (const side in usual) hands.arms[side].wrist = usual[side]; }]);
  }

  const bench = {
    work, units, cursor, pointOf, get target() { return target; },
    get on() { return phase !== 'away'; }, get phase() { return phase; },
    get near() { const p = person.position; return Math.abs(p.x) < 1 && p.z < 0.45; },
    get trigger() { return pulling > 0; },                       // the finger pulls it, only when nothing is off
    get text() {
      if (phase === 'away') return '';
      const time = work.running ? work.time.toFixed(1) + ' s.  ' : '';
      if (noted > 0) return time + note;
      if (last) return `Apart ${last.apart.toFixed(1)} s, together ${last.together.toFixed(1)} s, mistakes: ${last.mistakes}` + (last.helped ? ', with help' : last === best ? ', your best' : '') + (best && best !== last ? `. Best ${best.total.toFixed(1)} s` : '');
      const { next, mode, together } = work, name = NAMES[next];
      const now = {
        turn: together ? 'Up to lock the barrel' : latch ? 'Down to pull the lock' : 'Down to turn the lock',
        path: together ? 'Down to push it in' : 'Up to pull it out',
        rails: together ? 'Right to slide it on' : 'Left to slide it off',
        rack: 'Right to pull the slide, then let go', carry: together ? next === 'recoil' ? 'Bring it to the slide' : 'Bring it to the weapon' : 'Let go to lay it down'
      }[mode];
      return time + (now ?? (next === 'trigger' ? 'Right button to pull the trigger' : next === 'rack' ? 'Hold left on the slide and pull it to the right' : target === next ? `Hold left to take the ${name}` : `Go to the ${name}`)) + (mode ? '' : ', Space helps');
    },
    toggle() { if (phase === 'away') { if (bench.near) enter(); } else if (phase === 'on') leave(); },
    // hold = the left hand holds, pull = the finger of the right one on the trigger, help = the hands go on alone
    update(dt, { hold = false, pull = false, help = false } = {}) {
      time += dt; noted -= dt; pulling -= dt;
      while (steps.length && time >= steps[0][0]) steps.shift()[1]();
      if (person.lay) person.lay.k = max(0, min(1, person.lay.k + (person.focus ? dt / 0.65 : -dt / 0.6)));
      if (person.focus === focus) { const k = 1 - exp(-dt * 6); person.position.x += (STAND[0] - person.position.x) * k; person.position.z += (STAND[1] - person.position.z) * k; }
      if (phase !== 'away') {
        root.updateWorldMatrix(true, false);
        if (phase === 'on') act(dt, hold, pull, help);
        work.update(dt);
        sort();
        show(dt);
        if (work.result && last !== work.result && !work.running) { last = work.result; rest = true; const top = better(best, last); if (top !== best && !last.helped) { best = top; remember(id, best); } }
      }
      moved.x = moved.y = 0; was.hold = hold; was.pull = pull;
    }
  };

  function act(dt, hold, pull, help) {
    let { x, y } = moved, start = hold && !was.hold, finger = pull && !was.pull;
    if (!help) rest = false;
    if (help && !rest) {
      [x, y, hold, start, finger] = alone(dt); work.help();
    }
    if (finger && work.whole && !work.id && pulling <= 0) pulling = 0.35;
    wait -= dt;
    if (!work.id) {
      cursor.x = max(AREA.x[0], min(AREA.x[1], cursor.x + x * MOUSE)); cursor.z = max(AREA.z[0], min(AREA.z[1], cursor.z + y * MOUSE));
      target = nearest();
      if (start && target && wait <= 0) {
        if (last && work.whole) last = null;
        const from = target;
        if (work.grab(from)) {
          hands.hold('left', work.mode === 'carry' ? gripFor(from) : 'strip-' + from, { time: 0.2, free: true });
          onGrip(0.35); wait = 0.2; run = 0;
          if (units[from]) { units[from].fall = null; if (work.mode === 'carry') follow(pointOf(from)); }
        } else wait = 0.25;
      }
      return;
    }
    if (!hold) { letGo(); return; }
    if (wait > 0) return;   // the fingers close first
    if (work.mode === 'carry') {
      cursor.x = max(AREA.x[0], min(AREA.x[1], cursor.x + x * MOUSE)); cursor.z = max(AREA.z[0], min(AREA.z[1], cursor.z + y * MOUSE));
      const u = units[work.id], from = home(u), k = apart(entry(u, from), here());
      if (k < SEAT || k > AWAY) { if (work.near(k < SEAT) && u.place.over && holds(u)) hands.hold('left', 'strip-' + work.id, { time: 0.24 }); }
      return;
    }
    const { mode, id: what } = work, way = WAYS[mode], said = work.move(x * way[0] + y * way[1]);
    if (said === 'done') { hands.hold('left', 'strip-ready', { time: 0.26, free: true }); follow(what === 'lock' ? gunPoint(places.lock) : pointOf(what)); wait = 0.12; onGrip(0.2); }
    else if (said === 'free') { sort(); if (units[what].place.over) hands.hold('left', gripFor(what), { time: 0.24 }); follow(V(...units[what].place.grip).applyMatrix4(units[what].g.matrixWorld)); }
  }
  // The place of the hand where a carried unit goes on its last way
  const entry = (u, from) => { from.updateWorldMatrix(true, false); const p = u.name === 'slide' ? a.set(0, 0, -spec.takedown.rail * 0.001 * (spec.size ?? 1)) : a.set(...u.place.way); return p.add(b.set(...u.place.grip)).applyMatrix4(from.matrixWorld).clone(); };

  // The same moves as the mouse does, by what comes next
  function alone(dt) {
    const to = p => {
      const want = p && apart(p, here()) > 0.007 ? p : null;
      if (!want) return [0, 0, true];
      const [x, y] = seen(want), [u, v] = seen(here()), d = Math.hypot(x - u, y - v), speed = min(1, d * 6) * dt * 1150 / d;
      return [(x - u) * speed, -(y - v) * speed, false];
    };
    const { next, mode, id: what, together } = work;
    if (!what) {
      if (next === 'trigger') return [0, 0, false, false, pulling <= -0.2];
      if (!next || wait > 0) return [0, 0, false, false, false];
      const [x, y, there] = to(pointOf(next === 'rack' ? 'slide' : next));
      return [x, y, there, there, false];
    }
    if (mode === 'carry') {
      const u = units[what];
      if (!together || !weapon.state.off[what]) return [0, 0, false, false, false];
      const [x, y] = to(entry(u, home(u)));
      return [x, y, true, false, false];
    }
    if (mode === 'rack' && work.k >= 1) return [0, 0, (run += dt) < 0.12, false, false];
    const way = WAYS[mode], px = PACE * dt * (mode === 'rack' ? 2 : 1) * (mode === 'rack' || !(together || mode === 'turn' && weapon.state.takedown.open) ? 1 : -1);
    return [way[0] * px, way[1] * px, true, false, false];
  }

  function show(dt) {
    // The free hand
    here();
    hand.forEach((g, i) => { g.time = 0.1; free.position.setComponent(i, g.step(now.getComponent(i), dt)); });
    free.quaternion.copy(HELD.turn);
    for (const u of [units.slide, ...Object.values(units).filter(x => x !== units.slide)]) {
      if (u.on !== u.g) continue;
      const { mode, k } = work, rest = lying(u);
      if (work.id === u.name && mode === 'path') {
        const from = home(u);
        from.updateWorldMatrix(true, false);
        from.matrixWorld.decompose(a, q, b);
        onWay(u, k, from.matrixWorld, a);
        u.ways.forEach((g, i) => { g.time = 0.07; u.at.setComponent(i, g.step(a.getComponent(i), dt)); });
        u.turn.slerp(q, 1 - exp(-dt * 22));
      } else if (work.id === u.name) {
        const from = home(u), near = 1 - soft((apart(entry(u, from), here()) - 0.05) / 0.12);
        from.getWorldQuaternion(q);
        q.copy(rest.turn.clone().slerp(q, near));
        u.turn.slerp(q, 1 - exp(-dt * 11));
        a.set(...u.place.grip).applyQuaternion(u.turn).negate().add(here());
        u.ways.forEach((g, i) => { g.time = wait > 0 ? 0.3 : 0.1; u.at.setComponent(i, g.step(a.getComponent(i), dt)); });
      } else if (u.fall) {
        const f = u.fall;
        f.k = min(1, f.k + dt / f.long);
        const k = soft(f.k);
        u.at.lerpVectors(f.from, rest.at, k); u.at.y += Math.sin(PI * k) * 0.012; u.turn.slerpQuaternions(f.turn, rest.turn, k);
        if (f.k === 1) { u.fall = null; onLand(u.name, 0.45); holds(u) && !work.id && (follow(V(...u.place.grip).applyMatrix4(m.compose(u.at, u.turn, b.set(1, 1, 1)))), hands.hold('left', 'strip-ready', { time: 0.24, free: true })); }
        u.ways.forEach((g, i) => g.set(u.at.getComponent(i)));
      }
      set(u);
      // The unit turns over in the fingers, the hand only leans a little with it
      if (u.place.over && (work.id === u.name || u.fall) && holds(u)) {
        free.position.copy(a.set(...u.place.grip).applyMatrix4(u.g.matrixWorld)); hand.forEach((g, i) => g.set(free.position.getComponent(i)));
        const level = min(1, max(0, 1 - (free.position.y - TOP - 0.03) / 0.08));
        free.quaternion.slerpQuaternions(HELD.turn, q.setFromEuler(new THREE.Euler(0, u.place.turn[1], 0)), level);
      }
    }
  }
  return bench;
}
