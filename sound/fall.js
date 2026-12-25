// What a limp body sounds like when it goes down: the ragdoll says every part that touches the ground, about twenty in a second, here they become one or two heavy landings of the trunk and a few dull limbs.
// `body-fall` and `limb-fall` are in cues.js.
//   const fall = createFall((id, values, at) => sfx.play(id, values)); figure.onThud = fall.thud;   every frame: fall.update(dt), by the time of the game, so that it is right in slow motion
const TRUNK = /^(pelvis|chest|neck|thigh|arm)/;   // hips and shoulders carry the weight, the chest itself often does not reach the ground
const APART = 0.34, LIMB = 0.13;                  // s after a landing of the trunk in which the rest of it belongs to the same one, s between limbs
const WAIT = 0.18;                                // s in which the trunk follows the hands. One that sinks down from a crouch comes too slowly to be told, it is heard then all the same
const FIRST = 1.5;                                // s of silence after which it is a new fall
const { max, min } = Math;

export function createFall(play) {
  let time = 0, trunk = -9, limb = -9, due = null;
  return {
    // part and speed in m/s as onThud of a figure gives them, at = where, only handed on
    thud(part, speed, at) {
      if (TRUNK.test(part)) {
        if (time - trunk < APART || speed < 0.9) return;
        // The first landing is always heavy, however slowly that one part came: the whole body is behind it
        const force = min(1, max(time - trunk > FIRST ? 0.75 : 0.3, 0.25 + speed / 5));
        trunk = limb = time; due = null;
        play('body-fall', { force }, at);
      } else if (!part.startsWith('foot')) {   // feet stood on the ground already
        const head = part === 'head';
        if (!due && speed > 2 && time - trunk > FIRST && !part.startsWith('shin')) due = { time: time + WAIT, at };
        if (speed < 1.5 || time - limb < LIMB) return;
        limb = time;
        play('limb-fall', { force: min(1, speed / 6) * (head ? 1 : 0.7), place: head ? 'head' : 'limb' }, at);
      }
    },
    update(dt) {
      time += dt;
      if (!due || time < due.time) return;
      const { at } = due;
      trunk = limb = time; due = null;
      play('body-fall', { force: 0.6 }, at);
    }
  };
}
