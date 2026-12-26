// Music of the whole game: one player for all places, so that a song goes on from the menu to a fight and back. What plays is chosen by the player in menu/song.js, songs are in sound/songs.js and the player adds own ones
//   music.menu(true) = a menu is open and the song is heard whole, music.menu(true, true) = only a pause, in the game it follows how tense it is: every frame music.feel(tensionOf(...), rest), music.update(dt)
//   music.menu(yes, pause, true) = zombies: they have phonk of their own (sound/zombies.js) with phases that follow what happens (game/drops.js), unless the player picked a song or turned shuffle off. Then music.feel(tension, rest, health of the boss from 1 to 0 or null)
//   rest = between two rounds or waves, music.end(won) = the game ended. Only the main theme (game/theme.js) knows these two: it changes its phases, other songs only their loudness
// Songs change by themselves (game/shuffle.js says when and which): the new one is heard before the old one fades. music.shuffle = false plays the list in its order and leaves the main theme on
// Nothing is downloaded before the first menu is seen, and then only the song that plays
import { onSound, sharedAudio } from 'engine';
import { isShown, shownOf } from '../data/shown.js';
import { SONGS } from '../sound/songs.js';
import { THEME, THEMES } from '../sound/theme.js';
import { ZOMBIES } from '../sound/zombies.js';
import { tr } from '../lang/index.js';
import { settings } from '../ui/settings.js';
import { createDrops, levelOf } from './drops.js';
import { createShelf } from './shelf.js';
import { mayChange, pick } from './shuffle.js';
import { readTags } from './tags.js';
import { createTheme, phaseOf } from './theme.js';

const KEY = 'music-2', LOUD = 0.9, EVEN = -16;   // LOUD at the top of both sliders, EVEN = dB of an own song after it is made as loud as the others
const CALM = [0.45, 2600], TENSE = [0.8, 18000];   // how loud and up to how many Hz when nothing happens and at the worst, so that steps are heard over it
const THEME_IN_GAME = [0.8, 18000], THEME_PAUSED = [0.6, 650];   // the same for the main theme, its phases are quiet by themselves
const DROPS = [0.9, 18000];   // the same for the zombies, their songs grow by phases
const FAST = 0.15, SLOW = 2.5, TICK = 0.25;   // s in which one song takes over from another: by a button, by itself. s between two looks at it
const RISE = 1.5, FALL = 7, { exp, max, min, log10, sqrt } = Math;

