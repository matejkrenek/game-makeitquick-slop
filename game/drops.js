// Plays a song that is cut into phases (sound/zombies.js): one phase at a time, and another one takes over from its beginning exactly when a bar begins, so a drop falls when it gets worse.
//   const drops = createDrops(ctx, out, { onFail }); drops.play(song, 'calm'); drops.play(song, 'fight') = from the next bar; drops.play(another, 'tense') = that one takes over on a beat; drops.prepare(song); drops.stop()
import { nextBeat, phaseOf } from './theme.js';

const LOUDS = { calm: 0.6, tense: 0.78, fight: 0.92, fury: 1 };   // the songs are equally loud all the time, so they grow by this too
const STAY = 32, SOON = 0.06, KEPT = 3, BROKEN = 0.5, { max } = Math;   // beats a drop is heard at least, s needed to start in time, songs in the memory, health of a boss from which it is the worst

// Which phase belongs to what happens. boss = its health from 1 to 0, null = there is none
export function levelOf(now, { tension = 0, rest = false, boss = null }) {
  if (rest) return 'calm';
  if (boss !== null) return boss <= BROKEN ? 'fury' : 'fight';
  const to = phaseOf(now, tension);
  return to === 'calm' ? 'tense' : to;   // a wave goes on
}
// A song does not need all phases, then the next harder one is heard
export const phaseIn = ({ phases }, id) => phases[id] ? id : Object.keys(LOUDS).slice(Object.keys(LOUDS).indexOf(id)).find(p => phases[p]) ?? 'fight';

export function createDrops(ctx, out, { onFail = () => {} } = {}) {
  const sounds = new Map(), coming = new Set();
  let live = null, wish = null, timer = 0;
  async function load(song) {
    if (sounds.has(song.id) || coming.has(song.id)) return;
    coming.add(song.id);
    try {
      const r = await fetch(song.url);
      if (!r.ok) throw new Error(`${song.id}: ${r.status}`);
      sounds.set(song.id, await ctx.decodeAudioData(await r.arrayBuffer()));
      for (const id of sounds.keys()) if (sounds.size > KEPT && id !== live?.song.id && id !== wish?.song.id && id !== song.id) sounds.delete(id);
    } catch (e) { console.warn('drops', e); if (wish?.song === song && timer) onFail(); }
    coming.delete(song.id);
  }
  function sound(song, id, at) {
    const { from, long } = song.phases[id], early = 0.02, gain = new GainNode(ctx, { gain: 0 }), src = new AudioBufferSourceNode(ctx, { buffer: sounds.get(song.id), loop: true, loopStart: from, loopEnd: from + long });
    src.connect(gain).connect(out);
    gain.gain.setValueAtTime(0, at - early); gain.gain.linearRampToValueAtTime(LOUDS[id], at);
    src.start(at - early, from - early);
    src.onended = () => gain.disconnect();
    return { song, id, at, src, gain };
  }
  function fade(one, at, seconds) { const { gain } = one.gain; gain.cancelScheduledValues(at); gain.setValueAtTime(LOUDS[one.id], at); gain.linearRampToValueAtTime(0, at + seconds); one.src.stop(at + seconds + 0.01); }
  function look() {
    const now = ctx.currentTime, { song } = wish, old = live;
    let id = phaseIn(song, wish.id);
    if (id === 'fury' && old?.song === song && LOUDS[old.id] < LOUDS.fight) id = 'fight';   // first the drop, so that there is still something to grow to
    if (old && now < old.at) return;   // a change is on its way
    if (old?.song === song && old.id === id) return;
    if (!sounds.has(song.id)) { load(song); return; }
    if (!old) { live = sound(song, id, now + SOON); return; }
    const beat = 60 / old.song.bpm, same = old.song === song, harder = LOUDS[id] > LOUDS[old.id];
    if (same && old.id !== 'tense' && old.id !== 'calm' && id !== 'calm' && now < old.at + STAY * beat) return;
    const at = nextBeat(now, old.at, same ? 4 : 2, beat);
    // A half of a beat of silence before the drop, as phonk does it. What gets calmer ends slowly
    if (same && !harder) fade(old, at, beat); else fade(old, max(now + 0.01, at - beat / 2), 0.03);
    live = sound(song, id, at);
  }
  return {
    get phase() { return live?.id ?? ''; }, get song() { return live?.song ?? null; },
    get done() { if (!live) return 0; const { long } = live.song.phases[live.id]; return max(0, ctx.currentTime - live.at) % long / long; },
    prepare: load,
    play(song, id) { wish = { song, id }; if (!timer) timer = setInterval(look, 50); look(); },
    stop() {
      clearInterval(timer); timer = 0;
      if (live) { const { gain } = live.gain, now = ctx.currentTime; gain.cancelScheduledValues(now); gain.setTargetAtTime(0, now, 0.04); live.src.stop(now + 0.3); live = null; }
    }
  };
}
