// The man behind the main menu: in front of the camera of flyover.js he leaps, kicks, flips and dives in the air, slowly and with his front to the player, and never lands. He is dressed as the player is and holds what the player takes into the game, with its skin.
//   const acrobat = createAcrobat(stage); await acrobat.make(calm); await acrobat.join(map, camera) before { id, place } is seen with him; acrobat.paint(map, camera, dt) every picture of it, returns the camera that sees him or null
//   acrobat.stale = the weapon was changed: await acrobat.make(calm) again and join() all maps, until then he is not there
// He is drawn as things in the hand are, over the place, so he never gets into a wall. Lamps of the place shine on him and three of his own, which shine on nothing else
import { createDouble, createFigure } from 'engine';
import * as THREE from 'three';
import { BODY, FIGHTER } from '../duel/opponent.js';
import { wear } from '../duel/wardrobe.js';
import { loadout } from '../range/loadout.js';
import { createShooter } from '../range/shooter.js';
import { settings } from '../ui/settings.js';

const { floor, max, min, sin, tan, PI } = Math;
const HELD = 1, X = 0.34, Y = -0.04, FAR = 2.65;   // layer of the engine, where the middle of him is: -1 to 1 of the picture, m from the camera
const COMES = 1.3;                                 // s he flies in at first
// The flight is made of a few long moves of the game, only their parts in the air, each slow at its best place and mixed into the next one for MIX s. STEP = s between pictures of the moves as they are done, STARTS and ENDS = s when a move begins and when he has finished it, KEPT = pictures of the whole flight kept in a second
const STEP = 1 / 120, STARTS = 0.4, ENDS = 2, MIX = 1.3, KEPT = 15, RAD = PI / 180;
// go(t, person, shooter) = what he does t s after STARTS, now(s) is true once, it returns what person.update() gets. keys = [s of this part, s of the move]
// legs = degrees by which the leg he would stand on is drawn up in the thigh, the knee and the foot in the middle of the part. From the start to the end: yaw = where he faces, -90 = to the right, -180 = to us, so it stays near that: nobody wants to look at his back. roll = how he leans in the picture, + = to the left
const AHEAD = { x: 0, y: -1 }, now = (t, s) => t >= s && t < s + STEP * 0.99;
const FLIGHT = [
  { id: 'kick', go(t, person, shooter) { if (now(t, 0.3)) person.jump(); if (now(t, 0.42)) shooter.strike('kick-front'); return [t < 0.6 ? AHEAD : undefined, false, t < 0.6]; }, keys: [[0, 0.74], [2.4, 0.88], [3.6, 0.99], [4.4, 1.05], [6.6, 1.12], [8, 1.24]], legs: [6, -52, -24], yaw: [-168, -138], roll: [-6, 14] },
  { id: 'flip', go(t, person) { if (now(t, 0)) person.stunt('flip-side', {}); return []; }, keys: [[0, 0.52], [1.4, 0.66], [3.2, 0.84], [4.8, 1.0], [6.4, 1.2]], yaw: [-155, -165], roll: [8, -6] },
  { id: 'dive', go(t, person) { if (now(t, 0.35)) person.lie(); return [t < 0.6 ? AHEAD : undefined, true, t < 0.6]; }, keys: [[0, 0.84], [1.6, 0.96], [3, 1.06], [6, 1.13], [7.2, 1.17]], yaw: [-152, -160], roll: [0, 18] }
];
// From the middle of him, as the camera sees it: before him from the left, where his front is, behind him on the right, from below
const LAMPS = [['#ffeccc', 22, [-1.1, 1.2, 2.1], 0.5, 4.2], ['#a8e6d2', 20, [1.5, 1.2, -1.6], 0.55, 3.6], ['#cfe4d8', 1.5, [0.6, -1.4, 1.6], 0.55, 3.6]];
// How strong they are in maps that are darker or lighter than most
const LIGHT = { hospital: 1.25, tower: 1.3, port: 1.8, rooftop: 1.2, sawmill: 1.8, mall: 0.7 };
const nothing = () => {}, silent = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };
const ONE = new THREE.Vector3(1, 1, 1);

