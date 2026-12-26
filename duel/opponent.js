// The opponent of a duel: the fighter with the hands, the weapon and the controls of the player, moved by brain.js, or by another game: foe.follow({ led: true, human, at, due, counts, claim }), see friend.js. led = the other game says where he is and what he does, a friend or a bot of the host. The host's own bots have led: false: the brain moves them, but friend.js counts what hits them. human = a player, not a bot
//   const foe = await createOpponent(stage, { surround, ground, room, under, floors, onHit(part, dead, id of a strike, health before), onFire(), sfx: something else that plays his sounds }); foe.start({ x, z, yaw }); foe.update(dt, { x, z, eye, chest, down }, thinks)
// Bullets of the player hit him by themselves, those of anybody else after foe.meets(them) and strikes by foe.strike(hit, id, them), them = { shooter, person, side }. onHit gets it as the last one
import { STUNTS, WALLRUNS, createDouble, createFigure } from 'engine';
import { Vector3 } from 'three';
import { createCombo, moving } from '../arena/combo.js';
import { STRIKES, toss } from '../arena/strikes.js';
import { BLASTS, WEAPONS, blastId, blastOf, harmOf } from '../arena/waves.js';
import { FIGHTERS } from '../range/fighters.js';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { createFall } from '../sound/fall.js';
import { underfoot } from '../sound/grounds.js';
import { settings } from '../ui/settings.js';
import { createBrain } from './brain.js';
import { dazzled } from '../weapons/rail/beams.js';
import { wear } from './wardrobe.js';

const model = name => new URL(`../models/${name}.gltf.json`, import.meta.url);
// Both of them: how high the eyes are and how quickly they go
export const BODY = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 };   // speeds at the start, those of a fight are in range/fighters.js
// tint = the colours of his clothes and skin until somebody changes them by figure.paint(). Four colours are camouflage, see 3d/dye.js of the engine
const spots = new URL('../models/fighter-spots.webp', import.meta.url);
export const FIGHTER = {
  model: model('fighter'), parts: model('dummy'), spots: { shirt: spots, trousers: spots },
  tint: { shirt: '#2f3032', trousers: ['#5d5743', '#3c4430', '#3c3127', '#191917'], boots: '#201e1c', cap: '#3a3c2c', face: '#9b6e59' },
  lift: { face: 0.12, eyes: 0.25 }   // the eyes are seen under the cap in every hall
};
const SAFE = 3.4;     // m to who it shoots at with something that explodes
const PRESS = 0.09;   // s the finger stays on the trigger
const BUSY = 0.3, GIVE_UP = 0.9, REST = 0.04, STILL = { x: 0, y: 0 }, AHEAD = { x: 0, y: -1 };   // s the hands may finish what they do before a shot of the friend, s after which it is let be, s the finger is off between two

