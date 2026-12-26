// The man behind the main menu: in front of the camera of flyover.js he hangs in a jump off his right leg and never lands. He is dressed as the player is and holds what the player takes into the game, with its skin.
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

const HELD = 1, X = 0.4, Y = -0.02, FAR = 2.65;   // layer of the engine, where the middle of him is: -1 to 1 of the picture, m from the camera
const COMES = 1.3;                                 // s he flies in at first
const STEP = 1 / 60, RUNS = 1.1, AHEAD = { x: 0, y: -1 };   // the jump is done once out of a run and kept, s before he jumps
const PART = [0.14, 0.5], ROUND = 5.2;             // which part of the time in the air is seen, there and back in so many s
// A jump for a picture: degrees more than in the game, the thigh forward and the knee straighter. LEAN = how much he leans the way he goes
const LEGS = { Left: [26, -30], Right: [-20, -14] }, LEAN = -0.12;
const YAW = -2.15, SWAY = 0.2;                     // how he is turned, -PI / 2 = to the right, -PI = to us, and how much that changes
// From the middle of him, as the camera sees it: before him on the left, behind him on the right, from below
const LAMPS = [['#ffeccc', 9, [-1.7, 1.5, 1.5], 0.5, 4.2], ['#a8e6d2', 20, [1.5, 1.2, -1.6], 0.55, 3.6], ['#cfe4d8', 1.5, [0.6, -1.4, 1.6], 0.55, 3.6]];
// How strong they are in maps that are darker or lighter than most
const LIGHT = { port: 1.8, rooftop: 1.2, sawmill: 1.8, mall: 0.7 };
const nothing = () => {}, silent = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };
const { floor, min, sin, cos, tan, PI } = Math, ONE = new THREE.Vector3(1, 1, 1);

