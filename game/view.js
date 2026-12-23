// The game: the main menu over the table of the range, and its modes. Every place is made once, only one of them runs.
// The arena is made while the player is in the menu, so that it opens at once. The duel is made when it is first wanted and again for another map,
// while the old one stays on the screen
import { createArenaStage } from '../arena/view.js';
import { createDuelStage } from '../duel/view.js';
import { loadMap } from '../duel/maps/list.js';
import { createRangeStage } from '../range/view.js';
import { settings } from '../ui/settings.js';
import { createGameMusic } from './music.js';

export function createGameView(root) {
  const host = () => { const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;visibility:hidden'; root.append(el); return el; };
  const note = Object.assign(document.createElement('p'), { textContent: 'Loading…' });   // surfaces take a few seconds to compute
  note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:var(--dim)';
  root.append(note);
  const music = createGameMusic();
  let places = null, now = 'range', screen = 'menu', seen = false, ready = null, waits = false, making = null, soon = 0;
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
  // The duel on the map that is chosen now
  const fresh = () => making ??= renew().finally(() => { making = null; });
  async function renew() {
    while (places.duel?.map !== settings.now.map) {
      const map = settings.now.map, el = host();
      let stage = null;
      try {
        stage = createDuelStage(el, { menu, music, map: await loadMap(map) });
        const made = stage.start(); stage.stop(); await made;
      } catch (e) { stage?.remove(); el.remove(); throw e; }
      const old = places.duel;
      places.duel = { el, stage, map };
      if (!old) continue;
      if (now === 'duel') { old.stage.sound(false); old.stage.stop(); if (seen) await run('duel', stage.home()); }
      old.stage.remove(); old.el.remove();
    }
  }
  settings.on(({ map }) => {
    const old = places?.duel;
    if (!old) return;
    clearTimeout(soon);
    const { data } = old.stage;
    if (!(data.loading = map !== old.map)) return;
    // Not for every map on the way to the wanted one
    soon = setTimeout(() => fresh().catch(e => { console.error(e); settings.set('map', places.duel.map); }), 450);
  });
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
      }).catch(failed('game'));
    },
    hide() { seen = false; if (now === 'range') screen = places.range.stage.ui.screen.startsWith('menu') ? 'menu' : 'range-away'; leave(); music.stop(); }
  };
}
