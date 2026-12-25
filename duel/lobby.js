// Before a duel: the player and the opponent side by side beside the menu, both as they will come. Who waits for a friend stands there alone.
//   const lobby = createLobby(stage, { foe, body, shooter, rise, place: () => place });
//   lobby.stand() on a map; lobby.live(dt, whether the opponent is there) in every picture while the game stands; lobby.paint(g, w, h, name of the opponent); lobby.leave() = the player is behind the own eyes again
import { PerspectiveCamera, Vector3 } from 'three';
import { write } from '../ui/draw.js';
import { pairOf } from './pair.js';

const MENU = 0.41, HALF = 0.4, LOW = 0.045;   // of the height of the picture: how far right of the middle they stand, what they need to the edge, what is left under them for their names
const TURN = 0.4;   // rad they are turned to each other, so that a weapon is not before a face
const quiet = { wheel: 0, move: { x: 0, y: 0 }, down: () => false, hit: () => false };

export function createLobby(stage, { foe, body, shooter, rise, place }) {
  const { person } = stage, camera = new PerspectiveCamera(40, 1, 0.05, 250), calm = Object.create(stage, { input: { value: quiet }, pace: { value: 1, writable: true } }), layers = new Map(), at = new Vector3();
  let spots = null, both = true;
  // The own body is made for the eyes in its head: the world sees only its shadow, and other meshes of it are under the eyes. From the outside it is the other way round
  function outside(on) {
    for (const [o, mask] of layers) o.layers.mask = mask;
    layers.clear();
    if (on) for (const root of [person.hand, body.body.root]) root.traverse(o => {
      if (o.userData.inside) o.visible = false;   // body.draw() decides about it every time
      else { layers.set(o, o.layers.mask); o.layers.mask = 1; }
    });
  }
  const lobby = {
    camera,
    stand() {
      lobby.leave();
      const { eye, left, right } = spots = pairOf({ show: place().show, walls: place().walls }), [mine, his] = [left, right].map(([x, z], i) => ({ x, z, yaw: Math.atan2(x - eye[0], z - eye[2]) + (i ? -TURN : TURN) }));
      rise(mine, his);
      both = true;
      for (let i = 0; i < 20; i++) lobby.live(1 / 30);
    },
    live(dt, two = both) {
      const { eye, look, fov, left, right } = spots, wide = person.camera.aspect;
      outside(false);
      person.pitch = foe.person.pitch = 0.06;
      person.update(dt, quiet.move, false, false);
      [person.position.x, person.position.z] = left; [foe.person.position.x, foe.person.position.z] = right;   // whoever was running does not go on
      shooter.update(dt, calm);
      body.pose(dt, shooter.gun.hands.arms);
      foe.update(dt, { x: eye[0], eye: eye[1], z: eye[2], down: false }, false);
      shooter.after(dt, calm);
      body.draw(dt);
      if (two !== both) foe.figure.show(both = two);
      outside(true);
      camera.aspect = wide; camera.fov = fov;
      camera.position.set(...eye); camera.lookAt(...look);
      camera.setViewOffset(wide, 1, -Math.max(0, Math.min(MENU, wide / 2 - HALF)), LOW, wide, 1);   // the same in a picture of any width, so the one of the map (veil.js) fits
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      stage.loop.speed = stage.pace = 1;
      stage.eyes = camera;
    },
    // Names at their feet
    paint(g, w, h, name) {
      if (!spots || stage.eyes !== camera) return;
      for (const [who, [x, z]] of [['You', spots.left], ...both ? [[name, spots.right]] : []]) { at.set(x, 0, z).project(camera); write(g, who, (at.x + 1) / 2 * w, Math.min(h - 9, (1 - at.y) / 2 * h + 16), { font: 'big', align: 0.5 }); }
    },
    leave() { outside(false); if (stage.eyes === camera) stage.eyes = null; }
  };
  return lobby;
}
