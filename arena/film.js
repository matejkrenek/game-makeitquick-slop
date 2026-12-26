// The end of a zombie game as a short film: the best moments of every player on this floor, then how everybody fell. Nothing of it is made again, it is what this browser saw (3d/replay.js of the engine).
//   const film = createFilm(stage, { shooter, body, blood, enemies, mates, sight: () => boxes, panes: () => glass of the map, nameOf: seat => name, waveOf: () => number of the wave });
//   film.record(dt, real) in every picture of a game after all moved; film.killed(one, points, how, who) = somebody killed one, who = 'me' or the seat of another player; film.fell(who, why), film.rose(who); film.gone(seat) = that player left; film.reset() = another game or another floor
//   film.waits = s until the last fall is over; film.start() = false when there is nothing to show; while film.on: film.frame(real) instead of the game, false = it is over, then film.stop(); film.paint(g, w, h); film.hold(whether the key that skips it is down)
// The best moments are put aside while the game goes on, a few pictures of it at a time. How views follow one another is in duel/cut.js, which moments are the best in moments.js
import { createCameraman, createReplay } from 'engine';
import { PerspectiveCamera } from 'three';
import { EYES, cutOf, lengthOf, paceOf } from '../duel/cut.js';
import { tr } from '../lang/index.js';
import { LIME, PALE, capWidth, keycap, measure, write } from '../ui/draw.js';
import { keys } from '../ui/keys.js';
import { AFTER, AGO, FALLS, MOST, createMoments, scenesOf } from './moments.js';

const { min, max, abs, PI } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); };
const QUIET = /^(player-hurt|brass|focus|combo|menu|crate|level|upgrade|wave|box)/;   // sounds that belong to the game and not to what happened
const STEP = 1 / 30, FADE = 0.22, BAR = 0.09, SECONDS = 7, NEAR = 7;   // SECONDS = that are always remembered, NEAR = m to others who may stand in the way of the camera
const RED = '#ff5a4a';

