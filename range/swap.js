// Changing weapons: the one in the hand goes down out of sight, the other one comes up from the same place.
//   const swap = createSwap(person, i => take weapon i); swap.to(1); swap.update(dt);   `on` while it lasts
import * as THREE from 'three';

const DOWN = 0.24, UP = 0.32, LOW = [0.12, -0.85, 0.05], TURN = [-0.9, 0.35, 0.2];   // s, then the place under the eyes in metres (right, up, back) and the angles there

export function createSwap(person, take) {
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), yaw = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(...TURN, 'YXZ'));
  let next = null, k = 0;
  const swap = {
    get next() { return next; },   // the one that comes up, null = the one in the hand stays
    stop() { next = null; k = 0; person.lay = null; },   // at once
    get on() { return next !== null || k > 0; },
    to(i) { next = i; },
    update(dt) {
      if (!swap.on) return;
      k = next !== null ? Math.min(1, k + dt / DOWN) : Math.max(0, k - dt / UP);
      // The place goes with the player, who may walk meanwhile
      yaw.setFromAxisAngle(Y, person.yaw);
      person.lay = k ? { at: at.set(...LOW).applyQuaternion(yaw).add(person.camera.position), turn: turn.copy(yaw).multiply(tilt), k } : null;
      if (k === 1 && next !== null) { take(next); next = null; }
    }
  };
  return swap;
}
