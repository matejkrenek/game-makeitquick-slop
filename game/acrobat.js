// The man in front of the main menu: he walks about before the camera of flyover.js, stops, looks at the player and does a flip or another trick now and then. What he does is chosen by antics.js, here he does it with the moves, the hands and the clothes he has in the game. He holds what the player takes into it, with its skin.
//   const acrobat = createAcrobat(stage); await acrobat.make(calm); await acrobat.join(map, camera) before { id, place } is seen with him; acrobat.paint(map, camera, dt) every picture of it, returns the camera that sees him or null
//   acrobat.stale = the weapon was changed: await acrobat.make(calm) again and join() all maps, until then he is not there. acrobat.doing = the name of it in antics.js
// He is drawn as things in the hand are, over the place, so he never gets into a wall. He moves around 0, 0 as if the camera was there, and only then all of him is put before the real one. Lamps of the place shine on him and three of his own, which shine on nothing else
import { createDouble, createFigure } from 'engine';
import * as THREE from 'three';
import { BODY, FIGHTER } from '../duel/opponent.js';
import { wear } from '../duel/wardrobe.js';
import { loadout } from '../range/loadout.js';
import { createShooter } from '../range/shooter.js';
import { settings } from '../ui/settings.js';
import { createAntics } from './antics.js';

const HELD = 1, EYE = 1.25;                         // layer of the engine, m the camera is over his ground
const DIPS = [-0.2, 0.02], MIDDLE = 0.95;           // rad: his ground stays level while the camera looks down and up, as far as this, m where the lamps look
// From the middle of him, as the camera sees it: before him on the left, behind him on the right, from below
const LAMPS = [['#ffeccc', 9, [-1.7, 1.5, 1.5], 0.5, 4.2], ['#a8e6d2', 20, [1.5, 1.2, -1.6], 0.55, 3.6], ['#cfe4d8', 1.5, [0.6, -1.4, 1.6], 0.55, 3.6]];
// How strong they are in maps that are darker or lighter than most
const LIGHT = { port: 1.8, rooftop: 1.2, sawmill: 1.8, mall: 0.7 };
// Bones that darken the ground: m wide, how much, m over the ground when he stands
const BLOTS = [['Hips', 1.5, 0.55, 0.95], ['LeftFoot', 0.5, 0.6, 0.12], ['RightFoot', 0.5, 0.6, 0.12]];
// The weapon down in front of him: how it goes from where he holds it ready
const LOW = { pistol: { at: [0.02, -0.34, 0.16], turn: [-1.05, 0.2, 0], time: 0.6 }, long: { at: [-0.04, -0.33, 0.04], turn: [-0.55, 0.55, 0], time: 0.7 } };
const nothing = () => {}, silent = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };
const { asin, max, min, tan, PI } = Math, EYES = new THREE.Vector3(0, EYE, 0);

