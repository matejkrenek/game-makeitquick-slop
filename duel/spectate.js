// The player fell and two others still fight: a camera behind one of them until the round ends, or their own eyes. Behind them it turns slowly after them, because a restless picture makes people sick.
//   const spectate = createSpectate(stage, { body, walls: () => boxes }); spectate.follow(foe) begins or changes whom it follows; spectate.frame(real) in every picture after all moved; spectate.leave()
//   spectate.turn(whether the key that changes the view is down), spectate.eyes = whether it is through their eyes now. The choice stays for the next rounds
//   spectate.hold(whether the key that ends it is down) = true once it was pressed
//   spectate.pick(input, those who still fight): Fire goes to the next of them, Aim to the one before. spectate.paint(g, w, h, whether it can be ended) writes the keys into the corner
import { PerspectiveCamera, Quaternion } from 'three';
import { free } from '../engine/3d/cameraman.js';
import { createInside, createOutside } from './outside.js';
import { capWidth, keycap, measure, write } from '../ui/draw.js';
import { keys } from '../ui/keys.js';

const FAR = 2.7, UP = 0.24, OVER = 0.42, HIGH = 1.45, THICK = 0.14, TURN = 2.6, GOES = 9, WIDE = 58, { sin, cos, exp, atan2, max } = Math;   // m behind, rad from above, m over the right shoulder, m of the middle, m it stays from walls, how quickly it turns and goes after them (1/s), degrees it sees

// Who comes `step` places after `who` in a list, around its end. Who is not in it any more is followed by the first or the last one
export function besides(who, list, step) {
  const i = list.indexOf(who), n = list.length;
  return !n ? null : i < 0 ? list[step > 0 ? 0 : n - 1] : list[(i + step + n) % n];
}
// A key and what it does, from the right end
function press(g, key, text, right, y) { write(g, text, right, y, { align: 1 }); keycap(g, key, right - 4 - measure(text, 'small') - capWidth(key), y); }

export function createSpectate(stage, { body, walls }) {
  const camera = new PerspectiveCamera(WIDE, 1, 0.04, 250), outside = createOutside(stage.person, body), inside = createInside(), at = { x: 0, y: 0, z: 0 }, turn = new Quaternion();
  let who = null, yaw = 0, far = FAR, pressed = true, turned = true, eyes = false, clicked = true, back = true, others = false;   // others = there is somebody else to go to
  // The picture of this camera, figure = whose eyes it is, hand = theirs while they look through a scope
  function show(figure, hand = null) {
    camera.aspect = stage.person.camera.aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    outside(false); outside(true); inside(figure, hand);
    stage.eyes = camera;
  }
  const spectate = {
    camera, get who() { return who; }, get eyes() { return eyes && !!who && !who.figure.limp; },   // who fell is seen from behind
    follow(foe) { if (!who) { pressed = turned = clicked = back = true; others = false; } who = foe; yaw = foe.person.yaw; far = FAR; const { x, y, z } = foe.person.position; Object.assign(at, { x, y, z }); },
    hold(down) { const yes = !!who && down && !pressed; pressed = down; return yes; },
    turn(down) { if (who && down && !turned) { eyes = !eyes; far = FAR; } turned = down; },
    pick(input, men) {
      const next = input.down('fire'), last = input.down('aim'), step = (next && !clicked) - (last && !back), to = who && step ? besides(who, men, step) : null;
      clicked = next; back = last; others = men.some(foe => foe !== who);
      input.off('aim');   // where one press begins it, it would go on when the player stands again
      if (to && to !== who) spectate.follow(to);
    },
    paint(g, w, h, ends) {
      const lines = [[keys.name('shove'), spectate.eyes ? 'Third person' : 'First person'], ...ends ? [[keys.name('jump'), 'Skip']] : [], ...others ? [[keys.name('aim'), 'Previous player'], [keys.name('fire'), 'Next player']] : []];
      lines.forEach(([key, text], i) => press(g, key, text, w - 14, h - 16 - 16 * i));
    },
    frame(dt) {
      if (!who) return;
      const { position: p, yaw: his } = who.person, k = 1 - exp(-dt * GOES);
      for (const i of ['x', 'y', 'z']) at[i] += (p[i] - at[i]) * k;
      const off = his - yaw;
      yaw += atan2(sin(off), cos(off)) * (1 - exp(-dt * TURN));
      if (spectate.eyes) {
        const { scoped, glass } = who.person.see(camera), moved = who.actor.moved?.();   // the body moves the hands, the eyes go with it as in a replay
        if (moved) { camera.position.applyMatrix4(moved); camera.quaternion.premultiply(turn.setFromRotationMatrix(moved)); }
        camera.glass = glass;
        show(who.figure, scoped >= 0.5 ? who.person.hand : null);
        return;
      }
      const boxes = walls(), side = [cos(yaw), 0, -sin(yaw)], from = [at.x, at.y + HIGH, at.z], aside = max(0, free(boxes, from, side, OVER + THICK, THICK) - THICK);
      from[0] += side[0] * aside; from[2] += side[2] * aside;
      const way = [sin(yaw) * cos(UP), sin(UP), cos(yaw) * cos(UP)], room = max(0.5, free(boxes, from, way, FAR, THICK));
      far = room < far ? room : far + (room - far) * (1 - exp(-dt * 3));   // out of a wall at once, back slowly
      camera.position.set(...from.map((v, i) => v + way[i] * far));
      camera.lookAt(from[0] - way[0] * 4, from[1] - way[1] * 4 + 0.35, from[2] - way[2] * 4);
      camera.fov = WIDE; camera.glass = null;
      show(null);
    },
    leave() { if (!who) return; who = null; outside(false); inside(); if (stage.eyes === camera) stage.eyes = null; }
  };
  return spectate;
}
