// The film at the end of a zombie game (film.js) as something to watch once more and to save: all of it and each of its scenes, on the page Replays (menu/over.js), as after a match (duel/finale.js).
//   const reels = createReels(stage, { film, music: of the game (game/music.js), nameOf: seat => name, mood: scene => the light of the map in that scene, null = as it is now });
//   reels.soon() = the player has just fallen, the film comes in a moment; reels.begin() instead of film.start() when a game is over, false = there is nothing to show; while reels.on: reels.frame(real) instead of the game, false = it is over; reels.paint(g, w, h) in every picture; reels.stop() = before its end, a half of a film is no video
//   reels.ends() = the results come: data.films is there; reels.pick(i) plays one of them, 0 = the whole film; reels.save(i) = into a file, made behind the menu when there is none yet; reels.tend(dt, whether they are seen) in every picture of the menu after a game; reels.drop() = that menu is left; reels.forget() = another game
// A video is made while it plays, for the player or behind the menu, so a game itself costs nothing. The music of the film is always the main theme, because that one belongs to the game: songs of the player or of others may not be in a video somebody shares. The player hears it too, as loud as the music is set, and the song that played is silent meanwhile. The last fall ends it
import { canSave, saveFile, sharedAudio, videoKind } from 'engine';
import { createTheme } from '../game/theme.js';
import { tr } from '../lang/index.js';
import { settings } from '../ui/settings.js';
import { NOTE, into, thumbOf, videoOf } from '../ui/video.js';
import { finishName } from './combo.js';

const { min } = Math, LOUD = 0.8, LAST = 0.7;   // LAST = s for which the music of a video fades out
const FALL = 0.6, COMES = -0.45, DOWN = 0.4;          // which moments are in the list: s from a fall for the whole film and for the fall itself, s from the last kill

