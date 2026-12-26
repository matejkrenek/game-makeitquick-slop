// After every round of a duel the end of it once more, as in a film: the one who won from the outside while they work towards it, then through their eyes up to the shot, then the other one falls slowly. Only the last seconds, from where the combo began.
//   const film = createFilm(stage, { shooter, foes: [foe, another one], among: () => those of them who play, body, blood, sight: () => boxes, panes: () => glass of the map, weather: dt => moves what the map moves by itself, friend, nameOf: who => 'Opponent', maskOf: who => what is on the head, for the picture, lifeOf: who => ({ hp, whole, ours: whether on the side of the player }) });
//   film.record(dt, real) every frame of a fight; film.killed('me', { self, last: match.last, whom: 'foe' }) when somebody falls, the last one counts; film.start() = false when there is nothing to show;
//   film.keep() after it puts the round aside for the end of the match, film.reset() = another match, film.scenes = all of them, film.best = those of the montage, film.open(scene, short) shows one of them like start()
//   while film.on: film.frame(real) instead of the game, false = it is over; film.paint(g, w, h); film.hold(whether the key that skips it is down)
// Everything comes from what this browser saw (3d/replay.js of the engine), so nothing goes over the network but the wish to skip it. How a film is cut is in cut.js
import { createCameraman, createReplay } from 'engine';
import { PerspectiveCamera } from 'three';
import { finishName } from '../arena/combo.js';
import { scorches } from '../range/blast.js';
import { tr } from '../lang/index.js';
import { credit, fighter, passed, skip } from '../ui/footage.js';
import { keys } from '../ui/keys.js';
import { EYES, MOST, ROUNDS, SCENES, bestOf, cutOf, lengthOf, livesAt, paceOf } from './cut.js';
import { FACE } from './outside.js';

const { min, max } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); };
const QUIET = /^(player-hurt|brass|focus|combo|menu|crate)/;   // sounds that belong to the game and not to what happened
const STEP = 1 / 30, FADE = 0.22, BAR = 0.09, LOST = 0.45;   // LOST = s of the round for which health that was just lost is still seen