export function createGameMusic() {
  const shelf = createShelf(), kept = (() => { try { const read = key => JSON.parse(localStorage.getItem(key)); return read(KEY) ?? { paused: read('music')?.paused }; } catch { return {}; } })();   // 'music' is from before the main theme: only whether it played is taken from it
  let own = [], at = null, wanted = !kept.paused, on = false, menu = true, paused = false, level = 0, goal = 0, peak = 0, heard = -1, wait = 0, note = '', until = 0, failed = 0, loudness = 1;
  let shuffle = kept.shuffle ?? true, past = kept.heard ?? [], trail = [], played = 0, picked = false, resting = false, fresh = false, before = null;   // past = ids heard in this turn, trail = songs for the button back, before = the song that may still play while another comes by itself
  let scary = false, stage = 'calm', boss = null, rested = true, fought = null, usual = null, dread = [];   // scary = the songs of the zombies are on, stage = the phase that is wanted, fought = the song a wave was fought with, usual = the song to go back to, dread = ids of them heard in this turn
  let plays = !!new Audio().canPlayType('audio/mp4; codecs="opus"');   // whether they can be heard here
  const ahead = {};   // the next song for waves and for bosses
  let ctx = null, out = null, tone = null, off = () => {}, theme = null, drops = null, voices = [], decks = [], live = null, next = null, slow = FAST;   // voices = the main theme, the zombies and two decks for songs, live = the one that is heard, next = the one that comes as soon as it sounds
  const list = () => [THEME, ...THEMES, ...own, ...SONGS.filter(s => isShown('songs', s.id))], find = id => [...list(), ...ZOMBIES].find(s => s.id === id), current = () => at ?? THEME, adapts = () => current() === THEME;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ song: (current().bpm ? usual ?? THEME : current()).id, paused: !wanted, shuffle, heard: past })); } catch {} };
  const say = (text, seconds = 6) => { note = text; until = performance.now() + seconds * 1000; };
  const ready = shelf.all().then(songs => { own = songs.map(seen); at ??= find(kept.song) ?? list()[0]; });
  function seen(song) { return { ...song, own: true, cover: song.picture ? URL.createObjectURL(song.picture) : '' }; }

  // One of what can sound at once, with its own fades
  function voice(halt, sounds) {
    const gain = new GainNode(ctx, { gain: 0 });
    let timer = 0;
    gain.connect(tone);
    return {
      gain, loud: 1, sounds, halt() { clearTimeout(timer); halt(); },
      up(seconds) { clearTimeout(timer); reach(gain.gain, this.loud, seconds / 4); },
      down(seconds) { clearTimeout(timer); reach(gain.gain, 0, seconds / 4); timer = setTimeout(halt, seconds * 1000); }
    };
  }
  function deck() {
    const audio = new Audio(), d = voice(() => { d.asked = false; audio.pause(); }, () => d.asked && !audio.paused && audio.readyState > 2);
    Object.assign(d, { audio, url: '', asked: false });
    audio.crossOrigin = 'anonymous'; audio.preload = 'auto';
    ctx.createMediaElementSource(audio).connect(d.gain);
    audio.onended = () => { if (d === live && !next) forward(FAST); };
    audio.onplaying = () => { if (d.asked) failed = 0; arrive(); };
    audio.onpause = () => { if (d.asked && d === (next ?? live) && !audio.ended && !document.hidden) { wanted = false; keep(); go(); } };   // a key of the keyboard or headphones taken off
    audio.onerror = () => { if (!d.asked || audio.src !== d.url) return; d.halt(); d.url = ''; say(tr('{0} did not load', current().title)); if (++failed < list().length) forward(FAST); else { wanted = false; go(); } };
    return d;
  }
  function open() {
    if (ctx) return;
    ctx = sharedAudio();
    out = new GainNode(ctx, { gain: 0 }); tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 18000, Q: 0.5 });
    tone.connect(out).connect(ctx.destination);
    const main = voice(() => theme.stop(), () => !!theme.phase);
    theme = createTheme(ctx, main.gain, { onFail() { if (!adapts() || !wanted) return; say(tr('{0} did not load', THEME.title)); forward(FAST); } });
    const loud = voice(() => drops.stop(), () => !!drops.phase);
    drops = createDrops(ctx, loud.gain, { onFail() { plays = scary = false; dreads(); } });
    decks = [deck(), deck()]; voices = [main, loud, ...decks];
    setInterval(tick, TICK * 1000);
    mix(0.01);
  }
  let hushed = false;   // something else plays instead
  // Another voice takes over. By a button the old one goes at once, by itself only when the new one sounds, so there is no hole while it loads
  function turn(to, seconds) {
    next = to; slow = seconds;
    if (seconds === FAST) for (const v of voices) if (v !== to) v.down(FAST);
    arrive();
  }
  function arrive() {
    if (!next?.sounds()) return;
    for (const v of voices) if (v !== next) v.down(slow);
    next.up(slow); live = next; next = before = null;
  }
  function tick() {
    if (!on || !wanted || document.hidden) return;
    arrive();
    if (next || !live) return;
    played += TICK;
    const left = live.audio ? live.audio.duration - live.audio.currentTime : Infinity;
    if (left < SLOW || shuffle && !current().bpm && mayChange({ played, endless: adapts(), picked, menu, paused, rest: resting, level, busy: adapts() && theme.phase === 'end' })) { before = current(); forward(SLOW); }
  }
  const reach = (p, v, seconds) => { p.cancelScheduledValues(0); p.setTargetAtTime(v, ctx.currentTime, seconds); };
  function mix(seconds) {
    if (!ctx) return;
    if (adapts() || current().bpm) {
      const [loud, bright] = menu ? paused ? THEME_PAUSED : [1, 18000] : adapts() ? THEME_IN_GAME : DROPS;
      reach(out.gain, hushed ? 0 : loudness * loud, seconds); reach(tone.frequency, bright, seconds);
      return;
    }
    const [quiet, dull] = CALM, [loud, bright] = TENSE;
    heard = level;
    reach(out.gain, hushed ? 0 : loudness * (menu ? 1 : quiet + (loud - quiet) * level), seconds);
    reach(tone.frequency, menu ? bright : dull * (bright / dull) ** level, seconds);
  }
  // Makes what is heard what it should be: the right song, playing or not
  async function go(seconds = FAST) {
    await ready;
    if (!on || !wanted || document.hidden) { next = before = null; for (const v of voices) v.halt(); return; }
    off(); off = onSound(() => {
      if (!on || !wanted || document.hidden) return;
      open();
      ctx.resume().catch(() => {});
      mix(max(0.02, seconds / 4));
      if (adapts()) { theme.play(menu && !paused ? 'menu' : theme.wish === 'menu' ? 'calm' : theme.wish); turn(voices[0], seconds); return; }
      if (current().bpm) { drops.play(current(), stage); turn(voices[1], seconds); return; }
      const song = current(), url = song.url ?? (song.url = URL.createObjectURL(song.file)), d = decks.find(d => d.url === url) ?? decks.find(d => !d.asked) ?? decks.find(d => d !== live);
      if (d.url !== url) { d.halt(); d.url = d.audio.src = url; } else if (fresh) d.audio.currentTime = 0;
      fresh = false; d.loud = song.gain ?? 1; d.asked = true;
      d.audio.play().catch(e => {
        if (e.name !== 'NotAllowedError' || d !== next && d !== live) return;   // others come from onerror or another song
        d.halt();
        if (before) { at = before; next = before = null; played = 0; keep(); mix(0.3); } else wanted = false;   // the old one plays on, or the button starts it
      });
      turn(d, seconds);
      if (navigator.mediaSession && globalThis.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: song.by, artwork: song.cover ? [{ src: song.cover }] : [] });
    });
  }
  function choose(song, seconds = FAST, on = false) { at = song; fresh = !on; played = 0; if (!song.bpm && !past.includes(song.id)) past.push(song.id); keep(); go(seconds); }
  function step(by) { const all = list(); choose(all[(all.findIndex(s => s.id === current().id) + by + all.length) % all.length]); }
  // Songs of the zombies: another one with every wave, bosses have theirs
  function look(big) {
    if (ahead[big]) return ahead[big];
    const ids = shownOf('songs', ZOMBIES.filter(s => s.boss === big).map(s => s.id)), [id, heard] = pick(ids, dread, current().id);
    dread = [...dread.filter(id => !ids.includes(id)), ...heard];
    return ahead[big] = find(id);
  }
  function take(big, seconds) {
    const song = look(big);
    ahead[big] = null;
    if (!current().bpm) { usual = before = current(); trail = [...trail.slice(-30), usual.id]; }
    choose(song, seconds, true);
  }
  function dreads(begins = false) {
    if (!at) return;   // it is still read what the player had
    const song = current(), big = boss !== null;
    if (!scary) { if (song.bpm) choose(usual ?? THEME, SLOW, true); return; }
    if (!shuffle || picked) return;
    const now = paused && song.bpm ? stage : levelOf(stage, { tension: peak, rest: rested || menu, boss });
    const changes = now !== stage;
    stage = now;
    if (!song.bpm || big && !song.boss || begins && !big && (song.boss || fought === song)) take(big, song.bpm ? FAST : SLOW);
    else if (changes && on && wanted && !document.hidden) drops?.play(song, stage);
    if (rested) drops?.prepare(look(false)); else fought = current();
  }
  // The song after this one. By itself, unless a button says that the player picked it
  function forward(seconds, byPlayer = false) {
    if (scary && shuffle && (current().bpm || !byPlayer)) { picked = false; take(boss !== null, seconds); return; }
    const all = list();
    let to = all[(all.findIndex(s => s.id === current().id) + 1) % all.length];
    if (shuffle) { let id; [id, past] = pick(all.map(s => s.id), past, current().id); to = find(id); }
    trail = [...trail.slice(-30), current().id]; picked = byPlayer;
    choose(to, seconds);
  }
  settings.on(now => { loudness = LOUD * (now.volume * now.music) ** 2; mix(0.02); });
  document.addEventListener('visibilitychange', () => go());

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
    get song() { return current(); }, get playing() { return wanted; }, get phase() { return adapts() ? theme?.phase ?? '' : current().bpm ? drops?.phase ?? '' : ''; }, get note() { return performance.now() < until ? note : ''; },
    get done() { if (adapts()) return theme?.done ?? 0; if (current().bpm) return drops?.done ?? 0; const { url } = current(), a = url && decks.find(d => d.url === url)?.audio; return a?.duration > 0 ? a.currentTime / a.duration : 0; },
    get shuffle() { return shuffle; }, set shuffle(yes) { shuffle = yes; if (yes) picked = false; say(yes ? 'Songs change by themselves' : 'Songs go in order', 3); keep(); },
    menu(yes, pause = false, zombies = false) { if (scary !== (zombies && plays)) { scary = !scary; stage = 'calm'; boss = null; rested = true; fought = null; } menu = yes; paused = yes && pause; if (!yes) goal = 0; resting = false; mix(0.25); if (yes && !pause) { peak = 0; boss = null; rested = true; theme?.want('menu'); } if (!on) { on = true; go(); } dreads(); },
    feel(k, rest = false, big = null) {
      const begins = rested && !rest;
      resting = rested = rest; boss = big; goal = max(0, min(1, k)); peak = rest ? 0 : max(peak, goal);
      if (!menu) theme?.want(rest ? 'breath' : phaseOf(theme.wish, peak));
      if (scary) dreads(begins);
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
    next() { wanted = true; forward(FAST, true); },
    // As every player does it: back to the beginning, and at the beginning to the song before
    back() {
      wanted = true; picked = !current().bpm;
      const a = live && !next && live.audio, last = find(trail.pop());
      if (a && live.asked && a.currentTime > 4) { if (last) trail.push(last.id); a.currentTime = 0; keep(); go(); } else if (last) { picked = true; choose(last); } else step(-1);
    },
    // Files of the player. Those that can not be played are left out, the first good one begins
    async add(files) {
      await ready;
      let first = null, bad = 0, lost = 0;
      const all = [...files];
      for (const [i, file] of all.entries()) {
        say(all.length > 1 ? tr('Adding {0} of {1}…', i + 1, all.length) : 'Adding…', 60);
        const id = `own-${file.name}-${file.size}`, there = find(id);
        if (there) { first ??= there; continue; }
        try {
          const [{ title, by, picture }, gain] = await Promise.all([readTags(file), gainOf(file)]), song = { id, title, by, picture, gain, file: new Blob([file], { type: file.type || 'audio/mpeg' }), added: Date.now() + i / 1000 };
          if (!await shelf.put(song)) lost++;
          const mine = seen(song);
          own.push(mine); first ??= mine;
        } catch (e) { console.warn(file.name, e); bad++; }
      }
      say(bad ? bad === 1 ? 'One file can not be played here' : tr('{0} files can not be played here', bad) : lost ? 'Only until the page is closed' : 'Added', 4);
      if (first) { wanted = picked = true; choose(first); }
    },
    // Takes an own song away for good
    async remove(song = current()) {
      if (!song.own) return;
      if (song.id === current().id) forward(FAST);
      own = own.filter(s => s !== song);
      setTimeout(() => { for (const url of [song.url, song.cover]) if (url) URL.revokeObjectURL(url); }, 2000);   // the player still lets go of it
      await shelf.drop(song.id);
    },
    stop() { on = false; go(); }
  };
  return music;
}
export const music = globalThis.document ? createGameMusic() : null;
