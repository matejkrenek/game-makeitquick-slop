// The game: the main menu over a flight through the maps (flyover.js), and its modes. Every place is made once, only one of them runs.
// The menu needs only a still picture of a map: weapons of the range, the first map to fly through and then other maps are made while the player is in it, so that they open at once. The zombies, the duel, the assembly and the tutorial are made when they are first wanted,
// their maps change inside of them. The first time the loading page (index.html) covers it until the menu is ready
import { joinRoom, loading } from 'engine';
import { createArenaStage } from '../arena/view.js';
import { createAssemblyStage } from '../assembly/view.js';
import { GAME, ZOMBIES } from '../duel/friend.js';
import { RELAY } from '../duel/relay.js';
import { createDuelStage } from '../duel/view.js';
import { createRangeStage } from '../range/view.js';
import { undress } from '../collection/own.js';
import { createTutorialStage } from '../tutorial/view.js';
import { asksWhole, toldWhole } from '../menu/ask.js';
import { isNew, known } from '../tutorial/first.js';
import { tr } from '../lang/index.js';
import { settings } from '../ui/settings.js';
import { createLoading } from '../menu/loading.js';
import { menuSounds } from '../menu/sounds.js';
import { createWon } from '../menu/won.js';
import { createDebug } from './debug.js';
import { isHorde } from './find.js';
import { find } from './finding.js';
import { createLost } from './lost.js';
import { music } from './music.js';
import { playtime } from './playtime.js';
import { asking, telemetry } from './telemetry.js';

