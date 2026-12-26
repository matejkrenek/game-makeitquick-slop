// A zombie in the Objects view: alone in an empty place it does everything it can in the game, with the same code (enemies.js), only somebody else says when.
// A click shoots it where it is clicked, with the weapon and by the rule chosen at the side. Every recording it is heard with has a name and a number, so that one can say which of them is wrong.
// A new kind or boss in waves.js is here by itself, only its own blows need a line in BLOWS_OF
import { createBlood, createGunfire, createSampler, scatter } from 'engine';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { carried } from '../range/weapons.js';
import { adaptive } from '../sound/cues.js';
import { takes } from '../sound/takes.js';
import { BLOWS, createEnemies } from './enemies.js';
import { SILL } from './maps/things.js';
import { BOSSES, CAST, CHARGE, KINDS, OVER, harmOf, madSpeed } from './waves.js';

export const ALL = { ...KINDS, ...BOSSES };
const LIES = 7, AHEAD = 7, ROOF = 3.1, WITHIN = 0.9, HOLDS = 0.42, FAR = 2.5, GLOCK = 'glock-19', SURE = 'ak-47';   // s before another one comes when it was shot, m to the player it goes after, m to the ceiling where there is one, m to what its hands reach for, the same when it holds it, m from which it is heard, a weapon that always tears off what it hits deadly
const CLICK = 'Click it to shoot', RULES = { game: 'As in the game', never: 'Never', first: 'The first one' };
const PLACES = { pelvis: 'Hips', chest: 'Chest', head: 'Head', arm: 'Upper arm', fore: 'Forearm', hand: 'Hand', thigh: 'Thigh', shin: 'Shin', foot: 'Foot' };
const LOOKS = { man: 'Man', clerk: 'Clerk', woman: 'Woman' };
const NAMES = { swipe: 'Swipe', grab: 'Grab', quick: 'Quick swipe', slam: 'Slam', low: 'From the ground', spit: 'Spit acid', swell: 'Swell and burst', loose: 'Tear out of the plaster', shock: 'Charge and shock metal', charge: 'Howl, run and ram', crash: 'Run into a wall', volley: 'Spit three at once', quake: 'Strike the ground', call: 'Call others', leap: 'Leap', snap: 'Bite', bark: 'Bark', shriek: 'Breathe in and scream', choke: 'Shot in the throat' };
const BLOWS_OF = { walker: ['swipe', 'grab'], crawler: ['low'], runner: ['quick'], broken: ['quick'], siren: ['shriek', 'choke', 'swipe'], cast: ['swipe', 'loose', 'quick'], spitter: ['spit', 'swipe', 'grab'], bloater: ['swell', 'swipe', 'grab'], shocker: ['shock', 'swipe', 'grab'], brute: ['slam', 'swipe'], surgeon: ['charge', 'crash', 'slam', 'swipe'], patient: ['quake', 'call', 'slam', 'swipe'], matron: ['volley', 'slam', 'swipe'], hound: ['leap', 'snap', 'bark'] };
const STILL = ['spit', 'swell', 'shock', 'volley', 'quake', 'call', 'charge', 'crash', 'shriek', 'choke'], TIMES = { swell: 5, shriek: 6.2, choke: 4, shock: 4, charge: 5, crash: 5.5 };   // those for which it does not stretch its arms out, s until they are done again
const FRONT = [0, 0, 1], words = p => PLACES[p.split('_')[0]];

