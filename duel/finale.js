// The end of a match: both fighters side by side with the score, then a montage of its best kills (film.js), and a video of it all the player can save.
//   const finale = createFinale(stage, { film, foes: () => [foe], body, shooter, rise, place: () => place, friend, music, nameOf: who => 'Opponent', teamOf: side => 'Vipers', sideOf: who => 'foe' });
//   finale.begin({ won, first: who won, points: { me, foe, ... } }) after the match, points of the sides, in teams me and foe; while finale.on: finale.frame(real) instead of the game, false = it is over; finale.paint(g, w, h) in every picture; finale.hold(whether the key that skips it is down)
//   finale.pick(i) plays one of data.films, a round or 0 = the montage; finale.back = the screen after it; finale.save(i) = into a file, made behind the menu when there is none yet; finale.tend(dt, whether they are seen) in every picture of the menu after a match = makes that and the pictures of data.films
//   finale.still() = both of them stand behind the results, finale.drop() = not any more
// A video is made while it plays, for the player or behind the menu, so a match itself costs nothing. The music in it is always the main theme, because that one belongs to the game: songs of the player or of others may not be in a video somebody shares
import { canSave, createVideo, saveFile, sharedAudio, videoKind } from 'engine';
import { PerspectiveCamera } from 'three';
import { createTheme } from '../game/theme.js';
import { finishName } from '../arena/combo.js';
import { tr } from '../lang/index.js';
import { LIME, PALE, capWidth, keycap, measure, write } from '../ui/draw.js';
import { cast } from '../ui/cast.js';
import { keys } from '../ui/keys.js';
import { NEW_MENU } from '../menu/switch.js';
import { settings } from '../ui/settings.js';
import { OTHERS } from './match.js';
import { pairOf } from './pair.js';

const { min, max } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); };
const PAIR = 3.4, FADE = 0.3, LAST = 0.7;          // s of both side by side, s of a fade, s for which the music fades out
const WIDE = 1280, HIGH = 720, BYTES = 9.2e6, BEST = 7e6, LEAST = 1.8e6;   // of the video. It should fit into 10 MB, as much as Discord takes, bits/s at most and at least
const NOTE = { none: 'This browser cannot save a video, you can only watch it', page: 'A video cannot be saved here, only watched. It works on the page of the game', failed: 'The video did not work out, try it once more', ready: 'The video is ready, press Download once more', saved: 'Saved', declined: 'Not saved' };
const SMALL = 384, ASIDE = 0.07;   // pixels of a picture in the list, how far the pair is from the middle behind a menu, of its width
const quiet = { wheel: 0, move: { x: 0, y: 0 }, down: () => false, hit: () => false };