export function createGameView(root) {
  const host = () => { const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;visibility:hidden'; root.append(el); return el; };
  const note = document.createElement('p');   // says what did not load
  note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:var(--dim)';
  let wants = new URLSearchParams(location.search).has('friend');   // somebody came to play with a friend
  let offers = !wants && isNew();   // the tutorial is offered in the place of the menu, asked before anything is saved
  playtime.begin();
  let places = null, now = 'range', screen = 'menu', visit = '', seen = false, ready = null, waits = false;
  const cover = createLoading(root);   // over everything while a mode is made
  createLost(root, () => seen ? places?.[now]?.stage : null);
  const won = createWon(root);   // the note about a new achievement
  const debug = createDebug(root, { train() { places.range.stage.show('menu-modes'); settings.set('players', '2'); opens.free(); }, zombies() { places.range.stage.show('menu-modes'); opens.arena(); }, asks() { asking.now('zombies'); places.range.stage.show('menu'); } });   // gifts, not in the page for players
  const failed = name => e => { console.error(e); note.textContent = tr('This did not load: {0}', e.message); root.append(note); };

  function run(name, open) {
    const { stage } = places[now = name];
    screen = open;
    if (name !== 'range') places.range.stage.flyover?.leave();   // the graphics card has the room for the mode
    return stage.start(open, { patient: name !== 'range' || open === 'range' }).then(() => {
      if (!seen || now !== name) return;
      for (const [id, p] of Object.entries(places)) p.el.style.visibility = id === name ? '' : 'hidden';
      note.remove();
      stage.sound(true);
      if (name !== 'range' && !visit) places.range.stage.empty();   // it comes back in small steps behind the menu
      if (name === 'arena') debug.show(true, stage);
      return stage;
    });
  }
  // fn makes the mode and opens it
  const covered = (mode, fn, map) => async (...a) => {
    if (!cover || waits) return fn(...a);
    cover.open(mode, map);
    clears(mode);
    try { return await fn(...a); } finally { cover.close(); stays(); }
  };
  // The graphics card holds the place that is played, the menu and the last mode, never more: the flight behind the menu leaves it before a mode is made, and so do other modes. Some computers lose the whole picture when there is no room left
  function clears(mode) {
    const name = mode === 'free' || mode === 'teams' ? 'duel' : mode;
    if (now !== 'range') return;
    places.range.stage.flyover?.leave();
    for (const [id, { stage }] of Object.entries(places)) if (id !== 'range' && id !== name) stage.empty();
  }
  const stays = () => { if (now === 'range') places.range.stage.flyover?.stay(); };
  function leave() { const { stage } = places[now]; debug.show(false); stage.sound(false); stage.stop(); }
  const menu = (open = 'menu') => { leave(); telemetry.left(); run('range', open).catch(failed('range')); };
  // The range is behind the menu, only its weapons may still be on their way
  async function range() {
    const { stage } = places.range, { data } = stage;
    if (waits) return;
    waits = data.range_loading = true;
    try { await stage.equip(); } catch (e) { return failed('weapon')(e); } finally { data.range_loading = waits = false; }
    if (seen && now === 'range' && stage.ui.screen === 'menu-modes' && navigator.userActivation?.isActive !== false) { telemetry.opened('range'); stage.enter('range'); }
  }
  // The loadout from the pause of a place, or crates from its end: the one screen for all of them hangs over the range, the place stands meanwhile
  const loadout = () => visitTo('menu-loadout'), crates = () => visitTo('menu-crates');
  function visitTo(id) {
    visit = now;
    const { stage } = places.range;
    Object.assign(stage.data, { visiting: true, looks: now === 'arena' });
    if (now === 'range') { stage.show(id); return; }
    leave();
    run('range', id).catch(failed('loadout'));
  }
  // From a screen of the main menu, or from the loadout to the place it was opened from, once its weapons are there
  async function back() {
    const { stage } = places.range, { data } = stage, name = visit;
    if (!name) { stage.show('menu'); return; }
    if (waits) return;
    waits = data.packing = true;
    try { await places[name].stage.equip(); } catch (e) { console.error(e); }   // it goes on with the old ones
    data.packing = waits = false;
    if (!seen || visit !== name) return;
    left();
    if (name === 'range') { stage.show('range-away'); return; }
    leave();
    run(name, places[name].stage.home?.() ?? name + '-away').catch(failed(name));
  }
  function left() { visit = ''; Object.assign(places.range.stage.data, { visiting: false, looks: false }); }
  // The loadout was left: weapons for all places are loaded while the player is still in the menu, one place after another
  async function packed() { for (const { stage } of Object.values(places)) await stage.equip().catch(console.error); }
  // Made when it is first wanted, like the duel, and it begins on its own screen too
  async function arena() {
    const { data } = places.range.stage;
    if (waits) return;
    waits = data.loading = true;
    try { await horde(); await places.arena.stage.equip(); } catch (e) { data.loading = waits = false; return failed('arena')(e); }
    data.loading = waits = false;
    if (!seen || now !== 'range') return;
    leave();
    telemetry.opened('zombies');
    await run('arena', places.arena.stage.home());
  }
  // room = { map, seed } of the friend it is made for, if anybody
  async function horde(room = null) {
    if (places.arena) return;
    const el = host();
    try {
      const stage = createArenaStage(el, { menu, loadout, crates, music, other: moved, room }), made = stage.start('arena-ready');
      stage.stop();
      await made;
      places.arena = { el, stage };
    } catch (e) { el.remove(); throw e; }
  }
  // The duel begins on its own screen, so nothing here depends on the click. game = 'free' or 'teams', both are on the same stage, see among() of duel/view.js
  async function duel(game = 'free') {
    const { data } = places.range.stage, loads = game + '_loading';
    if (waits) return;
    waits = data[loads] = true;
    try { await fresh(); await places.duel.stage.among(game); if (wants) places.duel.stage.invite(); wants = false; await places.duel.stage.equip(); } catch (e) { data[loads] = waits = false; return failed('duel')(e); }
    data[loads] = waits = false;
    if (!seen || now !== 'range') return;
    leave();
    telemetry.opened(game);
    await run('duel', places.duel.stage.home());
  }
  // The room of a friend, who says what is played there. What goes wrong is said by the screen of the duel
  async function join(code) {
    const { data } = places.range.stage, said = data.code_said;
    if (waits) return;
    waits = data.joining = true; data.code_said = 'Loading…';
    const found = joinRoom(code, { ...GAME, relay: RELAY });
    try { await to(await found.catch(() => null), found); } finally { data.code_said = said; data.joining = waits = false; }
  }
  // Players nobody knows were found, room = the one with them already in it. What the player does meanwhile is over, only what is just being made is waited for
  find.found = async (room, game) => {
    const { data } = places.range.stage;
    room.hold();
    menuSounds().play('found');
    while (waits) await new Promise(done => setTimeout(done, 50));
    if (!seen) { room.leave(); return; }
    if (room.closed || room.players.size < 2) { room.leave(); find.start(); return; }   // they did not wait
    waits = data.joining = true;
    try { await to(room, room, game); } catch (e) { room.leave(); failed('duel')(e); } finally { data.joining = waits = false; }
  };
  // The code was written where something else is played
  function moved(room) { to(room).catch(failed('duel')); }
  const modeOf = game => isHorde(game) ? 'arena' : game === 'teams' ? 'teams' : 'free';
  // room = null: it did not open, found says why. game = who is there is unknown and this is what was looked for
  async function to(room, found = room, game = null) {
    const mode = modeOf(game ?? room?.data?.game);
    if (room) { cover.open(mode, room.data?.map); clears(mode); }
    try { await enter(room, found, game); } finally { cover.close(); stays(); }
  }
  async function enter(room, found, game) {
    const name = (game ? isHorde(game) : room?.data?.game === ZOMBIES) ? 'arena' : 'duel', from = now, same = name === from;
    room?.hold();   // what the others say while the place is made
    if (same) leave();
    try { await (name === 'arena' ? horde(room?.data) : fresh()); await places[name].stage.equip(); } catch (e) { room?.leave(); if (same) menu(); return failed(name)(e); }
    if (!seen || now !== from) { room?.leave(); return; }
    if (!same) leave();
    telemetry.opened(name === 'arena' ? 'zombies' : (game ?? room?.data?.game) === 'teams' ? 'teams' : 'free', true);
    await run(name, name + '-friend');
    const { stage } = places[name];
    await (game ? stage.meet(found, game) : stage.join(found));
    room?.flow();
  }
  async function fresh() {
    if (places.duel) return;
    const el = host();
    try {
      const stage = createDuelStage(el, { menu, loadout, crates, music, other: moved }), made = stage.start();
      stage.stop();
      await made;
      places.duel = { el, stage };
    } catch (e) { el.remove(); throw e; }
  }
  // Made when it is first wanted, like the duel. A weapon is chosen there
  async function assembly() {
    const { data } = places.range.stage;
    if (waits) return;
    waits = data.assembly_loading = true;
    try { await bench(); await places.assembly.stage.equip(); } catch (e) { return failed('assembly')(e); } finally { data.assembly_loading = waits = false; }
    if (!seen || now !== 'range') return;
    leave();
    places.assembly.stage.fresh();
    telemetry.opened('assembly');
    await run('assembly', places.assembly.stage.home());
  }
  async function bench() {
    if (places.assembly) return;
    const el = host();
    try {
      const stage = createAssemblyStage(el, { menu, loadout, crates, music }), made = stage.start('assembly-pick');
      stage.stop();
      await made;
      places.assembly = { el, stage };
    } catch (e) { el.remove(); throw e; }
  }
  // Made when it is first wanted, like the duel. It begins at once: the button was the click the mouse needs, unless it took too long
  async function tutorial() {
    const { data } = places.range.stage;
    if (waits) return;
    waits = data.tutorial_loading = true;
    try { await yard(); await places.tutorial.stage.equip(); } catch (e) { return failed('tutorial')(e); } finally { data.tutorial_loading = waits = false; }
    if (!seen || now !== 'range') return;
    offers = false;
    leave();
    telemetry.opened('tutorial');
    places.tutorial.stage.fresh();
    await run('tutorial', places.tutorial.stage.home());
    if (now === 'tutorial' && navigator.userActivation?.isActive !== false) places.tutorial.stage.enter('tutorial');
  }
  async function yard() {
    if (places.tutorial) return;
    const el = host();
    try {
      const stage = createTutorialStage(el, { menu, loadout, crates, music }), made = stage.start('tutorial-away');
      stage.stop();
      await made;
      places.tutorial = { el, stage };
    } catch (e) { el.remove(); throw e; }
  }
  const opens = { arena: covered('arena', arena), free: covered('free', () => duel()), teams: covered('teams', () => duel('teams')), range: covered('range', range), assembly: covered('assembly', assembly), tutorial: covered('tutorial', tutorial) };
  function untaught() { offers = false; known(); places.range.stage.show('menu'); }
  const first = () => offers ? 'menu-welcome' : 'menu';
  menu.first = () => places.range.stage.show(first());
  const asked = () => telemetry.asks && !wants ? 'menu-consent' : first();
  menu.sized = () => { toldWhole(); places.range.stage.show(asked()); };
  function open() {
    left();
    telemetry.begin();
    return run(now, now === 'range' && screen === 'menu' ? (asksWhole() ? 'menu-fullscreen' : asked()) : places[now].stage.home?.() ?? now + '-away').then(() => {
      cover.warm(); won.warm();
      if (ready || !seen) return;
      // Who comes to a friend gets the duel first
      const first = wants ? opens.free() : Promise.resolve();
      ready = first.then(() => places.range.stage.arm()).then(() => places.range.stage.flyover.first());
      ready.then(() => { ready.done = true; }, console.error).then(() => places.range.stage.flyover.rest()).catch(console.error);
    }).catch(failed('game'));
  }
  return {
    show() {
      seen = true;
      undress();
      if (!places) {
        const a = host();
        places = { range: { el: a, stage: createRangeStage(a, { menu, ...opens, join: code => join(code).catch(failed('duel')), tutorial: () => opens.tutorial().catch(failed('tutorial')), untaught, loadout, back, packed, music, onMenu: debug.show }) } };
        loading.until(open());
        return;
      }
      open();
    },
    hide() { seen = false; if (now === 'range') screen = places.range.stage.ui.screen.startsWith('menu') ? 'menu' : 'range-away'; leave(); music.stop(); }
  };
}
