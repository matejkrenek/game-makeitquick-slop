// The merchant between two floors, as he stands behind his counter: a figure with a shotgun in his hands, his eyes and his body follow whoever comes. Where he stands and what he sells is not here, see planShop() in maps/plan.js and shop.js
//   const merchant = createMerchant(stage);   await merchant.ready() before the first visit;   merchant.enter(plan) on every floor;   merchant.update(dt, person) in every picture;   merchant.nod() = something was bought
import { createDouble, createFigure } from 'engine';
import * as THREE from 'three';
import { BODY, FIGHTER } from '../duel/opponent.js';
import { START, wear } from '../duel/wardrobe.js';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { MERCHANT } from './maps/plan.js';

const HOLDS = 'pump-shotgun', WORN = { ...START, mask: 'operator', hood: '#1d1e20', hat: 'ushanka', cap: '#5d4330', top: 'puffer', shirt: '#3a3c2c', legs: 'cargo', trousers: 'night', shoes: 'combat', boots: '#201e1c' };
const { PI, atan2, exp, max, min, sin } = Math, TURNS = 0.55, LOWERED = -0.4, NOD = 0.7;   // radians he turns to the sides and holds the weapon down, s of a nod
const nothing = () => {}, silent = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };

export function createMerchant({ scene, picture, person: player }) {
  const root = new THREE.Group(), gaze = new THREE.Vector3();
  let making = null, man = null, here = false, nods = 0;
  root.visible = false; scene.add(root);
  async function make() {
    const actor = createDouble({ scene: root, person: { walls: [] }, picture, loop: { speed: 1 } }, { person: BODY }), { person } = actor, shooter = createShooter({ sfx: silent, weapons: [carried.find(w => w.id === HOLDS)] });
    await shooter.arm(actor, nothing);
    const figure = await createFigure(actor, FIGHTER);
    person.position.set(MERCHANT.at[0], 0, MERCHANT.at[1]); person.yaw = PI;
    for (let i = 0; i < 4; i++) person.update(0.25);
    figure.rise();
    root.traverse(o => { if (o.isPointLight) o.visible = false; });   // he never shoots, and one more lamp would make all materials again
    await wear(figure, WORN);
    man = { actor, person, shooter, figure };
    step(0.05); step(0.05);
    await picture.upload(root); await picture.compile(root, player.camera, scene);
  }
  const ready = () => making ??= make().then(() => { root.visible = here; }, e => { making = null; console.error(e); });
  function step(dt) {
    const { actor, person, shooter, figure } = man;
    person.update(dt); shooter.update(dt, actor);
    figure.pose(dt, shooter.gun.hands.arms);
    shooter.after(dt, actor);
    figure.draw(dt);
  }
  return {
    get here() { return here && !!man; },
    // While the lift goes to him. Without him one can still buy
    ready, enter(plan) { here = !!plan?.shop; root.visible = here && !!man; if (here && !man) ready(); },
    nod() { nods = NOD; },
    update(dt, to = player) {
      if (!root.visible || !dt) return;
      const { person, figure } = man, { x, z } = to.position, dx = x - person.position.x, dz = z - person.position.z, side = max(-TURNS, min(TURNS, atan2(dx, dz)));
      nods = max(0, nods - dt);
      person.yaw += (PI + side - person.yaw) * (1 - exp(-dt * 3));
      person.pitch = LOWERED - 0.25 * sin(PI * nods / NOD);
      figure.eyes?.look(gaze.set(x, to.position.y + (to.height ?? 1.6), z), true);
      step(dt);
    }
  };
}
