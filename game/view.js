// The game: the main menu over the table of the range, and its modes. Every place is made once, only one of them runs.
// The arena is made while the player is in the menu, so that it opens at once. The duel is made when it is first wanted,
// its maps change inside of it
import { invitation } from 'engine';
import { createArenaStage } from '../arena/view.js';
import { createDuelStage } from '../duel/view.js';
import { createRangeStage } from '../range/view.js';
import { createGameMusic } from './music.js';

export function createGameView(root) {
  const host = () => { const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;visibility:hidden'; root.append(el); return el; };
  const note = Object.assign(document.createElement('p'), { textContent: 'Loading…' });   // surfaces take a few seconds to compute
  note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:var(--dim)';
  root.append(note);
  const music = createGameMusic();
  let invited = invitation(), wants = new URLSearchParams(location.search).has('friend');   // the link of a friend, or somebody who came to make a room
  let places = null, now = 'range', screen = 'menu', seen = false, ready = null, waits = false;
  const failed = name => e => { console.error(e); note.textContent = `The ${name} did not load: ${e.message}`; root.append(note); };

  function run(name, open) {
    const { stage } = places[now = name];
    screen = open;
    return stage.start(open).then(() => {
      if (!seen || now !== name) return;
      for (const [id, p] of Object.entries(places)) p.el.style.visibility = id === name ? '' : 'hidden';
      note.remove();
      stage.sound(true);
      return stage;
    });
  }
  function leave() { const { stage } = places[now]; stage.sound(false); stage.stop(); }
  const menu = () => { leave(); run('range', 'menu').catch(failed('range')); };
  async function arena() {
    const { stage } = places.arena, { data } = places.range.stage;
    if (waits) return;
    const late = !ready.done;
    waits = true; data.loading = late;
    try { await ready; } catch (e) { data.loading = false; waits = false; return failed('arena')(e); }
    data.loading = waits = false;
    if (!seen || now !== 'range') return;
    leave();
    // The mouse may only be locked right after a click, so after a wait the player starts it once more
    await run('arena', 'arena-away');
    if (seen && now === 'arena' && navigator.userActivation?.isActive !== false) stage.play();
  }
  // The duel begins on its own screen, so nothing here depends on the click
  async function duel() {
    const { data } = places.range.stage;
    if (waits) return;
    waits = data.duel_loading = true;
    try { await fresh(); } catch (e) { data.duel_loading = waits = false; return failed('duel')(e); }
    data.duel_loading = waits = false;
    if (!seen || now !== 'range') return;
    leave();
    await run('duel', places.duel.stage.home());
  }
  async function fresh() {
    if (places.duel) return;
    const el = host();
    try {
      const stage = createDuelStage(el, { menu, music, invited }), made = stage.start();
      stage.stop();
      await made;
      if (wants && !invited) stage.invite();
      invited = ''; wants = false;
      places.duel = { el, stage };
    } catch (e) { el.remove(); throw e; }
  }
  return {
    show() {
      seen = true;
      if (!places) {
        const a = host(), b = host();
        places = { range: { el: a, stage: createRangeStage(a, { menu, arena, duel, music }) }, arena: { el: b, stage: createArenaStage(b, { menu, music }) } };
      }
      run(now, now === 'range' && screen === 'menu' ? 'menu' : places[now].stage.home?.() ?? now + '-away').then(() => {
        if (ready) return;
        const { stage } = places.arena;
        ready = stage.start();
        if (now !== 'arena') stage.stop();   // it is only made, it does not run yet
        ready.then(() => { ready.done = true; }, console.error);
        if (invited || wants) duel();
      }).catch(failed('game'));
    },
    hide() { seen = false; if (now === 'range') screen = places.range.stage.ui.screen.startsWith('menu') ? 'menu' : 'range-away'; leave(); music.stop(); }
  };
}