// Smooth line through keys, which goes straight on before the first one and after the last one
function along(keys, t) {
  const last = keys.length - 1, slope = i => (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]);
  if (t <= 0) return keys[0][1] + t * slope(0);
  if (t >= keys[last][0]) return keys[last][1] + (t - keys[last][0]) * slope(last - 1);
  const i = keys.findIndex(([to]) => t < to) - 1, [from, a] = keys[i], [to, b] = keys[i + 1], h = to - from, u = (t - from) / h, own = slope(i);
  const before = i ? 2 / (1 / slope(i - 1) + 1 / own) : own, after = i < last - 1 ? 2 / (1 / own + 1 / slope(i + 1)) : own;
  return a * (1 + 2 * u) * (1 - u) ** 2 + h * u * (1 - u) ** 2 * before + b * u * u * (3 - 2 * u) + h * u * u * (u - 1) * after;
}
const soft = k => k * k * (3 - 2 * k);
// Poses are lists of [place, turn], the first one is his hip, the others are from what they hang on
const mix = (a, b, k) => a.map(([p, q], i) => [p.clone().lerp(b[i][0], k), q.clone().slerp(b[i][1], k)]);
// The same from one move into another: mid = both poses in the middle of it. A bone which has about half a turn to go keeps the way round it has there, otherwise it would jump to the other one
const pass = (a, b, k, mid) => a.map(([p, q], i) => {
  const from = q.clone(), to = b[i][1].clone(), [c, d] = mid.map(pose => pose[i][1]);
  if (from.dot(c) < 0) negate(from);
  if (to.dot(d) * (c.dot(d) < 0 ? -1 : 1) < 0) negate(to);
  // slerp() of three.js takes the shorter way, so where that is the other one it goes there in two halves
  if (from.dot(to) < 0) { const half = new THREE.Quaternion(from.x + to.x, from.y + to.y, from.z + to.z, from.w + to.w).normalize(); return [p.clone().lerp(b[i][0], k), k < 0.5 ? from.slerp(half, 2 * k) : half.slerp(to, 2 * k - 1)]; }
  return [p.clone().lerp(b[i][0], k), from.slerp(to, k)];
});
const negate = q => q.set(-q.x, -q.y, -q.z, -q.w);
const turned = (x, y, z, order) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));

