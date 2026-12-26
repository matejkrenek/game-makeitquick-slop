// The end of a zombie game as a short film: the best moments of every player on this floor, then how everybody fell. Nothing of it is made again, it is what this browser saw (3d/replay.js of the engine).
//   const film = createFilm(stage, { shooter, body, blood, enemies, mates, sight: () => boxes, panes: () => glass of the map, nameOf: seat => name, waveOf: () => number of the wave, hush: yes => the music is silent });
//   film.record(dt, real) in every picture of a game after all moved; film.killed(one, points, how, who, shot) = somebody killed one, who = 'me' or the seat of another player, shot = by a bullet; film.fell(who, why), film.rose(who); film.gone(seat) = that player left; film.reset() = another game or another floor
//   film.waits = s until the last fall is over; film.start() = false when there is nothing to show; while film.on: film.frame(real) instead of the game, false = it is over, then film.stop(); film.paint(g, w, h); film.hold(whether the key that skips it is down)
// The best moments are put aside while the game goes on, a few pictures of it at a time. How views follow one another is in cuts.js, which moments are the best in moments.js
import { createCameraman, createReplay } from 'engine';
import { LatheGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, Quaternion, Vector2 } from 'three';
import { createInside } from '../duel/outside.js';
import { free, sees, smooth } from '../engine/3d/cameraman.js';
import { tr } from '../lang/index.js';
import { PALE, capWidth, keycap, measure, write } from '../ui/draw.js';
import { cast } from '../ui/cast.js';
import { keys } from '../ui/keys.js';
import { NEW_MENU } from '../menu/switch.js';
import { BEFORE, DIES, FELL, cutsOf, lengthOf, paceAt } from './cuts.js';
import { AFTER, MOST, createMoments, scenesOf } from './moments.js';

const { min, max, abs, hypot, atan2, sin, cos, PI } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); };
const QUIET = /^(player-hurt|brass|focus|combo|menu|crate|level|upgrade|wave|box)/;   // sounds that belong to the game and not to what happened
const STEP = 1 / 30, FADE = 0.3, BAR = 0.11, SECONDS = 7, NEAR = 7;   // SECONDS = that are always remembered, NEAR = m to others who may stand in the way of the camera
const RED = '#e8382c', FAST = 0.3, FLIGHT = 3;   // how much roll of the eyes in rad is still nice to look at, m to a zombie from which a bullet is followed
const PARTS = { chest: [0, 0.12, 0], head: [0, 0.12, -0.03], eyes: [0, 0.1, -0.24] };   // where that is, in m from the joint. Eyes are a bit before the face, so that nothing of it is seen
const GREY = 0.12, HEART = 0.92;                              // how much colour is left at the end of the last fall, s between two beats of the heart
const toward = (a, b, far) => { const d = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return a.map((v, i) => v + (b[i] - v) / d * far); }, mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), away = (a, b) => hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

