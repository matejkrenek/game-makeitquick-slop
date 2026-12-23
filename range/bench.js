// Work at the table: the player bends over it, lays the weapon down and fills a magazine round by round. The mouse is the right hand.
//   const bench = await createBench(stage, gun, { onGrip(force) {} }); bench.toggle(); bench.update(dt, { hold, push, help });   before gun.update()
import * as THREE from 'three';
import { applyPose, loadModel, magazinePose } from 'engine';
import { glock19 } from '../weapons/glock-19/parts.js';
import { mechanics } from '../weapons/glock-19/mechanics.js';
import { createFilling, DEEP } from './filling.js';

const { min, max, exp, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const TOP = 0.9825;                                            // the mat on the table
const WIDE = { yaw: 0, pitch: -0.81, fov: 36 }, CLOSE = { yaw: 0.1, pitch: -0.75, fov: 26 }, FOCUS = { eye: [0.05, 1.43, -0.5], ...WIDE }, STAND = [0, -0.31];
const GUN = { at: V(-0.2, TOP + 0.016, -1.0), turn: Q(0, 0.12, PI / 2) };                   // on its left side
const LIES = { at: V(0.03, TOP + 0.0145, -0.9), turn: Q(0, 0.1, -PI / 2) }, HELD = { at: V(-0.015, 1.125, -0.86), turn: Q(0.16, 0.42, 0) }, BELT = { at: V(-0.34, 0.98, -0.5), turn: Q(-0.4, 0.5, 0.3) };
const TRAY = { x: 0.17, z: -0.93, wide: 5, long: 10, gap: 0.0126, high: 0.017 };
const LENGTH = 0.02975, PINCH = 0.009, OVER = Q(-0.3, 0.35, 0), MOUSE = 0.0006, REACH = 0.045, NEAR = 0.045, HOVER = TOP + 0.062;
const TILT = 2 * Math.asin(0.17793), FIRST = V(0, -0.00558, 0.013815), RISE = 0.0055, AHEAD = 0.017;   // the top round in the magazine, and where a new one is put: above it and in front of the lips
const AREA = { x: [-0.26, 0.29], z: [-1.1, -0.74] };

export async function createBench(stage, gun, { onGrip = () => {} } = {}) {
  const { person } = stage, { weapon, hands, bodies } = gun, [model, round] = await Promise.all([loadModel(glock19.model), loadModel(glock19.round)]);
  const live = () => { const c = round.root.clone(true); c.traverse(o => { if (o.name === 'case_fired') o.visible = false; }); return c; };

  // The magazine that is filled. It has the coordinates of the part of the weapon, so the same grips hold it
  const magazine = model.part('magazine'), parts = {};
  magazine.removeFromParent(); magazine.position.set(0, 0, 0); magazine.quaternion.identity();
  magazine.traverse(o => { if (o.name) parts[o.name] = o; });
  for (const [name, node] of Object.entries(parts)) if (/^mag_round_/.test(name)) node.add(live());
  // The round in the fingers. `inner` turns in them from the way it lay
  const held = new THREE.Group(), inner = new THREE.Group();
  inner.add(live()); held.add(inner); inner.visible = false;
  stage.reach(magazine); stage.reach(held);

  // Rounds in a tray, noses down
  const tray = new THREE.Mesh(new THREE.BoxGeometry(TRAY.wide * TRAY.gap + 0.006, TRAY.high, TRAY.long * TRAY.gap + 0.006), new THREE.MeshStandardMaterial({ color: '#23262a', roughness: 0.75 }));
  tray.position.set(TRAY.x, TOP + TRAY.high / 2, TRAY.z);
  tray.castShadow = tray.receiveShadow = true;
  stage.scene.add(tray);
  gun.solid(tray, 'metal');
  const many = TRAY.wide * TRAY.long, there = Array(many).fill(true), DOWN = Q(-PI / 2, 0, 0), m4 = new THREE.Matrix4(), ONE = V(1, 1, 1), NONE = V();
  const placeOf = i => V(TRAY.x + (i % TRAY.wide - (TRAY.wide - 1) / 2) * TRAY.gap, TOP + 0.002 + LENGTH, TRAY.z + (Math.floor(i / TRAY.wide) - (TRAY.long - 1) / 2) * TRAY.gap);
  const drawn = ['case', 'primer', 'bullet'].map(name => {
    const src = round.part(name), mesh = src.isMesh ? src : src.getObjectByProperty('isMesh', true), m = new THREE.InstancedMesh(mesh.geometry, mesh.material, many);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    stage.scene.add(m);
    return m;
  });
  function show(i) { m4.compose(placeOf(i), DOWN, there[i] ? ONE : NONE); for (const m of drawn) { m.setMatrixAt(i, m4); m.instanceMatrix.needsUpdate = true; } }
  for (let i = 0; i < many; i++) show(i);

  const filling = createFilling(), cursor = { x: 0.12, z: -0.84 }, moved = { x: 0, y: 0 };
  let mag = weapon.magazine(0), next = null, phase = 'away', time = 0, steps = [], one = null, target = null, barred = false, helping = false, close = 0, was = {}, slide = null, goal = { at: V(), turn: Q(0, 0, 0) };
  FOCUS.look = (dx, dy) => { moved.x += dx; moved.y += dy; };
  const put = (node, { at, turn }) => { node.position.copy(at); node.quaternion.copy(turn); };
  put(magazine, LIES);
  // Moves the magazine in the left hand from where it is
  const carry = (to, long) => { slide = { from: { at: magazine.position.clone(), turn: magazine.quaternion.clone() }, to, long, k: 0 }; };
  const after = (...list) => { time = 0; steps = list; };

  // Where a round is while it goes into the magazine
  const along = V(), turn = new THREE.Quaternion(), tilted = Q(TILT, 0, 0);
  function inMagazine(press, tuck, out = { at: V(), turn: new THREE.Quaternion() }) {
    along.set(0, 0, -AHEAD * (1 - tuck)).applyQuaternion(tilted);
    out.at.copy(FIRST).add(along); out.at.y += RISE * (1 - press);
    out.at.applyQuaternion(magazine.quaternion).add(magazine.position);
    out.turn.copy(magazine.quaternion).multiply(tilted);
    return out;
  }
  // The nearest round in reach of the hand: in the tray or lying on the table
  function nearest(reach = REACH) {
    let best = null, d = reach;
    const look = (x, z, what) => { const l = Math.hypot(x - cursor.x, z - cursor.z); if (l < d) { d = l; best = what; } };
    for (let i = 0; i < many; i++) if (there[i]) { const p = placeOf(i); look(p.x, p.z, { i, at: p, lies: DOWN, turn: OVER, pinch: 0.006 }); }
    for (const b of bodies.list) {
      if (b.kind !== 'live' || !b.asleep || b.position.y < TOP - 0.01 || b.position.y > TOP + 0.05) continue;
      // The hand comes along the round, from whichever end it can
      const back = V(0, 0, 1).applyQuaternion(b.quaternion);
      let yaw = Math.atan2(back.x, back.z);
      if (Math.abs(yaw) > PI / 2) yaw -= Math.sign(yaw) * PI;
      yaw = max(-0.3, min(0.9, yaw));   // further the wrist does not go, the round turns in the fingers
      look(b.position.x, b.position.z, { body: b, at: b.position.clone().addScaledVector(back, 0.0096), lies: b.quaternion, turn: Q(-0.1, yaw, 0), pinch: PINCH });
    }
    return best;
  }
  function fly(velocity, from = held) {
    const back = V(0, 0, 1).applyQuaternion(from.getWorldQuaternion(turn));
    bodies.add({ position: from.getWorldPosition(V()).addScaledVector(back, -0.0096), quaternion: turn, velocity, spin: V((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), radius: 0.0049, length: 0.0191, mass: 0.012, bounce: 0.6, kind: 'live' });
  }
  function drop(slip = 0) {
    fly(slip ? V(0.12 + Math.random() * 0.2, 0.5 + slip * 1.1, 0.1 + Math.random() * 0.2) : V(0, 0, 0));
    inner.visible = false; one = null; phase = 'free';
    hands.hold('right', 'round', { time: 0.18 });
  }
  const letGo = () => { if (phase === 'offer') { const { slip } = filling.release(); drop(slip); } else if (phase === 'carry') drop(); };

  function enter() {
    if (there.filter(Boolean).length < 15) there.fill(true).forEach((_, i) => show(i));
    person.focus = FOCUS; person.lay = { ...GUN, k: 0 };
    gun.instead.magazine = magazine; gun.instead.round_chamber = held;
    magazine.visible = true; put(magazine, LIES);
    Object.assign(cursor, { x: 0.12, z: -0.84 }); put(held, { at: V(cursor.x, HOVER, cursor.z), turn: OVER });
    phase = 'coming';
    after([0.2, () => hands.hold('left', 'magazine', { time: 0.5 })], [0.72, () => { hands.hold('right', 'round', { time: 0.34 }); carry(HELD, 0.42); onGrip(0.4); }], [1.1, () => { phase = 'free'; }]);
  }
  function leave() {
    letGo();
    phase = 'going';
    const full = mag.count > 0;
    carry(full ? BELT : LIES, 0.36);
    hands.hold('right', 'pistol', { time: 0.36 });
    after([0.38, () => {
      if (full) { next = mag; mag = weapon.magazine(0); magazine.visible = false; }
      person.focus = null; hands.hold('left', 'support', { time: 0.5, free: true });
    }], [0.98, () => { person.lay = null; phase = 'away'; magazine.visible = true; put(magazine, LIES); gun.instead = {}; }]);
  }

  const bench = {
    get on() { return phase !== 'away'; },
    get phase() { return phase; },
    get count() { return mag.count; },
    get full() { return mag.full; },
    get near() { const p = person.position; return Math.abs(p.x) < 1 && p.z < 0.45; },
    filling, cursor, magazine, held, inMagazine,
    // The filled magazine for the next reload, null = there is none
    take() { const m = next; next = null; return m; },
    toggle() { if (phase === 'away' && bench.near) enter(); else if (/free|carry|offer/.test(phase)) leave(); },
    // hold = the right hand holds, push = the thumb pushes the top round out, help = the hands go on alone
    update(dt, { hold = false, push = false, help = false } = {}) {
      time += dt;
      while (steps.length && time >= steps[0][0]) steps.shift()[1]();
      if (slide) {
        slide.k = min(1, slide.k + dt / slide.long);
        const k = soft(slide.k);
        magazine.position.lerpVectors(slide.from.at, slide.to.at, k); magazine.quaternion.slerpQuaternions(slide.from.turn, slide.to.turn, k);
        if (slide.k === 1) slide = null;
      }
      if (person.lay) person.lay.k = max(0, min(1, person.lay.k + (person.focus ? dt / 0.6 : -dt / 0.55)));
      if (person.focus) { const k = 1 - exp(-dt * 6); person.position.x += (STAND[0] - person.position.x) * k; person.position.z += (STAND[1] - person.position.z) * k; }
      // The eyes come closer while a round goes in
      close += ((phase === 'offer' ? 1 : 0) - close) * (1 - exp(-dt * (phase === 'offer' ? 5 : 2.2)));
      for (const k in WIDE) FOCUS[k] = WIDE[k] + (CLOSE[k] - WIDE[k]) * close;
      const working = /free|reach|carry|offer/.test(phase);
      if (working) work(dt, hold, push, help);
      moved.x = moved.y = 0;
      was = { hold, push };
      mag.state.rise = max(0, mag.state.rise - dt / mechanics.magazine.rise);
      const pose = magazinePose(mechanics, mag.state);
      applyPose(parts, pose);
    }
  };

  function work(dt, hold, push, help) {
    let { x, y } = moved, start = hold && !was.hold;
    // Help does the same moves as the mouse. It finishes the round it has begun
    helping = (help && phase !== 'offer' && !hold) || (helping && phase !== 'free') || (helping && help);
    if (helping && mag.full && phase === 'free') helping = false;
    if (helping) {
      x = y = 0; hold = true;
      const to = phase === 'free' ? nearest(9)?.at : inMagazine(0, 0, goal).at;
      if (to && /free|carry/.test(phase)) {
        const ax = to.x - cursor.x, az = to.z - cursor.z, d = Math.hypot(ax, az), k = min(1, dt * max(0.25, d * 7) / max(d, 1e-6));
        x = ax * k / MOUSE; y = az * k / MOUSE;
        start = phase === 'free' && d < 0.004;
      } else if (phase === 'offer' && hands.still('right')) { if (filling.press < DEEP + 0.1) y = dt * 900; else x = dt * 420; }
    }
    if (phase === 'free' || phase === 'carry') {
      cursor.x = max(AREA.x[0], min(AREA.x[1], cursor.x + x * MOUSE)); cursor.z = max(AREA.z[0], min(AREA.z[1], cursor.z + y * MOUSE));
    }
    const top = inMagazine(0, 0), far = Math.hypot(cursor.x - top.at.x, cursor.z - top.at.z), up = soft((0.14 - far) / 0.1);
    goal.at.set(cursor.x, HOVER + (top.at.y + 0.02 - HOVER) * up, cursor.z);
    let quick = 22;
    if (phase === 'free') {
      target = nearest();
      goal.turn.copy(target ? target.turn : OVER).slerp(top.turn, up);
      if (target) goal.at.lerp(V(target.at.x, goal.at.y - 0.012, target.at.z), 0.6);
      if (start && target) phase = 'reach', time = 0;
      if (push && !was.push) { const r = mag.take(); if (r) fly(V(0.35 + Math.random() * 0.15, 0.55, 0.12), parts.mag_round_01); }
    } else if (phase === 'reach') {
      goal.at.copy(target.at).add(V(0, 0, -target.pinch).applyQuaternion(target.lies)).add(V(0, 0, PINCH).applyQuaternion(target.turn)); goal.turn.copy(target.turn); quick = 34;
      if (time > 0.15) {
        if (target.body) bodies.list.splice(bodies.list.indexOf(target.body), 1); else { there[target.i] = false; show(target.i); }
        one = { id: 0, kind: 'live' };
        inner.visible = true;
turn.copy(held.quaternion).invert();
        inner.quaternion.copy(turn).multiply(target.lies); inner.position.copy(target.at).sub(held.position).applyQuaternion(turn);   // from where it lies, then it turns in the fingers
        onGrip(0.2);
        phase = 'carry'; barred = false; time = 0;
      }
    } else if (phase === 'carry') {
      goal.turn.copy(top.turn);
      if (far > NEAR + 0.02) barred = false;
      if (!hold) drop();
      else if (far < NEAR && !barred) {
        if (filling.start(mag)) { phase = 'offer'; hands.hold('right', 'round-press', { time: 0.17 }); } else barred = true;
      }
    } else if (phase === 'offer') {
      const said = filling.move(x, y, dt);
      filling.update(dt);
      if (said === 'in') { inner.visible = false; one = null; phase = 'free'; cursor.x = top.at.x + 0.07; cursor.z = top.at.z + 0.02; hands.hold('right', 'round', { time: 0.2 }); }
      else if (said === 'away') { phase = 'carry'; barred = true; cursor.x = top.at.x + 0.05; cursor.z = top.at.z + 0.03; hands.hold('right', 'round', { time: 0.18 }); }
      else if (!hold) letGo();
      if (phase === 'offer') { inMagazine(filling.press, filling.tuck, goal); quick = 45; }
    }
    const k = 1 - exp(-dt * quick);
    held.position.lerp(goal.at, k); held.quaternion.slerp(goal.turn, 1 - exp(-dt * quick * 0.7));
    const s = 1 - exp(-dt * 12);
    inner.quaternion.slerp(turn.identity(), s); inner.position.lerp(NONE, s);
  }
  return bench;
}
