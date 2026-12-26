// Plays the main theme: one phase at a time, and another one takes over exactly on a beat, so the song never stops and its harmony goes on.
//   const theme = createTheme(ctx, out, { onFail }); theme.play('menu'); theme.play('fight') = as soon as the beat allows; theme.end(true) = the end of a game, then the song of the menu from its beginning, theme.end(true, null) = then nothing; theme.stop()
//   createTheme(ctx, out, { only: ['fury'] }) loads just these phases, at once
import { BEAT, LEAD, PHASES } from '../sound/theme.js';

const ORDER = ['calm', 'tense', 'fight', 'fury'], UP = [0, 0.18, 0.42, 0.72], DOWN = [0, 0.08, 0.32, 0.58];   // from which tension a phase begins and under which it ends
const STAY = 8, AGAIN = 16, SOON = 0.06, { ceil, max } = Math;   // beats a phase lasts at least before a calmer one, the beat at which the menu goes on after a game, s that are needed to start in time

// Which phase belongs to how tense it is (0 to 1), when `now` plays. Between the two limits nothing changes
export function phaseOf(now, tension) {
  let i = max(0, ORDER.indexOf(now));
  while (i < 3 && tension >= UP[i + 1]) i++;
  while (i > 0 && tension < DOWN[i]) i--;
  return ORDER[i];
}
// How one phase takes over from another: on every which beat, s for which the old one fades, and how loud is the blow over it
export function changeOf(from, to) {
  if (to === 'menu' || to === 'breath') return { every: 1, fade: 0.12, blow: 0 };
  if (from === 'breath' || from === 'menu' || from === 'end') return { every: 2, fade: 0.05, blow: to === 'calm' ? 0 : 1 };
  return ORDER.indexOf(to) > ORDER.indexOf(from) ? { every: 2, fade: 0.05, blow: to === 'fight' ? 0.7 : 0 } : { every: 4, fade: BEAT, blow: 0 };
}
// The next moment that is on a beat divisible by `every`
export const nextBeat = (now, origin, every, beat = BEAT) => origin + ceil((now + SOON - origin) / (beat * every) - 1e-6) * beat * every;

export function createTheme(ctx, out, { onFail = () => {}, only = null } = {}) {
  const sounds = new Map(), coming = new Map();
  let origin = 0, live = null, wish = 'menu', timer = 0, begun = false, ending = null, rest = null;
  function load(id) {
    if (!coming.has(id)) coming.set(id, fetch(PHASES[id].url).then(r => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).then(b => { sounds.set(id, b); }).catch(e => { console.warn('theme', e); setTimeout(() => coming.delete(id), 5000); if (id === 'menu') onFail(); }));
    return coming.get(id);
  }
  // Phases of the game come after the menu plays, one after another
  function loadRest() { if (!only) rest ??= setTimeout(async () => { for (const id of Object.keys(PHASES)) await load(id); }, 2000); }
  // Sound of a phase that is at `beat` of the song at the time `at`
  function sound(id, at, loud = 1) {
    const { long, once } = PHASES[id], gain = new GainNode(ctx, { gain: 0 }), src = new AudioBufferSourceNode(ctx, { buffer: sounds.get(id), loop: !once, loopStart: LEAD, loopEnd: LEAD + long });
    src.connect(gain).connect(out);
    // It begins a little before its beat, so that the beat is whole. That is why files have LEAD
    const early = 0.02, place = once ? 0 : ((at - origin) % long + long) % long;
    gain.gain.setValueAtTime(0, at - early); gain.gain.linearRampToValueAtTime(loud, at);
    src.start(at - early, LEAD + place - early);
    src.onended = () => gain.disconnect();
    return { id, at, src, gain };
  }
  function fade(one, at, seconds) { const { gain } = one.gain; gain.cancelScheduledValues(at); gain.setValueAtTime(1, at); gain.linearRampToValueAtTime(0, at + seconds); one.src.stop(at + seconds + 0.01); }
  function look() {
    const now = ctx.currentTime, old = live;
    if (old && now < old.at) return;   // a change is on its way
    if (ending !== null) {
      const id = ending ? 'won' : 'lost';
      if (!sounds.has(id)) { load(id); ending = null; return; }
      const at = old ? nextBeat(now, origin, 1) : now + SOON;
      if (old) fade(old, at, 0.08);
      live = { ...sound(id, at), id: 'end', over: at + PHASES[id].long }; ending = null;
      return;
    }
    if (!wish || old?.id === wish) return;
    if (!sounds.has(wish)) { load(wish); return; }
    if (old?.id === 'end' && wish === 'menu') {
      if (now < old.over - 0.3) return;
      origin = max(old.over, now + SOON); live = sound('menu', origin);
      return;
    }
    if (!old) {
      const at = now + SOON;
      origin = at - (wish === 'menu' && begun ? AGAIN * BEAT : 0); live = sound(wish, at); begun = true; loadRest();
      return;
    }
    const { every, fade: seconds, blow } = changeOf(old.id, wish);
    if (every === 4 && now < old.at + STAY * BEAT) return;
    const at = nextBeat(now, origin, every);
    if (wish === 'menu') origin = at - AGAIN * BEAT;
    fade(old, at, seconds);
    live = sound(wish, at);
    if (blow && sounds.has('hit')) sound('hit', at, blow);
  }
  for (const id of only ?? []) load(id);
  return {
    get phase() { return live?.id ?? ''; }, get wish() { return wish; },
    get done() { if (!live || live.id === 'end') return 0; const { long } = PHASES[live.id]; return max(0, (ctx.currentTime - origin) % long) / long; },
    play(id = wish) { wish = id; if (!timer) timer = setInterval(look, 60); look(); },
    want(id) { wish = id; },
    end(won, then = 'menu') { if (timer) { ending = won; wish = then; look(); } },
    stop() {
      clearInterval(timer); timer = 0; ending = null;
      if (live) { const { gain } = live.gain, now = ctx.currentTime; gain.cancelScheduledValues(now); gain.setTargetAtTime(0, now, 0.04); live.src.stop(now + 0.3); live = null; }
    }
  };
}
