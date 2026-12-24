// The fighter in the Objects view: alone in an empty place he does by himself everything the player can, with the same code as in the duel
import { createDouble, createFigure } from 'engine';
import { Group, Vector3 } from 'three';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { skins } from '../weapons/glock-19/grips.js';
import { LISTS, settings } from '../ui/settings.js';
import { BODY, FIGHTER } from './opponent.js';

const AHEAD = { x: 0, y: -1 }, REST = 0.8, still = {};   // s of standing before a move is done again
const press = (...times) => t => times.some(from => t >= from && t < from + 0.1);
const at = (part, way, power = 1) => ({ part, way, power });

// keys(t) = what he does then: { move, run, aim, fire, crouch, lean, duck, jump }. time: s after which it is done again, none = it goes on and on. start(figure, shooter) at the beginning, busy: it lasts as long as the hands work
const shots = press(0.8, 1.25, 1.7), leap = press(0.3), slide = press(1.2);
const MOVES = [
  ['On the way', 'stand', 'Stand', {}],
  ['On the way', 'walk', 'Walk', { keys: () => ({ move: AHEAD }) }],
  ['On the way', 'back', 'Walk back', { keys: () => ({ move: { x: 0, y: 1 } }) }],
  ['On the way', 'aside', 'Walk aside', { keys: () => ({ move: { x: 1, y: 0 } }) }],
  ['On the way', 'run', 'Run', { keys: () => ({ move: AHEAD, run: true }) }],
  ['On the way', 'slide', 'Slide', { time: 3.4, keys: t => ({ move: t < 1.3 && AHEAD, run: t < 1.3, duck: slide(t) }) }],
  ['On the way', 'jump', 'Jump', { time: 1.8, keys: t => ({ jump: leap(t) }) }],
  ['On the way', 'crouch', 'Crouch', { keys: () => ({ crouch: true }) }],
  ['On the way', 'low', 'Walk in a crouch', { keys: () => ({ crouch: true, move: AHEAD }) }],
  ['On the way', 'left', 'Lean left', { keys: () => ({ lean: -1, aim: true }) }],
  ['On the way', 'right', 'Lean right', { keys: () => ({ lean: 1, aim: true }) }],
  ['Weapon', 'aim', 'Aim', { keys: () => ({ aim: true }) }],
  ['Weapon', 'shoot', 'Shoot', { time: 2.8, keys: t => ({ aim: t > 0.2 && t < 2.2, fire: shots(t) }) }],
  ['Weapon', 'reload', 'Reload', { busy: true, start: (figure, shooter) => shooter.perform('reload') }],
  ['Weapon', 'inspect', 'Look it over', { busy: true, start: (figure, shooter) => shooter.perform('inspect') }],
  ['Weapon', 'unload', 'Unload', { busy: true, start: (figure, shooter) => shooter.perform('unload') }],
  ...[['twice', 'Blink'], ['brows', 'Raise the brows'], ['narrow', 'Narrow the eyes'], ['aside', 'Look aside'], ['wide', 'Open wide']].map(([id, name]) => ['Eyes', 'eyes-' + id, name, { time: 2.4, start: figure => figure.eyes.do(id) }]),
  ['When he is hit', 'chest', 'Chest', { time: 1.6, hurt: at('chest', [0, 0, 1], 0.7) }],
  ['When he is hit', 'arm', 'Shoulder', { time: 1.6, hurt: at('arm_R', [0, 0, 1], 0.7) }],
  ['When he is hit', 'leg', 'Leg', { time: 1.6, hurt: at('thigh_L', [0, 0, 1], 0.7) }],
  ['When he falls', 'fall', 'Hit in the chest', { time: 4, fall: at('chest', [0, 0, 1], 1.3) }],
  ['When he falls', 'fall-head', 'Hit in the head', { time: 4, fall: at('head', [0.3, 0, 1], 1.3) }],
  ['When he falls', 'fall-run', 'On the run', { time: 4.5, keys: t => t < 1.2 ? { move: AHEAD, run: true } : still, fall: at('thigh_L', [0, 0, 1], 1.3), late: 1.2 }]
].map(([group, id, name, how]) => ({ group, id, name, ...how }));

export async function createExhibit() {
  const root = new Group(), nothing = () => {};
  const sfx = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };
  const actor = createDouble({ scene: root, person: { walls: [] }, picture: null, loop: { speed: 1 } }, { person: BODY }), { person, input } = actor, shooter = createShooter({ sfx, weapons: [carried[0]] });
  await shooter.arm(actor, nothing);
  const figure = await createFigure(actor, FIGHTER), place = new Vector3();
  settings.on(now => figure.paint('mask', now.hood));
  shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') figure.eyes.flinch(0.4); }));
  let move = MOVES[0], t = 0, free = 0, done = false, before = still;

  function begin() {
    input.clear(); before = still; t = free = 0; done = false;
    person.position.set(0, 0, 0); person.yaw = person.pitch = person.leaning = 0; person.crouching = false;
    figure.rise(); shooter.renew();
    for (let i = 0; i < 4; i++) person.update(0.25);
    move.start?.(figure, shooter);
  }
  return {
    root, size: [1, 1.8, 1], at: place, moves: MOVES.map(({ id, name, group }) => ({ id, name, group })),
    choices: [
      { name: 'Ski mask', options: Object.entries(LISTS.hood).map(([id, name]) => ({ id, name })), get: () => settings.now.hood, pick: id => settings.set('hood', id) },
      { name: 'Gloves', options: skins, get: () => shooter.gun.skin.now.id, pick: id => shooter.gun.skin.pick(id) }
    ],
    play(id) { move = MOVES.find(m => m.id === id); begin(); },
    // camera = the one who looks at him, he looks back now and then
    update(dt, camera = null) {
      figure.eyes.look(camera?.position ?? null);
      t += dt;
      free = move.busy && !shooter.busy ? free + dt : 0;
      if (move.time && t > move.time || free > REST) begin();
      const keys = move.keys?.(t) ?? still, hit = move.hurt ?? move.fall;
      if (hit && !done && t > (move.late ?? 0.6)) {
        const way = new Vector3(...hit.way).normalize();
        done = true;
        if (move.fall) { input.clear(); figure.fall({ ...hit, way }); shooter.letFall(way.clone().multiplyScalar(0.7).setY(0.6)); } else figure.hit(hit.part, way, hit.power);
      }
      if (!figure.limp) {
        if (keys.jump && !before.jump) person.jump();
        if (keys.duck && !before.duck) person.duck(); else if (!person.sliding && !move.id.startsWith('slide')) person.crouching = !!keys.crouch;
        person.leaning = keys.lean ?? 0;
        input.press('fire', !!keys.fire); input.press('aim', !!keys.aim);
        person.update(dt, keys.move || undefined, !!keys.aim, !!keys.run);
        shooter.update(dt, actor);
      }
      before = keys;
      figure.pose(dt, shooter.gun.hands.arms);
      shooter.after(dt, actor);
      figure.draw(dt);
      place.copy(person.position);
    }
  };
}