// What it does: go(t) = share of its speed, turn(t) = rad/s, reach: arms out for the player, blow: one of BLOWS at 0.5 s, hold(t) = how much it holds the player, strikes: [[s, what of moves/undead.js]], on(one) at 0.7 s = something happens to it, gate and wall = how it comes, box: a thing in the way to climb, over: it hangs from a ceiling, alone: it does by itself what it does in the game, with the player so many m away, time: s after which it is done again, none = it goes on and on, fresh: with another body then
function movesOf(id) {
  const kind = ALL[id], crawls = id === 'crawler', { beast = false } = kind, arms = !crawls && !beast, go = () => 1, list = [], add = (group, id, name, how) => list.push({ group, id, name, ...how });
  const shot = (part, weapon, way = FRONT, kills = false) => ({ one, hit }) => hit(one, part, weapon, way, kills), off = (...parts) => ({ one, enemies }) => parts.forEach(p => enemies.tear(one, p, new Vector3(0.4, 0, 1).normalize(), 1));
  const kick = (id, way = FRONT, part = 'chest') => ({ one, enemies }) => { const way3 = { x: way[0], y: way[1], z: way[2] }; enemies.strike({ one, part, at: new Vector3().setFromMatrixPosition(one.frames[part]).toArray(), way: way3 }, id); };
  add('On the way', 'stand', 'Stand', {});
  add('On the way', 'walk', crawls ? 'Crawl' : kind.speed > 3 ? 'Run' : 'Walk', { go });
  if (beast) { add('On the way', 'trot', 'Trot', { go: () => 0.45 }); add('On the way', 'sneak', 'Sneak', { go: () => 0.2, low: 1 }); add('On the way', 'growl', 'Growl and stare', { low: 1 }); }
  if (arms) add('On the way', 'near', 'Close to the player', { go, reach: true });
  add('On the way', 'stop', 'Stop and go', { time: 6, go: t => t % 3 < 1.8 ? 1 : 0 });
  add('On the way', 'turn', 'Turn on the spot', { time: 6, turn: t => [0, 1.4, 0, -2.4, 0, 1][Math.floor(t)] ?? 0 });
  for (const b of BLOWS_OF[id] ?? ['swipe', 'grab']) add('Strikes', b, NAMES[b] ?? b, { blow: b === 'crash' ? 'charge' : b, reach: arms && !STILL.includes(b), time: TIMES[b] ?? BLOWS[b].time + 1.1, fresh: b in TIMES, ...b === 'crash' && { wall: [6, 0.3, 2.4] }, ...b === 'shock' && { wall: [1.6, 0.5, 0.9] } });
  if (arms && !kind.boss && id !== 'cast') add('Strikes', 'hold', 'Hold, bite and pull down', { reach: true, time: 4.6, hold: t => Math.max(0, Math.min(1, (t - 0.5) * 4, (3.9 - t) * 4)), strikes: [[1.2, { name: 'bite', time: 0.8, lands: 0.4 }], [2.1, { name: 'bite', time: 0.8, lands: 0.4 }], [3, { name: 'pull', time: 0.7, lands: 0.35 }]] });
  if (arms && !kind.boss && id !== 'siren' && id !== 'cast') add('On the way', 'mad', 'Mad from a siren', { go, on: ({ one, enemies }) => enemies.enrage([one.data.net]), time: 9, fresh: true });
  if (id === 'cast') {
    add('On the way', 'free', 'Run without the plaster', { go, bare: true, fresh: true });
    add('When it is hit', 'plaster', 'Bullets into the plaster', { go, on(all) { for (const part of ['chest', 'chest', 'chest', 'thigh_L']) shot(part, GLOCK)(all); }, time: 5, fresh: true });
    add('When it is hit', 'free-now', 'Half of the plaster is gone', { go, on({ one, enemies }) { enemies.casts.loosen(one); }, time: 6, fresh: true });
  }
  if (id === 'broken') {
    add('On the way', 'ceiling', 'Along the ceiling', { go, over: true });
    add('Strikes', 'ambush', 'Up, over the player and down', { alone: 5.5, time: 6.5, fresh: true });
    add('When it is hit', 'shot-down', 'Shot down from the ceiling', { go, over: true, on(all) { shot('chest', GLOCK)(all); shot('chest', GLOCK)(all); }, time: 6, fresh: true });
  }
  add('How it comes', 'ground', 'Out of the ground', { gate: { kind: 'ground' }, go, time: 5, fresh: true });
  add('How it comes', 'window', 'Through a window', { gate: { kind: 'window', into: 1.3 }, wall: [0.4, 0.3, SILL], go, time: 4, fresh: true });
  for (const [id, name, ...wall] of [['climb', 'Onto a table and down', 1.1, 1.3, 0.8], ['climb-high', 'Onto a high thing and down', 1.1, 1.3, 1.35], ['step', 'Onto a low thing and down', 1.1, 1.3, 0.45], ['over', 'Over a narrow thing', 1.1, 0.3, 0.9]]) add('How it comes', id, name, { box: true, wall, go, time: crawls ? 7.5 : kind.speed > 3 ? 4 : 5.5, fresh: true });
  for (const [part, name] of [['head', 'Head'], ['chest', 'Chest'], ['arm_R', 'Shoulder'], ['thigh_L', 'Leg']].slice(0, crawls ? 3 : 4)) add('When it is hit', 'hit-' + part.split('_')[0], name, { on: shot(part, GLOCK), time: 2.4, fresh: true });
  add('When it is hit', 'hit-back', 'From behind', { on: shot('chest', GLOCK, [0, 0, -1]), time: 2.4, fresh: true });
  add('When it is hit', 'kicked', 'Kicked away', { on: kick('kick-front'), time: 2.6, fresh: true });
  if (id === 'shocker') add('When it is hit', 'shorted', 'Its machine is shot', { on: ({ one, enemies }) => enemies.short(one), time: 5, fresh: true });
  if (crawls) add('When it is hit', 'stomped', 'Head stomped on', { on(all) { all.one.data.health = 1; kick('kick-stomp', [0, -1, 0], 'head')(all); }, time: 4, fresh: true });
  if (!crawls && kind.stagger > 0.2) { add('When it is hit', 'floored', 'Knocked over', { on: kick('kick-drop'), time: 4.2, fresh: true }); add('When it is hit', 'floored-behind', 'Knocked over from behind', { on: kick('kick-drop', [0, 0, -1]), time: 4.2, fresh: true }); }
  if (!kind.boss) { add('Without limbs', 'no-arm', beast ? 'Without a front leg' : 'Without an arm', { go: beast ? () => 0.6 : go, on: off('arm_L') }); add('Without limbs', 'no-arms', beast ? 'Without both front legs' : 'Without both arms', { go: beast ? () => 0.14 : go, on: off('fore_L', 'arm_R') }); }   // a boss keeps them until it falls
  if (!kind.boss && !crawls) { add('Without limbs', 'no-leg', beast ? 'Without a back leg' : 'Without a leg', { go: beast ? () => 0.6 : go, on: off('shin_R') }); add('Without limbs', 'no-legs', beast ? 'Without both back legs' : 'Without both legs', { go: beast ? () => 0.14 : go, on: off('thigh_L', 'shin_R') }); }
  add('When it falls', 'fall', 'Hit in the chest', { on: shot('chest', GLOCK, FRONT, true), time: 5, fresh: true });
  add('When it falls', 'fall-go', 'On the way', { go, on: shot('chest', GLOCK, FRONT, true), time: 5, fresh: true });
  add('When it falls', 'fall-head', 'Its head comes off', { on: shot('head', SURE, FRONT, true), time: 5, fresh: true });
  if (!crawls) add('When it falls', 'fall-leg', 'Its leg comes off', { go, on: shot('shin_L', SURE, FRONT, true), time: 5, fresh: true });
  add('When it falls', 'fall-back', 'From behind', { on: shot('chest', SURE, [0, 0, -1], true), time: 5, fresh: true });
  return list;
}