export function createFilm(stage, { shooter, body, blood, enemies, mates, sight, panes = () => null, nameOf, waveOf, hush = () => {} }) {
  const { person } = stage, camera = new PerspectiveCamera(46, 1, 0.04, 200), held = new PerspectiveCamera(46, 1, 0.01, 6), shooters = new Set(), guns = new Set(), glassy = new WeakSet();
  held.layers.set(1);
  // Where the others are and what they see, by their seats
  const seen = new PerspectiveCamera(), turn = new Quaternion(), inside = createInside();
  function manOf({ foe }) {
    const { parts } = foe.figure.one, { scoped } = foe.person.see(seen), by = foe.actor.moved?.();
    if (by) { seen.position.applyMatrix4(by); seen.quaternion.premultiply(turn.setFromRotationMatrix(by)); }
    return { chest: parts.chest.toArray(), head: parts.head.toArray(), eye: seen.position.toArray(), turn: seen.quaternion.toArray(), fov: seen.fov, scoped };
  }
  const men = { take: () => Object.fromEntries(mates.list.map(m => [m.seat, manOf(m)])), copy: at => at, show() {} };
  // The bullet that the camera follows. It waits under the floor, so that nothing has to be made ready when it flies
  const bullet = new Mesh(new LatheGeometry([[0, -9], [4, -9], [4.5, -8.4], [4.5, 0], [4.2, 3.2], [3.3, 6.4], [1.9, 8.8], [0.7, 9.8], [0, 10]].map(([x, y]) => new Vector2(x / 900, y / 900)), 20).rotateX(PI / 2), new MeshStandardMaterial({ color: '#c98a4b', metalness: 0.9, roughness: 0.28, emissive: '#5a2c10', emissiveIntensity: 0.5 }));
  bullet.frustumCulled = false;
  const loud = shooter.sfx.play.bind(shooter.sfx);   // sounds of the film itself, the recording does not let others through
  const roots = () => [person.hand, body.body.root, ...body.targets, ...mates.list.flatMap(({ foe }) => [foe.person.hand, foe.figure.body.root, ...foe.figure.targets])];
  const replay = createReplay({ fighters: { me: { person, figure: body } }, roots: () => moving ?? roots(), loose: () => [...shooters].flatMap(s => s.dropped), seconds: SECONDS, extras: [enemies.crowd.tape, enemies.acid.tape, men] });
  let moving = null;   // the same for one picture
  const strewn = () => [blood, panes(), ...[...guns].map(gun => gun.bodies)].filter(Boolean);

  // Where a zombie was heard then, not where its head is now
  const placed = ([id, values, how]) => typeof how?.at === 'function' ? [id, values, { ...how, at: (p => p?.clone?.() ?? { ...p })(how.at()) }] : [id, values, ...how ? [how] : []];
  function listen(s) {
    if (shooters.has(s)) return;
    shooters.add(s);
    s.each(gun => { guns.add(gun); for (const what of ['shot', 'chamber', 'streak', 'hit']) replay.tap(gun.gunfire, what); replay.tap(gun.bodies, 'add'); });
    replay.tap(s.sfx, 'play', { may: id => !QUIET.test(id), as: placed }); replay.tap(s.sfx, 'fade');
  }
  listen(shooter);
  replay.tap(blood, 'hit');
  for (const one of [body, ...enemies.all]) replay.tap(one, 'onHit');
  const figures = new Set();

  let falls = new Map(), queue = [], part = 0, cuts = [], shots = [], now = 0, real = 0, long = 0, scene = null, pressed = true, over = false, later = [], beat = 0, struck = false, grey = 1;
  const calm = (from, to) => replay.rolled('me', from, to) < FAST;
  const all = new Map(), momentsOf = who => { if (!all.has(who)) all.set(who, createMoments({ who, most: who === 'me' ? MOST : 1, ...kept })); return all.get(who); }, best = () => [...all.values()].flatMap(m => m.best);
  const kept = {
    keep(moment) { moment.wave = waveOf(); moment.clip = replay.keep(cutsOf(moment, replay.since + 0.05, moment.t + AFTER)[0].from - 0.1, moment.t + AFTER, { every: 2 }); },
    free(moment) { if (moment.clip) replay.free(moment.clip); }
  };

  // Where somebody was at t: a seat, or a body of the crowd. part = 'chest', 'head' or 'eyes', the last one only of the crowd
  function placeOf(who, t, part) {
    if (typeof who === 'number') return replay.what(2, t)?.[who]?.[part];
    return enemies.crowd.tape.where(replay.what(0, t), who, part === 'chest' ? 'chest' : 'head', PARTS[part]);
  }
  // One place for each STEP, null = it was not there at all. Where it is missing for a while it stays
  function pathOf(who, from, to, part = 'chest') {
    if (who === 'me') return replay.path('me', part, from, to, STEP);
    const list = Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => placeOf(who, from + i * STEP, part));
    let last = list.find(Boolean);
    return last ? list.map(p => last = p ?? last) : null;
  }
  const along = (list, t) => { const x = max(0, min(list.length - 1, t / STEP)), i = min(max(0, list.length - 2), Math.floor(x)); return mixed(list[i], list[i + 1] ?? list[i], x - i); };

  // ---- Views, each gives at(t) = { eye, look, fov, roll } or does it with the camera itself ----
  // Through the eyes of whoever it is about
  function eyesOf({ who }, { from, to }) {
    if (who === 'me') return { set() { const { scoped, glass } = replay.look(camera, held); camera.held = scoped < 0.5 ? held : null; camera.glass = glass; } };
    const list = Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => replay.what(2, from + i * STEP)?.[who]).filter(Boolean), figure = mates.of(who)?.foe?.figure;
    if (list.length < 2 || !figure) return null;
    const eye = smooth(list.map(m => m.eye), STEP, 0.05), a = new Quaternion(), b = new Quaternion();
    return { figure, set(t) {
      const x = max(0, min(list.length - 1, t / STEP)), i = min(list.length - 2, Math.floor(x));
      camera.position.set(...along(eye, t)); camera.quaternion.copy(a.fromArray(list[i].turn).slerp(b.fromArray(list[i + 1].turn), x - i));
      camera.fov = list[i].scoped >= 0.5 ? 46 : list[i].fov; camera.held = camera.glass = null;
    } };
  }
  // Through the eyes of a zombie that comes: not the one that is there already, so that there is a way to go
  function theirs({ who, t }, { from, to }) {
    const man = pathOf(who, from, to, 'head'), walls = sight(), all = (replay.what(0, to) ?? []).flatMap(({ rows, ids }) => ids.slice(0, rows)).filter(one => one.one).map(one => [one, placeOf(one, from, 'head'), placeOf(one, to, 'head')]).filter(([, a, b]) => a && b && a[1] > 0.9 && b[1] > 0.9);
    let best = null, score = Infinity;
    // Whether another one is before it
    const hidden = (a, m, one, n) => all.some(it => { const p = it[n], x = m[0] - a[0], z = m[2] - a[2], k = ((p[0] - a[0]) * x + (p[2] - a[2]) * z) / (x * x + z * z || 1); return it[0] !== one && k > 0 && k < 0.95 && hypot(a[0] + x * k - p[0], a[2] + z * k - p[2]) < 0.42; });
    if (man) for (const [one, a, b] of all) {
      const m = man.at(-1);
      if (away(b, m) < 0.75 || !sees(walls, a, man[0]) || !sees(walls, b, m) || hidden(b, m, one, 2)) continue;
      const off = abs(away(b, m) - 1.5) - 0.5 * (away(a, man[0]) - away(b, m)) + (hidden(a, man[0], one, 1) ? 1 : 0);
      if (off < score) { score = off; best = one; }
    }
    if (!best || score > 4) return null;
    const head = smooth(pathOf(best, from, to, 'eyes'), STEP, 0.1), looks = smooth(man, STEP, 0.12);
    return { at(s) { const h = along(head, s), look = along(looks, s); return { eye: h, look: [look[0], look[1] - 0.1, look[2]], fov: 72 }; } };
  }
  // From the head of who falls, up at those who stand over
  function under({ who, whom }, { from, to }) {
    const head = pathOf(who, from, to, 'head'), it = whom && pathOf(whom, from, to, 'head');
    if (!head || !it) return null;
    const walls = sight(), eyes = smooth(head, STEP, 0.08), high = smooth(it, STEP, 0.14), whole = to - from;
    return { bare: true, at(s) {
      const h = along(eyes, s), up = along(high, s), k = soft(s / whole), flat = [up[0], h[1], up[2]], d = max(0.01, away(h, flat)), way = h.map((v, i) => (h[i] - flat[i]) / d), back = max(0, 0.75 - d), room = max(0, free(walls, h, way, back, 0.1));
      const eye = h.map((v, i) => v + way[i] * room);
      eye[1] = max(eye[1], 0.2);
      return { eye, look: [up[0], up[1], up[2]], fov: 62 - 8 * k, roll: 0.24 * k };
    } };
  }
  // Over it all, the camera goes up and slowly around
  function over_({ who }, { from, to }) {
    const list = pathOf(who, from, to);
    if (!list) return null;
    const walls = sight(), c = list.at(-1), whole = to - from, yaw = camera.rotation.y, mid = smooth(list, STEP, 0.2);
    const roof = free(walls, [c[0], c[1] + 0.3, c[2]], [0, 1, 0], 2.4, 0.15);
    // As far aside as there is room on the whole way around
    const side = max(0.05, Math.min(0.45, ...[0, 0.17, 0.34, 0.5].map(d => free(walls, [c[0], min(c[1] + 1.6, 2.3), c[2]], [sin(yaw + d), 0, cos(yaw + d)], 0.7, 0.2) - 0.05)));
    return { at(s) { const k = soft(s / whole) * 0.6 + s / whole * 0.4, a = yaw + 0.5 * k, up = min(roof, 1.75 + 0.6 * k), m = along(mid, s), y = min(m[1] + 0.3 + up, 2.75), aside = side; return { eye: [m[0] + sin(a) * aside, y, m[2] + cos(a) * aside], look: m, fov: 58 + 6 * k }; } };
  }
  // With the bullet: from the muzzle to the head, and there it stops
  function flight({ who, whom, how }, { from, to, hits }) {
    const a = who === 'me' ? replay.path('me', 'head', from, from, STEP)[0] : placeOf(who, from, 'head'), b = placeOf(whom, hits, how === 'head' ? 'head' : 'chest');
    if (!a || !b) return null;
    const far = away(a, b), start = toward([a[0], a[1] - 0.06, a[2]], b, 0.75), side = [(b[2] - a[2]) / far, 0, -(b[0] - a[0]) / far], stops = far - 1.05 - 0.75;
    return { flies: true, at(s) {
      const k = min(1, s / (hits - from)), go = k * k * (1.6 - 0.6 * k), after = max(0, s - (hits - from)) / (to - hits), at = toward(start, b, stops * go + 0.05 * after), tip = toward(start, b, min(far - 0.75, stops * go + 0.2 + (0.81 * k ** 6)));
      bullet.visible = k < 1; bullet.position.set(...tip); bullet.lookAt(...b); bullet.rotateZ(s * 900);
      return { eye: [at[0] + side[0] * 0.07, at[1] + 0.04, at[2] + side[2] * 0.07], look: toward(at, b, max(1, 3 - 2 * go)), fov: 40 + 14 * go - 6 * soft(after) };
    } };
  }
  // From the outside, where the camera sees the most
  function outside(it, { view, from, to }, avoid) {
    const about = view === 'fall' ? it.whom : it.who, by = view === 'fall' ? it.who : it.whom, who = about && pathOf(about, from, to) || pathOf(it.who, from, to), other = by && pathOf(by, from, to);
    if (!who) return null;
    const crowd = i => { const list = []; for (const { rows, places, ids } of replay.what(0, from + i * STEP) ?? []) for (let k = 0; k < rows; k++) if (ids[k] !== about && ids[k] !== by && ids[k].one && hypot(places[k * 3] - who[i][0], places[k * 3 + 2] - who[i][2]) < NEAR) list.push([places[k * 3], places[k * 3 + 1], places[k * 3 + 2]]); return list; };
    const shot = createCameraman({ walls: sight() }).shot({ who, other, step: STEP, wide: person.camera.aspect, avoid, crowd, ...view === 'fall'
      ? { far: [1.5, 2, 2.7], high: [-0.75, -0.35, 0.2], drift: 0.45, fov: 44, liked: turn => max(0, 1 - abs(turn - 0.7) / 1.4) }   // near the floor, whoever shot is behind the zombie
      : { far: [1.45, 1.9, 2.6], high: [-0.55, -0.2, 0.3], drift: 0.4, fov: 40, liked: turn => max(0, 1 - abs(turn - 2.4) / 1.4) } });   // up at the face over the weapon
    return { yaw: shot.yaw, at(s) { const { eye, look } = shot.at(s); return { eye, look, fov: shot.fov - 5 * soft(s / (to - from)) }; } };
  }
  const VIEWS = { eyes: eyesOf, them: theirs, down: under, above: over_, bullet: flight };
  // Whether a bullet had a way to go
  function flew({ who, whom, shot, t }) {
    if (!shot || !whom) return false;
    const a = who === 'me' ? replay.path('me', 'head', t, t, STEP)[0] : placeOf(who, t, 'head'), b = placeOf(whom, t, 'chest');
    return !!a && !!b && away(a, b) > FLIGHT && sees(sight(), toward(a, b, 0.4), toward(b, a, 0.4));
  }
  function show(it) {
    scene = it; replay.use(it.clip); now = real = 0; struck = false;
    if (replay.until - replay.since < 0.8) return false;
    const { since, until } = replay, eyes = it.who !== 'me' || calm(it.kind === 'fall' ? it.t - BEFORE : max(since, it.t - 2.8), it.t);
    let avoid = null;
    cuts = cutsOf({ ...it, eyes, bullet: it.kind === 'best' && flew(it) }, since + 0.02, until);
    shots = cuts.map(cut => {
      const shot = VIEWS[cut.view]?.(it, cut) ?? outside(it, cut, avoid);   // what cannot be seen that way is seen from the outside
      avoid = shot?.yaw ?? null;
      return shot;
    });
    if (shots.some(shot => !shot)) return false;
    long = lengthOf(cuts);
    if (!replay.play(cuts[0].from)) return false;
    for (const what of strewn()) what.rewind(cuts[0].from);
    for (const figure of [body, ...mates.list.map(m => m.foe.figure)]) figure.stains?.clear();
    for (const gun of guns) gun.gunfire.clear();
    stage.bare = true; stage.pace = 0; stage.scene.add(bullet); beat = 0.35;
    view(0);
    return true;
  }
  const colour = k => { k = Math.round(k * 25) / 25; if (k !== grey) { grey = k; stage.canvas.style.filter = k < 1 ? `saturate(${k}) contrast(${(1 + 0.14 * (1 - k)).toFixed(3)})` : ''; } };
  function hide() {
    if (!replay.on) return;
    inside(); bare(false); bullet.removeFromParent(); colour(1);
    replay.end();
    for (const s of shooters) { s.regrip(); s.sfx.pace(1); s.sfx.calm?.(); }
    for (const what of strewn()) what.resume();
    for (const gun of guns) gun.gunfire.clear();
  }
  function next() {
    hide();
    for (; part < queue.length;) try { if (show(queue[part++])) return true; } catch (e) { console.error(e); hide(); }
    return false;
  }
  // Who falls is not in the picture that is seen from the own head
  let gone = null;
  function bare(yes) {
    if (gone) { for (const [o, mask] of gone) o.layers.mask = mask; gone = null; }
    const figure = yes && (scene.who === 'me' ? body : mates.of(scene.who)?.foe?.figure);
    if (!figure) return;
    gone = new Map();
    for (const root of [figure.body.root, ...figure.targets, scene.who === 'me' ? person.hand : mates.of(scene.who).foe.person.hand]) root.traverse(o => { if (!gone.has(o)) { gone.set(o, o.layers.mask); o.layers.mask = 0; } });
  }
  // One picture of the scene, false = it is over
  function view(dt) {
    const last = cuts.at(-1).to;
    if (dt && replay.at >= last - 1e-4) return false;
    while (now < cuts.length - 1 && replay.at >= cuts[now].to - 1e-4) now++;
    let cut = cuts[now], shot = shots[now];
    const pace = paceAt(cut, replay.at), step = min(dt * pace, cut.to - replay.at + 1e-4, last - replay.at);
    inside(); bare(false);
    replay.view(cut.view === 'eyes' && scene.who === 'me' ? 'me' : null);
    camera.aspect = person.camera.aspect;
    bullet.visible = true; bullet.position.set(0, -60, 0);
    replay.move(step);
    if (shot.set) shot.set(replay.at - cut.from);
    else {
      const { eye, look, fov, roll = 0 } = shot.at(replay.at - cut.from);
      camera.held = camera.glass = null; camera.fov = fov;
      camera.position.set(...eye); camera.lookAt(...look); if (roll) camera.rotateZ(roll);
    }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if (shot.figure) inside(shot.figure);
    if (shot.bare) bare(true);
    stage.eyes = camera;
    for (const gun of guns) gun.drift(step, pace);
    blood.update(step); panes()?.update(step);
    for (const s of shooters) { s.sfx.listen(camera.matrixWorldInverse); s.sfx.pace(max(0.35, pace ** 0.6)); }
    sounds(dt, cut);
    return true;
  }
  // The heart of who falls, the push when it happens, and silence after the last one
  function sounds(dt, cut) {
    const falls = scene.kind === 'fall', ends = part === queue.length;
    if (falls) { if ((beat -= dt) <= 0) { beat = HEART * (struck ? 1.35 : 1); loud('film-heart', { force: struck ? 0.6 : 1 }); } if (struck && ends) colour(max(GREY, grey - dt * 1.1)); }
    if (cut.view === 'bullet' && !cut.told) { cut.told = true; loud('film-flight', {}); }
    if (!struck && replay.at >= scene.t) { struck = true; loud('film-hit', { force: falls ? 1 : 0.7 }); if (falls && ends) hush(true); }
  }

  const film = {
    skipped: false, get on() { return over; }, replay, camera, get best() { return best(); },
    get time() { return replay.time; },   // the same as `t` of a scene
    get scene() { return scene; }, get cuts() { return cuts; }, get shots() { return shots; }, get queue() { return queue; },   // for tests
    record(dt, real) {
      if (over) return;
      for (const { foe } of mates.list) { listen(foe.shooter); if (!figures.has(foe)) { figures.add(foe); replay.tap(foe.figure, 'onHit'); } }
      const glass = panes(); if (glass && !glassy.has(glass)) { glassy.add(glass); replay.tap(glass, 'burst'); }
      moving = roots(); replay.record(dt, real); moving = null;
      for (const what of strewn()) what.now = replay.time;
      for (const m of all.values()) m.update(replay.time);
    },
    killed(one, points, how, who = 'me', shot = false) { if (who === 'me' || mates.of(who)?.seen) momentsOf(who).add({ t: replay.time, points, how, shot, whom: one.data.body }); },
    // The zombie that is nearest did it
    fell(who, why = '') {
      film.rose(who);
      const { x, y, z } = who === 'me' ? person.position : mates.of(who).foe.person.position, t = replay.time;
      let whom = null, best = 3.5;
      for (const one of enemies.live) { const far = one.position.distanceTo({ x, y, z }); if (far < best) { best = far; whom = one.data.body; } }
      falls.set(who, { kind: 'fall', t, who, whom, why, wave: waveOf(), clip: replay.keep(max(replay.since, t - BEFORE), t + FELL, { every: 2 }) });
    },
    rose(who) { const it = falls.get(who); if (it) { replay.free(it.clip); falls.delete(who); } },
    // Another one may have this seat later
    gone(seat) { film.rose(seat); all.get(seat)?.reset(); all.delete(seat); },
    get waits() { return max(0, ...[...falls.values()].map(({ t }) => t + FELL + 0.05 - replay.time)); },
    start() {
      for (const m of all.values()) m.end();
      replay.settle();
      queue = scenesOf(best(), [...falls.values()], mates.list.length > 0); part = 0; pressed = true; film.skipped = false;
      over = queue.length > 0 && next();
      if (over) return true;
      film.stop();
      return false;
    },
    frame(dt) {
      if (!over) return false;
      stage.loop.speed = 1; stage.pace = 0; person.sharp = 1;
      real += dt;
      return view(dt) || next();
    },
    stop() {
      hide(); hush(false);
      over = false; stage.eyes = null; stage.bare = false; stage.pace = 1;
      for (const f of later.splice(0)) f();
    },
    // What would change somebody waits until the film ends
    after(f) { if (over) later.push(f); else f(); },
    // Once it was pressed film.skipped is true
    hold(down) { if (down && !pressed && over) film.skipped = true; pressed = down; },
    reset() { if (over) film.stop(); for (const m of all.values()) m.reset(); all.clear(); for (const who of [...falls.keys()]) film.rose(who); queue = []; scene = null; replay.clear(); },
    paint(g, w, h) {
      if (!scene) return;
      const first = part <= 1, falls = scene.kind === 'fall', ends = part === queue.length, bar = h * BAR * (first ? soft(real / 0.5) : 1), dark = max(1 - real / FADE, 1 - (long - real) / (ends ? 0.9 : FADE)), cut = cuts[now], own = falls && (cut.view === 'eyes' || cut.view === 'down');
      // Darker to the edges, and red where somebody is about to fall
      const edge = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62);
      edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, own ? 'rgba(46,0,0,.82)' : cut.view === 'them' ? 'rgba(20,0,0,.9)' : 'rgba(0,0,0,.62)');
      g.fillStyle = edge; g.fillRect(0, 0, w, h);
      const hit = falls ? replay.at - scene.t : -1;
      if (hit >= 0 && hit < 0.12) { g.fillStyle = `rgba(120,0,0,${(0.5 * (1 - hit / 0.12)).toFixed(3)})`; g.fillRect(0, 0, w, h); }
      g.fillStyle = '#000'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar);
      if (dark > 0) { g.fillStyle = `rgba(0,0,0,${min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
      // Whose scene it is, only at its beginning, and over the last picture what happened
      const y = h - h * BAR / 2, named = min(soft(real / 0.4), soft((2.4 - real) / 0.5)), title = falls && ends ? soft((real - long + 2.1) / 0.7) * soft((long - real) / 0.5) : 0;
      g.save();
      if (named > 0) { g.globalAlpha = named; write(g, nameOf(scene.who), w / 2, y, { font: 'text', shadow: false, align: 0.5, raw: true }); }
      if (title > 0) { g.globalAlpha = title; if (NEW_MENU) cast(g, scene.why || 'Down|fell', w / 2, h * 0.76, { font: 'cast-large', hot: true }); else write(g, scene.why || 'Down|fell', w / 2, h * 0.76, { font: 'menu-name', align: 0.5, color: RED }); }
      const key = keys.name('jump');
      g.globalAlpha = 0.55;
      write(g, 'Skip', w - 14, y, { align: 1, color: PALE, shadow: false }); keycap(g, key, w - 18 - measure('Skip', 'small') - capWidth(key), y);
      g.restore();
    }
  };
  return film;
}