export function createAcrobat({ picture }) {
  const root = new THREE.Group(), eye = new THREE.PerspectiveCamera(), both = new THREE.PerspectiveCamera();
  const place = new THREE.Matrix4(), v = new THREE.Vector3(), antics = createAntics(), blots = [];
  let man = null, making = null, ready = false, fresh = true, low = false, joined = new WeakSet(), taken = '';   // fresh = he comes from the beginning
  eye.layers.set(HELD); root.matrixAutoUpdate = false;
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
    // Where he stands: soft dark places under him, there is no other shadow
    const soft = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = soft.getContext('2d'), fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, 1], [0.35, 0.72], [0.7, 0.2], [1, 0]].forEach(([k, a]) => fade.addColorStop(k, `rgba(0,0,0,${a})`)); g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(soft), flat = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), bones = {};
    body.getObjectByName('fighter').traverse(o => { if (o.isBone) bones[o.name] = o; });
    for (const [name, wide, dark, high] of BLOTS) { const blot = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); blot.castShadow = blot.receiveShadow = false; root.add(blot); blots.push({ blot, bone: bones[name], wide, dark, high }); }
    return { body, actor, shooter, figure };
  }

  // What he wants, done by his body
  function act(keys) {
    const { person, input } = man.actor, { move, crouch, clumsy, stunt, strike } = keys;
    if (keys.jump) person.jump();
    if (keys.duck) person.duck(); else if (!person.sliding && !person.stunting && !person.lying) person.crouching = !!crouch;
    if (keys.lie) person.lie();
    if (strike) man.shooter.strike(strike);
    if (stunt) { person.clumsy = { ...person.clumsy, flip: clumsy ? 1 : 0, onto: clumsy ? 'back' : null }; person.stunt(stunt, { move }); }
    // Again in every picture, moves of idle hands would bring it up
    if (man.shooter.busy) low = false; else if (keys.low) { person.shift(LOW[man.shooter.kind.slot] ?? LOW.long); low = true; } else if (low) { person.shift(null); low = false; }
    input.press('aim', !!keys.aim); input.press('inspect', !!keys.inspect);
  }
  function live(dt, half) {
    const { actor, shooter, figure } = man, { person } = actor, { x, z } = person.position;
    const busy = !!(person.stunting || person.striking || person.sliding || person.airborne || person.tumble), keys = antics.next(dt, { x, z, yaw: person.yaw, busy, hands: shooter.busy, down: !!person.lying }, half);
    act(keys);
    person.yaw += (keys.turn ?? 0) * dt;
    figure.eyes?.look(keys.sees ? EYES : null, true);
    // Everything of him is where it would be with the camera at 0, 0
    root.matrix.identity(); root.updateMatrixWorld(true);
    person.update(dt, keys.move, !!keys.aim, !!keys.run); shooter.update(dt, actor); figure.pose(dt, shooter.gun.hands.arms); shooter.after(dt, actor); figure.draw(dt);
    root.updateMatrixWorld(true);
    // The hips and both feet darken the ground, less the higher they are
    for (const { blot, bone, wide, dark, high } of blots) {
      bone.getWorldPosition(v);
      const up = max(0, min(1, (v.y - high) / 0.9));
      blot.position.set(v.x, 0.004, v.z); blot.scale.setScalar(wide * (1 + 0.7 * up)); blot.material.opacity = dark * (1 - up) ** 1.5; blot.visible = up < 1;
    }
  }
  // All of it before the camera, its ground level as the one of the map
  function put(camera, id) {
    const pitch = asin(camera.getWorldDirection(v).y);
    root.matrix.copy(camera.matrixWorld).multiply(place.makeRotationX(-max(DIPS[0], min(DIPS[1], pitch)))).multiply(place.makeTranslation(0, -EYE, 0));
    const { x, z } = man.actor.person.position;
    for (const lamp of lamps) { lamp.intensity = lamp.userData.full * (LIGHT[id] ?? 1); lamp.position.set(x, MIDDLE, z).add(lamp.userData.from); lamp.target.position.set(x, MIDDLE, z); }
    root.updateMatrixWorld(true);
  }
  const start = half => { const { person } = man.actor, { x, z, yaw } = antics.start(half); antics.again(); man.actor.input.clear(); person.stand(); person.position.set(x, 0, z); person.yaw = yaw; person.pitch = 0; person.shift(null); fresh = low = false; };

  async function make(calm) {
    man ??= await build(calm);
    const now = wanted(), key = JSON.stringify(now);
    if (key === taken) return;
    ready = false; joined = new WeakSet(); root.removeFromParent();
    await man.shooter.wear({ held: now.id, gloves: null, weapons: [now] }); man.shooter.settle(now.id);
    // What is on it may still be on its way
    const on = () => { const [mine] = man.shooter.kit.weapons; return ['sight', 'muzzle', 'grip', 'rail'].every(what => mine[what] === now[what]); };
    for (let i = 0; i < 200 && !on(); i++) await calm();
    man.shooter.settle(now.id); await calm();
    lift();
    taken = key; ready = fresh = true;
  }
  return {
    root, get doing() { return antics.doing; }, get person() { return man.actor.person; }, get stale() { return !!man && !making && JSON.stringify(wanted()) !== taken; },
    make: calm => making ??= make(calm).finally(() => making = null),
    // His materials for the lamps of a place
    async join({ place: { scene } }, camera) {
      if (!ready || joined.has(scene)) return;
      const mine = joined;
      both.copy(camera, false); both.layers.enable(HELD);
      const same = lamps.map(lamp => lamp.clone());   // he may be seen in another place meanwhile, so only his lamps go there
      scene.add(...same);
      try { await picture.compile(root, both, scene); await picture.upload([root], true); } finally { scene.remove(...same); }
      mine.add(scene);
    },
    leave() { root.removeFromParent(); fresh = true; },
    paint({ id, place: { scene } }, camera, dt) {
      if (!ready || !joined.has(scene)) { if (root.parent === scene) root.removeFromParent(); return null; }
      if (root.parent !== scene) scene.add(root);
      const half = tan(camera.fov * PI / 360) * camera.aspect;
      if (fresh) start(half);
      live(dt, half); put(camera, id);
      eye.copy(camera, false); eye.layers.set(HELD); eye.near = 0.3; eye.updateProjectionMatrix(); eye.updateMatrixWorld();
      return eye;
    }
  };
}
