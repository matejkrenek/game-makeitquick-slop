// The end of a match: both fighters side by side with the score, then a montage of its best kills (film.js), and a video of it all the player can save.
//   const finale = createFinale(stage, { film, foe, body, shooter, rise, place: () => place, friend, music });
//   finale.begin({ won, me, foe }) after the match; while finale.on: finale.frame(real) instead of the game, false = it is over; finale.paint(g, w, h) in every picture; finale.hold(whether the key that skips it is down)
//   finale.pick(i) plays one line of the list data.films, a round or 0 = the montage; finale.back = the screen after it; finale.save(round) = into a file, false = it has to be played first
//   finale.still() = both of them stand behind the results, finale.drop() = not any more
// A video is made while it plays, so a match itself costs nothing. The music in it is always the main theme, because that one belongs to the game: songs of the player or of others may not be in a video somebody shares
import { canSave, createVideo, saveFile, sharedAudio, videoKind } from 'engine';
import { PerspectiveCamera } from 'three';
import { createTheme } from '../game/theme.js';
import { finishName } from '../arena/combo.js';
import { LIME, PALE, keycap, write } from '../ui/draw.js';
import { settings } from '../ui/settings.js';
import { pairOf } from './pair.js';

const { min, max } = Math, soft = x => { const k = max(0, min(1, x)); return k * k * (3 - 2 * k); };
const PAIR = 3.4, FADE = 0.3, LAST = 0.7;          // s of both side by side, s of a fade, s for which the music fades out
const WIDE = 1280, HIGH = 720, BYTES = 9.2e6, BEST = 7e6, LEAST = 1.8e6;   // of the video. It should fit into 10 MB, as much as Discord takes, bits/s at most and at least
const NOTE = { none: 'This browser cannot save a video, you can only watch it', page: 'A video cannot be saved here, only watched. It works on the page of the game', failed: 'The video did not work out, play the montage once more', declined: 'Not saved' };
const quiet = { wheel: 0, move: { x: 0, y: 0 }, down: () => false, hit: () => false };

