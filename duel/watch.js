// The player sees themselves from the outside in 1 v 1, with a dummy that only stands there and takes everything, and with a picture of how the moves of the body go over into each other. For tuning of animations.
// Players never get it, watch.players.js is in their page instead of this file, and it works only with the editors (developer mode of the engine).
// Who is seen is a second fighter led by the player exactly as a friend is led in a duel over the internet, so it is what a friend sees, only without the way there. The game itself goes on by the eyes of the player.
//   KEYS: P another view, O the dummy on and off, J the dummy in front of the player, M combos count on the dummy, U the chain of moves. The wheel = how far the camera is
import { dev } from 'engine';
import { Box3, PerspectiveCamera, Ray, Vector3 } from 'three';
import { FINISH } from '../arena/combo.js';
import { STRIKES } from '../arena/strikes.js';
import { PALE, LIME, WARM, RED, keycap, write } from '../ui/draw.js';
import { clear } from './brain.js';
import { WINDOW, createChain, doing } from './chain.js';
import { createOpponent } from './opponent.js';

// How it begins, the debug menu sets it before it opens the duel
export const training = { dummy: false, view: 'own', chain: false, combos: false };
export const VIEWS = { own: 'Own eyes', behind: 'From behind', front: 'From the front', side: 'From the side', still: 'Standing camera' };

const TURN = { behind: 0, front: Math.PI, side: Math.PI / 2 }, FAR = { behind: 2.6, front: 3, side: 3.4, still: 4.5 }, LEAST = 1.2, MOST = 9, LOST = 9, ROOM = 1.7, AHEAD = 0.5, ASIDE = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1];   // rad and m the camera is from the player, m the wheel goes to, m from which the standing camera comes nearer, m under which a wall is too near behind the camera and it goes aside, rad where it tries to, m in front of the player that is the middle of the view from the side
const LIES = 2.5, HEALS = 4, FLIES = 1.4;   // s the dummy lies, s after a hit it is healthy again, s for which it is measured how far a hit threw it
const NAMES = { walk: 'Walk', run: 'Run', rush: 'Start, stop', crouch: 'Crouch', lean: 'Lean', jump: 'Jump', dodge: 'Dodge', slide: 'Slide', lie: 'Lie', stagger: 'Stagger', shove: 'Push', kick: 'Kick', vault: 'Vault', wallrun: 'Wall run', floor: 'Fall', aim: 'Aim', hands: 'Hands busy' };
const PARTS = { pelvis: 'hips', chest: 'chest', head: 'head', arm: 'upper arm', fore: 'forearm', hand: 'hand', thigh: 'thigh', shin: 'shin', foot: 'foot' };
const FULL = 2.5;   // of the trace of a move (3d/moves/body.js of the engine) that fills its row

const nothing = () => {};
const silent = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing, room: nothing };

