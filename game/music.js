// Music of the whole game: one player for all places, so that a song goes on from the menu to a fight and back. What plays is chosen by the player in ui/player.js, songs are in sound/songs.js and the player adds own ones
//   music.menu(true) = a menu is open and the song is heard whole, music.menu(true, true) = only a pause, in the game it follows how tense it is: every frame music.feel(tensionOf(...), rest), music.update(dt)
//   rest = between two rounds or waves, music.end(won) = the game ended. Only the main theme (game/theme.js) knows these two: it changes its phases, other songs only their loudness
// Nothing is downloaded before the first menu is seen, and then only the song that plays
import { onSound, sharedAudio } from 'engine';
import { SONGS } from '../sound/songs.js';
import { THEME } from '../sound/theme.js';
import { settings } from '../ui/settings.js';
import { createShelf } from './shelf.js';
import { readTags } from './tags.js';
import { createTheme, phaseOf } from './theme.js';

const KEY = 'music-2', LOUD = 0.9, EVEN = -16;   // LOUD at the top of both sliders, EVEN = dB of an own song after it is made as loud as the others
const CALM = [0.45, 2600], TENSE = [0.8, 18000];   // how loud and up to how many Hz when nothing happens and at the worst, so that steps are heard over it
const THEME_IN_GAME = [0.8, 18000], THEME_PAUSED = [0.6, 650];   // the same for the main theme, its phases are quiet by themselves
const RISE = 1.5, FALL = 7, { exp, max, min, log10, sqrt } = Math;