export function createReels(stage, { film, music, nameOf, mood }) {
  let on = false, behind = false, making = false, over = false, may = null, note = '', turn = 0, real = 0, total = 0;   // behind = it plays behind the menu, making = the end of a video is being written, over = there are results
  let list = [], playing = null, video = null, sound = null, theme = null, bus = null;     // list = what is on the page: { scenes, title, note, name, at: [scene, t], picture, file: { blob, name }, busy }, playing = one of them
  const jobs = [];                                               // those that wait to be saved
  const kind = videoKind(), able = () => !!kind && may !== false;
  canSave().then(yes => { may = yes; tell(); });

  function made() {
    const { scenes } = film, last = scenes.findLast(s => s.kind === 'fall') ?? scenes.at(-1), { data } = stage;
    if (!scenes.length) return [];
    const one = (s, i) => {
      const fell = s.kind === 'fall', name = nameOf(s.who);
      return { scenes: [{ ...s, short: false }], name: `deadstunt-zombies-${i + 1}`, title: fell ? tr('The fall') : tr('Wave {0}', s.wave), at: [s, s.t + (fell ? COMES : DOWN)],
        note: fell ? name : [name, tr(s.kills.length === 1 ? '{0} kill' : '{0} kills', s.kills.length), s.how && tr(finishName({ by: s.how })), `+${s.points}`].filter(Boolean).join('  ') };
    };
    return [{ scenes, name: `deadstunt-zombies-wave-${data.wave}`, title: 'Whole film', note: `${tr('Wave {0}', data.wave)}  ${tr('Score')} ${data.score}`, at: [last, last.t + (last.kind === 'fall' ? FALL : DOWN)] }, ...scenes.length > 1 ? scenes.map(one) : []];   // the only scene is the whole film
  }
  const alive = it => it.scenes.some(s => s.clip.count);
  function tell(said = note) {
    note = said;
    stage.data.films = !over ? [] : list.map(it => ({ title: it.title, note: it.note, picture: it.picture, busy: !!it.busy || jobs.includes(it), done: behind && playing === it ? min(1, real / total) : 0, save: able() ? 'Download' : '' }));
    stage.data.filmnote = note || (over && list.length && !able() ? NOTE[kind ? 'page' : 'none'] : '');
  }

  // --- Sound: the main theme for the player and for the video, which has also what is heard in the film
  function tune() {
    if (theme) return;
    const ctx = sharedAudio();
    bus = new GainNode(ctx, { gain: LOUD }); theme = createTheme(ctx, bus, { only: ['fury', 'lost'] });
  }
  function hears() {
    const loud = !behind && music.playing, to = video?.sound, { voices } = film, { volume, music: song } = settings.now;
    if (!loud && !to) return;
    tune();
    const ctx = sharedAudio(), out = new GainNode(ctx, { gain: loud ? 0.9 * (volume * song) ** 2 : 0 }), now = bus, ends = [];
    now.gain.value = LOUD; now.connect(out).connect(ctx.destination); ends.push(() => { now.disconnect(out); out.disconnect(); });
    if (to) { now.connect(to); for (const s of voices) s.output.connect(to); ends.push(() => now.disconnect(to)); }
    if (loud) music.hush(true);
    theme.play('fury');
    sound = { ended: false, off() { theme.stop(); setTimeout(() => { for (const end of ends) end(); }, 500); if (to) for (const s of voices) s.output.disconnect(to); if (loud) music.hush(false); } };
  }
  function quiet() { sound?.off(); sound = null; }
  function play(it, hidden = false) {
    reels.stop();
    const scenes = it.scenes.filter(s => s.clip.count);
    playing = it; behind = hidden; real = 0; total = film.lasts(scenes);
    if (!scenes.length || !film.open(scenes, { hidden })) { behind = false; return false; }
    on = true;
    if (able() && !it.file) try { video = videoOf(kind, total); } catch (e) { console.warn(e); video = null; }
    try { hears(); } catch (e) { console.warn(e); quiet(); }
    mood(film.scene);
    return true;
  }
  function leave() { on = behind = false; quiet(); film.stop(); mood(null); }
  function done() {
    const v = video, it = playing, mine = turn, hidden = behind;
    video = null; leave();
    if (!v) return;
    making = true;
    v.stop().then(blob => { it.file = { blob, name: `${it.name}.${v.ext}` }; return note; }, e => { console.error(e); if (hidden && turn === mine) jobs.shift(); return hidden ? NOTE.failed : note; }).then(said => { making = false; if (turn === mine) tell(said); });
  }
  function record() { if (video) into(video, stage.canvas, (g, w, h) => film.paint(g, w, h, true), film.tint); }

  // --- The page
  function look() { const { eyes, person, picture, scene } = stage; picture.scope = null; picture.render(scene, eyes ?? person.camera, null, false); }
  // A few at a time, so that the menu goes on. false = all of them have a picture
  function shoot() {
    const missing = list.filter(it => it.picture === undefined), from = performance.now();
    if (!missing.length) return false;
    for (const it of missing) {
      it.picture = null;
      try { if (it.at[0].clip.count && film.still(...it.at)) { mood(it.at[0]); look(); it.picture = thumbOf(stage.canvas); } } catch (e) { console.error(e); }
      film.stop();
      if (performance.now() - from > 25) break;
    }
    mood(null); look(); tell();
    return true;
  }
  // Into a file, late = the click was a while ago
  function put(it, late = false) {
    const mine = turn;
    it.busy = true; tell('');
    saveFile(it.file.name, it.file.blob).then(how => how === 'saved' ? NOTE.saved : NOTE.declined, e => { console.error(e); return late ? NOTE.ready : NOTE.page; }).then(said => { it.busy = false; if (turn === mine) tell(said); });
  }

  const reels = {
    get on() { return on && !behind; }, get behind() { return behind; }, get list() { return list; }, kind,   // the last three for tests
    soon() { if (music.playing || kind) tune(); },
    begin() { film.ready(); list = made(); return !!list.length && play(list[0]); },
    ends() { if (!list.length) { film.ready(); list = made(); } over = true; tell(''); },
    pick(i) { return over && !!list[i] && play(list[i]); },
    frame(dt) {
      if (!on) return false;
      real += dt;
      if (sound) {
        if (film.ended && !sound.ended) { sound.ended = true; theme.end(false, null); }
        bus.gain.value = LOUD * min(1, film.left / LAST);
      }
      if (!film.frame(dt)) { done(); return false; }
      mood(film.scene, dt);
      return true;
    },
    paint(g, w, h) { if (!on) return; film.paint(g, w, h); record(); },
    stop() { if (!on) return; video?.cancel(); video = null; leave(); tell(); },
    save(i) {
      const it = list[i];
      if (!over || !it || !able() || it.busy || jobs.includes(it)) return;
      if (it.file) put(it); else { jobs.push(it); tell(''); }
    },
    tend(dt, seen) {
      if (!over || making || on && !behind) return;
      if (on) {
        record();
        if (!reels.frame(dt)) return;
        const it = stage.data.films[list.indexOf(playing)];
        if (it) it.done = min(1, real / total);
        return;
      }
      if (seen && shoot() || !jobs.length) return;
      const it = jobs[0];
      if (it.file) { jobs.shift(); put(it, true); }
      else if (!play(it, true) || !video) { reels.stop(); jobs.shift(); tell(NOTE.failed); }
    },
    // Somebody has left, and what was seen of them is gone
    gone() { if (!over) return; list = list.filter(alive); for (const it of [...jobs]) if (!alive(it)) jobs.splice(jobs.indexOf(it), 1); tell(); },
    drop() { if (behind) reels.stop(); },
    forget() { reels.stop(); list = []; jobs.length = 0; over = false; playing = null; turn++; tell(''); }
  };
  return reels;
}
