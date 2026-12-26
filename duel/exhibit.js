// The fighter in the Objects view: alone in an empty place he does by himself everything the player can, with the same code as in the duel.
// A click shoots him where he is clicked, with the weapon and by the rules chosen at the side
import { CLIMBS, STUNTS, WALLRUNS, createBlood, createDouble, createFigure, createGunfire, createSampler, scatter } from 'engine';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { STRIKES, toss } from '../arena/strikes.js';
import { WEAPONS, harmOf } from '../arena/waves.js';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { skins } from '../weapons/glock-19/grips.js';
import { createFall } from '../sound/fall.js';
import { createFlesh } from '../sound/flesh.js';
import { LISTS, settings } from '../ui/settings.js';
import { FIGHTERS } from '../range/fighters.js';
import { BODY, FIGHTER } from './opponent.js';
import { wear } from './wardrobe.js';

const AHEAD = { x: 0, y: -1 }, BACK = { x: 0, y: 1 }, REST = 0.8, LIES = 8, still = {};   // s of standing before a move is done again, s before he gets up when he was shot
const CLICK = 'Click him to shoot';
const RULES = { duel: 'As in a duel', never: 'Never', first: 'The first one' };   // which hit is deadly
const PLACES = { pelvis: 'Hips', chest: 'Chest', head: 'Head', arm: 'Upper arm', fore: 'Forearm', hand: 'Hand', thigh: 'Thigh', shin: 'Shin', foot: 'Foot' };
const WAYS = [AHEAD, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
const press = (...times) => t => times.some(from => t >= from && t < from + 0.1);
const at = (part, way, power = 1) => ({ part, way, power });

// keys(t) = what he does then: { move, run, aim, fire, crouch, lean, duck, lie, dodge, jump, space: the key of the jump as the player has it, so a flip in the air, stunt: id of one of stunts.js, turn: rad/s to the left, look: rad he looks up }. wall: [m in front, less than 0 = behind him, how deep, how high] something to go over, with 1 or -1 as the fifth one it is a long wall at his right or left, beside: a wall along the way, 1 = on the right, -1 = on the left, wallrun: id of one of wallrun.js, time: s after which it is done again, none = it goes on and on. start(figure, shooter) at the beginning, clumsy: what goes wrong in it, see person.js, busy: it lasts as long as the hands work
const shots = press(0.8, 1.25, 1.7), leap = press(0.3), slide = press(1.2);
const MOVES = [
  ['On the way', 'stand', 'Stand', {}],
  ['On the way', 'walk', 'Walk', { keys: () => ({ move: AHEAD }) }],
  ['On the way', 'back', 'Walk back', { keys: () => ({ move: { x: 0, y: 1 } }) }],
  ['On the way', 'aside', 'Walk aside', { keys: () => ({ move: { x: 1, y: 0 } }) }],
  ['On the way', 'slant', 'Walk aslant', { keys: () => ({ move: { x: -0.7, y: -0.7 } }) }],
  ['On the way', 'aimed', 'Walk while aiming', { time: 8, keys: t => ({ move: WAYS[Math.floor(t / 2) % 4], aim: true }) }],
  ['On the way', 'stop', 'Stop and go', { time: 7.2, keys: t => ({ move: t % 1.8 < 1.1 && WAYS[Math.floor(t / 1.8) % 4] }) }],
  ['On the way', 'turn', 'Turn on the spot', { time: 7, keys: t => ({ turn: [0, 1.2, 0, -2.6, 0, 6, 0][Math.floor(t)] }) }],
  ['On the way', 'run', 'Run', { keys: () => ({ move: AHEAD, run: true }) }],
  ['On the way', 'slide', 'Slide', { time: 3.4, keys: t => ({ move: t < 1.3 && AHEAD, run: t < 1.3, duck: slide(t) }) }],
  ['On the way', 'slide-on', 'Slide and run on', { time: 3.4, keys: t => ({ move: AHEAD, run: true, duck: slide(t) }) }],
  ['On the way', 'slide-aside', 'Slide aside', { time: 3.4, keys: t => ({ move: { x: 1, y: 0 }, run: true, duck: slide(t) }) }],
  ['On the way', 'slide-chain', 'Slide, jump, slide', { time: 4.2, keys: t => ({ move: AHEAD, run: true, duck: press(1.2, 1.85)(t), jump: press(1.6)(t) }) }],
  ...[['right', 'to the right', WAYS[1]], ['left', 'to the left', WAYS[3]], ['ahead', 'ahead', AHEAD], ['behind', 'back', BACK]].map(([id, name, move]) => ['On the way', 'dodge-' + id, 'Dodge ' + name, { time: 1.7, keys: t => ({ move: t > 0.45 && t < 0.8 && move, dodge: press(0.5)(t) }) }]),
  ['On the way', 'dodge-run', 'Dodge on the run', { time: 2.6, keys: t => ({ move: t > 1 && t < 1.35 ? WAYS[1] : t < 2.2 && AHEAD, run: t < 2.2, dodge: press(1.02)(t) }) }],
  ['On the way', 'dodge-slide', 'Dodge, slide and run on', { time: 3, keys: t => ({ move: AHEAD, run: true, dodge: press(0.8)(t), duck: press(1)(t) }) }],
  // From where they stand and on the run, those to a side both ways
  ...Object.values(STUNTS).filter(({ of }) => of !== 'wall').flatMap(({ id, name, of, way, time = 1.4 }) => [[id, name, { time: time + 0.9, keys: t => ({ stunt: press(0.4)(t) && id }) }], [id + '-run', name + ' on the run', { time: time + 2.1, keys: t => ({ move: way === 'back' ? BACK : way === 'aside' ? WAYS[3] : AHEAD, run: way !== 'back', jump: of === 'flip' && press(1.1)(t), stunt: press(of === 'flip' ? 1.18 : 1.1)(t) && id }) }]]).map(([id, name, how]) => ['Rolls and flips', id, name, how]),
  ...[['roll-front', 'over a crate', [0.9, 0.9, 0.9]], ['roll-front', 'up onto a crate', [0.9, 3, 0.9]], ['roll-tuck', 'over a low wall', [0.6, 0.35, 0.6]], ['roll-dive', 'over a wall', [3.4, 0.35, 1.05]], ['roll-back', 'over a crate', [-0.6, 0.9, 0.9]], ['roll-back-tuck', 'over a low wall', [-0.6, 0.35, 0.6]], ['roll-back', 'up onto a crate', [-0.6, 3, 0.8]]]
    .map(([id, where, wall]) => ['Rolls and flips', `${id}-${where.split(' ').join('-')}`, `${STUNTS[id].name}, ${where}`, { time: 2.9, wall, keys: t => id === 'roll-dive' ? { move: t < 2.4 && AHEAD, run: t < 2.4, stunt: press(0.65)(t) && id } : { stunt: press(0.4)(t) && id } }]),
  // Off a wall beside him on the run or from the spot, in front of him, and behind him
  ...Object.values(STUNTS).filter(({ of }) => of === 'wall').map(({ id, name, way, flips }) => ['Off a wall', id, name, way === 'aside'
    ? id === 'wall-side' ? { time: 2.4, wall: [0.9, 0.3, 3, 3, 1], keys: t => ({ move: t > 0.3 && t < 1 && WAYS[1], jump: press(0.65)(t), stunt: press(0.92)(t) && id }) } : { time: 2.8, wall: [0.75, 0.3, 3, 3, 1], keys: t => ({ move: t < 2.2 && { x: t < 1.05 ? 0.12 : 0, y: -1 }, run: t < 2.2, jump: press(0.8)(t), stunt: press(1)(t) && id }) }
    : way === 'back' ? { time: 2.6, wall: [3.5, 0.3, 3], keys: t => ({ move: t < 0.74 && (flips && t > 0.7 ? BACK : AHEAD), run: t < 0.74, jump: press(0.5)(t), stunt: press(0.72)(t) && id }) }
      : { time: 2.4, wall: [-1.5, 0.3, 3], keys: t => ({ move: t < 0.8 && BACK, jump: press(0.5)(t), stunt: press(0.75)(t) && id }) }]),
  // Along a wall, every way of it, those that go on both sides on both
  ...Object.values(WALLRUNS).flatMap(({ id, name, hand }) => [1, -1].filter(side => hand === 'wall' ? side < 0 : hand === 'out' ? side > 0 : true).map(side => ['Along a wall', id + (side < 0 && hand !== 'wall' ? '-left' : ''), name + (hand ? '' : side > 0 ? ', on the right' : ', on the left'), { time: 3.4, beside: side, keys: t => ({ move: t < 2.9 && AHEAD, run: t < 2.9, jump: press(1)(t), wallrun: press(1.06)(t) && id }) }])),
  // What goes wrong now and then, he gets up by himself after a while
  ...[['flip-front', 'back', AHEAD], ['flip-front', 'belly', AHEAD], ['flip-back', 'belly', BACK], ['flip-back', 'back', BACK], ['flip-side', 'side', WAYS[1]]].map(([id, onto, move]) => ['Falls', `${id}-${onto}`, `${STUNTS[id].name} onto ${onto === 'side' ? 'a' : 'the'} ${onto}`, { time: 4.2, clumsy: { flip: 1, onto: onto === 'side' ? 'back' : onto }, keys: t => ({ move: t < 0.5 && t > 0.3 && move, stunt: press(0.4)(t) && id, lie: press(2.8)(t) }) }]),
  ...[['vault-belly', 'Over a wall onto the belly', 'belly', [4, 0.3, 1], AHEAD, true], ['vault-slip', 'Over a wall onto the back', 'back', [4, 0.3, 1], AHEAD, true], ['vault-back-fall', 'Backwards over a wall onto the back', 'back', [-2, 0.35, 0.95], BACK, false]].map(([id, name, onto, wall, move, run]) => ['Falls', id, name, { time: 4.6, wall, clumsy: { vault: 1, onto }, keys: t => ({ move: t < 1.3 && move, run: run && t < 1.3, jump: press(0.65)(t), lie: press(3.2)(t) }) }]),
  // On the ground: the head goes first, so the way decides on what he lies
  ['Lying', 'lie', 'Lie down and get up', { time: 4, keys: t => ({ lie: press(0.4, 2.4)(t) }) }],
  ['Lying', 'lie-crawl', 'Crawl ahead', { time: 5, keys: t => ({ lie: press(0.3)(t), move: t > 1.1 && AHEAD }) }],
  ['Lying', 'lie-aside', 'Crawl aside, on a side', { time: 8, keys: t => ({ lie: press(0.3)(t), move: t > 1.1 && WAYS[t < 4.5 ? 1 : 3] }) }],
  ['Lying', 'lie-back', 'Crawl back, on the back', { time: 6, keys: t => ({ lie: press(0.3)(t), move: t > 1.1 && BACK }) }],
  ['Lying', 'lie-look', 'Look around on the spot', { time: 8, keys: t => ({ lie: press(0.3)(t), turn: t > 1.4 && t < 7.4 ? 1.05 : 0 }) }],
  ['Lying', 'lie-over', 'Roll over the ground', { time: 4.4, keys: t => ({ lie: press(0.3)(t), move: t > 1.3 && t < 2.2 ? WAYS[1] : t > 2.7 && t < 3.6 && WAYS[3], dodge: press(1.35, 2.75)(t) }) }],
  ['Lying', 'lie-dive', 'Dive on the run', { time: 4, keys: t => ({ lie: press(1.1)(t), move: (t < 1.3 || t > 2.6) && AHEAD, run: t < 1.3 || t > 2.6 }) }],
  ['Lying', 'lie-fall', 'Onto the back while walking back', { time: 4.4, keys: t => ({ lie: press(1, 3)(t), move: t < 1.3 && BACK, aim: t > 1.2 && t < 2.8, fire: press(1.7, 2.1)(t) }) }],
  ['Lying', 'lie-slide', 'Out of a slide onto the back', { time: 4.4, keys: t => ({ move: t < 1.3 && AHEAD, run: t < 1.3, duck: slide(t), lie: press(1.6, 3.2)(t) }) }],
  ['On the way', 'jump', 'Jump', { time: 1.8, keys: t => ({ jump: leap(t) }) }],
  ['On the way', 'leap', 'Jump on the run', { time: 2.6, keys: t => ({ move: t < 2.2 && AHEAD, run: t < 2.2, jump: press(1.1)(t) }) }],
  ['On the way', 'jumps', 'Jump again and again', { time: 6, keys: t => ({ space: t > 0.3 && t < 5 && t % 0.2 < 0.1 }) }],
  ['On the way', 'leaps', 'Jump again and again on the run', { time: 6, keys: t => ({ move: AHEAD, run: true, space: t > 1 && t < 5 && t % 0.2 < 0.1 }) }],
  ['On the way', 'vault', 'Over a wall on the run', { time: 2.6, wall: [4, 0.3, 1], keys: t => ({ move: t < 2.3 && AHEAD, run: t < 2.3, jump: press(0.65)(t) }) }],
  ['On the way', 'vault-step', 'Over a crate', { time: 3, wall: [2, 0.9, 0.9], keys: t => ({ move: t < 2.4 && AHEAD, jump: press(0.6)(t) }) }],
  ['On the way', 'vault-up', 'Up onto a crate', { time: 3, wall: [2, 3, 1.1], keys: t => ({ move: t < 1.5 && AHEAD, jump: press(0.6)(t) }) }],
  ['On the way', 'vault-slide', 'Over a wall and into a slide', { time: 3.6, wall: [4, 0.3, 1], keys: t => ({ move: AHEAD, run: true, jump: press(0.65)(t), duck: press(0.95)(t) }) }],
  ['On the way', 'vault-back', 'Backwards over a wall', { time: 3, wall: [-2, 0.35, 0.95], keys: t => ({ move: t < 2.3 && BACK, jump: press(0.6)(t) }) }],
  ['On the way', 'vault-back-up', 'Backwards up onto a crate', { time: 3.2, wall: [-2, 3, 1], keys: t => ({ move: t < 1.5 && BACK, jump: press(0.6)(t) }) }],
  ['On the way', 'vault-back-low', 'Backwards over a low wall', { time: 2.8, wall: [-2, 0.35, 0.55], keys: t => ({ move: t < 2.2 && BACK, jump: press(0.6)(t) }) }],
  ...Object.entries(CLIMBS).map(([id, { name }]) => { const run = id === 'climb-step', bare = id === 'climb-swing', at = run ? 0.65 : 0.6; return ['On the way', id, name, { time: 2.9, climb: id, wall: [run ? 3.6 : 1.5, 3, 2.3, bare ? 0.2 : 2.3], keys: t => ({ move: t < 1.6 && AHEAD, run: run && t < 1.6, jump: press(at)(t) }) }]; }),
  ['On the way', 'crouch', 'Crouch', { keys: () => ({ crouch: true }) }],
  ['On the way', 'low', 'Walk in a crouch', { keys: () => ({ crouch: true, move: AHEAD }) }],
  ['On the way', 'left', 'Lean left', { keys: () => ({ lean: -1, aim: true }) }],
  ['On the way', 'right', 'Lean right', { keys: () => ({ lean: 1, aim: true }) }],
  ...Object.entries(STRIKES).map(([id, { name }]) => [id.startsWith('kick') ? 'Kicks' : 'Pushes', id, name, id === 'kick-drop' ? { time: 3.6, keys: t => ({ move: t < 1.4 ? AHEAD : null, run: true, jump: press(1.1)(t), kick: t > 1.2 && t < 1.3 && id }) } : { time: 1.7, keys: t => ({ kick: t > 0.4 && t < 0.5 && id }) }]),
  ['Kicks', 'kick-run', 'Front kick on the run', { time: 2.4, keys: t => ({ move: AHEAD, run: true, kick: t > 1.1 && t < 1.2 && 'kick-front' }) }],
  ['Kicks', 'kick-fly', 'Front kick in a jump', { time: 2.6, keys: t => ({ move: AHEAD, run: true, jump: press(1.1)(t), kick: t > 1.25 && t < 1.35 && 'kick-front' }) }],
  ['Kicks', 'kick-three', 'Low, high and back', { time: 3, keys: t => ({ kick: t > 0.4 && t < 0.5 ? 'kick-low' : t > 0.8 && t < 0.9 ? 'kick-high' : t > 1.34 && t < 1.44 && 'kick-spin' }) }],
  ...Object.entries(STRIKES).filter(([, how]) => !how.crushes).map(([id, { name }]) => [id.startsWith('kick') ? 'Kicked' : 'Pushed', 'by-' + id, name, { time: STRIKES[id].floors ? 3.8 : 2.2, kicked: id }]),
  ['Kicked', 'by-behind', 'Knocked over from behind', { time: 3.8, kicked: 'kick-drop', behind: true }],
  ['Weapon', 'aim', 'Aim', { keys: () => ({ aim: true }) }],
  ['Weapon', 'aim-around', 'Aim up, down and around', { time: 9, keys: t => ({ aim: t > 0.4 && t < 8.4, look: t < 1 || t > 8 ? 0 : t < 5 ? 0.85 * Math.sin((t - 1) * Math.PI / 2) : 0, turn: t > 5.2 && t < 5.6 ? 3.4 : t > 6.4 && t < 7 ? -4.5 : 0 }) }],
  ['Weapon', 'shoot', 'Shoot', { time: 2.8, keys: t => ({ aim: t > 0.2 && t < 2.2, fire: shots(t) }) }],
  ['Weapon', 'reload', 'Reload', { busy: true, start: (figure, shooter) => shooter.perform('reload') }],
  ['Weapon', 'inspect', 'Look it over', { busy: true, start: (figure, shooter) => shooter.perform('inspect') }],
  ['Weapon', 'unload', 'Unload', { busy: true, start: (figure, shooter) => shooter.perform('unload') }],
  ...[['twice', 'Blink'], ['brows', 'Raise the brows'], ['narrow', 'Narrow the eyes'], ['aside', 'Look aside'], ['wide', 'Open wide']].map(([id, name]) => ['Eyes', 'eyes-' + id, name, { time: 2.4, start: figure => figure.eyes.do(id) }]),
  ['When he is hit', 'head', 'Head', { time: 1.8, hurt: at('head', [0, 0, 1]) }],
  ['When he is hit', 'chest', 'Chest', { time: 1.6, hurt: at('chest', [0, 0, 1]) }],
  ['When he is hit', 'arm', 'Shoulder', { time: 1.6, hurt: at('arm_R', [0, 0, 1]) }],
  ['When he is hit', 'leg', 'Leg', { time: 2, hurt: at('thigh_L', [0, 0, 1]) }],
  ['When he is hit', 'back', 'From behind', { time: 1.8, hurt: at('chest', [0.2, 0, -1]) }],
  ['When he falls', 'fall', 'Hit in the chest', { time: 4, fall: at('chest', [0, 0, 1], 1.3) }],
  ['When he falls', 'fall-head', 'Hit in the head', { time: 4, fall: at('head', [0.3, 0, 1], 1.3) }],
  ['When he falls', 'fall-run', 'On the run', { time: 4.5, keys: t => t < 1.2 ? { move: AHEAD, run: true } : still, fall: at('thigh_L', [0, 0, 1], 1.3), late: 1.2 }]
].map(([group, id, name, how]) => ({ group, id, name, ...how }));

export async function createExhibit() {
  const root = new Group(), nothing = () => {};
  const sfx = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };
  const actor = createDouble({ scene: root, person: { walls: [] }, picture: null, loop: { speed: 1 } }, { person: BODY }), { person, input } = actor, shooter = createShooter({ sfx, weapons: [carried[0]] });
  await shooter.arm(actor, nothing);
  const figure = await createFigure(actor, FIGHTER), place = new Vector3(), dust = createGunfire(root), ray = new Raycaster(), blood = createBlood(root);
  blood.follow(figure);
  const wall = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#77736a', roughness: 0.9 }));
  wall.castShadow = wall.receiveShadow = true; wall.visible = false; root.add(wall);
  let far = 2;   // m from whoever shoots at him
  const flesh = createFlesh({ play: (...how) => sounds?.play(...how), ear: () => ({ distance: far, pan: 0 }) });
  flesh.follow(figure);
  let weapon = carried[0], rule = 'duel', health = FIGHTERS.bot.health, shot = false, lies = 0, note = CLICK, sounds = null;   // shot = he fell because of a click
  settings.on(now => wear(figure, now));
  shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') figure.eyes.flinch(0.4); }));
  let move = MOVES[0], t = 0, free = 0, done = false, before = still;

  function begin() {
    input.clear(); before = still; t = free = 0; done = false;
    person.position.set(0, 0, 0); person.yaw = person.pitch = person.leaning = 0; person.crouching = false; person.stand(); person.clumsy = move.clumsy ?? {};
    figure.rise(); shooter.renew(); health = FIGHTERS.bot.health; if (shot) { note = CLICK; blood.clear(); } shot = false; lies = 0;
    for (let i = 0; i < 4; i++) person.update(0.25);
    person.walls.length = 0; wall.visible = !!(move.wall || move.beside); person.climbs = move.climb ? {} : null; person.climbAs = move.climb ?? null;
    if (move.wall) {
      const [near, deep, high, thick = high, side] = move.wall, { x, z } = person.position;
      wall.scale.set(side ? deep : 1.8, thick, side ? 16 : deep); wall.position.set(side ? x + side * (near + deep / 2) : x, high - thick / 2, side ? z - 6 : z - near - Math.sign(near) * deep / 2); person.solid(wall);
    }
    if (move.beside) { const { x, z } = person.position; wall.scale.set(0.3, 3, 24); wall.position.set(x + move.beside * 0.75, 1.5, z - 11); person.solid(wall); }
    move.start?.(figure, shooter);
  }
  // Every hit goes through here: hit = { point, normal, way }
  function struck(part, hit, power, deadly) {
    const { way, point: at = null, normal = null } = hit;
    if (deadly && !figure.limp) { input.clear(); figure.fall({ part, way, power: power * 1.3, at, normal }); shooter.letFall(way.clone().multiplyScalar(0.7).setY(0.6)); } else figure.hit(part, way, power, { at, normal });
  }
  // A shot from the eye of whoever looks at him
  function shoot(from, way) {
    const { id, name, data: { mechanics, shooting: { pellets } } } = weapon, speed = mechanics.bullet.speed / 1000, right = new Vector3(0, 1, 0).cross(way).normalize().negate(), up = right.clone().cross(way);
    if (!sounds) { sounds = createSampler({ room: 'range' }); sounds.prepare(); }
    sounds.play(mechanics.sounds?.fire ?? 'fire', {});
    const parts = new Set(), was = figure.limp;
    let harm = 0, last = null;
    for (const [x, y] of pellets ? scatter(pellets.count, pellets.spread) : [[0, 0]]) {
      ray.set(from, way.clone().addScaledVector(right, x).addScaledVector(up, y).normalize());
      const [found] = ray.intersectObjects(figure.targets, false);
      if (!found) continue;
      far = found.distance;
      const { part } = found.object.userData, normal = found.face.normal.clone().transformDirection(found.object.matrixWorld), hit = { point: found.point.clone(), normal, way: ray.ray.direction.clone(), speed };
      dust.hit({ ...hit, surface: 'cloth' });
      parts.add(part.split('_')[0]); harm += harmOf(id, part); last = part;
      const left = health - harm, deadly = rule === 'first' || rule === 'duel' && left <= 0;
      struck(part, hit, WEAPONS[id].push, deadly);
    }
    if (!last) { note = `${name}: missed`; return; }
    lies = 0;
    if (was) { note = `${name}: ${[...parts].map(p => PLACES[p]).join(', ')}`; return; }
    if (rule === 'duel') health = Math.max(0, health - harm);
    shot = figure.limp;
    note = `${name}: ${[...parts].map(p => PLACES[p]).join(', ')}, harm ${Math.round(harm)}${rule === 'duel' ? `, health ${Math.round(health)}` : ''}`;
  }
  const fall = createFall((id, values) => sounds?.play(id, { ...values, distance: far }));
  figure.onThud = fall.thud;
  return {
    targets: figure.targets, partOf: part => ({ name: PLACES[part.split('_')[0]], note: `${Math.round(harmOf(weapon.id, part))}${weapon.data.shooting.pellets ? ' a pellet' : ''} of ${FIGHTERS.bot.health}` }),   // what bullets meet and how much they take there
    root, figure, blood, shoot, get note() { return note; }, size: [1, 1.8, 1], at: place, moves: MOVES.map(({ id, name, group }) => ({ id, name, group })),
    choices: [
      { name: 'Shoot him with', first: true, options: carried.map(({ id, name }) => ({ id, name })), get: () => weapon.id, pick(id) { weapon = carried.find(w => w.id === id); } },
      { name: 'Deadly hit', first: true, options: Object.entries(RULES).map(([id, name]) => ({ id, name })), get: () => rule, pick(id) { rule = id; health = FIGHTERS.bot.health; } },
      { name: 'Ski mask', options: Object.entries(LISTS.hood).map(([id, name]) => ({ id, name })), get: () => settings.now.hood, pick: id => settings.set('hood', id) },
      { name: 'Gloves', options: skins, get: () => shooter.gun.skin.now.id, pick: id => shooter.gun.skin.pick(id) }
    ],
    play(id) { blood.clear(); move = MOVES.find(m => m.id === id); begin(); },
    // camera = the one who looks at him, he looks back now and then
    update(dt, camera = null) {
      figure.eyes.look(camera?.position ?? null);
      dust.update(dt);
      if (shot) { lies += dt; if (lies > LIES) begin(); } else t += dt;
      free = move.busy && !shooter.busy ? free + dt : 0;
      if (!shot && !figure.one.given && (move.time && t > move.time || free > REST)) begin();   // a blow is finished first
      const keys = move.keys?.(t) ?? still, hit = move.hurt ?? move.fall;
      if (hit && !done && !figure.limp && t > (move.late ?? 0.6)) {
        const way = new Vector3(...hit.way).normalize();
        done = true;
        struck(hit.part, { way }, hit.power, !!move.fall);
      }
      if (!figure.limp) {
        if (keys.jump && !before.jump) person.jump();
        if (keys.space && !before.space) person.wallJump(keys.move || undefined) || person.flip(keys.move || undefined) || person.jump();
        if (keys.kick && !before.kick) shooter.strike(keys.kick);
        if (move.kicked && !done && t > 0.6) { done = true; const how = STRIKES[move.kicked], way = new Vector3(0, 0, move.behind ? -1 : 1); figure.hit({ 'kick-high': 'head', 'kick-axe': 'head', 'kick-low': 'thigh_L', 'kick-sweep': 'shin_L' }[move.kicked] ?? 'chest', way, how.push, { blunt: true }); toss(person, way, how); }
        if (keys.lie && !before.lie) person.lie();
        if (keys.dodge && !before.dodge) person.dodge(keys.move || undefined);
        if (keys.stunt && !before.stunt) person.stunt(keys.stunt, { move: keys.move || undefined });
        if (keys.wallrun && !person.wallrun) person.wallRun(keys.wallrun);
        if (keys.duck && !before.duck) person.duck(); else if (!person.sliding && !person.vault && !person.stunting && !person.lying && !move.id.includes('slide')) person.crouching = !!keys.crouch;
        person.leaning = keys.lean ?? 0; person.yaw += (keys.turn ?? 0) * dt; person.pitch = keys.look ?? 0;
        input.press('fire', !!keys.fire); input.press('aim', !!keys.aim);
        person.update(dt, keys.move || undefined, !!keys.aim, !!keys.run);
        shooter.update(dt, actor);
      }
      before = keys;
      figure.pose(dt, shooter.gun.hands.arms);
      shooter.after(dt, actor);
      figure.draw(dt);
      dust.draw(); blood.update(dt); flesh.update(dt); fall.update(dt);
      place.copy(person.position);
    }
  };
}