export function createFinale(stage, { film, foes, body, shooter, rise, place, friend, music, nameOf, teamOf, sideOf }) {
  const { person, data } = stage, camera = new PerspectiveCamera(40, 1, 0.05, 250), { replay } = film, calm = Object.create(stage, { input: { value: quiet }, pace: { value: 1, writable: true } });
  let result = null, queue = [], part = -1, real = 0, pressed = true, on = false, standing = false, spots = null, video = null, theme = null, bus = null, loud = null, into = null, turn = 0, may = null, note = '';
  let playing = null, videos = new Map();   // the scene that plays, null = the montage; what can be saved: its scene to { blob, name, busy }
  let jobs = [], behind = false, making = false, total = 0;   // scenes that wait to be saved, one of them plays behind the menu without a sound, the end of its video is being written
  canSave().then(yes => { may = yes; tell(); });
  const kind = videoKind(), able = () => !!kind && may !== false;
  const title = ({ self, last, name }) => `${self ? tr('Own bullet') : name}  ${last?.by ? tr(finishName(last)) + '  ' : ''}+${last?.points ?? 0}`;
  const voices = () => [shooter.sfx, ...foes().map(f => f.shooter.sfx)], scoreOf = ({ points }) => Object.values(points);
  function tell(said = note) {
    note = said;
    const some = result && film.scenes.length, one = (scene, title, note, picture) => { const busy = jobs.includes(scene) || !!videos.get(scene)?.busy; return { title, note, picture, busy, done: behind && playing === scene ? min(1, real / total) : 0, save: !able() ? '' : 'Download' }; };
    data.films = !some ? [] : [one(null, 'Whole match', `${tr('The best of it')}  ${scoreOf(result).join(' : ')}`, result.picture), ...film.scenes.map(s => one(s, tr('Round {0}', s.round), title(s), s.picture))];
    data.filmnote = note || (some && !able() ? NOTE[kind ? 'page' : 'none'] : '');
  }

  // --- All side by side. They really stand there, a replay of this one moment only shows the player from the outside
  function stand() {
    const all = pairOf({ show: place().show, walls: place().walls, fighters: foes().length + 1 }), { eye } = all;
    spots = all; standing = true;
    film.stop(); replay.clear();
    rise([all.left, all.right, ...all.back].map(([x, z]) => ({ x, z, yaw: Math.atan2(x - eye[0], z - eye[2]) })));
    for (const foe of foes()) foe.follow(null, true);
    for (let i = 0; i < 20; i++) live(1 / 30, i < 19);
  }
  function live(dt, only = false) {
    const { won, first } = result, { eye, look, fov, left, right, back } = spots, him = { x: eye[0], eye: eye[1], z: eye[2], down: false }, all = foes();
    replay.clear();
    stage.loop.speed = 1; calm.pace = 1;
    person.leaning = 0; person.pitch = won ? 0.06 : -0.45; person.crouching = !won; for (const foe of all) foe.person.crouching = first !== sideOf(foe.id);
    person.update(dt, quiet.move, false, false);
    [person.position.x, person.position.z] = left; all.forEach(({ person: { position } }, i) => { [position.x, position.z] = i ? back[i - 1] : right; });   // whoever was running does not go on
    shooter.update(dt, calm);
    body.pose(dt, shooter.gun.hands.arms);
    for (const foe of all) { foe.person.pitch = first === sideOf(foe.id) ? 0.06 : -0.45; foe.update(dt, him, false); }
    shooter.after(dt, calm);
    body.draw(dt);
    stage.loop.speed = 1; stage.pace = 0;
    if (only) return;
    replay.record(dt); replay.play();
    camera.aspect = person.camera.aspect; camera.fov = fov; camera.held = camera.glass = null;
    camera.position.set(...eye); camera.lookAt(...look); if (on) camera.clearViewOffset(); else camera.setViewOffset(camera.aspect, 1, camera.aspect * ASIDE, 0, camera.aspect, 1);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    replay.view(null); replay.move(0);
    stage.eyes = camera; stage.bare = true;
  }

  // --- Sound: the main theme to the speakers as loud as the player wants, and to the video always
  function sound() {
    const ctx = sharedAudio(), { volume, music: song } = settings.now;
    bus = new GainNode(ctx, { gain: 0.8 }); loud = new GainNode(ctx, { gain: music.playing && !behind ? 0.9 * (volume * song) ** 2 : 0 });
    bus.connect(loud).connect(ctx.destination);
    into = video?.sound ?? null;
    if (into) { bus.connect(into); for (const s of voices()) s.output.connect(into); }
    theme = createTheme(ctx, bus); theme.play('fight');
    if (!behind) music.hush?.(true);
  }
  function hush() {
    if (!theme) return;
    if (into) for (const s of voices()) s.output.disconnect(into);
    const [t, b, l] = [theme, bus, loud];
    t.stop(); setTimeout(() => { b.disconnect(); l.disconnect(); }, 500);
    theme = null;
    music.hush?.(false);
  }
  const lasts = () => queue.reduce((s, k) => s + (playing ? k.whole : k.long), playing ? 0 : PAIR);

  const finale = {
    get on() { return on; }, get part() { return part; }, get videos() { return videos; }, get kind() { return kind; }, camera,   // for tests
    back: 'duel-over',   // the screen after it
    // of = of the match that has just ended, none = its montage once more. scene = only this round of it, from film.scenes. hidden = behind the menu, only for its video
    begin(of = null, scene = null, hidden = false) {
      finale.stop(); finale.drop();
      if (of) { result = { ...of, names: foes().map(f => nameOf(f.id)), me: nameOf('me'), sides: [teamOf('me'), teamOf('foe')], picture: null }; videos = new Map(); jobs = []; turn++; }
      const mine = turn;
      playing = scene; behind = hidden;
      queue = scene ? [scene] : film.best;
      part = -1; real = 0; pressed = true; on = true; total = lasts();
      if (able() && queue.length) try { video = createVideo({ width: WIDE, height: HIGH, kind, bits: max(LEAST, min(BEST, BYTES * 8 / total - 160000)) }); } catch (e) { console.warn(e); }
      try { sound(); } catch (e) { console.warn(e); }
      tell(hidden ? note : '');
      if (!scene) stand(); else if (!next()) return false;
      return on && mine === turn;
    },
    // One of data.films, 0 = the whole match
    pick(i) { const scene = film.scenes[i - 1]; return result && (scene || !i) ? finale.begin(null, scene) : false; },
    hold(down) { if (down && !pressed && on && real > 0.4) { finale.stop(); real = 0; }; pressed = down; },
    frame(dt) {
      if (!on) return false;
      real += dt;
      if (part < 0) {
        if (real < PAIR) { live(dt); return true; }
        return next();
      }
      return film.frame(dt) || next();
    },
    paint(g, w, h) {
      if (!on) return;
      picture(g, w, h);
      if (part < 0) hint(g, w, h);
      record();
    },
    // Before its end: a half of a montage is no video
    stop() { if (!on) return; on = behind = false; hush(); video?.cancel(); video = null; film.stop(); replay.clear(); standing = false; leave(); tell(); },
    still() { if (!result || on || standing) return; stand(); live(0.001); },
    drop() { if (behind) finale.stop(); if (!standing || on) return; standing = false; replay.clear(); leave(); },
    forget() { finale.stop(); finale.drop(); result = null; videos = new Map(); jobs = []; turn++; tell(''); },
    // One of data.films into a file. When there is no video of it yet, it is made behind the menu first
    save(i) {
      const scene = film.scenes[i - 1] ?? null;
      if (!result || i && !scene || !able() || jobs.includes(scene) || videos.get(scene)?.busy) return;
      if (videos.has(scene)) put(scene); else { jobs.push(scene); tell(''); }
    },
    // In every picture in which the menu after the match is seen
    tend(dt, list) {
      if (!result || making) return;
      if (on) {
        if (!behind) return;
        record();
        if (!finale.frame(dt)) { finale.still(); return; }
        const it = data.films?.[playing ? film.scenes.indexOf(playing) + 1 : 0];
        if (it) it.done = min(1, real / total);
        return;
      }
      if (list && shoot() || !jobs.length) return;
      const scene = jobs[0];
      if (videos.has(scene)) { jobs.shift(); put(scene, true); }
      else if (!finale.begin(null, scene, true) || !video) { finale.stop(); jobs.shift(); tell(NOTE.failed); finale.still(); }
    }
  };
  function look() { stage.picture.scope = null; stage.picture.render(stage.scene, camera, null, false); }
  // What the stage shows now as a small picture
  function shot() {
    const c = Object.assign(document.createElement('canvas'), { width: SMALL, height: SMALL * 9 / 16 }), g = c.getContext('2d'), { width: a, height: b } = stage.canvas, k = max(c.width / a, c.height / b);
    g.imageSmoothingQuality = 'high'; g.drawImage(stage.canvas, (c.width - a * k) / 2, (c.height - b * k) / 2, a * k, b * k);
    return c;
  }
  // A few at a time, so that the menu goes on. false = all of them have a picture
  function shoot() {
    if (!standing) return false;
    const missing = film.scenes.filter(s => s.picture === undefined), from = performance.now();
    if (!result.picture) { camera.clearViewOffset(); look(); result.picture = shot(); if (!missing.length) { live(0.001); look(); tell(); } }
    if (!missing.length) return false;
    standing = false; replay.clear();
    for (const scene of missing) {
      scene.picture = null;
      try { if (film.still(scene)) { stage.picture.scope = null; stage.picture.render(stage.scene, stage.eyes, null, false); scene.picture = shot(); } } catch (e) { console.error(e); }
      film.stop();
      if (performance.now() - from > 25) break;
    }
    stand(); live(0.001); look(); tell();
    return true;
  }
  // Into a file, late = the click was a while ago
  function put(scene, late = false) {
    const it = videos.get(scene), mine = turn;
    it.busy = true; tell('');
    saveFile(it.name, it.blob).then(how => how === 'saved' ? NOTE.saved : NOTE.declined, e => { console.error(e); return late ? NOTE.ready : NOTE.page; }).then(said => { it.busy = false; if (turn === mine) tell(said); });
  }
  function record() {
    video?.draw(v => {
      const { width: a, height: b } = stage.canvas, k = max(WIDE / a, HIGH / b);
      v.imageSmoothingQuality = 'high';
      v.drawImage(stage.canvas, (WIDE - a * k) / 2, (HIGH - b * k) / 2, a * k, b * k);
      v.scale(HIGH / 360, HIGH / 360);
      picture(v, WIDE * 360 / HIGH, 360, true);
    });
  }
  function leave() { stage.eyes = null; stage.bare = false; stage.pace = 1; }
  function next() {
    while (++part < queue.length) {
      if (!part) { standing = false; replay.clear(); theme?.play('fury'); }
      try { if (film.open(queue[part], !playing)) return true; } catch (e) { console.error(e); film.stop(); }
    }
    on = false; film.stop(); replay.clear(); standing = false; leave();
    const v = video, scene = playing, mine = turn, hidden = behind; video = null; behind = false;
    if (v) {
      making = true;
      v.stop().then(blob => {
        if (turn === mine) videos.set(scene, { blob, busy: false, name: `${NEW_MENU ? 'deadstunt' : 'make-it-quick'}-${scene ? `round-${scene.round}` : scoreOf(result).join('-')}.${v.ext}` });
        return note;
      }, e => { console.error(e); if (turn === mine && hidden) jobs = jobs.filter(j => j !== scene); return hidden ? NOTE.failed : note; }).then(said => { making = false; if (turn === mine) tell(said); });
    }
    hush();
    return false;
  }

  // Everything over the world. clean = in the video, without what only the player needs
  function picture(g, w, h, clean = false) {
    if (part >= 0) {
      if (film.on) film.paint(g, w, h, clean);
      if (bus && part === queue.length - 1) bus.gain.value = 0.8 * soft(film.left / LAST);
      return;
    }
    const bar = h * 0.09, dark = max(1 - real / FADE, 1 - (PAIR - real) / FADE), { won, first, names, me, sides } = result, y = h - bar - 14, k = soft((real - 0.35) / 0.4), each = scoreOf(result).length > 2;   // whether everybody has the points at the own name
    g.fillStyle = '#000'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar);
    g.save(); g.globalAlpha = k;
    write(g, NEW_MENU ? 'Deadstunt' : 'Make It Quick', w / 2, bar / 2, { font: 'text', align: 0.5, shadow: false });
    if (!each && NEW_MENU) cast(g, scoreOf(result).join(' : '), w / 2, y - 6, { raw: true }); else if (!each) write(g, scoreOf(result).join(' : '), w / 2, y - 4, { font: 'num', align: 0.5 });
    // Names under those who stand there, as wide as the camera sees them
    const far = Math.hypot(spots.eye[0] - spots.look[0], spots.eye[2] - spots.look[2]), wide = Math.tan(spots.fov * Math.PI / 360), teams = names.length > 1 && Object.keys(result.points).length < 3, broadly = max(names[1] ? 104 : 86, 0.5 / far / wide * h / 2 * 1.1);
    const how = (wins, side) => tr(wins ? 'Winner' : 'Lost') + (each ? `   ${result.points[side]}` : '');
    for (const [who, wins, x, align, side] of [[teams ? sides[0] : me, won, w / 2 - broadly, 0.5, 'me'], [teams ? sides[1] : names[0], first === 'foe', w / 2 + broadly, 0.5, 'foe']]) {
      write(g, who, x, y, { font: 'big', align, raw: true });
      write(g, how(wins, side), x, y - 14, { font: 'text', align, color: wins ? LIME : PALE });
    }
    // Those behind have their names over the heads, with teams all of them
    const { eye, look, left, right, back } = spots, across = [right[0] - left[0], right[1] - left[1]], broad = Math.hypot(...across);
    const over = (name, [x, z], up = 0) => {
      const u = x - eye[0], v = z - eye[2], ahead = (u * (look[0] - eye[0]) + v * (look[2] - eye[2])) / far, aside = (u * across[0] + v * across[1]) / broad, k = h / 2 / ahead / wide, at = [w / 2 + aside * k, max(bar + 24, h / 2 - (1.98 - look[1]) * k - up)];
      write(g, name, ...at, { font: names.length > 2 ? 'text' : 'big', align: 0.5, raw: true });
      return at;
    };
    if (teams) { over(me, left); over(names[0], right); }
    for (const [i, p] of back.entries()) {
      const [x, y] = over(names[i + 1], p, i > 1 ? 24 : 0), wins = first === OTHERS[i + 1];
      if (!teams) write(g, how(wins, OTHERS[i + 1]), x, y - 14, { font: 'text', align: 0.5, color: wins ? LIME : PALE });
    }
    g.restore();
    if (dark > 0) { g.fillStyle = `rgba(0,0,0,${min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
  }
  function hint(g, w, h) {
    const y = h - h * 0.045;
    g.save(); g.globalAlpha = 0.8;
    write(g, 'Skip', w - 14, y, { align: 1, shadow: false }); const key = keys.name('jump'); keycap(g, key, w - 14 - 4 - measure('Skip', 'small') - capWidth(key), y);
    g.restore();
  }
  return finale;
}
