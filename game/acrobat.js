// The man behind the main menu: in front of the camera of flyover.js he kicks and flips in the air and never lands. He is dressed as the player is.
//   const acrobat = createAcrobat(stage); await acrobat.make(calm); await acrobat.join(map, camera) before { id, place } is seen with him; acrobat.paint(map, camera, dt) every picture of it, returns the camera that sees him or null
// He is drawn as things in the hand are, over the place, so he never gets into a wall. Lamps of the place shine on him and three of his own, which shine on nothing else
import { createDouble, createFigure } from 'engine';
import * as THREE from 'three';
import { BODY, FIGHTER } from '../duel/opponent.js';
import { wear } from '../duel/wardrobe.js';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { settings } from '../ui/settings.js';

const HELD = 1, X = 0.37, Y = -0.04, FAR = 2.65;   // layer of the engine, where the middle of him is: -1 to 1 of the picture, m from the camera
const COMES = 1.3;                                 // s he flies in at first
// From the middle of him, as the camera sees it: before him on the left, behind him on the right, from below
const LAMPS = [['#ffeccc', 9, [-1.7, 1.5, 1.5], 0.5, 4.2], ['#a8e6d2', 20, [1.5, 1.2, -1.6], 0.55, 3.6], ['#cfe4d8', 1.5, [0.6, -1.4, 1.6], 0.55, 3.6]];
// How strong they are in maps that are darker or lighter than most
const LIGHT = { port: 1.8, rooftop: 1.2, sawmill: 1.8, mall: 0.7 };
const nothing = () => {}, silent = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };
const { floor, min, tan, PI } = Math, ONE = new THREE.Vector3(1, 1, 1);

// flight.at(seconds) → poses = [turn, place] of each of its parts
function createFlight({ FPS, FRAMES, WIDE, parts, rest, frames }) {
  const bytes = Uint8Array.from(atob(frames), c => c.charCodeAt(0)), numbers = new Int16Array(bytes.buffer), still = [...rest], poses = [], moving = [];
  let n = 0;
  for (const [, turns, moves] of parts) {
    const q = new THREE.Quaternion(), p = new THREE.Vector3();
    if (turns) { moving.push([q, n, 4]); n += 4; } else q.fromArray(still.shift());
    if (moves) { moving.push([p, n, 3]); n += 3; } else p.fromArray(still.shift());
    poses.push([q, p]);
  }
  const row = [];
  return {
    poses,
    at(t) {
      const x = t * FPS % FRAMES, i = floor(x), k = x - i, a = i * WIDE, b = (i + 1) % FRAMES * WIDE;
      for (const [to, from, many] of moving) {
        for (let j = 0; j < many; j++) row[j] = (numbers[a + from + j] * (1 - k) + numbers[b + from + j] * k) / 16384;
        to.fromArray(row);
        if (many === 4) to.normalize();
      }
      return poses;
    }
  };
}

