// The opponent of a duel: the fighter with the hands, the weapon and the controls of the player, moved by brain.js.
//   const foe = await createOpponent(stage, { surround, ground, room, under, onHit(part, dead, way), onFire() }); foe.start({ x, z, yaw }); foe.update(dt, { x, z, eye, chest, down }, thinks)
import { createDouble, createFigure } from 'engine';
import { Vector3 } from 'three';
import { harmOf } from '../arena/waves.js';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { settings } from '../ui/settings.js';
import { createBrain } from './brain.js';

const model = name => new URL(`../models/${name}.gltf.json`, import.meta.url);
// Both of them: how high the eyes are and how quickly they go
export const BODY = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 };
// tint = the colours of his clothes and skin until somebody changes them by figure.paint(). Four colours are camouflage, see 3d/dye.js of the engine
const spots = new URL('../models/fighter-spots.webp', import.meta.url);
export const FIGHTER = {
  model: model('fighter'), parts: model('dummy'), spots: { shirt: spots, trousers: spots },
  tint: { shirt: '#3a3b3d', trousers: ['#5d5743', '#3c4430', '#3c3127', '#191917'], boots: '#201e1c', cap: '#3a3c2c', face: '#9b6e59' }
};
const HEALTH = 100, PRESS = 0.09;   // s the finger stays on the trigger

export async function createOpponent(stage, { player, surround, ground, room, under, onHit = () => {}, onFire = () => {} }) {
  const actor = createDouble(stage, { person: BODY }), { person, input } = actor, place = new Vector3(), gaze = new Vector3();
  // Where he is heard from: quieter in the distance and from his side
  const from = () => {
    const p = place.copy(person.position).setY(person.position.y + 1.2).applyMatrix4(stage.camera.matrixWorldInverse), far = p.length();
    return { vol: 1 / (1 + (far / 7) ** 1.3), pan: far > 0.01 ? 0.8 * p.x / far : 0 };
  };
  const shooter = createShooter({ room, ground: under, from, weapons: [carried[0]] }), brain = createBrain({ flow: ground.flow, solids: ground.sight, spots: ground.spots, level: settings.now.level });
  await shooter.arm(actor, surround);
  const figure = await createFigure(actor, FIGHTER);
  let health = HEALTH, press = 0;
  settings.on(now => { figure.paint('mask', now.hood); brain.level = now.level; });
  shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') onFire(); }));
  shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') figure.eyes?.flinch(0.4); }));
  figure.onThud = (part, speed) => shooter.sfx.play('dummy-fall', { force: Math.min(1, speed / 6) * (/pelvis|chest|head|thigh/.test(part) ? 1 : 0.55), distance: 1 });

  // The bullets of the player hit him
  player.each((gun, { id }) => {
    const fastest = gun.weapon.spec.bullet.speed / 1000;
    for (const mesh of figure.targets) gun.target(mesh, 'foam', { marks: 0, onHit: hit => struck(mesh.userData.part, hit, harmOf(id, mesh.userData.part, Math.min(1, hit.speed / fastest))) });
  });
  function struck(part, hit, harm) {
    if (figure.limp) { figure.hit(part, hit.way, 1); return; }
    if (!foe.mortal) return;
    health -= harm;
    const dead = health <= 0;
    if (dead) {
      input.clear();
      figure.fall({ part, way: hit.way.clone(), power: 1.3 });
      shooter.letFall(hit.way.clone().multiplyScalar(0.7).setY(0.6));
    } else {
      figure.hit(part, hit.way, 0.7);
      person.look((Math.random() - 0.5) * 60, 20 + 30 * Math.random());   // it hurts, the aim is gone for a moment
      const at = stage.person.position; brain.hear(at.x, at.z);
    }
    onHit(part, dead);
  }

  const foe = {
    actor, person, shooter, figure, brain,
    mortal: false,   // whether he can be hurt now
    get health() { return health; },
    // Another map, after the player came there. surroundings = as shooter.move() takes them, ground = its createGround()
    move(surroundings, ground) {
      person.walls.splice(0, Infinity, ...stage.person.walls);
      brain.move({ flow: ground.flow, solids: ground.sight, spots: ground.spots });
      shooter.move(surroundings);
    },
    start({ x, z, yaw }) {
      health = HEALTH; press = 0;
      input.clear(); brain.reset();
      person.position.set(x, 0, z); person.yaw = yaw; person.pitch = person.leaning = 0; person.crouching = false;
      person.update(0.25); person.update(0.25);
      shooter.renew();
      figure.rise();
    },
    // other = the player as seen from outside, thinks = false: he only stands there
    update(dt, other, thinks) {
      if (figure.limp) { figure.pose(dt, shooter.gun.hands.arms); shooter.after(dt, actor); figure.draw(dt); return; }
      let move = { x: 0, y: 0 }, aim = false, run = false;
      if (thinks && dt) {
        const { position: p, yaw, pitch } = person, { count, chamber, full } = shooter.load;
        const wish = brain.think(dt, { x: p.x, z: p.z, eye: p.y + person.height, yaw, pitch, aim: person.aim, rounds: count + chamber, full, busy: shooter.busy }, other);
        const s = Math.sin(yaw), c = Math.cos(yaw), k = person.sense / (1 + (person.zoom - 1) * person.aim);
        move = { x: wish.x * c - wish.z * s, y: wish.x * s + wish.z * c };
        ({ aim, run } = wish);
        person.look((yaw - wish.yaw) / k, (pitch - wish.pitch) / k);
        if (!person.sliding) person.crouching = wish.crouch;
        person.leaning = wish.lean;
        press = wish.fire ? PRESS : press - dt;
        input.press('fire', press > 0); input.press('aim', aim); input.press('load', wish.load);
      }
      figure.eyes?.look(gaze.set(other.x, other.eye, other.z), thinks && brain.sees);
      person.update(dt, move, aim, run);
      shooter.update(dt, actor);
      figure.pose(dt, shooter.gun.hands.arms);
      shooter.after(dt, actor);
      figure.draw(dt);
    }
  };
  return foe;
}
