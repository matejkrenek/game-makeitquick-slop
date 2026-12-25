// Two hands do a score (score.js) with a real weapon: units go off it and back, magazine and rounds lie on the table, the picture leans to what is being done.
//   const work = await createHandwork(stage, gun, { round: address of the model of a round, sound(id, values) {} }); work.play(score); work.update(dt);   before gun.update()
// Things of a score: 'frame', the units of the weapon ('slide', 'recoil', 'barrel'), 'magazine', 'fingers' = the place where the left hand holds a round, 'round-0' ..., 'left' and 'right' = where an empty hand rests, 'eyes' and 'look' = the camera and where it looks.
// Lines: 'slide' = mm it is pulled back while a hand has it, 'lock', 'depth' = mm of the magazine under its place, 'squeeze' = mm of the recoil spring pressed in the fingers, 'fov', 'press' and 'tuck' of a round, any other is a number for fingers (`by` in grips.js)
import * as THREE from 'three';
import { loadModel } from 'engine';
import { createDeeds } from './deeds.js';
import { grips, wrists } from './grips.js';
import { createClock, ease, lineAt } from './score.js';

const { min, max, exp, sin, hypot, abs } = Math, RAD = Math.PI / 180, MM = 0.001, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M = () => new THREE.Matrix4();
const SPRING = { rods: ['recoil_rod'], coils: 'recoil_spring', length: 85 };   // the recoil spring that fingers press out of the slide: what goes with its rear end, the coils, their length in mm
const FAR = 150;   // how far the mouse goes for one act
const ONE = V(1, 1, 1), SIDES = ['right', 'left'], HOLDS = new Set(['slide', 'lock', 'depth', 'squeeze', 'fov', 'press', 'tuck']);
export const TOP = 0.9825;   // the mat on the table
// Whoever bends over a table still has the shoulders under the eyes and the elbows down at the sides, whatever the head looks at. Metres from the eyes and a way, for the right arm
const SHOULDER = [0.2, -0.3, 0.1], ELBOW = [0.55, -1, 0.25], STAND = [0, -0.31];
const turned = ([yaw, pitch, roll, w], out = Q()) => w !== undefined ? out.set(yaw, pitch, roll, w) : out.setFromEuler(new THREE.Euler(pitch * RAD, yaw * RAD, roll * RAD, 'YXZ'));
// Springs that give way to a knock: { x, v } each axis
const spring3 = (hard, damp) => { const x = V(), v = V(), a = V(); return { x, v, step(dt) { for (let left = min(dt, 0.1); left > 1e-6; left -= 0.004) { const d = min(left, 0.004); a.copy(x).multiplyScalar(-hard).addScaledVector(v, -damp); v.addScaledVector(a, d); x.addScaledVector(v, d); } } }; };