export function createAcrobat({ picture }) {
  const root = new THREE.Group(), eye = new THREE.PerspectiveCamera(), both = new THREE.PerspectiveCamera(), joined = new WeakSet();
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), place = new THREE.Matrix4(), back = new THREE.Matrix4(), hold = new THREE.Matrix4(), v = new THREE.Vector3();
  let man = null, making = null, time = 0, since = 0;
  eye.layers.set(HELD); both.layers.enable(HELD);
  const lamps = LAMPS.map(([color, power, from, angle, far]) => {
    const lamp = new THREE.SpotLight(color, power, far, angle, 0.7, 2);
    lamp.layers.set(HELD); lamp.userData.from = new THREE.Vector3(...from); lamp.userData.full = power; lamp.userData.air = 0;
    root.add(lamp, lamp.target);
    return lamp;
  });
  // Everything seen of him goes to the layer of things in the hand, new clothes too
  const lift = () => root.traverse(o => { if (o.isMesh && o.layers.mask === 1) { o.layers.set(HELD); o.frustumCulled = false; } });

  async function build(calm) {
    const body = new THREE.Group(), actor = createDouble({ scene: body, person: { walls: [] }, picture, loop: { speed: 1 } }, { person: BODY }), { person } = actor, shooter = createShooter({ sfx: silent, weapons: [carried[0]] });
    await shooter.arm(actor, nothing); await calm();
    const figure = await createFigure(actor, FIGHTER); await calm();
    const data = await import('./acrobat-flight.js');
    let dressed = null;
    settings.on(now => { dressed = wear(figure, now); dressed?.then?.(lift); });
    await dressed;
    for (let i = 0; i < 4; i++) person.update(0.25);
    figure.rise();
    shooter.update(0.05, actor); figure.pose(0.05, shooter.gun.hands.arms); shooter.after(0.05, actor); figure.draw(0.05);
    body.traverse(o => { if (o.isPointLight) o.visible = false; });
    root.add(body); lift(); root.updateMatrixWorld(true);
    return { flight: createFlight(data), ...bonesOf(body, data.parts) };
  }
  // Which thing every part of the flight is
  function bonesOf(body, parts) {
    const skeleton = {}, hand = body.children.find(o => o.children.some(c => c.name === 'arms')), gloves = hand.getObjectByName('arms').children.map(g => { const list = {}; g.traverse(o => { if (o.isBone) list[o.name] = o; }); return list; });
    const hips = body.getObjectByName('fighter').getObjectByName('Hips'), gun = hand.children.find(c => c.name !== 'arms' && c.type === 'Group');
    hips.traverse(o => { if (o.isBone) skeleton[o.name] = o; });
    const things = parts.map(([name]) => name === 'hip' ? hips : name.startsWith('gun ') ? gun : name.startsWith('R ') ? gloves[0][name.slice(2)] : name.startsWith('L ') ? gloves[1][name.slice(2)] : skeleton[name]);
    return { hips, things, parts, palms: { R: skeleton.RightHand, L: skeleton.LeftHand } };
  }
  // Puts a thing to a place in the world, whatever it hangs on
  function put(o, world) { back.copy(o.parent.matrixWorld).invert().multiply(world).decompose(o.position, o.quaternion, o.scale); o.updateMatrix(); o.matrixWorld.copy(world); }

  function pose(camera, id) {
    const { flight, hips, things, parts, palms } = man, poses = flight.at(time), [hip, middle] = poses[0], high = tan(camera.fov * PI / 360) * FAR, k = 1 - min(1, since / COMES), late = k * k * k;
    camera.getWorldQuaternion(turn);
    at.set((X + late * 1.5) * high * camera.aspect, (Y + late * 0.3) * high, -FAR);
    for (const lamp of lamps) { lamp.intensity = lamp.userData.full * (LIGHT[id] ?? 1); lamp.position.copy(at).add(lamp.userData.from).applyMatrix4(camera.matrixWorld); lamp.target.position.copy(at).applyMatrix4(camera.matrixWorld); }
    at.add(middle).applyMatrix4(camera.matrixWorld);
    parts.forEach(([name], i) => { if (i && !name.includes(' ')) { things[i].quaternion.copy(poses[i][0]); things[i].position.copy(poses[i][1]); } });
    root.updateMatrixWorld(true);
    put(hips, place.compose(at, turn.multiply(hip), ONE));
    hips.updateMatrixWorld(true);
    parts.forEach(([name], i) => { if (name.includes(' ')) put(things[i], hold.compose(poses[i][1], poses[i][0], ONE).premultiply(palms[name[0] === 'L' ? 'L' : 'R'].matrixWorld)); });
    root.updateMatrixWorld(true);
  }

  return {
    root, get ready() { return !!man; },
    make: calm => making ??= build(calm).then(m => man = m),
    // His materials for the lamps of a place
    async join({ id, place: { scene } }, camera) {
      if (!man || joined.has(scene)) return;
      joined.add(scene);
      both.copy(camera, false); both.layers.enable(HELD);
      scene.add(root); pose(camera, id);
      try { await picture.compile(root, both, scene); await picture.upload([root], true); } finally { if (root.parent === scene) root.removeFromParent(); }
    },
    leave() { root.removeFromParent(); since = 0; },
    paint({ id, place: { scene } }, camera, dt) {
      if (!man || !joined.has(scene)) return null;
      if (root.parent !== scene) scene.add(root);
      time += dt; since += dt;
      pose(camera, id);
      eye.copy(camera, false); eye.layers.set(HELD); eye.near = 0.3; eye.updateProjectionMatrix(); eye.updateMatrixWorld();
      return eye;
    }
  };
}