const PEOPLE = Object.keys(ALL).filter(id => !ALL[id].beast), BEASTS = Object.keys(ALL).filter(id => ALL[id].beast);
// [group, id of cues.js, name of its recordings, values, only for these kinds]
const SOUNDS = [
  ['Voice', 'zombie-groan', 'Groan', {}, PEOPLE], ['Voice', 'zombie-snarl', 'Snarl', {}, PEOPLE], ['Voice', 'zombie-howl', 'Howl', {}, PEOPLE], ['Voice', 'zombie-die', 'Last breath', {}, PEOPLE],
  ['Voice', 'hound-growl', 'Growl', {}, BEASTS], ['Voice', 'hound-snarl', 'Leap and bite', {}, BEASTS], ['Voice', 'hound-bark', 'Bark', {}, BEASTS], ['Voice', 'hound-whine', 'Whine', {}, BEASTS], ['Moves', 'hound-step', 'Paws', { force: 0.7 }, BEASTS],
  ['Voice', 'zombie-spit', 'Spit', {}, ['spitter', 'matron']], ['Voice', 'bloater-swell', 'Swell', {}, ['bloater']], ['Machine', 'defib-roll', 'Wheels', {}, ['shocker']], ['Machine', 'defib-hit', 'Bullet into it', {}, ['shocker']], ['Voice', 'shriek-breath', 'Breath', {}, ['siren']], ['Voice', 'shriek', 'Scream', {}, ['siren']], ['Voice', 'shriek-choke', 'Choke', {}, ['siren']],
  ['Moves', 'zombie-step', 'Step', { way: 'walk', force: 0.7 }, PEOPLE], ['Moves', 'zombie-step', 'Drag', { way: 'crawl', force: 0.7 }, PEOPLE], ['Moves', 'zombie-swing', 'Swing', {}, PEOPLE], ['Moves', 'zombie-step', 'Hand on the ceiling', { way: 'claw', force: 0.7 }, ['broken']], ['Moves', 'joints', 'Joints', {}, ['broken']], ['Moves', 'zombie-step', 'Step in plaster', { way: 'plaster', force: 0.7 }, ['cast']], ['Hits', 'plaster-hit', 'Into the plaster', {}, ['cast']], ['Hits', 'plaster-break', 'Plaster breaks', {}, ['cast']], ['Hits', 'plaster-land', 'Plaster lands', {}, ['cast']], ['Moves', 'dig', 'Dig'],
  ['Hits', 'body-hit', 'Bullet', { force: 0.6, place: 'body' }], ['Hits', 'gore', 'Tear', { size: 1 }], ['Hits', 'gore', 'Limb lands', { size: 0, force: 0.6 }], ['Hits', 'body-fall', 'Fall', { force: 0.9 }],
  ['Hits', 'quake', 'Ground', {}, ['surgeon', 'patient']], ['Hits', 'burst', 'Burst', {}, ['bloater']], ['Hits', 'acid-land', 'Acid', {}, ['spitter', 'bloater', 'matron']]
];
const cues = Object.fromEntries(Object.values(adaptive).flat().map(c => [c.id, c])), filesOf = l => takes[l.take]?.files.length ?? 0;
// The layer whose recordings are counted: the first one that is heard with these values
const mainOf = (cue, values) => cue.layers.find(l => l.take && Object.entries(l.when ?? {}).every(([k, v]) => values[k] === v));