export function createFilm(stage, { shooter, foes, among, body, blood, sight, panes = () => null, weather = () => {}, friend, nameOf, maskOf, lifeOf }) {
  const { person } = stage, all = [shooter, ...foes.map(f => f.shooter)], guns = new Set(), camera = new PerspectiveCamera(46, 1, 0.04, 200), held = new PerspectiveCamera(46, 1, 0.01, 6);
  held.layers.set(1);
  const replay = createReplay({
    fighters: { me: { person, figure: body }, ...Object.fromEntries(foes.map(foe => [foe.id, { person: foe.person, figure: foe.figure, face: FACE, moved: () => foe.actor.moved?.() }])) },
    roots: () => { const n = among().length; return moving[n] ??= rootsOf(among()); }, loose: () => all.flatMap(s => s.dropped), seconds: MOST + 3
  });
  // What a fight leaves behind in the map. It stays there for the whole match, so a film first puts away what came after its beginning, the replay leaves it there again, and then the map is as it was
  const strewn = () => [blood, panes(), scorches(stage.scene), ...[...guns].map(gun => gun.bodies)].filter(Boolean);
  const moving = [], rootsOf = foes => [person.hand, ...foes.map(f => f.person.hand), body.body.root, ...foes.map(f => f.figure.body.root), ...body.targets, ...foes.flatMap(f => f.figure.targets)];
  for (const s of all) {
    s.each(gun => { guns.add(gun); for (const what of ['shot', 'chamber', 'streak', 'hit', 'burst']) replay.tap(gun.gunfire, what); replay.tap(gun.bodies, 'add'); });
    replay.tap(s.sfx, 'play', { may: id => !QUIET.test(id) }); replay.tap(s.sfx, 'fade');
  }
  for (const figure of [body, ...foes.map(f => f.figure)]) replay.tap(figure, 'onHit');   // blood and the sound of it

  let end = null, cuts = [], shots = [], now = 0, real = 0, long = 0, who = 'me', pressed = true, want = { me: false, foe: false }, later = [], whose = null, scenes = [], alone = false;
  let lives = null, shown = null;   // health in this round and in the one that is seen: { all: [{ name, mask, whole, ours }], track: see livesAt() }
  const glassy = new WeakSet();
  const known = () => !!end && replay.until - replay.since >= 1 && end.t > replay.since;
  function live() {
    const ids = ['me', ...among().map(f => f.id)], hp = ids.map(id => lifeOf(id).hp);
    lives ??= { all: ids.map(id => { const { whole, ours } = lifeOf(id); return { name: nameOf(id), mask: maskOf(id), whole, ours }; }), track: [] };
    const last = lives.track.at(-1);
    if (!last || hp.some((v, i) => v !== last.hp[i])) lives.track.push({ t: replay.time, hp });
  }
  // When the combo of the kill began in the time of the recording, and whether the eyes of the winner are calm enough
  function about() {
    const { t, won, self, last } = end;
    return { began: last?.who === won && last.ago > 0 ? replay.before(t, last.ago) : null, eyes: !self && replay.rolled(won, t - EYES, t) < 0.35 };
  }
  // Whose moment it is: who won, or who shot themselves
  function starOf(won, self, whom) { const id = self ? whom ?? (won === 'me' ? 'foe' : 'me') : won; return { name: nameOf(id), mask: maskOf(id) }; }
  // short = as in the montage, single = after the match, where nobody has to agree with skipping it
  function show({ t, won, self, last, whom, began, eyes, name = nameOf(won), star = starOf(won, self, whom), lives: healths = lives }, { short = false, single = false, still = false } = {}) {
    const other = whom ?? (won === 'me' ? 'foe' : 'me');
    shown = healths; who = won; now = real = 0; pressed = true; want = { me: false, foe: false }; alone = single;
    cuts = cutOf({ end: t, began, since: replay.since + 0.05, until: replay.until, eyes, short });
    const cameraman = createCameraman({ walls: sight() }), wide = person.camera.aspect;
    let avoid = null;
    shots = cuts.map(({ view, from, to }) => {
      if (view === 'eyes') return null;
      const [a, b] = view === 'fall' || self ? [other, won] : [won, other], path = name => replay.path(name, 'chest', from, to, STEP);
      const shot = view === 'fall'
        ? cameraman.shot({ who: path(a), other: path(b), step: STEP, wide, avoid, far: [2.9, 3.5, 4.2], high: [-0.35, 0.2, 0.55, 0.9], drift: 0.3, fov: 48, liked: turn => max(0, 1 - Math.abs(turn - 0.9) / 1.4) })
        : cameraman.shot({ who: path(a), other: path(b), step: STEP, wide, avoid, stands: true, liked: turn => max(0, 1 - Math.abs(turn - 1.1) / 1.6) });
      avoid = shot.yaw;
      return shot;
    });
    long = lengthOf(cuts, t);
    const from = still ? min(cuts.at(-1).from + 0.3, cuts.at(-1).to) : cuts[0].from;
    const scored = !self && last?.who === won && (last.ago > 0 || last.by);
    whose = { ...star, what: self ? tr('Own bullet') : scored ? [last.ago > 0 && `×${+(+last.times).toFixed(1)}`, tr(finishName(last))].filter(Boolean).join('  ') : '', more: scored ? `+${last.points}` : '' };
    if (!replay.play(from)) return false;
    for (const what of strewn()) what.rewind(from);
    for (const foe of foes) foe.figure.stains?.clear(); body.stains?.clear();
    for (const gun of guns) gun.gunfire.clear();
    stage.bare = true; stage.pace = 0;
    film.frame(0);
    return true;
  }
  const film = {
    get on() { return replay.on; }, replay,
    get cuts() { return cuts; }, get shots() { return shots; }, camera,    // for tests
    get scenes() { return scenes; }, get best() { return bestOf(scenes, SCENES); },
    record(dt, real) { const glass = panes(); if (glass && !glassy.has(glass)) { glassy.add(glass); replay.tap(glass, 'burst'); } replay.record(dt, real); live(); for (const what of strewn()) what.now = replay.time; },
    clear() { film.stop(); replay.clear(); end = lives = null; },
    reset() { film.clear(); for (const s of scenes.splice(0)) replay.free(s.clip); },
    // won = who did it, self = the other one did it to themselves, last = match.last, whom = who fell
    killed(won, { self = false, last = null, whom } = {}) { end = { t: replay.time, won, self, last, whom }; },
    // { won, last, round, long: s in the montage, whole: s alone, clip }
    keep(round = 0) {
      film.stop();
      if (!known()) return;
      const { t, won, self, last, whom } = end, { began, eyes } = about(), of = { end: t, began, since: replay.since + 0.05, until: replay.until, eyes }, cuts = cutOf(of);
      const scene = { t, won, self, last, whom, began, eyes, round, lives, name: nameOf(won), star: starOf(won, self, whom), long: lengthOf(cutOf({ ...of, short: true }), t), whole: lengthOf(cuts, t), points: last?.points, moves: last?.moves }, stay = bestOf([...scenes, scene], ROUNDS);
      for (const s of scenes) if (!stay.includes(s)) replay.free(s.clip);
      scene.clip = replay.cut(cuts[0].from - 0.1, cuts.at(-1).to + 0.1, { every: 2 });
      scenes = stay; end = null;
    },
    start() { replay.use(); return known() && show({ ...end, ...about() }); },
    open(scene, short = true) { film.stop(); replay.use(scene.clip); end = scene; return show(scene, { short, single: true }); },
    // Only one moment of it, the other one falls and the winner is behind them. stage.eyes sees it until stop()
    still(scene) { film.stop(); replay.use(scene.clip); end = scene; return show(scene, { single: true, still: true }); },
    dispose() { film.reset(); replay.dispose(); },   // for another one with more fighters
    get left() { return replay.on ? max(0, long - real) : 0; },   // s until it ends
    stop() {
      if (!replay.on) return;
      replay.end();
      for (const s of all) s.regrip();   // a friend may have changed the weapon meanwhile
      stage.eyes = null; stage.bare = false; stage.pace = 1;
      for (const s of all) { s.sfx.pace(1); s.sfx.calm?.(); }
      for (const what of strewn()) what.resume();
      for (const gun of guns) gun.gunfire.clear();
      for (const f of later.splice(0)) f();
    },
    // What would change a fighter waits until the film ends
    after(f) { if (replay.on) later.push(f); else f(); },
    // With friends it is skipped when all want it
    hold(down) { if (down && !pressed && replay.on && !want.me) { want.me = true; if (friend.on && !alone) friend.skip(); } pressed = down; },
    wants() { want.foe = true; },
    frame(dt) {
      if (!replay.on) return false;
      stage.loop.speed = 1; stage.pace = 0; stage.person.sharp = 1;
      real += dt;
      if (want.me && (want.foe || !friend.on || alone)) return false;
      if (dt && replay.at >= cuts.at(-1).to - 1e-4) return false;
      const pace = paceOf(replay.at, end.t);
      while (now < cuts.length - 1 && replay.at >= cuts[now].to - 1e-4) now++;
      const cut = cuts[now], step = min(dt * pace, cuts.at(-1).to - replay.at);
      replay.view(cut.view === 'eyes' ? who : null);
      camera.aspect = person.camera.aspect;
      replay.move(step);
      if (cut.view === 'eyes') {
        const { scoped, glass } = replay.look(camera, held);
        camera.held = who === 'me' && scoped < 0.5 ? held : null; camera.glass = glass;
      } else {
        const { eye, look } = shots[now].at(replay.at - cut.from);
        camera.held = camera.glass = null;
        camera.position.set(...eye); camera.lookAt(...look); camera.fov = shots[now].fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      }
      stage.eyes = camera;
      for (const gun of guns) gun.drift(step, pace);
      blood.update(step); panes()?.update(step); weather(step);
      for (const s of all) s.sfx.pace(pace ** 0.6);
      return true;
    },
    // clean = for a video, without what only the player needs
    paint(g, w, h, clean = false) {
      const bar = h * BAR * soft(real / 0.35), dark = max(1 - real / FADE, 1 - (long - real) / FADE);
      g.fillStyle = '#000'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar);
      if (dark > 0) { g.fillStyle = `rgba(0,0,0,${min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
      const y = h - h * BAR / 2;
      credit(g, whose, 13, y);
      // Everybody's health over the picture, as it was in that moment: the side of the player on the left, the others on the right, the middle stays free
      if (shown) {
        const { all, track } = shown, now = livesAt(track, replay.at), before = livesAt(track, replay.at - LOST), room = w * (all.length > 4 ? 0.385 : 0.32), places = { true: 0, false: 0 };
        g.save(); g.globalAlpha *= soft(real / 0.35);
        all.forEach(({ name, mask, whole, ours }, i) => {
          const n = all.filter(o => o.ours === ours).length, wide = min(105, (room + 10) / n - 10), nth = places[ours]++, from = 13 + (ours ? nth : n - 1 - nth) * (wide + 10);
          fighter(g, { name: wide < 60 ? name.replace(new RegExp(`^${tr('Opponent')} (?=\\d)`), tr('Opp. ')) : name, mask, hp: now[i], whole, lost: before[i] }, ours ? from : w - from - wide, h * BAR / 2, wide, { right: !ours });
        });
        g.restore();
      }
      if (clean) return;
      const text = !friend.on || alone ? 'Skip' : want.me ? among().length > 1 ? friend.say('Waiting for your friends') : friend.say('Waiting for your friend') : want.foe ? among().length > 1 ? 'The others want to skip' : friend.say('Your friend wants to skip') : 'Skip';
      skip(g, w, y, text, want.me ? '' : keys.name('jump'));
      passed(g, w, h - bar, real / long);
    }
  };
  return film;
}
