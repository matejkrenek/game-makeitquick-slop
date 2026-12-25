// What the player gets up from when the range begins: the Glock lies on the table with a few rounds and the picture slowly moves around it. Behind the loadout it lies there too.
//   const table = await layTable(stage); table.show(true); table.look(dt) every picture of the menu; table.leave() and then table.glide(dt) while the player gets up to the eyes of the person
import * as THREE from 'three';
import { loadModel } from 'engine';
import { glock19 } from '../weapons/glock-19/parts.js';

const TOP = 0.9825, FOV = 30, UP = 0.9;   // m, degrees, s it takes to stand up
const EYE = [-0.27, 1.39, -0.4], TO = [-0.235, 0.98, -0.83];   // the weapon is on the right, the menu on the left
const soft = k => k * k * (3 - 2 * k);

export async function layTable(stage) {
  const { scene, person } = stage, { camera, hand } = person, things = new THREE.Group(), box = new THREE.Box3(), from = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  let time = 0, left = 0;
  // Lies on the mat whatever way it is turned
  const lay = (o, x, z, turn) => {
    const g = new THREE.Group().add(o);
    o.rotation.set(...turn);
    g.updateMatrixWorld(true);
    box.setFromObject(g);
    g.position.set(x, TOP - box.min.y, z);
    things.add(g);
  };
  const [gun, ...rounds] = await Promise.all([glock19.model, ...Array(4).fill(glock19.round)].map(url => loadModel(url)));
  lay(gun.root, -0.13, -0.81, [0, Math.PI / 2 + 0.22, -Math.PI / 2]);
  rounds.forEach(({ root }, i) => i < 3 ? lay(root, -0.02 + i * 0.016, -0.87 + (i % 2) * 0.012, [Math.PI / 2, 0, i]) : lay(root, -0.2, -0.745, [0, 0.9, 0]));
  things.visible = false;
  scene.add(things);

  function look(dt) {
    time += dt;
    const a = Math.sin(time * 0.16) * 0.05, b = Math.sin(time * 0.11 + 1) * 0.018;
    camera.position.set(EYE[0] + a, EYE[1] + b, EYE[2] + Math.abs(a) * 0.3);
    camera.lookAt(...TO);
    camera.fov = FOV;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return {
    look,
    // on = the menu is seen, otherwise the person holds the weapon
    show(on) { things.visible = on; hand.visible = !on; if (on) { left = 0; look(0); } else person.place(); },
    leave() { from.at.copy(camera.position); from.turn.copy(camera.quaternion); left = UP; },
    // After the person moved: the picture is still on its way from the table to the eyes
    glide(dt) {
      if (left <= 0) return;
      left -= dt;
      const k = soft(Math.max(0, left / UP));
      things.visible = k > 0.45; hand.visible = !things.visible;
      camera.position.lerp(from.at, k); camera.quaternion.slerp(from.turn, k);
      camera.fov += (FOV - camera.fov) * k;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
  };
}