// shooter = of the player, begin() = the duel from its first round, or with the dummy when `training.dummy` says so
export function createWatch({ shooter, begin }) {
  const camera = new PerspectiveCamera(55, 1, 0.05, 250), chain = createChain(), box = new Box3(), ray = new Ray(), hit = new Vector3();
  const middle = new Vector3(), at = new Vector3(), side = new Vector3(), way = new Vector3(), spot = new Vector3(), from = new Vector3();
  let stage = null, foe = null, body = null, ground = null, room = null, double = null, making = null, worn = '', wait = 0, now = null, acts = [], shown = false, turn = 0, stands = false, aside = 0, wants = 0, hidden = 0, marks = [], blow = null, note = null, lies = 0, calm = 0, zoom = 1;
  let score = null;   // of combos on the dummy: { points, kills, best: the highest combo a kill came out of, last: { points, times, by } }
  const mirror = { at: () => now, due: () => acts.splice(0), counts: () => true, claim: nothing, led: true, human: true };

  // The second fighter is made when it is first wanted
  async function make() {
    const { surround, ...rest } = room;
    const made = await createOpponent(stage, { player: { each: nothing }, surround: nothing, ground, room: rest.room, under: rest.ground, floors: rest.floors, sfx: silent });
    made.figure.show(false);
    made.follow(mirror);
    await made.dress(shooter.kit);
    watch.move(room, ground, made);
    await stage.settle();
    made.shooter.faces = () => [foe.figure.one];   // whom the player pushes is there for the double too
    double = made;
  }
  const facing = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
  const own = () => training.view === 'own' || !double;

  function show(yes) {
    if (shown === yes) return;
    shown = yes;
    double.figure.show(yes);
    stands = false; turn = stage.person.yaw;
    if (yes) rise(); else stage.eyes = null;
  }
  function rise() { const { position: { x, z }, yaw } = stage.person; double.start({ x, z, yaw }); double.follow(mirror); worn = ''; wait = 0; acts = []; }

  // --- The camera
  const walls = () => stage.person.walls;
  // m to the first wall that way, `room` = how far from it one stays
  function free(origin, way, most, thick = 0) {
    let d = most;
    ray.origin.copy(origin); ray.direction.copy(way);
    for (const b of walls()) { box.copy(b).expandByScalar(thick); if (!box.containsPoint(origin) && ray.intersectBox(box, hit)) d = Math.min(d, hit.distanceTo(origin)); }
    return d;
  }
  const sees = (a, b) => { const d = a.distanceTo(b); return free(a, way.subVectors(b, a).divideScalar(d), d) >= d - 0.05; };
  // How far the camera can go that way, 0 = the player, or the dummy right there, would be behind a wall
  function spare(yaw, far) {
    way.set(Math.sin(yaw), 0, Math.cos(yaw));
    const d = free(middle, way, far, 0.12), { x, y, z } = foe.person.position;
    spot.copy(middle).addScaledVector(way, d);
    return sees(spot, at) && (!training.dummy || foe.person.position.distanceTo(at) > 3 || sees(spot, side.set(x, y + 1.2, z))) ? d : 0;
  }
  function film(real, { person }) {
    const { view } = training, p = person.position, k = 1 - Math.exp(-real * 12);
    at.set(p.x, p.y + 0.55 + 0.4 * person.height, p.z);
    if (middle.distanceTo(at) > 3) middle.copy(at); else { middle.x = at.x; middle.z = at.z; middle.y += (at.y - middle.y) * k; }
    if (view === 'side') { middle.x -= Math.sin(turn) * AHEAD; middle.z -= Math.cos(turn) * AHEAD; }   // whom the player strikes is in the picture too
    const far = FAR[view] * zoom;
    if (view === 'still') {
      hidden = stands && !sees(camera.position, at) ? hidden + real : 0;
      if (!stands || hidden > 0.4 || camera.position.distanceTo(middle) > LOST * Math.max(1, zoom)) { stands = true; hidden = 0; const yaw = person.yaw - 2.2; put(yaw + (ASIDE.find(off => spare(yaw + off, far) >= Math.min(ROOM, far)) ?? 0), 0.12, far); }
    } else {
      // Behind the back it goes right with the mouse, elsewhere it comes after, otherwise the picture would fly around
      const off = person.yaw - turn;
      turn = view === 'behind' ? person.yaw : turn + off * (1 - Math.exp(-real * 5));
      if (view === 'behind') aside = wants = 0;
      else {
        const yaw = turn + TURN[view], least = Math.min(ROOM, far);
        if (spare(yaw + wants, far) < least || wants && spare(yaw, far) > least * 1.2) wants = ASIDE.find(off => spare(yaw + off, far) >= least) ?? wants;
        aside += (wants - aside) * (1 - Math.exp(-real * 6));
      }
      put(turn + TURN[view] + aside, view === 'behind' ? 0.12 - person.pitch * 0.7 : 0.06, far, view === 'behind' ? 0.42 : 0);
    }
    if (view === 'behind') { camera.rotation.set(person.pitch * 0.8 - 0.06, person.yaw, 0, 'YXZ'); } else camera.lookAt(middle);
    if (camera.aspect !== person.camera.aspect) { camera.aspect = person.camera.aspect; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    stage.eyes = camera;
  }
  // The camera `far` m from the middle of the player: yaw 0 behind somebody who looks to -Z, up in rad, right = m over the shoulder
  function put(yaw, up, far, right = 0) {
    from.copy(middle);
    if (right) { side.set(Math.cos(yaw), 0, -Math.sin(yaw)); from.addScaledVector(side, Math.max(0, free(middle, side, right + 0.15, 0.12) - 0.15)); }
    up = Math.max(-0.35, Math.min(1.2, up));
    side.set(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up));
    camera.position.copy(from).addScaledVector(side, Math.max(0.5, free(from, side, far, 0.12)));
    camera.position.y = Math.max(stage.person.position.y > 0.2 ? 0.2 : 0.15, camera.position.y);
  }

  // --- The dummy
  const clean = () => { stage.blood?.clear(); foe.shooter.tidy(); };
  // anew = the training begins
  function dummy(anew = false) {
    if (anew) score = null;
    const { person } = stage, p = person.position, eye = [p.x, 1.2, p.z];
    let to = null;
    for (const far of [2.2, 1.5]) for (const off of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.5, -2.5, Math.PI]) {
      const x = p.x - Math.sin(person.yaw + off) * far, z = p.z - Math.cos(person.yaw + off) * far;
      if (!to && ground.flow.free(x, z) && clear(eye, [x, 1.2, z], ground.sight)) to = { x, z };
    }
    to ??= { x: p.x, z: p.z };
    foe.start({ ...to, yaw: facing(to, p) }); foe.mortal = true;
    note = null; lies = calm = 0; clean();
  }
  function tend(dt) {
    calm += dt;
    if (note && note.age < FLIES) { note.age += dt; const p = foe.figure.limp ? foe.figure.one.parts.pelvis : foe.person.position; note.far = Math.max(note.far, Math.hypot(p.x - note.x, p.z - note.z)); }
    if (foe.figure.limp) {
      if ((lies += dt) < LIES) return;
      const { x, z } = foe.person.position;
      foe.start({ x, z, yaw: facing({ x, z }, stage.person.position) }); foe.mortal = true; lies = 0; clean();
    } else if (calm > HEALS && foe.health < foe.whole) foe.heal();
  }

  const watch = {
    actions: { watchView: ['KeyP'], watchDummy: ['KeyO'], watchHere: ['KeyJ'], watchCombos: ['KeyM'], watchChain: ['KeyU'] },
    get training() { return dev.on && training.dummy; },
    get combos() { return watch.training && training.combos; },   // moves multiply the points of a kill as in a match
    get on() { return dev.on && !!stage; },
    get tunes() { return dev.on && (training.dummy || training.chain || training.view !== 'own'); },   // moves are looked at: T is free slow motion then, not Focus
    get double() { return double; },   // for tests
    chain, camera,
    // Once everything of the duel is there. place = the map
    join(s, parts) {
      stage = s; ({ foe, body, ground, place: room } = parts);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') watch.did('fire'); }));
      if (watch.training) making = make().catch(console.error);
    },
    move(place, land, one = double) { room = place; ground = land; one?.move({ ...place, old: [], surround: nothing }, land); },
    dummy,
    // The player began something with the hands, a kick or a shot
    did(what, seed) {
      if (what === 'fire') marks.push('shot');
      if (shown) acts.push({ what, weapon: shooter.kind.id, seed });
    },
    // The player hit the opponent, was = its health before
    hit(part, dead, strike, was) {
      marks.push('hit');
      if (!training.dummy) return;
      const { x, z } = foe.person.position, harm = Math.round(was - Math.max(0, foe.health));
      calm = 0;
      if (note && note.age < 0.03 && !strike) { note.harm += harm; note.left = Math.max(0, foe.health); note.dead ||= dead; return; }   // pellets of one shot
      note = { what: strike ? STRIKES[strike].name : shooter.kind.name, part: PARTS[part.split('_')[0]], harm, left: Math.max(0, foe.health), dead, x, z, far: 0, age: 0 };
    },
    // The dummy fell with combos on. by = one of FINISH or ''
    paid(points, times, by) { score = { points: (score?.points ?? 0) + points, kills: (score?.kills ?? 0) + 1, best: Math.max(score?.best ?? 1, times), last: { points, times, by } }; },
    // Somebody hit the player
    felt(...how) { blow = how; if (shown) double.figure.hit(...how); },
    // Before the shooter, which takes the wheel for itself
    before(s) {
      if (!dev.on || own() || shooter.slow || !s.input.wheel) return;
      zoom = Math.max(LEAST / 3, Math.min(MOST / 3, zoom * 1.12 ** Math.sign(s.input.wheel)));
      stands = false; s.input.wheel = 0;
    },
    // Once a picture, after the player and the opponent. state = where the player is, as it is told to a friend, down = lies there dead, alone = without a friend
    frame(dt, s, { state, down, alone }) {
      if (!dev.on || !alone) { watch.rest(); return; }
      const { pressed } = shooter;
      if (pressed(s, 'watchView')) { const ids = Object.keys(VIEWS); training.view = ids[(ids.indexOf(training.view) + 1) % ids.length]; stands = false; }
      if (pressed(s, 'watchChain')) training.chain = !training.chain;
      if (pressed(s, 'watchDummy')) { training.dummy = !training.dummy; begin(); return; }
      if (pressed(s, 'watchHere') && training.dummy) dummy();
      if (pressed(s, 'watchCombos') && training.dummy) { training.combos = !training.combos; score = null; shooter.combo.reset(); }
      if (training.dummy) tend(dt);
      if (training.view !== 'own' && !double) making ??= make().catch(e => { console.error(e); training.view = 'own'; making = null; });
      const outside = !own();
      if (double) show(outside);
      now = state;
      if (outside) {
        const { limp } = double.figure;
        if (down && !limp) double.die(...blow ?? ['chest', new Vector3(0, 0, 1)]); else if (!down && limp) rise();
        if (!down && (wait -= dt / s.loop.speed) <= 0) { wait = 0.2; const { kit } = shooter, key = JSON.stringify(kit); if (key !== worn) { worn = key; double.dress(kit); } }
        const { from: eye, way } = s.person.sightLine();
        eye.addScaledVector(way, 8);
        double.figure.one.brushed = body.one.brushed;
        double.update(dt, { x: eye.x, z: eye.z, eye: eye.y, chest: eye.y, down: false }, !down);
        film(dt / s.loop.speed, s);
      }
      // First person is put away in every picture, a new round brings it back
      if (outside) { s.person.hand.visible = false; body.show(false); } else if (!down) { s.person.hand.visible = true; body.show(true); }
      follow(dt, s, outside ? double.figure.one : body.one);
    },
    // Nobody is watched: a menu before the duel, a friend
    rest() { if (double) show(false); if (stage) stage.eyes = null; for (const one of [body?.one, double?.figure.one]) if (one) one.body.trace = null; },
    // Over the picture
    paint(g, w, h, s) {
      if (!watch.on) return;
      const outside = !!s.eyes;
      if (training.dummy || outside || training.chain) draw(g, h, outside);
    }
  };

  function follow(dt, { person }, one) {
    for (const other of [body.one, double?.figure.one]) if (other) other.body.trace = other === one && training.chain ? other.body.trace ?? {} : null;
    if (!training.chain) { if (chain.samples.length) chain.clear(); marks = []; return; }
    const { stand, ...moves } = one.body.trace;
    chain.feed(dt, { name: doing(person), rows: { ...moves, aim: person.aim, hands: shooter.busy ? 1 : 0 } });
    if (marks.length) { chain.samples.at(-1).marks.push(...marks); marks = []; }
  }
  function draw(g, h, outside) {
    const x = 10, wide = 150, name = 46, high = 9, line = 9.5, top = 20;
    const keys = [['P', training.view !== 'own' && !double ? 'It is being prepared…' : VIEWS[training.view] + (outside ? ', wheel: how far' : '')], ['O', training.dummy ? 'Dummy stands there' : 'Dummy is off'], ...training.dummy ? [['J', 'Dummy in front of me'], ['M', training.combos ? 'Combos count' : 'Combos are off']] : [], ['U', training.chain ? 'Chain of moves' : 'Chain is off'], ['T', shooter.slow ? `${shooter.slow} times slower` : 'Slow motion']];
    const { samples, time } = chain, rows = training.chain ? chain.rows() : [], told = training.dummy && note ? 22 : 0, scored = watch.combos && score ? 22 : 0;
    let y = top + 6 + keys.length * 12 + told + scored + rows.length * (high + 2) + 4;
    const steps = training.chain ? chain.steps.slice(-Math.max(1, Math.floor((h - 44 - y) / line))) : [];
    // All of it on one dark sheet, so that it can be read over any wall
    g.fillStyle = 'rgba(12,15,13,.66)'; g.beginPath(); g.roundRect(x - 5, top, name + wide + 10, y - top + steps.length * line, 3); g.fill();
    y = top + 8;
    for (const [key, text] of keys) { keycap(g, key, x, y); write(g, text, x + 16, y, { shadow: false }); y += 12; }
    if (told) {
      write(g, `${note.what}: ${note.part}, ${note.harm} harm`, x, y, { color: WARM, shadow: false });
      write(g, `${note.dead ? 'Down' : `${Math.round(note.left)} health left`}, thrown ${note.far.toFixed(1)} m`, x, y + 10, { color: note.dead ? RED : PALE, shadow: false });
      y += told;
    }
    if (scored) {
      const { points, kills, best, last } = score;
      write(g, `+${last.points}: combo ×${last.times.toFixed(1)}${last.by ? `, ${FINISH[last.by].short} ×${FINISH[last.by].times}` : ''}`, x, y, { color: LIME, shadow: false });
      write(g, `${points} points, ${kills} down, best ×${best.toFixed(1)}`, x, y + 10, { shadow: false });
      y += scored;
    }
    if (!samples.length || !training.chain) return;
    y -= 4;
    // One row for every move that changed the body in the last seconds: the higher, the more
    const to = t => x + name + wide - (time - t) / WINDOW * wide, first = y;
    for (const row of rows) {
      write(g, NAMES[row] ?? row, x, y + high / 2, { shadow: false });
      g.fillStyle = 'rgba(233,239,230,.1)'; g.fillRect(x + name, y, wide, high);
      const own = row === 'aim' || row === 'hands';
      g.fillStyle = own ? WARM : LIME;
      g.beginPath(); g.moveTo(to(samples[0].t), y + high);
      for (const { t, rows } of samples) g.lineTo(to(t), y + high - high * Math.min(1, (rows[row] ?? 0) / (own ? 1 : FULL)));
      g.lineTo(to(samples.at(-1).t), y + high); g.fill();
      y += high + 2;
    }
    for (const { t, marks } of samples) for (const m of marks) { g.fillStyle = m === 'hit' ? RED : PALE; g.fillRect(to(t) - 0.4, first, 0.8, y - first); }
    y += 5;
    // What was done one after another and how long it took, the newest at the bottom
    steps.forEach(({ name, time }, i) => { const color = i === steps.length - 1 ? LIME : PALE; write(g, name, x, y, { color, shadow: false }); write(g, `${time.toFixed(2)} s`, x + 92, y, { align: 1, color, shadow: false }); y += line; });
  }
  return watch;
}