export async function createHandwork(stage, gun, { round, rounds = 7, spring = SPRING, holds = [], sound = () => {}, onCue = () => {} } = {}) {
  const { person } = stage, { weapon, hands, nodes, root } = gun, { spec } = weapon, model = await loadModel(round);
  const live = () => { const c = model.root.clone(true); c.traverse(o => { if (o.name === 'case_fired') o.visible = false; }); return c; };
  const group = () => { const g = new THREE.Group(); g.matrixAutoUpdate = false; stage.reach(g); return g; };
  const things = {}, add = (name, node) => things[name] = { name, node, matrix: M(), at: V(), turn: Q(), seen: false };
  add('frame', null);
  for (const unit of spec.strip) add(unit, group());
  add('magazine', null); add('fingers', group()); add('left', group()); add('right', group()); add('eyes', null); add('look', null);
  for (let i = 0; i < rounds; i++) { const g = group(); g.add(live()); g.visible = false; add('round-' + i, g).round = true; }
  for (const grip of [...grips, ...holds]) hands.add(grip);   // holds = those only this weapon needs
  weapon.set(); gun.place();   // every part in its place, that is where they are measured
  // The hand on a unit has the coordinates of the weapon, so its nodes go to the group of the unit as they are
  const rests = new Map(), owner = {};
  for (const unit of spec.strip) for (const n of spec.units[unit]) { const o = nodes[n]; rests.set(n, { parent: o.parent, position: o.position.clone(), quaternion: o.quaternion.clone(), scale: o.scale.clone() }); }
  const magazineRest = { at: nodes.magazine.position.clone(), turn: nodes.magazine.quaternion.clone() };
  magazineRest.at.add(V(0, -spec.magazine.length * MM * (spec.size ?? 1), 0).applyQuaternion(magazineRest.turn));   // a magazine that is out is drawn from there, see poseOf()
  const springRest = rests.get(spring.coils);
  function sort() {
    const { off } = weapon.state;
    for (const unit of spec.strip) {
      const to = off[unit] ? unit : off.slide ? 'slide' : 'frame';
      if (owner[unit] === to) continue;
      owner[unit] = to;
      for (const n of spec.units[unit]) {
        const o = nodes[n], r = rests.get(n);
        (to === 'frame' ? r.parent : things[to].node).add(o);
        o.position.copy(r.position); o.quaternion.copy(r.quaternion); o.scale.copy(r.scale);
      }
    }
  }

  let score = null, time = null, clock = 0, cue = 0, running = false, alive = 0, lines = {}, usual = null;
  const deeds = createDeeds(weapon), ways = {}, focus = { eye: [0, 1.5, -0.42], yaw: 0, pitch: -0.75, fov: 38, look(dx, dy) { if (work.held) { const way = time?.near?.way; if (way) time.push((dx * way[0] + dy * way[1]) / FAR); return; } glance.x -= dx * 0.00035; glance.y -= dy * 0.00035; } }, glance = { x: 0, y: 0 }, lean = V(), knock = spring3(420, 26), twist = spring3(380, 24);
  const a = V(), b = V(), q = Q(), m = M(), wave = V(), e = new THREE.Euler();
  // Where a thing is now: every way begins where the ones before it would be at this moment
  function place(name, t) {
    const o = things[name], list = ways[name];
    if (!list) return o;
    let first = 0;
    for (let i = 0; i < list.length; i++) if (t >= list[i].t + list[i].time) first = i;
    let known = false, own = 1;   // own = how much of the place is its own and not that of the thing it is on
    for (let i = first; i < list.length && t >= list[i].t; i++) {
      const w = list[i], k = w.time ? min(1, (t - w.t) / w.time) : 1, s = ease(k);
      a.set(...w.to); turned(w.turn, q);
      if (w.on) { const p = things[w.on]; a.applyMatrix4(p.matrix); q.premultiply(p.turn); }
      if (!known) { o.at.copy(a); o.turn.copy(q); known = true; own = w.on ? 0 : 1; continue; }
      o.at.lerp(a, s); o.turn.slerp(q, ease(min(1, k / w.lead)));
      own += ((w.on ? 0 : 1) - own) * s;
      if (w.arc) { const bow = sin(Math.PI * s) ** 1; o.at.x += w.arc[0] * bow; o.at.y += w.arc[1] * bow; o.at.z += w.arc[2] * bow; }
    }
    o.seen = known;
    if (!known) return o;
    // Nobody holds a thing in the air quite still
    if (own && o.name !== 'eyes' && o.name !== 'look' && o.name !== 'left' && o.name !== 'right') {
      const air = own * ease((o.at.y - TOP - 0.03) / 0.05), n = o.name.length * 1.7;
      if (air) {
        o.at.add(wave.set(sin(alive * 1.3 + n) + 0.5 * sin(alive * 3.1 + n), sin(alive * 1.7 + 2 * n) + 0.5 * sin(alive * 2.7), sin(alive * 1.1 + 3 * n)).multiplyScalar(0.0007 * air));
        q.setFromEuler(e.set((sin(alive * 1.5 + n) * 0.006 + twist.x.x) * air, (sin(alive * 0.9 + 2 * n) * 0.006 + twist.x.y) * air, (sin(alive * 1.2 + 3 * n) * 0.008 + twist.x.z) * air));
        o.turn.premultiply(q); o.at.addScaledVector(knock.x, air);
      }
    }
    o.matrix.compose(o.at, o.turn, ONE);
    if (o.node) { o.node.matrix.copy(o.matrix); o.node.matrixWorldNeedsUpdate = true; }
    return o;
  }
  // Knocks go through the hands that hold the weapon
  const KNOCKS = { 'slide-rear': [0.05, 0, 0.3], 'slide-front': [-0.09, 0.02, -0.5], 'magazine-seat': [0, 0.09, 0.5], 'magazine-release': [0, 0.02, 0.2], 'dry-fire': [-0.012, 0, 0.12], 'takedown-close': [0.02, 0, 0.12], 'slide-off': [0.03, 0.01, 0.25] };
  weapon.on(ev => {
    if (!running) return;
    const k = KNOCKS[ev.name];
    if (k) { const f = 0.4 + 0.6 * (ev.force ?? 0.6); knock.v.add(a.set(k[0], k[1], 0).multiplyScalar(f)); twist.v.z += k[2] * f; twist.v.y += k[2] * 0.4 * f; }
    if (ev.name === 'refused') console.warn('assembly: the weapon refuses', ev.what, ev.why, clock.toFixed(2));
  });
  const does = {
    hand: ([side, grip, time, free]) => hands.hold(side, grip, { time, free }),
    shift: ([side, to]) => hands.shift(side, to),
    seen: ([name, on]) => { things[name].node.visible = on; },
    ease: ([name, to, time]) => gun.ease(name, to, time),
    sound: ([id, values]) => sound(id, values)
  };

  function reset() {
    clock = cue = 0; deeds.reset(); lines = {}; owned();
    for (const k in ways) delete ways[k];
    for (const o of Object.values(things)) { o.seen = false; if (o.round) o.node.visible = false; }
    knock.x.set(0, 0, 0); knock.v.set(0, 0, 0); twist.x.set(0, 0, 0); twist.v.set(0, 0, 0); glance.x = glance.y = 0; lean.set(0, 0, 0);
  }
  function owned() { for (const unit of spec.strip) owner[unit] = ''; sort(); }

  const work = {
    things, focus,
    get on() { return running; }, get near() { return false; }, get trigger() { return deeds.pulling; }, get text() { return ''; }, toggle() {},
    get t() { return clock; }, get score() { return score; }, get done() { return !!score && clock >= score.length; },
    get chapter() { return score?.chapters.findLast(c => c.t <= clock)?.name ?? ''; },
    // What the player does now, see act() in score.js: { text, way, side }, null = the hands go on by themselves. k = how much of it is done. held = the button that takes hold is down, click() = it was pressed, alone = the hands do it without the player
    get act() { return running ? time.act : null; }, get k() { return time.k; }, held: false,
    click() { if (time?.near && !time.near.way) time.push(1); }, set alone(on) { if (time) time.alone = on; },
    // state = how the weapon is at the beginning, see weapon.set()
    play(next, state) {
      weapon.set(state); reset();
      score = next; time = createClock(score); running = true;
      for (const w of score.ways) (ways[w.thing] ??= []).push(w);
      person.lay = { at: V(), turn: Q(), k: 1 }; person.focus = focus;
      gun.instead.hand_left = things.left.node; gun.instead.hand_right = things.right.node; gun.instead.round_chamber = things.fingers.node;
      usual ??= Object.fromEntries(SIDES.map(side => { const arm = hands.arms[side]; return [side, { wrist: [...arm.wrist], shoulder: arm.shoulder.clone(), elbow: arm.elbow.clone() }]; }));
    },
    // The weapon is in the hands of the player again
    leave() {
      running = false; gun.carried = null;
      for (const o of Object.values(things)) if (o.round) o.node.visible = false;
      delete gun.instead.hand_left; delete gun.instead.hand_right; delete gun.instead.round_chamber;
      if (usual) for (const side of SIDES) { const arm = hands.arms[side], u = usual[side]; arm.wrist = u.wrist; arm.shoulder.copy(u.shoulder); arm.elbow.copy(u.elbow); }
      usual = null;
      weapon.let(); weapon.free(); weapon.turn(null); deeds.reset();
    },
    letLay(k) { person.lay = k > 0 ? { ...person.lay, k } : null; },
    update(dt) {
      alive += dt;
      if (!running) return;
      time.update(dt); clock = time.t;
      for (; cue < score.cues.length && score.cues[cue].t <= clock; cue++) {
        const { what, value } = score.cues[cue];
        if (what === 'offer') things['round-' + value].node.visible = false;
        if (deeds.cue(what, value)) continue;
        if (does[what]) does[what](value); else onCue(what, value);
      }
      lines = {};
      for (const name in score.lines) lines[name] = lineAt(score.lines[name], clock);
      for (const name in lines) if (lines[name] && !HOLDS.has(name)) gun.extra[name] = lines[name].x;
      deeds.follow(lines, dt, time.speed);
      knock.step(dt); twist.step(dt);
      sort();
      for (const name of ['frame', 'slide', ...spec.strip.filter(u => u !== 'slide'), 'magazine', 'fingers', 'left', 'right', 'eyes', 'look']) place(name, clock);
      for (const name in things) if (things[name].round) place(name, clock);
      const { frame, eyes, look } = things;
      person.lay.at.copy(frame.at); person.lay.turn.copy(frame.turn);
      // The person was moved before the hands, so the weapon goes to its new place now, together with what is said from it
      if (person.lay.k === 1 && person.bent === 1) { root.quaternion.copy(person.hand.quaternion).invert(); root.position.copy(frame.at).sub(person.hand.position).applyQuaternion(root.quaternion); root.quaternion.multiply(frame.turn); }
      // The spring gives way in the fingers: its rear end goes forward, the front one stays
      const off = weapon.state.off.recoil || weapon.state.off.slide, by = off ? lines.squeeze?.x ?? 0 : 0;
      if (off) {
        for (const n of [...spring.rods, spring.coils]) { const r = rests.get(n); nodes[n].position.copy(r.position); nodes[n].position.z -= by * MM; }
        nodes[spring.coils].scale.z = springRest.scale.z * (1 - by / spring.length);
      }
      // A magazine out of the weapon: its place in the world said from the one in the grip
      const { magazine } = deeds;
      if (magazine && !weapon.state.magazine && things.magazine.seen) {
        m.copy(frame.matrix).invert().multiply(things.magazine.matrix).decompose(a, q, b);
        a.sub(magazineRest.at); q.premultiply(Q().copy(magazineRest.turn).invert());
        e.setFromQuaternion(q, 'YXZ');
        gun.carried = { magazine, at: a.toArray(), turn: [e.x, e.y, e.z] };
      } else gun.carried = null;
      see(dt);
    }
  };
  // The eyes follow the hands a little on their own, and the mouse
  function see(dt) {
    const { eyes, look } = things, { left, right } = hands.sides;
    b.set(0, 0, 0);
    if (left.pose && right.pose) { b.copy(left.pose.at).add(right.pose.at).multiplyScalar(0.5); hands.arms.root.localToWorld(b).sub(look.at).clampLength(0, 0.12); }
    lean.lerp(b, 1 - exp(-dt * 2.2));
    glance.x = max(-0.3, min(0.3, glance.x * exp(-dt * 0.5))); glance.y = max(-0.2, min(0.2, glance.y * exp(-dt * 0.5)));
    focus.eye = [eyes.at.x + lean.x * 0.12, eyes.at.y, eyes.at.z + lean.z * 0.08];
    a.copy(look.at).addScaledVector(lean, 0.16).sub(b.set(...focus.eye));
    focus.yaw = Math.atan2(-a.x, -a.z) + glance.x; focus.pitch = Math.atan2(a.y, hypot(a.x, a.z)) + glance.y + sin(alive * 1.5) * 0.0006;
    if (lines.fov) focus.fov = lines.fov.x;
    // As far as the person is bent over the table
    q.copy(person.camera.quaternion).invert();
    for (const side of SIDES) {
      const m = side === 'left' ? -1 : 1, { shoulder, elbow } = hands.arms[side], u = usual[side];
      shoulder.copy(u.shoulder).lerp(a.set(SHOULDER[0] * m, SHOULDER[1], SHOULDER[2]).applyQuaternion(q), person.bent);
      hands.arms[side].wrist = u.wrist.map((x, i) => x + (wrists[side][i] - x) * person.bent);
      elbow.copy(u.elbow).lerp(a.set(ELBOW[0] * m, ELBOW[1], ELBOW[2]).applyQuaternion(q), person.bent);
    }
    const near = 1 - exp(-dt * 6);
    person.position.x += (STAND[0] - person.position.x) * near; person.position.z += (STAND[1] - person.position.z) * near;
  }
  work.magazineRest = magazineRest;
  return work;
}