export function createFilm(stage, { shooter, body, blood, enemies, mates, sight, panes = () => null, nameOf, waveOf }) {
  const { person } = stage, camera = new PerspectiveCamera(46, 1, 0.04, 200), held = new PerspectiveCamera(46, 1, 0.01, 6), shooters = new Set(), guns = new Set(), glassy = new WeakSet();
  held.layers.set(1);
  // Where the breasts of the others are, by their seats
  const men = { take: () => Object.fromEntries(mates.list.map(m => [m.seat, m.foe.figure.one.parts.chest.toArray()])), copy: at => at, show() {} };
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

  let falls = new Map(), queue = [], part = 0, cuts = [], shots = [], now = 0, real = 0, long = 0, end = 0, scene = null, pressed = true, over = false, later = [];
  const calm = (from, to) => replay.rolled('me', from, to) < 0.35;
  const cutFor = ({ t: end, from: began = null, eyes, short }, since, until) => cutOf({ end, began, since, until, eyes, short });
  const all = new Map(), momentsOf = who => { if (!all.has(who)) all.set(who, createMoments({ who, most: who === 'me' ? MOST : 1, ...kept })); return all.get(who); }, best = () => [...all.values()].flatMap(m => m.best);
  const kept = {
    keep(moment) {
      moment.eyes = moment.who === 'me' && calm(moment.t - EYES, moment.t); moment.short = true;
      const cuts = cutFor(moment, replay.since + 0.05, moment.t + AFTER);
      moment.wave = waveOf(); moment.clip = replay.keep(cuts[0].from - 0.1, moment.t + AFTER, { every: 2 });
    },
    free(moment) { if (moment.clip) replay.free(moment.clip); }
  };

  // Where somebody was at t: 'me', a seat, or a body of the crowd
  function placeOf(who, t) {
    if (who === 'me') return null;
    const at = typeof who === 'number' ? replay.what(2, t)?.[who] : enemies.crowd.tape.where(replay.what(0, t), who);
    return at && (typeof who === 'number' ? at : [at[0], at[1] + 0.25, at[2]]);
  }
  // null = it was not there at all. Where it is missing for a while it stays
  function pathOf(who, from, to) {
    if (who === 'me') return replay.path('me', 'chest', from, to, STEP);
    const list = Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => placeOf(who, from + i * STEP));
    let last = list.find(Boolean);
    return last ? list.map(p => last = p ?? last) : null;
  }
  function show(it) {
    scene = it; replay.use(it.clip); end = it.t; now = real = 0;
    if (replay.until - replay.since < 0.8) return false;
    cuts = cutFor(it, replay.since + 0.02, replay.until);
    const cameraman = createCameraman({ walls: sight() }), wide = person.camera.aspect;
    let avoid = null;
    shots = cuts.map(({ view, from, to }) => {
      if (view === 'eyes') return null;
      const ends = it.kind === 'best' && view === 'fall', [a, b] = ends ? [it.whom, it.who] : [it.who, it.whom], who = pathOf(a, from, to) ?? pathOf(it.who, from, to), other = b && pathOf(b, from, to);
      const crowd = i => { const t = from + i * STEP, list = []; for (const { rows, places, ids } of replay.what(0, t) ?? []) for (let k = 0; k < rows; k++) if (ids[k] !== a && ids[k] !== b && ids[k].one && Math.hypot(places[k * 3] - who[i][0], places[k * 3 + 2] - who[i][2]) < NEAR) list.push([places[k * 3], places[k * 3 + 1], places[k * 3 + 2]]); return list; };
      const shot = cameraman.shot({ who, other, step: STEP, wide, avoid, crowd, ...view === 'fall'
        ? { far: it.kind === 'best' ? [2.2, 2.9, 3.6] : [1.7, 2.6, 3.5], high: it.kind === 'best' ? [0.1, 0.7, 1.2] : [0.9, 1.5, 2.1], drift: 0.35, fov: 50, liked: turn => max(0, 1 - abs(turn - 0.9) / 1.6) }
        : { far: [2.4, 3.4, 4.6], high: [0.05, 0.7, 1.3], stands: true, liked: turn => max(0, 1 - abs(turn - (it.kind === 'best' ? 1.1 : PI * 0.4)) / 1.6) } });
      avoid = shot.yaw;
      return shot;
    });
    long = lengthOf(cuts, end);
    if (!replay.play(cuts[0].from)) return false;
    for (const what of strewn()) what.rewind(cuts[0].from);
    for (const figure of [body, ...mates.list.map(m => m.foe.figure)]) figure.stains?.clear();
    for (const gun of guns) gun.gunfire.clear();
    stage.bare = true; stage.pace = 0;
    view(0);
    return true;
  }
  function hide() {
    if (!replay.on) return;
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
  // One picture of the scene, false = it is over
  function view(dt) {
    if (dt && replay.at >= cuts.at(-1).to - 1e-4) return false;
    const pace = paceOf(replay.at, end);
    while (now < cuts.length - 1 && replay.at >= cuts[now].to - 1e-4) now++;
    const cut = cuts[now], step = min(dt * pace, cuts.at(-1).to - replay.at);
    replay.view(cut.view === 'eyes' ? 'me' : null);
    camera.aspect = person.camera.aspect;
    replay.move(step);
    if (cut.view === 'eyes') {
      const { scoped, glass } = replay.look(camera, held);
      camera.held = scoped < 0.5 ? held : null; camera.glass = glass;
    } else {
      const { eye, look } = shots[now].at(replay.at - cut.from);
      camera.held = camera.glass = null;
      camera.position.set(...eye); camera.lookAt(...look); camera.fov = shots[now].fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    stage.eyes = camera;
    for (const gun of guns) gun.drift(step, pace);
    blood.update(step); panes()?.update(step);
    for (const s of shooters) { s.sfx.listen(camera.matrixWorldInverse); s.sfx.pace(pace ** 0.6); }
    return true;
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
    killed(one, points, how, who = 'me') { if (who === 'me' || mates.of(who)?.seen) momentsOf(who).add({ t: replay.time, points, how, whom: one.data.body }); },
    // The zombie that is nearest did it
    fell(who, why = '') {
      film.rose(who);
      const { x, y, z } = who === 'me' ? person.position : mates.of(who).foe.person.position, t = replay.time;
      let whom = null, best = 3.5;
      for (const one of enemies.live) { const far = one.position.distanceTo({ x, y, z }); if (far < best) { best = far; whom = one.data.body; } }
      falls.set(who, { kind: 'fall', t, who, whom, why, eyes: false, wave: waveOf(), clip: replay.keep(max(replay.since, t - AGO), t + FALLS, { every: 2 }) });
    },
    rose(who) { const it = falls.get(who); if (it) { replay.free(it.clip); falls.delete(who); } },
    // Another one may have this seat later
    gone(seat) { film.rose(seat); all.get(seat)?.reset(); all.delete(seat); },
    get waits() { return max(0, ...[...falls.values()].map(({ t }) => t + FALLS + 0.05 - replay.time)); },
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
      hide();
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
      const first = part <= 1, bar = h * BAR * (first ? soft(real / 0.35) : 1), dark = max(1 - real / FADE, 1 - (long - real) / FADE), top = h * BAR / 2, y = h - top;
      g.fillStyle = '#000'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar);
      if (dark > 0) { g.fillStyle = `rgba(0,0,0,${min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
      const best = scene.kind === 'best', plain = { font: 'text', shadow: false };
      write(g, scene.wave ? tr('Wave {0}', scene.wave) : '', 14, top, plain);
      if (best) write(g, 'Best moment', w / 2, top, { ...plain, align: 0.5 });
      write(g, nameOf(scene.who), 14, y, { ...plain, raw: true });
      write(g, best ? `${scene.kills > 1 ? `${tr('Kills')} ${scene.kills}` : scene.how === 'head' ? tr('Headshot') : tr('Kill')}   +${scene.points}` : scene.why ? tr(scene.why) : tr('Down'), w / 2, y, { ...plain, align: 0.5, color: best ? LIME : RED });
      const key = keys.name('jump');
      g.save(); g.globalAlpha *= 0.8;
      write(g, 'Skip', w - 14, y, { align: 1, color: PALE, shadow: false }); keycap(g, key, w - 18 - measure('Skip', 'small') - capWidth(key), y);
      g.restore();
    }
  };
  return film;
}