export function createAcrobat({ picture }) {
  const root = new THREE.Group(), eye = new THREE.PerspectiveCamera(), both = new THREE.PerspectiveCamera();
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), place = new THREE.Matrix4(), back = new THREE.Matrix4(), world = new THREE.Matrix4(), v = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion();
  let man = null, making = null, flight = null, joined = new WeakSet(), time = 0, since = 0, taken = '';
  eye.layers.set(HELD);
  const lamps = LAMPS.map(([color, power, from, angle, far]) => {
    const lamp = new THREE.SpotLight(color, power, far, angle, 0.7, 2);
    lamp.layers.set(HELD); lamp.userData.from = new THREE.Vector3(...from); lamp.userData.full = power; lamp.userData.air = 0;
    root.add(lamp, lamp.target);
    return lamp;
  });
  // What he holds: the first weapon of the loadout with all that is on it
  const wanted = () => { const [kind] = loadout.weapons(), id = kind.id; return { id, sight: loadout.fitted(id, 'sight'), muzzle: loadout.fitted(id, 'muzzle'), grip: loadout.fitted(id, 'grip'), rail: loadout.fitted(id, 'rail'), finish: loadout.painted(id) }; };
  // Everything seen of him goes to the layer of things in the hand, new clothes too
  const lift = () => root.traverse(o => { if (o.isPointLight) o.visible = false; if (o.isMesh && o.layers.mask === 1) { o.layers.set(HELD); o.frustumCulled = false; } });

  async function build(calm) {
    const body = new THREE.Group(), actor = createDouble({ scene: body, person: { walls: [] }, picture, loop: { speed: 1 } }, { person: BODY }), shooter = createShooter({ sfx: silent, weapons: loadout.weapons().slice(0, 1) });
    await shooter.arm(actor, nothing); await calm();
    const figure = await createFigure(actor, FIGHTER); await calm();
    let dressed = null;
    settings.on(now => { dressed = wear(figure, now); dressed?.then?.(lift); });
    await dressed;
    figure.rise(); root.add(body);
    return { body, actor, shooter, figure };
  }

  // The moves once as they are in the game and the whole flight out of them
  async function record(calm) {
    const { body, actor, shooter, figure } = man, { person } = actor, bones = [], skeleton = {}, hand = body.children.find(o => o.children.some(c => c.name === 'arms'));
    body.getObjectByName('fighter').getObjectByName('Hips').traverse(o => { if (o.isBone) { bones.push(o); skeleton[o.name] = o; } });
    const gloves = hand.getObjectByName('arms').children.map(g => { const list = []; g.traverse(o => { if (o.isBone) list.push(o); }); return list; }), things = hand.children.filter(o => o.name !== 'arms' && !o.isLight);
    // Parts that hang on a hand: [thing, the bone of the hand]
    const hung = [...gloves[0].map(o => [o, skeleton.RightHand]), ...gloves[1].map(o => [o, skeleton.LeftHand]), ...things.map(o => [o, skeleton.RightHand])];
    const poseOf = m => { const pose = [new THREE.Vector3(), new THREE.Quaternion()]; m.decompose(...pose, v); return pose; };
    const moves = {}, [hip, ...others] = bones, across = new THREE.Vector3();
    for (const { id, go } of FLIGHT) {
      const list = moves[id] = [];
      actor.input.clear(); person.stand(); person.position.set(0, 0, 0); person.yaw = person.pitch = 0; person.clumsy = {};
      for (let i = 0; i < 4; i++) person.update(0.25);
      for (let i = 1; i * STEP <= ENDS; i++) {
        person.update(STEP, ...go(i * STEP - STARTS, person, shooter)); shooter.update(STEP, actor); figure.pose(STEP, shooter.gun.hands.arms); shooter.after(STEP, actor); figure.draw(STEP);
        body.updateMatrixWorld(true);
        list.push([poseOf(hip.matrixWorld), ...others.map(o => [o.position.clone(), o.quaternion.clone()]), ...hung.map(([o, on]) => poseOf(back.copy(on.matrixWorld).invert().multiply(o.matrixWorld)))]);
        if (i % 10 === 9) await calm();
      }
    }
    // The line across his hips, as his hip has it when he stands
    across.set(1, 0, 0).applyQuaternion(q.copy(moves[FLIGHT[0].id][0][0][1]).invert());
    const limb = ['RightUpLeg', 'RightLeg', 'RightFoot'].map(name => bones.indexOf(skeleton[name]));
    // One part of the flight t s after its start
    function part({ id, keys, legs, yaw, roll }, t) {
      const list = moves[id], x = max(0, min(list.length - 1.001, along(keys, t) / STEP - 1)), i = floor(x), pose = mix(list[i], list[i + 1], x - i), k = max(0, min(1, t / keys.at(-1)[0])), drawn = soft(min(1, 3 * k, 3 * (1 - k)));
      const axis = across.clone();
      legs?.forEach((angle, n) => { const [, turn] = pose[limb[n]]; turn.premultiply(q.setFromAxisAngle(axis, angle * drawn * RAD)); axis.applyQuaternion(q.copy(turn).invert()); });
      pose[0][1].premultiply(turned(0, (yaw[0] + (yaw[1] - yaw[0]) * k) * RAD, (roll[0] + (roll[1] - roll[0]) * k) * RAD, 'ZYX'));
      return pose;
    }
    const lasts = FLIGHT.map(({ keys }) => keys.at(-1)[0]), all = lasts.reduce((a, b) => a + b), frames = [], middles = [];
    // Where the left hand is on the weapon, seen from the right one
    const [arm, fore, left] = ['LeftArm', 'LeftForeArm', 'LeftHand'].map(name => skeleton[name]);
    function gripOf(pose) {
      others.forEach((o, n) => { o.position.copy(pose[n + 1][0]); o.quaternion.copy(pose[n + 1][1]); });
      hip.updateMatrixWorld(true);
      return poseOf(back.copy(skeleton.RightHand.matrixWorld).invert().multiply(left.matrixWorld));
    }
    // From one move into another it stays there: the elbow opens or closes, then the whole arm turns to it
    function hold(grip, pose) {
      const spot = o => o.getWorldPosition(new THREE.Vector3()), aim = world.multiplyMatrices(skeleton.RightHand.matrixWorld, grip).clone(), to = new THREE.Vector3().setFromMatrixPosition(aim);
      const s = spot(arm), e = spot(fore), upper = e.distanceTo(s), lower = spot(left).distanceTo(e), far = min((upper + lower) * 0.999, to.distanceTo(s));
      const a = s.clone().sub(e).normalize(), b = spot(left).sub(e).normalize(), axis = new THREE.Vector3().crossVectors(a, b).normalize();
      const bends = (o, by) => { o.getWorldQuaternion(q).premultiply(by); o.quaternion.copy(o.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); o.updateMatrixWorld(true); };
      bends(fore, new THREE.Quaternion().setFromAxisAngle(axis, Math.acos(max(-1, min(1, (upper * upper + lower * lower - far * far) / (2 * upper * lower)))) - a.angleTo(b)));
      bends(arm, new THREE.Quaternion().setFromUnitVectors(spot(left).sub(s).normalize(), to.sub(s).normalize()));
      left.quaternion.copy(fore.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q.setFromRotationMatrix(aim))); left.updateMatrixWorld(true);
      for (const o of [arm, fore, left]) pose[others.indexOf(o) + 1][1].copy(o.quaternion);
    }
    for (let n = 0; n < Math.round(all * KEPT); n++) {
      const t = n / KEPT, w = 2 * PI * t / all, many = FLIGHT.length;
      let i = 0, u = t;
      while (u >= lasts[i]) u -= lasts[i++];
      let pose = part(FLIGHT[i], u);
      const was = (i + many - 1) % many;
      const over = u < MIX / 2 ? [was, i, u] : u > lasts[i] - MIX / 2 ? [i, (i + 1) % many, u - lasts[i]] : null;
      let grip = null;
      if (over) {
        const [from, to, late] = over, a = part(FLIGHT[from], lasts[from] + late), b = part(FLIGHT[to], late), k = soft(0.5 + late / MIX);
        pose = pass(a, b, k, middles[from] ??= [part(FLIGHT[from], lasts[from]), part(FLIGHT[to], 0)]);
        const [[p, q], [there, turns]] = [a, b].map(gripOf);
        grip = place.compose(p.lerp(there, k), q.slerp(turns, k), ONE).clone();
      }
      const [at, turn] = pose[0];
      turn.premultiply(turned(4 * RAD * sin(2 * w), 5 * RAD * sin(w + 1), 3 * RAD * sin(3 * w)));
      // Not his hip but nearly the middle of him stays on the spot, and he drifts a little
      others.forEach((o, n) => { o.position.copy(pose[n + 1][0]); o.quaternion.copy(pose[n + 1][1]); });
      put(hip, place.compose(at.set(0, 0, 0), turn, ONE)); hip.updateMatrixWorld(true);
      if (grip) hold(grip, pose);
      for (const name of ['Head', 'LeftFoot', 'RightFoot', 'Hips', 'LeftHand', 'RightHand']) at.addScaledVector(skeleton[name].getWorldPosition(v), -0.16);
      at.add(v.set(0.05 * sin(2 * w + 0.6), 0.05 * sin(4 * w), 0.05 * sin(w)));
      frames.push(pose);
      if (n % 10 === 9) await calm();
    }
    lift();
    return { hip, others, hung, frames };
  }
  // Puts a thing to a place in the world, whatever it hangs on
  function put(o, to) { back.copy(o.parent.matrixWorld).invert().multiply(to).decompose(o.position, o.quaternion, o.scale); o.updateMatrix(); o.matrixWorld.copy(to); }

  function pose(camera, id) {
    const { hip, others, hung, frames } = flight, x = time * KEPT % frames.length, i = floor(x), k = x - i, a = frames[i], b = frames[(i + 1) % frames.length], high = tan(camera.fov * PI / 360) * FAR, late = (1 - min(1, since / COMES)) ** 3;
    const between = n => { p.lerpVectors(a[n][0], b[n][0], k); q.slerpQuaternions(a[n][1], b[n][1], k); };
    at.set((X + late * 1.5) * high * camera.aspect, (Y + late * 0.3) * high, -FAR);
    for (const lamp of lamps) { lamp.intensity = lamp.userData.full * (LIGHT[id] ?? 1); lamp.position.copy(at).add(lamp.userData.from).applyMatrix4(camera.matrixWorld); lamp.target.position.copy(at).applyMatrix4(camera.matrixWorld); }
    others.forEach((o, n) => { between(n + 1); o.position.copy(p); o.quaternion.copy(q); });
    root.updateMatrixWorld(true);
    between(0);
    put(hip, place.compose(at.add(p).applyMatrix4(camera.matrixWorld), camera.getWorldQuaternion(turn).multiply(q), ONE));
    hip.updateMatrixWorld(true);
    hung.forEach(([o, on], n) => { between(n + 1 + others.length); put(o, world.compose(p, q, ONE).premultiply(on.matrixWorld)); });
    root.updateMatrixWorld(true);
  }

  async function make(calm) {
    man ??= await build(calm);
    const now = wanted(), key = JSON.stringify(now);
    if (key === taken) return;
    flight = null; joined = new WeakSet(); root.removeFromParent();
    await man.shooter.wear({ held: now.id, gloves: null, weapons: [now] }); man.shooter.settle(now.id);
    // What is on it may still be on its way
    const on = () => { const [mine] = man.shooter.kit.weapons; return ['sight', 'muzzle', 'grip', 'rail'].every(what => mine[what] === now[what]); };
    for (let i = 0; i < 200 && !on(); i++) await calm();
    man.shooter.settle(now.id); await calm();
    flight = await record(calm);
    taken = key;
  }
  return {
    root, get stale() { return !!man && !making && JSON.stringify(wanted()) !== taken; },
    make: calm => making ??= make(calm).finally(() => making = null),
    // His materials for the lamps of a place
    async join({ place: { scene } }, camera) {
      if (!flight || joined.has(scene)) return;
      const mine = joined;
      both.copy(camera, false); both.layers.enable(HELD);
      const same = lamps.map(lamp => lamp.clone());   // he may be seen in another place meanwhile, so only his lamps go there
      scene.add(...same);
      try { await picture.compile(root, both, scene); await picture.upload([root], true); } finally { scene.remove(...same); }
      mine.add(scene);
    },
    leave() { root.removeFromParent(); since = 0; },
    paint({ id, place: { scene } }, camera, dt) {
      if (!flight || !joined.has(scene)) { if (root.parent === scene) root.removeFromParent(); since = 0; return null; }
      if (root.parent !== scene) scene.add(root);
      time += dt; since += dt;
      pose(camera, id);
      eye.copy(camera, false); eye.layers.set(HELD); eye.near = 0.3; eye.updateProjectionMatrix(); eye.updateMatrixWorld();
      return eye;
    }
  };
}