export async function createExhibit(id) {
  const kind = ALL[id], root = new Group(), place = new Vector3(), ray = new Raycaster(), blood = createBlood(root), dust = createGunfire(root), handlers = new Map(), moves = movesOf(id);
  const person = { position: new Vector3(0, 0, -AHEAD), height: 1.7, walls: [], gait: { vx: 0, vz: 0 }, airborne: true };   // the player it is after, nobody sees them
  let sounds = null, ready = null, loud = true, heard = '', chosen = '';
  // --- Sounds. What it is heard with in the game and what was just played gets the same name
  const recordings = SOUNDS.filter(([, cue, , , only]) => cues[cue] && (!only || only.includes(id))).flatMap(([group, cue, name, more = {}]) => {
    const values = { ...cues[cue].test, voice: kind.voice, weight: kind.scale > 1.1 ? 1 : 0, ...more, distance: FAR }, main = mainOf(cues[cue], values), n = main ? filesOf(main) : 0;
    return Array.from({ length: n }, (_, i) => ({ id: `${name}-${i}`, name: `${name} ${i + 1}`, group, cue, main, values, n: i }));
  });
  function wake() {
    if (sounds) return;
    sounds = createSampler({ room: 'hall' }); ready = sounds.prepare();
    sounds.on(({ id: cue, values, notes }) => {
      if (cue.endsWith('-step')) return;   // there are too many of them
      const it = recordings.find(r => r.cue === cue && (r.values.size ?? values.size) === values.size && notes.some(p => p.take === r.main.take && p.n === r.n));
      if (it) heard = it.name;
    });
  }
  const play = (cue, values = {}, how) => { if (loud) sounds?.play(cue, { ...values, distance: FAR }, how); };
  async function sound(rid) {
    const { cue, values, n } = recordings.find(r => r.id === rid);
    chosen = rid; wake(); await ready;
    sounds.play(cue, values, { cue: { ...cues[cue], gap: 0, layers: cues[cue].layers.map(l => l.take ? { ...l, n: n % filesOf(l), vary: 0, loud: 0 } : l) } });   // always the same
  }

  // --- The same enemies as in the game. The weapons only say what their bullets do
  const shooter = { sfx: { play, fade: (...how) => sounds?.fade(...how) }, each(fn) { for (const { id, data } of carried) fn({ weapon: { spec: data.mechanics }, target(o, surface, { onHit }) { if (!handlers.has(o)) handlers.set(o, {}); handlers.get(o)[id] = onHit; } }, { id }); } };
  const none = () => {}, enemies = await createEnemies({ scene: root, person }, shooter, blood, {
    kinds: [id], most: 1, say: (cue, values) => play(cue, values), ear: () => ({ distance: FAR, pan: 0 }), onHurt: none, onHit: none, onKill: none, onBurst: none,
    powers: { harm: 1, throws: 1, blow: () => 1, boot: false, through: x => x, hit: none }
  });
  const wall = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#77736a', roughness: 0.9 })), looks = { name: kind.bodies[0], dye: 0, tone: 1 };
  wall.castShadow = wall.receiveShadow = true; wall.visible = false; root.add(wall);
  let move = moves[0], one = null, t = 0, done = false, shot = false, hangs = false, lies = 0, note = CLICK, weapon = carried[0], rule = 'game';   // shot = it fell because of a click

  function begin() {
    const { gate = {}, wall: thing } = move;
    enemies.enter({ area: { min: [-20, -20], max: [20, 20] } }); blood.clear(); t = lies = 0; done = shot = false;
    person.walls.length = 0; wall.visible = !!thing || !!move.over || !!move.alone; hangs = !!move.over;
    if (move.over || move.alone) {
      wall.scale.set(4, 0.06, 9); wall.position.set(0, ROOF + 0.03, 0);
      person.walls.push({ min: new Vector3(-20, ROOF, -20), max: new Vector3(20, ROOF + 0.4, 20) });
    }
    if (thing) {
      const [near, deep, high] = thing;
      wall.scale.set(1.8, high, deep); wall.position.set(0, high / 2, -near - (move.box ? deep / 2 : 0));
      person.walls.push({ min: new Vector3(-0.9, 0, wall.position.z - deep / 2), max: new Vector3(0.9, high, wall.position.z + deep / 2) });
    }
    if (enemies.defib) enemies.defib.metal = person.walls;
    one = enemies.add(id, { at: [0, 0], way: [0, -1], wide: 0, ...gate }, looks);
    one.data.pace = 1;
    if (move.bare || move.blow === 'quick' && one.data.crust) enemies.casts.loosen(one, false);
    if (move.alone) { person.position.set(0, 0, -move.alone); one.data.roof.again = 0.6; }
    enemies.update(1e-3, true, none);
    place.copy(one.position).setY(0);
  }
  // Instead of the way to the player
  function steer(one, dt) {
    const { data: d, position: at } = one, k = 1 - Math.exp(-dt * 6);
    one.reach = move.reach && !d.crawls ? 1 : 0; one.look = 0; one.hold = move.hold?.(t) ?? 0; enemies.carry(one);
    if (one.down) hangs = false;
    if (hangs) { one.over = 1; at.y = ROOF - OVER * one.scale; }
    if (move.reach || d.crawls && move.blow) (one.prey ??= new Vector3()).set(at.x - Math.sin(one.yaw) * (move.hold ? HOLDS : WITHIN), d.crawls ? 0.3 : 1.36, at.z - Math.cos(one.yaw) * (move.hold ? HOLDS : WITHIN)); else one.prey = null;   // as if the player stood there
    if (d.charge && !one.striking) {
      const wallAhead = move.wall && at.z < 0.6 - move.wall[0];
      one.manner.gait = 'run'; one.move(one.vx * (1 - k), one.vz + (-CHARGE.speed - one.vz) * k, dt);
      if (wallAhead) enemies.stopCharge(one, true); else if (!move.wall && (d.charge.t += dt) > 1.1) { enemies.stopCharge(one, false); enemies.blow(one, BLOWS.ram, 0); }
      return;
    }
    if (kind.beast) one.manner.hunch += ((move.low ?? 0) - one.manner.hunch) * k;
    if (!one.down) one.yaw += (move.turn?.(t) ?? 0) * dt;
    const x = -Math.sin(one.yaw), z = -Math.cos(one.yaw), speed = one.striking ? d.blow === BLOWS.leap && one.lift > 0 ? BLOWS.leap.speed[1] * 0.7 / (1 - d.slow) : 0 : (move.go?.(t) ?? 0) * (d.crawls ? Math.min(kind.speed, KINDS.crawler.speed) : d.rage > 0 ? madSpeed(kind.speed) : d.crust?.loose ? CAST.runs : kind.speed) * (1 - d.slow);
    if (move.box && !d.up && at.y < 0.05 && at.z < (kind.beast ? 0.72 : d.crawls || id === 'broken' ? 0.5 : 0.24) - move.wall[0] && at.z > -move.wall[0] - move.wall[1] && enemies.begin(one, x, z, 1.45)) { one.move(0, 0, dt); return; }
    if (d.thrown > 0 || one.down) { d.thrown -= dt; const slower = Math.exp(-dt * 2.6); one.move(one.vx * slower, one.vz * slower, dt); } else one.move(one.vx + (x * speed - one.vx) * k, one.vz + (z * speed - one.vz) * k, dt);
    if (move.box && (d.crawls || id === 'broken') && !d.up && !one.down && at.y > 0.3 && at.z < 0.1 - move.wall[0] - move.wall[1] && enemies.descend(one, x, z)) return;
    if (at.y > 0 && !hangs) enemies.fall(one, dt);
    for (const [from, how] of move.strikes ?? []) if (t - dt < from && t >= from) one.strike(how);
    if (move.blow && !done && t > 0.5) { done = true; enemies.blow(one, d.crawls && move.blow !== 'swell' ? BLOWS.low : BLOWS[move.blow], 0); }
  }
  // Something happens to it as a part of a move, its health stays as it is
  function hit(one, part, by, way, kills) {
    const { data: d } = one, { health } = d, to = new Vector3(...way), o = one.targets.find(o => o.userData.part === part), point = new Vector3(0, part === 'chest' ? 0.2 : part === 'head' ? 0.1 : -0.12, 0).applyMatrix4(one.frames[part]).addScaledVector(to, -0.1);
    d.health = kills ? 0.001 : Infinity;
    if (kills && d.crust) enemies.casts.bare(one, [part], to);
    handlers.get(o)[by]({ point, normal: to.clone().negate(), way: to, speed: carried.find(w => w.id === by).data.mechanics.bullet.speed / 1000 });
    if (!kills) d.health = health;
  }
  // A shot from the eye of whoever looks at it
  function shoot(from, way) {
    const { id: by, name, data: { mechanics, shooting: { pellets } } } = weapon, { data: d } = one, right = new Vector3(0, 1, 0).cross(way).normalize().negate(), up = right.clone().cross(way), parts = new Set(), whole = one.gone.size, was = one.limp, before = d.health;
    wake(); play(mechanics.sounds?.fire ?? 'fire', {});
    if (!was) d.health = rule === 'never' ? Infinity : rule === 'first' ? 0.001 : d.health;
    let harm = 0, shorted = false;
    for (const [x, y] of pellets ? scatter(pellets.count, pellets.spread) : [[0, 0]]) {
      ray.set(from, way.clone().addScaledVector(right, x).addScaledVector(up, y).normalize());
      const [found] = ray.intersectObjects(one.targets, false), [machine] = enemies.defib ? ray.intersectObjects(enemies.defib.targets.map(o => o.mesh), false) : [];
      if (machine && !(found?.distance < machine.distance)) { const o = enemies.defib.targets.find(o => o.mesh === machine.object); parts.add(o.what === 'machine' ? 'its machine' : 'its cart'); if (enemies.defib.struck(o, { point: machine.point, normal: machine.face.normal.clone().transformDirection(machine.object.matrixWorld) })) { enemies.short(one); shorted = true; } continue; }
      if (!found) continue;
      const { part } = found.object.userData, normal = found.face.normal.clone().transformDirection(found.object.matrixWorld), bullet = { point: found.point.clone(), normal, face: found.faceIndex, way: ray.ray.direction.clone(), speed: mechanics.bullet.speed / 1000 };
      dust.hit({ ...bullet, surface: 'foam' });
      parts.add(words(part)); harm += harmOf(by, part);
      handlers.get(found.object)[by](bullet);
    }
    if (rule === 'never' && !was) d.health = before;
    if (one.limp) { shot = shot || !was; lies = 0; }
    note = !parts.size ? `${name}: missed` : `${name}: ${[...parts].join(', ')}${was ? '' : `, harm ${Math.round(harm)}${rule === 'game' ? `, health ${Math.max(0, Math.round(d.health))}` : ''}`}${one.gone.size > whole ? ', it came off' : ''}${shorted ? ', it is shorted' : ''}`;
  }
  const several = kind.bodies.length > 1, groups = [...new Set(recordings.map(r => r.group))];
  begin();
  return {
    root, shoot, blood, enemies, at: place, size: [1, 1.85 * kind.scale, 1], targets: one.targets, get one() { return one; }, get note() { return heard ? `${note}. Heard: ${heard}` : note; }, recordings, sound,
    partOf: part => ({ name: words(part), note: `${Math.round(harmOf(weapon.id, part))}${weapon.data.shooting.pellets ? ' a pellet' : ''} of ${kind.health}` }),
    moves: moves.map(({ id, name, group }) => ({ id, name, group })),
    choices: [
      { name: 'Shoot it with', first: true, options: carried.map(({ id, name }) => ({ id, name })), get: () => weapon.id, pick(id) { weapon = carried.find(w => w.id === id); } },
      { name: 'Deadly hit', first: true, options: Object.entries(RULES).map(([id, name]) => ({ id, name })), get: () => rule, pick(id) { rule = id; } },
      ...several ? [{ name: 'Body', first: true, options: kind.bodies.map(id => ({ id, name: LOOKS[id] ?? id })), get: () => looks.name, pick(id) { looks.name = id; begin(); } }] : [],
      { name: 'Sounds of moves and shots', options: [{ id: true, name: 'On' }, { id: false, name: 'Off' }], get: () => loud, pick(on) { loud = on; wake(); } },
      ...groups.map(g => ({ name: `Sounds: ${g.toLowerCase()}`, options: recordings.filter(r => r.group === g), get: () => chosen, pick: id => { sound(id).catch(console.error); } }))
    ],
    play(id) { if (navigator.userActivation?.hasBeenActive) wake(); move = moves.find(m => m.id === id); note = CLICK; heard = ''; begin(); },
    update(dt) {
      if (dt <= 0) return;
      dust.update(dt);
      if (shot) { if ((lies += dt) > LIES) { note = CLICK; begin(); } } else if ((t += dt) > (move.time ?? Infinity)) { if (move.fresh || one.limp) begin(); else { t = 0; done = false; } }
      if (move.on && !done && t > 0.7 && !one.limp) { done = true; const { data: d } = one, { health } = d; d.health = Infinity; move.on({ one, enemies, hit }); if (!one.limp) d.health = health; }
      const x = -Math.sin(one.yaw), z = -Math.cos(one.yaw);
      if (!move.alone) person.position.set(one.position.x + x * AHEAD, 0, one.position.z + z * AHEAD);
      enemies.update(dt, true, move.alone ? null : steer);
      if (move.over) { wall.position.x = one.position.x; wall.position.z = one.position.z; }
      dust.draw(); blood.update(dt);
      if (!one.limp) place.copy(one.position).setY(0);
    }
  };
}