export function createAcrobat({ picture }) {
  const root = new THREE.Group(), eye = new THREE.PerspectiveCamera(), both = new THREE.PerspectiveCamera();
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), own = new THREE.Quaternion(), lean = new THREE.Euler(0, 0, 0, 'ZYX'), place = new THREE.Matrix4(), back = new THREE.Matrix4(), world = new THREE.Matrix4(), v = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion();
  let man = null, making = null, jump = null, joined = new WeakSet(), time = 0, since = 0, taken = '';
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

  // The jump once as it is in the game: poses round his hip, one for every step in the air
  async function record(calm) {
    const { body, actor, shooter, figure } = man, { person } = actor, bones = [], skeleton = {}, hand = body.children.find(o => o.children.some(c => c.name === 'arms'));
    body.getObjectByName('fighter').getObjectByName('Hips').traverse(o => { if (o.isBone) { bones.push(o); skeleton[o.name] = o; } });
    const gloves = hand.getObjectByName('arms').children.map(g => { const list = []; g.traverse(o => { if (o.isBone) list.push(o); }); return list; }), things = hand.children.filter(o => o.name !== 'arms' && !o.isLight);
    // Parts that hang on a hand: [thing, the bone of the hand]
    const hung = [...gloves[0].map(o => [o, skeleton.RightHand]), ...gloves[1].map(o => [o, skeleton.LeftHand]), ...things.map(o => [o, skeleton.RightHand])];
    const poseOf = m => { const pose = [new THREE.Vector3(), new THREE.Quaternion()]; m.decompose(...pose, v); return pose; };
    let frames = [];
    for (let late = 0; late < 5; late++) {
      frames = [];
      person.position.set(0, 0, 0); person.yaw = person.pitch = 0; person.stand(); actor.input.clear();
      for (let i = 0; i < 4; i++) person.update(0.25);
      for (let i = 0, jumped = false; i < 400; i++) {
        const t = i * STEP;
        if (!jumped && t >= RUNS + late * 0.13) { person.jump(); jumped = true; }
        person.update(STEP, AHEAD, false, true); shooter.update(STEP, actor); figure.pose(STEP, shooter.gun.hands.arms); shooter.after(STEP, actor); figure.draw(STEP);
        if (jumped && person.airborne) {
          body.updateMatrixWorld(true);
          frames.push({ hip: poseOf(bones[0].matrixWorld), bones: bones.slice(1).map(o => [o.position.clone(), o.quaternion.clone()]), hung: hung.map(([o, on]) => poseOf(back.copy(on.matrixWorld).invert().multiply(o.matrixWorld))), knees: skeleton.LeftLeg.getWorldPosition(v).z - skeleton.RightLeg.getWorldPosition(p).z });
        } else if (frames.length) break;
        if (i % 10 === 9) await calm();
      }
      if (frames[floor(frames.length / 2)].knees < 0) break;   // the left knee is ahead, so the right leg pushed. Otherwise once more, a part of a step later
    }
    stride(frames, bones);
    // Where the middle of him is from his hip
    const middle = new THREE.Vector3();
    for (const name of ['Head', 'LeftFoot', 'RightFoot', 'Hips']) middle.addScaledVector(skeleton[name].getWorldPosition(v), 0.25);
    middle.sub(skeleton.Hips.getWorldPosition(v)).negate();
    lift();
    return { bones, hung, frames, middle };
  }
  // The legs further apart than in the game, turned round the line across his hips
  function stride(frames, bones) {
    const across = new THREE.Vector3(), axis = new THREE.Vector3(), more = new THREE.Quaternion(), indexOf = name => bones.findIndex(o => o.name === name) - 1;
    for (const { hip, bones: on } of frames) {
      across.set(1, 0, 0).applyQuaternion(q.copy(hip[1]).invert());
      for (const [side, [thigh, knee]] of Object.entries(LEGS)) {
        const upper = on[indexOf(side + 'UpLeg')][1], lower = on[indexOf(side + 'Leg')][1];
        upper.premultiply(more.setFromAxisAngle(across, thigh * PI / 180));
        lower.premultiply(more.setFromAxisAngle(axis.copy(across).applyQuaternion(q.copy(upper).invert()), knee * PI / 180));
      }
    }
  }
  // Puts a thing to a place in the world, whatever it hangs on
  function put(o, to) { back.copy(o.parent.matrixWorld).invert().multiply(to).decompose(o.position, o.quaternion, o.scale); o.updateMatrix(); o.matrixWorld.copy(to); }

  function pose(camera, id) {
    const { bones, hung, frames, middle } = jump, w = 2 * PI * time / ROUND, x = (PART[0] + (PART[1] - PART[0]) * (0.5 - 0.5 * cos(w))) * (frames.length - 1), i = min(frames.length - 2, floor(x)), k = x - i, a = frames[i], b = frames[i + 1];
    const high = tan(camera.fov * PI / 360) * FAR, late = (1 - min(1, since / COMES)) ** 3;
    const between = (from, to) => { p.lerpVectors(from[0], to[0], k); q.slerpQuaternions(from[1], to[1], k); };
    at.set((X + late * 1.5) * high * camera.aspect, (Y + late * 0.3) * high, -FAR);
    for (const lamp of lamps) { lamp.intensity = lamp.userData.full * (LIGHT[id] ?? 1); lamp.position.copy(at).add(lamp.userData.from).applyMatrix4(camera.matrixWorld); lamp.target.position.copy(at).applyMatrix4(camera.matrixWorld); }
    own.setFromEuler(lean.set(0.05 * sin(w / 2), YAW + SWAY * sin(w / 3), LEAN + 0.05 * sin(w / 2 + 1)));
    at.add(v.copy(middle).applyQuaternion(own)).add(v.set(0.03 * sin(w / 3 + 1), 0.05 * sin(w), 0)).applyMatrix4(camera.matrixWorld);
    camera.getWorldQuaternion(turn).multiply(own);
    bones.slice(1).forEach((o, n) => { between(a.bones[n], b.bones[n]); o.position.copy(p); o.quaternion.copy(q); });
    root.updateMatrixWorld(true);
    between(a.hip, b.hip);
    put(bones[0], place.compose(at, turn.multiply(q), ONE));
    bones[0].updateMatrixWorld(true);
    hung.forEach(([o, on], n) => { between(a.hung[n], b.hung[n]); put(o, world.compose(p, q, ONE).premultiply(on.matrixWorld)); });
    root.updateMatrixWorld(true);
  }

  async function make(calm) {
    man ??= await build(calm);
    const now = wanted(), key = JSON.stringify(now);
    if (key === taken) return;
    jump = null; joined = new WeakSet(); root.removeFromParent();
    await man.shooter.wear({ held: now.id, gloves: null, weapons: [now] }); man.shooter.settle(now.id);
    // What is on it may still be on its way
    const on = () => { const [mine] = man.shooter.kit.weapons; return ['sight', 'muzzle', 'grip', 'rail'].every(what => mine[what] === now[what]); };
    for (let i = 0; i < 200 && !on(); i++) await calm();
    man.shooter.settle(now.id); await calm();
    jump = await record(calm);
    taken = key;
  }
  return {
    root, get stale() { return !!man && !making && JSON.stringify(wanted()) !== taken; },
    make: calm => making ??= make(calm).finally(() => making = null),
    // His materials for the lamps of a place
    async join({ place: { scene } }, camera) {
      if (!jump || joined.has(scene)) return;
      const mine = joined;
      both.copy(camera, false); both.layers.enable(HELD);
      const same = lamps.map(lamp => lamp.clone());   // he may be seen in another place meanwhile, so only his lamps go there
      scene.add(...same);
      try { await picture.compile(root, both, scene); await picture.upload([root], true); } finally { scene.remove(...same); }
      mine.add(scene);
    },
    leave() { root.removeFromParent(); since = 0; },
    paint({ id, place: { scene } }, camera, dt) {
      if (!jump || !joined.has(scene)) { if (root.parent === scene) root.removeFromParent(); since = 0; return null; }
      if (root.parent !== scene) scene.add(root);
      time += dt; since += dt;
      pose(camera, id);
      eye.copy(camera, false); eye.layers.set(HELD); eye.near = 0.3; eye.updateProjectionMatrix(); eye.updateMatrixWorld();
      return eye;
    }
  };
}
