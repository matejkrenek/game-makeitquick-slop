// The player fell and two others still fight: a camera behind one of them until the round ends. It turns slowly after them, because a restless picture makes people sick.
//   const spectate = createSpectate(stage, { body, walls: () => boxes }); spectate.follow(foe) begins or changes whom it follows; spectate.frame(real) in every picture after all moved; spectate.leave()
//   spectate.hold(whether the key that ends it is down) = true once it was pressed
import { PerspectiveCamera } from 'three';
import { free } from '../engine/3d/cameraman.js';
import { createOutside } from './outside.js';

const FAR = 2.7, UP = 0.24, OVER = 0.42, HIGH = 1.45, THICK = 0.14, TURN = 2.6, GOES = 9, { sin, cos, exp, atan2, max } = Math;   // m behind, rad from above, m over the right shoulder, m of the middle, m it stays from walls, how quickly it turns and goes after them (1/s)

export function createSpectate(stage, { body, walls }) {
  const camera = new PerspectiveCamera(58, 1, 0.05, 250), outside = createOutside(stage.person, body), at = { x: 0, y: 0, z: 0 };
  let who = null, yaw = 0, far = FAR, pressed = true;
  return {
    camera, get who() { return who; },
    follow(foe) { if (!who) pressed = true; who = foe; yaw = foe.person.yaw; far = FAR; const { x, y, z } = foe.person.position; Object.assign(at, { x, y, z }); },
    hold(down) { const yes = !!who && down && !pressed; pressed = down; return yes; },
    frame(dt) {
      if (!who) return;
      const { position: p, yaw: his } = who.person, k = 1 - exp(-dt * GOES);
      for (const i of ['x', 'y', 'z']) at[i] += (p[i] - at[i]) * k;
      const off = his - yaw;
      yaw += atan2(sin(off), cos(off)) * (1 - exp(-dt * TURN));
      const boxes = walls(), side = [cos(yaw), 0, -sin(yaw)], from = [at.x, at.y + HIGH, at.z], aside = max(0, free(boxes, from, side, OVER + THICK, THICK) - THICK);
      from[0] += side[0] * aside; from[2] += side[2] * aside;
      const way = [sin(yaw) * cos(UP), sin(UP), cos(yaw) * cos(UP)], room = max(0.5, free(boxes, from, way, FAR, THICK));
      far = room < far ? room : far + (room - far) * (1 - exp(-dt * 3));   // out of a wall at once, back slowly
      camera.position.set(...from.map((v, i) => v + way[i] * far));
      camera.lookAt(from[0] - way[0] * 4, from[1] - way[1] * 4 + 0.35, from[2] - way[2] * 4);
      camera.aspect = stage.person.camera.aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      outside(false); outside(true);
      stage.eyes = camera;
    },
    leave() { if (!who) return; who = null; outside(false); if (stage.eyes === camera) stage.eyes = null; }
  };
}