export function createFinale(stage, { film, foe, body, shooter, rise, place, friend, music }) {
  const { person, data } = stage, camera = new PerspectiveCamera(40, 1, 0.05, 250), { replay } = film, calm = Object.create(stage, { input: { value: quiet }, pace: { value: 1, writable: true } });
  let result = null, queue = [], part = -1, real = 0, pressed = true, on = false, standing = false, spots = null, video = null, theme = null, bus = null, loud = null, turn = 0, may = null, note = '';
  let whole = null, one = null, playing = null;   // what can be saved: { blob, name, busy, scene }, scene = one round, none = the montage. The last round that was seen, the one that plays now
  canSave().then(yes => { may = yes; tell(); });
  const kind = videoKind(), able = () => !!kind && may !== false;
  const title = ({ won, self, last, friendly }) => `${self ? 'Own bullet' : won === 'me' ? 'You' : friendly ? 'Your friend' : 'Opponent'}  ${last?.by ? finishName(last) + '  ' : ''}+${last?.points ?? 0}`;
  function tell(said = note) {
    note = said;
    const some = result && film.scenes.length, says = it => it.busy ? 'Saving…' : 'Save ' + (it.scene ? `round ${it.scene.round}` : 'the montage');
    data.film = !some ? '' : whole?.blob ? says(whole) : 'Watch the montage';
    data.one = some && one?.blob ? says(one) : '';
    data.films = !some ? [] : [['The whole match', 'the best of it'], ...film.scenes.map(s => [`Round ${s.round}`, title(s)])];
    data.filmnote = note || (some && !able() ? NOTE[kind ? 'page' : 'none'] : '');
  }

  // --- Both side by side. They really stand there, a replay of this one moment only shows the player from the outside
  function stand() {
    const all = pairOf({ show: place().show, walls: place().walls }), { eye } = all;
    spots = all; standing = true;
    const yaw = ([x, z]) => Math.atan2(x - eye[0], z - eye[2]), [mine, his] = [all.left, all.right].map(at => ({ x: at[0], z: at[1], yaw: yaw(at) }));
    film.stop(); replay.clear();
    rise(mine, his);
    foe.follow(null, true);
    for (let i = 0; i < 20; i++) live(1 / 30, i < 19);
  }
  function live(dt, only = false) {
    const { won } = result, { eye, look, fov, left, right } = spots, him = { x: eye[0], eye: eye[1], z: eye[2], down: false }, sad = won ? foe.person : person;
    replay.clear();
    stage.loop.speed = 1; calm.pace = 1;
    person.leaning = 0; person.pitch = won ? 0.06 : -0.45; person.crouching = !won; foe.person.crouching = won;
    person.update(dt, quiet.move, false, false);
    [person.position.x, person.position.z] = left; [foe.person.position.x, foe.person.position.z] = right;   // whoever was running does not go on
    shooter.update(dt, calm);
    body.pose(dt, shooter.gun.hands.arms);
    foe.person.pitch = sad === person ? 0.06 : -0.45;
    foe.update(dt, him, false);
    shooter.after(dt, calm);
    body.draw(dt);
    stage.loop.speed = 1; stage.pace = 0;
    if (only) return;
    replay.record(dt); replay.play();
    camera.aspect = person.camera.aspect; camera.fov = fov; camera.held = camera.glass = null;
    camera.position.set(...eye); camera.lookAt(...look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    replay.view(null); replay.move(0);
    stage.eyes = camera; stage.bare = true;
  }

  // --- Sound: the main theme to the speakers as loud as the player wants, and to the video always
  function sound() {
    const ctx = sharedAudio(), { volume, music: song } = settings.now;
    bus = new GainNode(ctx, { gain: 0.8 }); loud = new GainNode(ctx, { gain: music.playing ? 0.9 * (volume * song) ** 2 : 0 });
    bus.connect(loud).connect(ctx.destination);
    if (video) { bus.connect(video.sound); for (const s of [shooter.sfx, foe.shooter.sfx]) s.output.connect(video.sound); }
    theme = createTheme(ctx, bus); theme.play('fight');
    music.hush?.(true);
  }
  function hush() {
    if (!theme) return;
    if (video) for (const s of [shooter.sfx, foe.shooter.sfx]) s.output.disconnect(video.sound);
    const [t, b, l] = [theme, bus, loud];
    t.stop(); setTimeout(() => { b.disconnect(); l.disconnect(); }, 500);
    theme = null;
    music.hush?.(false);
  }
  const lasts = () => queue.reduce((s, k) => s + (playing.scene ? k.whole : k.long), playing.scene ? 0 : PAIR);

  const finale = {
    get on() { return on; }, get part() { return part; }, get whole() { return whole; }, get one() { return one; }, get kind() { return kind; }, camera,   // for tests
    back: 'duel-over',   // the screen after it
    // of = of the match that has just ended, none = its montage once more. scene = only this round of it, from film.scenes
    begin(of = null, scene = null) {
      finale.stop(); finale.drop();
      if (of) { result = { ...of, friendly: friend.on }; whole = one = null; turn++; }
      const it = playing = { blob: null, name: '', busy: false, scene };
      queue = scene ? [scene] : film.best;
      part = -1; real = 0; pressed = true; on = true; note = '';
      if (able() && queue.length) try { video = createVideo({ width: WIDE, height: HIGH, kind, bits: max(LEAST, min(BEST, BYTES * 8 / lasts() - 160000)) }); } catch (e) { console.warn(e); }
      try { sound(); } catch (e) { console.warn(e); }
      tell('');
      if (!scene) stand(); else if (!next()) return false;
      return on && playing === it;
    },
    // One line of the list on the screen, 0 = the whole match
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
      video?.draw(v => {
        const { width: a, height: b } = stage.canvas, k = max(WIDE / a, HIGH / b);
        v.imageSmoothingQuality = 'high';
        v.drawImage(stage.canvas, (WIDE - a * k) / 2, (HIGH - b * k) / 2, a * k, b * k);
        v.scale(HIGH / 360, HIGH / 360);
        picture(v, WIDE * 360 / HIGH, 360, true);
      });
    },
    // Before its end: a half of a montage is no video
    stop() { if (!on) return; on = false; hush(); video?.cancel(); video = null; film.stop(); replay.clear(); standing = false; leave(); tell(); },
    still() { if (!result || on || standing) return; stand(); live(0.001); },
    drop() { if (!standing || on) return; standing = false; replay.clear(); leave(); },
    forget() { finale.stop(); finale.drop(); result = whole = one = null; turn++; tell(''); },
    // The montage, or the round that was seen last. false = there is no video of it yet, it has to be played first
    save(round = false) {
      const it = round ? one : whole;
      if (!it?.blob) return false;
      if (it.busy) return true;
      it.busy = true; tell('');
      saveFile(it.name, it.blob).then(how => how === 'saved' ? '' : NOTE.declined, e => { console.error(e); return NOTE.page; }).then(said => { it.busy = false; if (it === whole || it === one) tell(said); });
      return true;
    }
  };
  function leave() { stage.eyes = null; stage.bare = false; stage.pace = 1; }
  function next() {
    while (++part < queue.length) {
      if (!part) { standing = false; replay.clear(); theme?.play('fury'); }
      try { if (film.open(queue[part], !playing.scene)) return true; } catch (e) { console.error(e); film.stop(); }
    }
    on = false; film.stop(); replay.clear(); standing = false; leave();
    const v = video, it = playing, mine = turn; video = null;
    if (v) v.stop().then(blob => {
      if (turn !== mine) return;
      it.blob = blob; it.name = `make-it-quick-${it.scene ? `round-${it.scene.round}` : `${result.me}-${result.foe}`}.${v.ext}`;
      if (it.scene) one = it; else whole = it;
      tell();
    }, e => { console.error(e); if (turn === mine) tell(NOTE.failed); });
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
    const bar = h * 0.09, dark = max(1 - real / FADE, 1 - (PAIR - real) / FADE), { won, me, foe: his } = result, name = result.friendly ? 'Your friend' : 'Opponent', y = h - bar - 14, k = soft((real - 0.35) / 0.4);
    g.fillStyle = '#000'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar);
    g.save(); g.globalAlpha = k;
    write(g, 'Make It Quick', w / 2, bar / 2, { font: 'text', align: 0.5, shadow: false });
    write(g, `${me} : ${his}`, w / 2, y - 4, { font: 'num', align: 0.5 });
    // Names under those who stand there, as wide as the camera sees them
    const far = Math.hypot(spots.eye[0] - spots.look[0], spots.eye[2] - spots.look[2]), side = max(86, 0.5 / far / Math.tan(spots.fov * Math.PI / 360) * h / 2 * 1.1);
    for (const [who, wins, x, align] of [['You', won, w / 2 - side, 0.5], [name, !won, w / 2 + side, 0.5]]) {
      write(g, who, x, y, { font: 'big', align });
      write(g, wins ? 'Winner' : 'Lost', x, y - 14, { font: 'text', align, color: wins ? LIME : PALE });
    }
    g.restore();
    if (dark > 0) { g.fillStyle = `rgba(0,0,0,${min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
  }
  function hint(g, w, h) {
    const y = h - h * 0.045;
    g.save(); g.globalAlpha = 0.8;
    write(g, 'Skip', w - 14, y, { align: 1, shadow: false }); keycap(g, 'Space', w - 14 - 4 - 16.4 - 29, y);
    g.restore();
  }
  return finale;
}