export function createGameMusic() {
  const shelf = createShelf(), kept = (() => { try { const read = key => JSON.parse(localStorage.getItem(key)); return read(KEY) ?? { paused: read('music')?.paused }; } catch { return {}; } })();   // 'music' is from before the main theme: only whether it played is taken from it
  let own = [], at = null, wanted = !kept.paused, on = false, menu = true, paused = false, level = 0, goal = 0, peak = 0, heard = -1, wait = 0, note = '', until = 0, failed = 0, loudness = 1;
  let ctx = null, audio = null, out = null, tone = null, asked = false, off = () => {}, address = '', theme = null;
  const list = () => [THEME, ...own, ...SONGS], find = id => list().find(s => s.id === id), current = () => at ?? THEME, adapts = () => current() === THEME;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ song: current().id, paused: !wanted })); } catch {} };
  const say = (text, seconds = 6) => { note = text; until = performance.now() + seconds * 1000; };
  const ready = shelf.all().then(songs => { own = songs.map(seen); at ??= find(kept.song) ?? list()[0]; });
  function seen(song) { return { ...song, own: true, cover: song.picture ? URL.createObjectURL(song.picture) : '' }; }

  function open() {
    if (audio) return;
    audio = new Audio(); audio.crossOrigin = 'anonymous'; audio.preload = 'auto';
    ctx = sharedAudio();
    out = new GainNode(ctx, { gain: 0 }); tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 18000, Q: 0.5 });
    ctx.createMediaElementSource(audio).connect(tone).connect(out).connect(ctx.destination);
    theme = createTheme(ctx, tone, { onFail() { if (!adapts() || !wanted) return; say(`${THEME.title} did not load`); step(1); } });
    audio.onended = () => step(1);
    audio.onplaying = () => { failed = 0; };
    audio.onpause = () => { if (asked && !audio.ended && !document.hidden) { wanted = false; keep(); } };   // a key of the keyboard or headphones taken off
    audio.onerror = () => { if (audio.src !== address) return; say(`${current().title} did not load`); if (++failed < list().length) step(1); else { wanted = asked = false; } };
    mix(0.01);
  }
  let hushed = false;   // something else plays instead
  const reach = (p, v, seconds) => { p.cancelScheduledValues(0); p.setTargetAtTime(v, ctx.currentTime, seconds); };
  function mix(seconds) {
    if (!ctx) return;
    if (adapts()) {
      const [loud, bright] = menu ? paused ? THEME_PAUSED : [1, 18000] : THEME_IN_GAME;
      reach(out.gain, hushed ? 0 : loudness * loud, seconds); reach(tone.frequency, bright, seconds);
      return;
    }
    const [quiet, dull] = CALM, [loud, bright] = TENSE;
    heard = level;
    reach(out.gain, hushed ? 0 : loudness * (current().gain ?? 1) * (menu ? 1 : quiet + (loud - quiet) * level), seconds);
    reach(tone.frequency, menu ? bright : dull * (bright / dull) ** level, seconds);
  }
  // Makes what is heard what it should be: the right song, playing or not
  async function go() {
    await ready;
    if (!on || !wanted || document.hidden) { asked = false; audio?.pause(); theme?.stop(); return; }
    off(); off = onSound(() => {
      if (!on || !wanted || document.hidden) return;
      open();
      ctx.resume().catch(() => {});
      if (adapts()) { asked = false; audio.pause(); mix(0.02); theme.play(menu && !paused ? 'menu' : theme.wish === 'menu' ? 'calm' : theme.wish); return; }
      theme.stop();
      const song = current(), url = song.url ?? (song.url = URL.createObjectURL(song.file));
      if (address !== url) address = audio.src = url;
      mix(0.02);
      asked = true;
      audio.play().catch(e => { if (e.name === 'NotAllowedError') { asked = wanted = false; } });   // the button starts it. Others come from onerror or another song
      if (navigator.mediaSession && globalThis.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: song.by });
    });
  }
  function choose(song) { at = song; keep(); go(); }
  function step(by) { const all = list(); choose(all[(all.findIndex(s => s.id === current().id) + by + all.length) % all.length]); }
  settings.on(now => { loudness = LOUD * (now.volume * now.music) ** 2; mix(0.02); });
  document.addEventListener('visibilitychange', go);

  // How loud a file is, so that songs do not jump: the mean of its louder parts. It fails for what the browser can not play
  async function gainOf(file) {
    const { length, numberOfChannels, sampleRate, ...b } = await decode(file), data = b.data, block = sampleRate * 0.4 | 0, parts = [];
    for (let i = 0; i + block <= length; i += block) { let sum = 0; for (const d of data) for (let j = i; j < i + block; j += 4) sum += d[j] * d[j]; parts.push(sum / (block / 4)); }
    const some = parts.filter(p => p > 1e-7), mean = some.reduce((a, p) => a + p, 0) / max(1, some.length), loudest = some.filter(p => p > mean / 10), db = 10 * log10(max(1e-7, loudest.reduce((a, p) => a + p, 0) / max(1, loudest.length)));
    return min(2, max(0.1, 10 ** ((EVEN - db) / 20)));
  }
  async function decode(file) {
    const b = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await file.arrayBuffer());
    return { length: b.length, sampleRate: b.sampleRate, numberOfChannels: b.numberOfChannels, data: Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)) };
  }
  const music = {
    get song() { return current(); }, get playing() { return wanted; }, get phase() { return adapts() ? theme?.phase ?? '' : ''; }, get note() { return performance.now() < until ? note : ''; },
    get done() { return adapts() ? theme?.done ?? 0 : audio?.duration > 0 && address && address === current().url ? audio.currentTime / audio.duration : 0; },
    menu(yes, pause = false) { menu = yes; paused = yes && pause; if (!yes) goal = 0; mix(0.25); if (yes && !pause) { peak = 0; theme?.want('menu'); } if (!on) { on = true; go(); } },
    feel(k, rest = false) {
      goal = max(0, min(1, k)); peak = rest ? 0 : max(peak, goal);
      if (!menu) theme?.want(rest ? 'breath' : phaseOf(theme.wish, peak));
    },
    end(won) { if (adapts()) theme?.end(won); },
    // Every frame of the game, real seconds
    update(dt) {
      peak = max(goal, peak + (goal - peak) * (1 - exp(-dt / FALL)));   // up at once, down slowly
      level += (goal - level) * (1 - exp(-dt / (goal > level ? RISE : FALL)));
      if ((wait -= dt) <= 0 && !adapts() && Math.abs(level - heard) > 0.015) { wait = 0.4; mix(0.3); }
    },
    // Silent for as long as something else plays, the song goes on meanwhile
    hush(yes) { hushed = yes; mix(0.08); },
    toggle() { wanted = !wanted; keep(); go(); },
    next() { wanted = true; step(1); },
    // As every player does it: back to the beginning, and at the beginning to the song before
    back() { wanted = true; if (!adapts() && audio && asked && audio.currentTime > 4) { audio.currentTime = 0; keep(); go(); } else step(-1); },
    // Files of the player. Those that can not be played are left out, the first good one begins
    async add(files) {
      await ready;
      let first = null, bad = 0, lost = 0;
      const all = [...files];
      for (const [i, file] of all.entries()) {
        say(all.length > 1 ? `Adding ${i + 1} of ${all.length}…` : 'Adding…', 60);
        const id = `own-${file.name}-${file.size}`, there = find(id);
        if (there) { first ??= there; continue; }
        try {
          const [{ title, by, picture }, gain] = await Promise.all([readTags(file), gainOf(file)]), song = { id, title, by, picture, gain, file: new Blob([file], { type: file.type || 'audio/mpeg' }), added: Date.now() + i / 1000 };
          if (!await shelf.put(song)) lost++;
          const mine = seen(song);
          own.push(mine); first ??= mine;
        } catch (e) { console.warn(file.name, e); bad++; }
      }
      say(bad ? `${bad === 1 ? 'One file' : bad + ' files'} can not be played here` : lost ? 'Only until the page is closed' : 'Added', 4);
      if (first) { wanted = true; choose(first); }
    },
    // Takes an own song away for good
    async remove(song = current()) {
      if (!song.own) return;
      if (song.id === current().id) step(1);
      own = own.filter(s => s !== song);
      setTimeout(() => { for (const url of [song.url, song.cover]) if (url) URL.revokeObjectURL(url); }, 2000);   // the player still lets go of it
      await shelf.drop(song.id);
    },
    stop() { on = false; go(); }
  };
  return music;
}
export const music = globalThis.document ? createGameMusic() : null;
