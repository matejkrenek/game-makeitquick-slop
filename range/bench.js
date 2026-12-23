// Work at the table: the player bends over it, lays the weapon down and fills a magazine round by round: the right hand holds it, its thumb pushes, the left one brings rounds by their noses. The mouse is the left hand.
//   const bench = await createBench(stage, gun, { onGrip(force) {} }); bench.toggle(); bench.update(dt, { hold, push, help });   before gun.update()
import * as THREE from 'three';
import { applyPose, loadModel, magazinePose } from 'engine';
import { glock19 } from '../weapons/glock-19/parts.js';
import { mechanics } from '../weapons/glock-19/mechanics.js';
import { createFilling, DEEP } from './filling.js';

const { min, max, exp, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const TOP = 0.9825;                                            // the mat on the table
const WIDE = { yaw: 0, pitch: -0.81, fov: 36 }, CLOSE = { yaw: -0.02, pitch: -0.79, fov: 26 }, FOCUS = { eye: [0.05, 1.43, -0.5], ...WIDE }, STAND = [0, -0.31];
const GUN = { at: V(0.16, TOP + 0.016, -1.04), turn: Q(0, 0.1, PI / 2) };                   // on its left side
// Axes of a thing in the world: right, up, back
const axes = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...x).normalize(), V(...y).normalize(), V(...z).normalize()));
// The magazine lies on its left side with its back to the right hand, which takes it palm down and turns over. In the hand its front points to the left and its left side to the eyes, a little turned, as it is comfortable to look at
const LIES = { at: V(0.06, TOP + 0.0145, -0.9), turn: Q(0, -0.85, 0).multiply(axes([0, 1, 0], [0, 0, 1], [1, 0, 0])) };
const SEEN = new THREE.Quaternion().setFromAxisAngle(V(0, 0.72, 0.69).normalize(), 0.5), HELD = { at: V(0.02, 1.12, -0.86), turn: SEEN.multiply(axes([0, -0.5, -0.866], [0, 0.866, -0.5], [1, 0, 0])) };
const BELT = { at: V(0.42, 0.98, -0.5), turn: HELD.turn };
const ROWS = { x: -0.14, z: -0.95, wide: 10, long: 3, gap: [0.0215, 0.046] };                 // loose rounds on the mat
const LENGTH = 0.02975, PINCH = 0.021, SIDE = 1.15, OVER = Q(-0.05, SIDE, 0), MOUSE = 0.0006, REACH = 0.045, NEAR = 0.045, HOVER = TOP + 0.05;
const TILT = 2 * Math.asin(0.17793), FIRST = V(0, -0.00558, 0.013815), RISE = 0.0055, AHEAD = 0.019;   // the top round in the magazine, and where a new one is put: above it and in front of the lips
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

  // Rounds that lie on the mat, nobody lays them quite straight
  const many = ROWS.wide * ROWS.long, there = Array(many).fill(true), m4 = new THREE.Matrix4(), ONE = V(1, 1, 1), NONE = V(), loose = (i, k) => Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1;
  const lying = there.map((_, i) => {
    const lies = Q(0, loose(i, 1) * 0.32, 0), middle = V(ROWS.x + (i % ROWS.wide - (ROWS.wide - 1) / 2) * ROWS.gap[0] + loose(i, 2) * 0.004, TOP + 0.005, ROWS.z + (Math.floor(i / ROWS.wide) - 1) * ROWS.gap[1] + loose(i, 3) * 0.006);
    return { i, lies, middle, at: middle.clone().add(V(0, 0, LENGTH / 2).applyQuaternion(lies)) };
  });
  const drawn = ['case', 'primer', 'bullet'].map(name => {
    const src = round.part(name), mesh = src.isMesh ? src : src.getObjectByProperty('isMesh', true), m = new THREE.InstancedMesh(mesh.geometry, mesh.material, many);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    stage.scene.add(m);
    return m;
  });
  function show(i) { m4.compose(lying[i].at, lying[i].lies, there[i] ? ONE : NONE); for (const m of drawn) { m.setMatrixAt(i, m4); m.instanceMatrix.needsUpdate = true; } }
  for (let i = 0; i < many; i++) show(i);

  const filling = createFilling(), cursor = { x: -0.1, z: -0.9 }, moved = { x: 0, y: 0 };
  let mag = weapon.magazine(0), next = null, phase = 'away', time = 0, steps = [], one = null, target = null, barred = false, helping = false, close = 0, thumb = 0, was = {}, slide = null, goal = { at: V(), turn: Q(0, 0, 0) };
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
  // The nearest round in reach of the hand, laid out or dropped on the table
  function nearest(reach = REACH) {
    let best = null, d = reach;
    const look = (x, z, what) => { const l = Math.hypot(x - cursor.x, z - cursor.z); if (l < d) { d = l; best = what; } };
    for (const l of lying) if (there[l.i]) look(l.middle.x, l.middle.z, l);
    for (const b of bodies.list) {
      if (b.kind !== 'live' || !b.asleep || b.position.y < TOP - 0.01 || b.position.y > TOP + 0.05) continue;
      look(b.position.x, b.position.z, { body: b, lies: b.quaternion, at: b.position.clone().addScaledVector(V(0, 0, 1).applyQuaternion(b.quaternion), 0.0096) });
    }
    if (!best) return null;
    // The hand comes from the left. Further than the wrist goes the round turns in the fingers
    const back = V(0, 0, 1).applyQuaternion(best.lies), off = Math.atan2(back.x, back.z) - SIDE;
    best.turn = Q(-0.05, SIDE + max(-0.5, min(0.5, off - Math.round(off / PI / 2) * PI * 2)), 0);
    return best;
  }
  function fly(velocity, from = held) {
    const back = V(0, 0, 1).applyQuaternion(from.getWorldQuaternion(turn));
    bodies.add({ position: from.getWorldPosition(V()).addScaledVector(back, -0.0096), quaternion: turn, velocity, spin: V((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), radius: 0.0049, length: 0.0191, mass: 0.012, bounce: 0.6, kind: 'live' });
  }
  function drop(slip = 0) {
    fly(slip ? V(-0.2 - Math.random() * 0.2, 0.5 + slip * 1.1, 0.1 + Math.random() * 0.2) : V(0, 0, 0));
    inner.visible = false; one = null; phase = 'free';
  }
  const letGo = () => { if (phase === 'offer') { const { slip } = filling.release(); drop(slip); } else if (phase === 'carry') drop(); };

  function enter() {
    there.fill(true).forEach((_, i) => show(i));
    person.focus = FOCUS; person.lay = { ...GUN, k: 0 };
    gun.instead.magazine = magazine; gun.instead.round_chamber = held;
    magazine.visible = true; put(magazine, LIES);
    Object.assign(cursor, { x: -0.1, z: -0.9 }); put(held, { at: V(cursor.x, HOVER, cursor.z), turn: OVER });
    phase = 'coming';
    after([0.12, () => hands.hold('left', 'round', { time: 0.6 })], [0.62, () => hands.hold('right', 'magazine-fill', { time: 0.34 })], [0.94, () => { carry(HELD, 0.5); onGrip(0.4); }], [1.3, () => { phase = 'free'; }]);
  }
  function leave() {
    letGo();
    phase = 'going';
    const full = mag.count > 0;
    carry(full ? BELT : LIES, 0.36);
    after([0.36, () => {
      if (full) { next = mag; mag = weapon.magazine(0); magazine.visible = false; }
      hands.hold('right', 'pistol', { time: 0.36, free: true });
    }], [0.7, () => { person.focus = null; hands.hold('left', 'support', { time: 0.5, free: true }); }],
    [1.28, () => { person.lay = null; phase = 'away'; magazine.visible = true; put(magazine, LIES); gun.instead = {}; }]);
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
    // hold = the left hand holds a round, push = the thumb pushes the top round out, help = the hands go on alone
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
      // The thumb lies on the rounds, pushes down, lets the new one under itself and shoves it in
      const wish = phase !== 'offer' ? 0.45 : filling.tuck > 0.75 ? 0.95 : filling.tuck > 0.15 ? 0.3 : 0.35 + 0.65 * filling.press;
      thumb += (wish - thumb) * (1 - exp(-dt * 24));
      gun.extra.thumb = thumb;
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
      } else if (phase === 'offer') { if (filling.press < DEEP + 0.1) y = dt * 900; else x = dt * 420; }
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
      if (push && !was.push) { const r = mag.take(); if (r) fly(V(-0.45 - Math.random() * 0.15, 0.5, 0.1), parts.mag_round_01); }
    } else if (phase === 'reach') {
      goal.at.copy(target.at).add(V(0, 0, -PINCH).applyQuaternion(target.lies)).add(V(0, 0, PINCH).applyQuaternion(target.turn)); goal.turn.copy(target.turn); quick = 34;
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
        if (filling.start(mag)) { phase = 'offer'; } else barred = true;
      }
    } else if (phase === 'offer') {
      const said = filling.move(x, y, dt);
      filling.update(dt);
      if (said === 'in') { inner.visible = false; one = null; phase = 'free'; cursor.x = top.at.x - 0.08; cursor.z = top.at.z + 0.01; }
      else if (said === 'away') { phase = 'carry'; barred = true; cursor.x = top.at.x - 0.06; cursor.z = top.at.z + 0.03; }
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