export async function createOpponent(stage, { player, surround, ground, room, under, floors, sfx, onHit = () => {}, onFire = () => {} }) {
  const actor = createDouble(stage, { person: BODY }), { person, input } = actor, place = new Vector3(), gaze = new Vector3();
  person.climbs = stage.person.climbs;
  // Where he is heard from: quieter in the distance and from his side
  const from = () => {
    const p = place.copy(person.position).setY(person.position.y + 1.2).applyMatrix4(stage.camera.matrixWorldInverse), far = p.length();
    return { vol: 1 / (1 + (far / 7) ** 1.3), pan: far > 0.01 ? 0.8 * p.x / far : 0 };
  };
  const shooter = createShooter({ room, ground: under, floors, from, sfx, fighter: 'bot', weapons: [carried[0]] }), brain = createBrain({ flow: ground.flow, solids: ground.sight, spots: ground.spots, lines: ground.lines, level: settings.now.level });
  const combo = shooter.combo = createCombo();
  await shooter.arm(actor, surround);
  const figure = await createFigure(actor, FIGHTER);
  const whole = () => FIGHTERS[friend?.human ? 'player' : 'bot'].health;   // a friend is a player
  let friend = null, led = false, health = whole(), press = 0, worn = null, todo = [], waited = 0, settled = false, off = 0;
  // The clothes somebody gave him by dress(), or those of this player
  const look = () => wear(figure, worn?.look ?? settings.now);
  // How much the light of the other one blinds him, `beam` = gun.beam.shines of that one
  const dazedBy = beam => beam?.kind === 'light' ? dazzled(beam.at.toArray(), beam.way.toArray(), [person.position.x, person.position.y + person.height, person.position.z], [-Math.sin(person.yaw) * Math.cos(person.pitch), Math.sin(person.pitch), -Math.cos(person.yaw) * Math.cos(person.pitch)]) : 0;
  settings.on(now => { look(); brain.level = now.level; });
  shooter.each(gun => gun.weapon.on(e => { if (e.name !== 'fire') return; onFire(); if (todo[0]?.what === 'fire') { todo.shift(); waited = 0; settled = false; off = REST; } }));
  shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') figure.eyes?.flinch(0.4); }));
  const fall = createFall((id, values) => shooter.sfx.play(id, { ...values, distance: 1, ground: underfoot({ ground: under, floors }, person) }));
  figure.onThud = fall.thud;

  // Whose bullets hit him
  const first = { shooter: player, person: stage.person, side: 'me', get combo() { return player.combo; } }, meets = by => by.shooter.each((gun, { id }) => {
    for (const mesh of figure.targets) gun.target(mesh, 'foam', { marks: 0, onHit: hit => struck(mesh.userData.part, hit, id, Math.min(1, hit.speed * 1000 / gun.weapon.spec.bullet.speed), by) });
  });
  meets(first);
  function struck(part, hit, id, share, by) {
    const power = WEAPONS[id].push * share, place = { at: hit.point, normal: hit.normal };
    if (figure.limp) { figure.hit(part, hit.way, power, place); return; }
    if (!foe.mortal || by.side === foe.side) return;
    const was = health;
    if (friend) { if (!friend.counts(by)) return; figure.hit(part, hit.way, power, place); onHit(part, false, null, was, by); friend.claim(part, id, share, hit.way.toArray(), by.combo?.play(), by); return; }   // the host counts, of others here is only a picture
    health -= harmOf(id, part, share);
    const dead = health <= 0;
    if (dead) {
      foe.die(part, hit.way, power, place);
    } else {
      figure.hit(part, hit.way, power, place);
      person.look((Math.random() - 0.5) * 60, 20 + 30 * Math.random());   // it hurts, the aim is gone for a moment
      const at = by.person.position; brain.hear(at.x, at.z);
    }
    onHit(part, dead, null, was, by);
  }

  // A strike from near, hit = as whomStrikes() of the engine gives it. A friend is thrown by the own game
  function strike({ part, at, way }, id, by = first) {
    const { push, fells } = STRIKES[id], to = new Vector3(way.x, way.y, way.z).normalize(), place = { at: new Vector3(...at), normal: to.clone().negate(), blunt: true };
    if (!foe.mortal || figure.limp || by.side === foe.side) return;
    const was = health;
    if (friend) { if (!friend.counts(by)) return; figure.hit(part, to, push, place); onHit(part, false, id, was, by); friend.claim(part, id, 1, to.toArray(), by.combo?.play(), by); return; }
    health -= harmOf(id, part);
    const dead = health <= 0;
    if (dead) foe.die(part, to, fells, place);
    else { figure.hit(part, to, push, place); toss(person, way, STRIKES[id]); const p = by.person.position; brain.hear(p.x, p.z); }
    onHit(part, dead, id, was, by);
  }

  // An explosion near him, blast = the id of its weapon, share = how much of it he gets. by = who shot it, he himself too
  function caughtBy(blast, share, way, by) {
    const id = blastId(blast), { push, fells } = BLASTS[blast], part = 'chest';
    if (!foe.mortal || figure.limp || by !== foe && by.side === foe.side) return;
    const was = health;
    if (friend) { if (!friend.counts(by)) return; figure.hit(part, way, push * share); if (by !== foe) onHit(part, false, null, was, by); friend.claim(part, id, share, way.toArray(), by === foe ? undefined : by.combo?.play(), by); return; }
    health -= harmOf(id, part, share);
    const dead = health <= 0;
    if (dead) foe.die(part, way, fells);
    else { figure.hit(part, way, push * share); shaken(way, id, share); const p = by.person.position; brain.hear(p.x, p.z); }
    onHit(part, dead, null, was, by);
  }
  function shaken(way, id, share = 1) { const { throws, stun } = blastOf(id); toss(person, way, { throws: throws * share, stun: stun * share }); }

  // Everything the friend or a bot of the host does comes as it was done: where they are, then shots and work of the hands in their order
  function live(dt) {
    const s = friend.at();
    for (const act of friend.due()) if (STRIKES[act.what]) shooter.strike(act.what, act.seed); else if (STUNTS[act.what]) person.stunt(act.what, { seed: act.seed ?? 0 }); else if (WALLRUNS[act.what]) person.wallRun(act.what, { seed: act.seed ?? 0 }); else todo.push(act);   // legs do not wait for the hands
    if (s) { person.yaw = s.yaw; person.pitch = s.pitch; person.led = s; shooter.lit = s.beam; person.magnified = s.zoom ?? 0; }
    const [first] = todo;
    off -= dt;
    let fire = false;
    if (first) {
      waited += dt;
      const free = !shooter.busy && shooter.kind.id === first.weapon;
      if (!settled && waited > BUSY && (!free || first.what === 'fire' && !shooter.load.loaded)) { settled = true; shooter.settle(first.weapon); }
      if (first.what === 'fire') { fire = off <= 0; if (waited > GIVE_UP) { todo.shift(); waited = 0; settled = false; } }
      else if (free || waited > BUSY) { shooter.perform(first.what); todo.shift(); waited = 0; settled = false; }
    }
    if (todo.length > 6) todo.splice(0, todo.length - 6);
    const aim = !!s?.aim, run = !!s?.run;
    input.press('fire', fire); input.press('aim', aim);
    person.update(dt, run ? AHEAD : STILL, aim, run);
  }

  const foe = {
    actor, person, shooter, figure, brain, strike, caught: caughtBy, first, meets, combo,
    mortal: false,   // whether he can be hurt now
    side: 'foe',     // nobody of the same side hurts him, the player is 'me'
    holds: () => false,   // whether he must not shoot now, because a friend stands in the way
    get health() { return health; },
    heal() { health = whole(); }, get whole() { return whole(); },
    // A friend instead of the brain, null = the brain again
    follow(one) { const was = led; friend = one; led = shooter.dud = !!one?.led; if (one && was === led) return; shooter.prompt = led; person.led = null; todo = []; waited = 0; settled = false; input.clear(); if (!led) { person.magnified = 0; brain.reset(); } },
    get led() { return led; }, get human() { return !!friend?.human; },
    get worn() { return worn; },
    // It was hit, as friend.js says it
    startle(way, id, by) { if (led || figure.limp) return; if (STRIKES[id]) toss(person, way, STRIKES[id]); else if (blastOf(id)) shaken(way, id, 0.6); else person.look((Math.random() - 0.5) * 60, 20 + 30 * Math.random()); brain.hear(by.x, by.z); },
    // What he wears: the kit of a friend, or disguise.js. Until the first one he looks as this player. Ends when all of it is on him
    dress(kit) { worn = kit; return Promise.all([look(), shooter.wear(kit).catch(console.error)]); },
    // place = { at, normal } where the bullet came in, none = only the part is known
    die(part, way, power = 1, place = {}) {
      input.clear(); todo = [];
      figure.fall({ part, way: way.clone(), power: power * 1.3, ...place });
      shooter.letFall(way.clone().multiplyScalar(0.7).setY(0.6));
    },
    // Another map, after the player came there. surroundings = as shooter.move() takes them, ground = its createGround()
    move(surroundings, ground) {
      person.walls.splice(0, Infinity, ...stage.person.walls); person.climbs = stage.person.climbs;
      brain.move({ flow: ground.flow, solids: ground.sight, spots: ground.spots, lines: ground.lines });
      shooter.move(surroundings);
    },
    // Out of the map, for a match without him: nobody sees him and no bullet finds him
    leave() { foe.mortal = false; input.clear(); if (figure.limp) figure.rise(); figure.show(false); for (const mesh of figure.targets) mesh.layers.disableAll(); },
    // wakes = s: he lies there and gets up, out of the way he fell, see person.wake() of the engine
    start({ x, y = 0, z, yaw, wakes = 0 }) {
      health = whole(); press = waited = off = 0; settled = false; todo = []; person.led = null;
      for (const mesh of figure.targets) mesh.layers.set(0);
      input.clear(); brain.reset(); combo.clear();
      person.stand(); person.position.set(x, 0, z); person.yaw = yaw; person.pitch = person.leaning = 0; person.crouching = false;
      person.update(0.25); person.update(0.25);
      shooter.renew({ keep: true });
      if (worn) shooter.settle(worn.held);
      person.position.set(x, y, z);
      if (wakes) person.wake();
      figure.rise({ blend: wakes });
    },
    // other = the player as seen from outside, thinks = false: he only stands there
    update(dt, other, thinks) {
      if (figure.limp) { figure.pose(dt, shooter.gun.hands.arms); shooter.after(dt, actor); figure.draw(dt); return; }
      figure.eyes?.look(gaze.set(other.x, other.eye, other.z), thinks && brain.sees);
      if (led && thinks) {
        live(dt);
        finish(dt);
        return;
      }
      let move = { x: 0, y: 0 }, aim = false, run = false;
      if (thinks && dt) {
        const { position: p, yaw, pitch } = person, { count, chamber, full } = shooter.load;
        const wish = brain.think(dt, { x: p.x, y: p.y, z: p.z, eye: p.y + person.height, yaw, pitch, aim: person.aim, rounds: count + chamber, full, busy: shooter.busy, over: person.overThere, beside: person.wallThere, walling: !!person.wallrun, vaulting: !!person.vault, speed: person.speed, sliding: person.sliding, dodging: person.dodging, lying: !!person.lying, rising: !!person.lying && !person.lying.on, thrown: person.thrown, striking: !!person.striking, down: !!person.tumble, air: person.airborne, stunting: !!person.stunting, dazed: dazedBy(other.beam) }, other);
        const s = Math.sin(yaw), c = Math.cos(yaw), k = person.sense / (1 + (person.zoom - 1) * person.aim);
        move = { x: wish.x * c - wish.z * s, y: wish.x * s + wish.z * c };
        ({ aim, run } = wish);
        person.look((yaw - wish.yaw) / k, (pitch - wish.pitch) / k);
        if (!person.sliding && !person.vault && !person.lying) person.crouching = wish.crouch;
        const over = ({ x, z }) => ({ x: x * c - z * s, y: x * s + z * c });   // the same way as the controls have it
        if (wish.lie) person.lie();
        if (wish.dodge) person.dodge(over(wish.dodge));
        if (wish.slide && !person.sliding) person.duck();
        if (wish.jump) person.jump();
        if (wish.wall) person.wallJump(over(wish.wall));
        if (wish.flip) person.flip(over(wish.flip));
        if (wish.roll && person.dodge(over(wish.roll))) person.roll(over(wish.roll));
        if (wish.kick) shooter.strike(wish.kick);
        person.leaning = wish.lean;
        const risky = shooter.kind.blast && Math.hypot(other.x - p.x, other.z - p.z) < SAFE;   // its own grenade would get it too
        press = wish.fire && !risky && !foe.holds() ? PRESS : press - dt;
        input.press('fire', press > 0); input.press('aim', aim); input.press('run', run); input.press('load', wish.load);
      }
      person.update(dt, move, aim, run);
      finish(dt);
    }
  };
  function finish(dt) {
    combo.update(dt, { busy: moving(person) });
    fall.update(dt); shooter.update(dt, actor);
    figure.pose(dt, shooter.gun.hands.arms);
    shooter.after(dt, actor);
    figure.draw(dt);
  }
  return foe;
}
