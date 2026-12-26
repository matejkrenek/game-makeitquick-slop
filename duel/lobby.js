// Before a duel: the player and the opponent side by side beside the menu, both as they will come. Who waits for a friend stands there alone.
// With three the third one stands behind the two, in the gap between them, with four or two teams each has one more behind, with five both.
//   const lobby = createLobby(stage, { foes: () => [foe], body, shooter, rise, place: () => place });
//   lobby.stand() on a map, await lobby.calm() before they are first seen; lobby.live(dt, whether the opponents are there) in every picture while the game stands; lobby.paint(g, w, h, names of the opponents, of the player); lobby.leave() = the player is behind the own eyes again
import { PerspectiveCamera, Vector3 } from 'three';
import { pace } from 'engine';
import { NEW_MENU } from '../menu/switch.js';
import { write } from '../ui/draw.js';
import { createOutside } from './outside.js';
import { pairOf } from './pair.js';

const MENU = 0.41, HALF = 0.4, LOW = 0.045;   // of the height of the picture: how far right of the middle they stand, what they need to the edge, what is left under them for their names
const TURN = 0.4;   // rad they are turned to each other, so that a weapon is not before a face
const OVER = 1.98;   // m, of a name over a head
const SETTLE = 20, SPEND = 6;   // steps until they stand calm, ms for them in one picture: with five people all at once is a third of a second
const quiet = { wheel: 0, move: { x: 0, y: 0 }, down: () => false, hit: () => false };

export function createLobby(stage, { foes, body, shooter, rise, place }) {
  const { person } = stage, camera = new PerspectiveCamera(40, 1, 0.05, 250), calm = Object.create(stage, { input: { value: quiet }, pace: { value: 1, writable: true } }), outside = createOutside(person, body), at = new Vector3();
  let spots = null, both = true, still = 0;   // still = steps until they stand calm
  function step(dt, two) {
    const { eye, look, fov, left, right, back } = spots, all = foes(), wide = person.camera.aspect;
    outside(false);
    person.pitch = 0.06; for (const foe of all) foe.person.pitch = 0.06;
    person.update(dt, quiet.move, false, false);
    [person.position.x, person.position.z] = left; all.forEach(({ person: { position } }, i) => { [position.x, position.z] = i ? back[i - 1] : right; });   // whoever was running does not go on
    shooter.update(dt, calm);
    body.pose(dt, shooter.gun.hands.arms);
    for (const foe of all) foe.update(dt, { x: eye[0], eye: eye[1], z: eye[2], down: false }, false);
    shooter.after(dt, calm);
    body.draw(dt);
    if (two !== both) { both = two; for (const foe of all) foe.figure.show(two); }
    outside(true);
    camera.aspect = wide; camera.fov = fov;
    camera.position.set(...eye); camera.lookAt(...look);
    camera.setViewOffset(wide, 1, -Math.max(0, Math.min(MENU, wide / 2 - HALF)), LOW, wide, 1);   // the same in a picture of any width, so the one of the map (veil.js) fits
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    stage.loop.speed = stage.pace = 1;
    stage.eyes = camera;
  }
  const lobby = {
    camera,
    stand() {
      lobby.leave();
      const { eye, left, right, back } = spots = pairOf({ show: place().show, walls: place().walls, fighters: foes().length + 1 });
      rise([left, right, ...back].map(([x, z], i) => ({ x, z, yaw: Math.atan2(x - eye[0], z - eye[2]) + (back.length > 1 ? [TURN, -TURN, -TURN, TURN, 0] : [TURN, -TURN, 0])[i] })));
      both = true; still = SETTLE - 1;
      step(1 / 30, both);
    },
    // All that is left of taking their place, a few steps at a time
    async calm() { for (const rest = pace(); still > 0; await rest()) { still--; step(1 / 30, both); } },
    live(dt, two = both) {
      for (const from = performance.now(); still > 0 && performance.now() - from < SPEND;) { still--; step(1 / 30, both); }
      step(dt, two);
    },
    // Names at their feet, of those behind over their heads
    paint(g, w, h, names, me = 'You') {
      if (NEW_MENU || !spots || stage.eyes !== camera) return;   // there they are in the list beside
      for (const [who, [x, z]] of [[me, spots.left], ...both ? [[names[0], spots.right]] : []]) { at.set(x, 0, z).project(camera); write(g, who, (at.x + 1) / 2 * w, Math.min(h - 9, (1 - at.y) / 2 * h + 16), { font: 'big', align: 0.5, raw: true }); }
      if (both) for (const [i, [x, z]] of spots.back.entries()) { at.set(x, OVER, z).project(camera); write(g, names[i + 1], (at.x + 1) / 2 * w, (1 - at.y) / 2 * h, { font: names.length > 2 ? 'text' : 'big', align: 0.5, raw: true }); }
    },
    leave() { still = 0; outside(false); if (stage.eyes === camera) stage.eyes = null; }
  };
  return lobby;
}
