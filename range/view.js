// Range view: the player stands at the table, walks, leans, aims and shoots weapons from weapons.js into the paper
import { createBlood, createStage3d, warmFinish, warmPiece } from 'engine';
import { LOOK } from '../game/look.js';
import { buildRange } from './build.js';
import { bestScore } from '../arena/best.js';
import { isShown } from '../data/shown.js';
import { FITS, loadout } from './loadout.js';
import { KEYS, createShooter } from './shooter.js';
import { carried } from './weapons.js';
import { finishes } from '../weapons/finishes.js';
import { skins } from '../weapons/glock-19/grips.js';
import { layTable } from '../game/table.js';
import { createFlyover } from '../game/flyover.js';
import { FIGHTERS } from './fighters.js';
import { WEAPONS, harmOf } from '../arena/waves.js';
import { createOwnBody, shootsSelf } from '../game/body.js';
import { tr } from '../lang/index.js';
import { bare, createMenu } from '../menu/index.js';
import { NEW_MENU } from '../menu/switch.js';
import { createWounds } from '../ui/wounds.js';
import { createHeat } from '../game/tension.js';
import { PLAY, createSheet } from '../duel/sheet.js';
import { closet } from '../duel/closet.js';
import { collection } from '../collection/own.js';
import { inUse, use } from '../collection/use.js';
import { createCrate } from '../game/crate.js';
import { createPortrait } from '../game/portrait.js';
import { createShowcase } from '../game/showcase.js';
import { telemetry } from '../game/telemetry.js';
import { FIRST } from '../ui/keys.js';
import { achieve, claim, claimAll } from '../achievements/own.js';
import { achievementsScreen, at, behind, changesScreen, characterScreen, consentScreen, controlsScreen, cratesScreen, creditsScreen, graphicsScreen, keysScreen, loadoutScreen, mainScreen, modesScreen, packs, pauseScreen, QUIET, screen, settingsScreen, welcomeScreen } from '../ui/menu.js';
import { hudOf } from '../ui/places.js';

// What the loadout has ready besides clothes, only what the player owns
function stock() {
  closet.owns = collection.owns;
  const mine = what => ({ id }) => collection.owns(what, id);
  closet.add('gloves', skins.filter(s => s.model).filter(mine('gloves')).map(({ id, model, map }) => ({ id, files: [String(model)], ...map && { go: () => warmPiece({ model, map }) } })), 'character');
  const weapons = carried.filter(mine('weapon')).filter(({ id }) => isShown('weapons', id));
  closet.add('weapon', weapons.map(({ id, data }) => ({ id, files: [String(data.model)] })), 'weapons');
  closet.add('thing', weapons.flatMap(kind => Object.entries(FITS).flatMap(([what, list]) => (kind[list] ?? []).filter(({ id }) => loadout.may(what, id)))).map(({ id, files }) => ({ id, files })), 'weapons');
  closet.add('finish', finishes.filter(mine('finish')).map(f => ({ id: f.id, files: [], go: () => warmFinish(f) })), 'weapons');
}

// Filling magazines (F) and taking the weapon apart (N) at the table are hidden from the player, they were not fun. true brings both back with their keys and hints
const TABLE_WORK = false;
const CONTROLS = [[...KEYS[0], [['@paper'], 'New paper, in the range'], [['@slow', 'Wheel'], 'Slow motion and how slow, in the range']], [...KEYS[1], ...TABLE_WORK ? [[['U'], 'Table: magazine'], [['N'], 'Table: take apart']] : []]];
const oldScreens = () => [
  mainScreen('menu', 'Main menu', 'Deadstunt'),
  consentScreen('menu-consent', 'Before the main menu, question'),
  welcomeScreen('menu-welcome', 'Main menu, first time'),
  modesScreen('menu-modes', 'Main menu, modes'),
  loadoutScreen('menu-loadout', 'Main menu, loadout'),
  characterScreen('menu-character', 'Main menu, character'),
  cratesScreen('menu-crates', 'Main menu, crates'),
  achievementsScreen('menu-achievements', 'Main menu, achievements'),
  changesScreen('menu-changes', 'Main menu, changes'),
  settingsScreen('menu-settings', 'Main menu, settings'),
  graphicsScreen('menu-graphics', 'Main menu, graphics'),
  keysScreen('menu-keys', 'Main menu, keys'),
  controlsScreen('menu-controls', 'Main menu, controls', CONTROLS),
  creditsScreen('menu-credits', 'Main menu, credits')
];
// The new menu is HTML over the picture (menu/), of its screens only what turns the weapon and the man by the mouse is drawn here
const OWN = ['', 'consent', 'welcome', 'modes', 'loadout', 'character', 'crates', 'achievements', 'changes', 'settings', 'graphics', 'keys', 'credits'], TURNS = { loadout: ['loadout-turn', at(334, 60, 286, 240)], character: ['look-turn', at(390, 20, 210, 330)] };
export const screens = () => [
  ...NEW_MENU ? OWN.map(id => screen(id ? 'menu-' + id : 'menu', id || 'menu', TURNS[id] ? [TURNS[id]] : [])) : oldScreens(),
  ...bare([
  screen('range', 'Range', hudOf([
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: 'Paper', value: 'holes', under: 'holes' }],
    ['hud-rounds', { a: 'cb', x: 0, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['text', { name: 'Slow motion', a: 'lb', x: 11, y: -10, w: 200, h: 14, text: '{slow}', font: 'small' }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 400, h: 14 }]
  ])),
  pauseScreen('range-away', 'Range', [['New paper', 'do:paper']]),
  settingsScreen('range-settings', 'Range, settings'),
  graphicsScreen('range-graphics', 'Range, graphics'),
  keysScreen('range-keys', 'Range, keys'),
  controlsScreen('range-controls', 'Range, controls', CONTROLS)
  ])
];

// Speed of the picture on the player's computer, for README: after 5 s of walking at one quality it is saved to the database as `trial/range-<quality>`
function createMeter() {
  let quality = '', time = 0, slow = 0, frames = 0;
  return (dt, { picture }) => {
    if (quality !== picture.quality) { quality = picture.quality; time = -2; frames = slow = 0; }   // the first 2 s after a change do not count
    const before = time;
    time += dt;
    if (time < 0 || before >= 5) return;
    frames++; slow = Math.max(slow, dt);
    if (time < 5) return;
    const gl = picture.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), { w, h } = picture.size;
    const doc = { fps: Math.round(frames / time), slowest: Math.round(slow * 1000), size: `${w} x ${h}`, gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), at: new Date().toISOString() }, id = quality;
    window.claude?.use?.('db').then(db => db?.doc('trial/range-' + id).set(doc)).catch(console.error);
  };
}

// What the mouse does at the table, by what the left hand is doing
const TAKE = [['Left button', 'Hold to take a round'], ['Space', 'Do it for me'], ['U', 'Stop']];
const HINTS = { free: TAKE, reach: TAKE, carry: [['', 'Bring it over the magazine']], offer: [['', 'Down to press, then right to slide it in']] };

const ASKED = 0.7;   // s before the question or the tutorial can be answered, so that a click that skips the logo does not do it
// Screens of the main menu with a flight through the maps behind them, the others show something on the table
const FLOWN = ['menu', 'menu-consent', 'menu-welcome', 'menu-modes', 'menu-achievements', 'menu-changes', 'menu-settings', 'menu-graphics', 'menu-keys', 'menu-controls', 'menu-credits'];

// The range is also what is seen behind the loadout and the crates, and it has the main menu. menu(), menu.first() = its first screen, after the question, arena(), free(), teams(), join(code), assembly(), tutorial(), untaught() = nobody wants it, range() and loadout() are what the game does when they are asked for, back() = from a screen of the menu, packed() = the loadout was left, onMenu(yes) = the main menu is seen or not, see game/view.js.
// data.visiting = the loadout is open from the pause of some place, data.looks = from the zombies, where only skins and clothes of it count
export function createRangeStage(host, { menu, arena, free, teams, join, assembly, tutorial, untaught, range: play, loadout, back, packed, music, onMenu = () => {} }) {
  const meter = createMeter(), heat = createHeat(12), shooter = createShooter({ room: 'range', table: TABLE_WORK, clumsy: FIGHTERS.player.clumsy }), wounds = createWounds(shooter);
  let range = null, table = null, flyover = null, showcase = null, portrait = null, crate = null, before = '', since = 0, body = null, blood = null, seen = 0, out = false, arming = null;   // out = in the main menu
  // The menu is seen before there are weapons and the table is laid, they come while the player is in it
  const arm = () => arming ??= Promise.all([layTable(stage).then(made => { table = made; if (out) table.show(true); }), range.arm(), createOwnBody(stage).then(made => { body = made; body.show(!out); })]).then(bleeds).then(() => stage.settle());
  // Nobody dies here, but who shoots their own leg feels it
  function bleeds() {
    blood = createBlood(stage.scene); blood.follow(body);
    shootsSelf(shooter, body, ({ part, id, share, way, place }) => { body.hit(part, way, WEAPONS[id].push, place); wounds.hurt(stage, stage.person.position, harmOf(id, part, share)); });
  }
  const sheet = NEW_MENU ? null : createSheet(host, code => join(code), PLAY);
  // Pages say do:<id> as the screens drawn on the canvas do, their sounds are their own
  const page = NEW_MENU ? createMenu(host, { join, act: id => onUse({ snd: QUIET }, 'do', id, stage) }) : null;
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['range'], guard: true, away: 'range-away', light: [0, 1.5, 0.1], data: { keys: CONTROLS, fps: 0, holes: 0, slow: '', hints: [], begun: false, loading: false, free_loading: false, teams_loading: false, code_said: 'Code of a friend', range_loading: false, assembly_loading: false, tutorial_loading: false, joining: false, packing: false, visiting: false, arena_best: '', crate: '', won: null, used: false, shooter }, person: { x: 0, z: 0.05 },
    actions: { ...shooter.actions, paper: [...FIRST.paper, 'Pad3'] },
    async build(s) {
      shooter.join(s);
      flyover = stage.flyover = createFlyover(s);
      range = stage.range = await buildRange(s, shooter);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.15); }));
      stage.shooter = shooter;
      await flyover.sight;
      showcase = createShowcase(s); portrait = createPortrait(s);
      crate = stage.crate = createCrate(s, { play: (...how) => shooter.sfx.play(...how), fade: (...how) => shooter.sfx.fade(...how), onShown() { s.data.crate = 'won'; s.data.used = inUse(s.data.won); since = performance.now(); achieve(shooter.sfx)('crate', s.data.won); if (s.data.won.back) shooter.sfx.play('brass-earned', { much: 0.8 }); } });
    },
    frame(dt, s) {
      table.glide(dt / s.loop.speed);
      meter(dt / s.loop.speed, s);
      shooter.update(dt, s);
      body?.pose(dt, shooter.gun.hands.arms);
      if (shooter.pressed(s, 'paper')) range.newPaper();
      range.update(dt);
      shooter.after(dt, s);
      body?.draw(dt);
      const real = dt / s.loop.speed;
      blood?.update(dt); wounds.update(real);
      heat.update(real); music.feel(heat.now); music.update(real);
      const { bench, kind, slow } = shooter;
      s.data.holes = range.holes().length;
      s.data.slow = slow ? tr('Time runs {0} times slower', slow) : '';
      // Work at the table: how it goes and what the mouse does now, or that there is something to do
      s.data.hints = shooter.clearing ? [['', 'It must be empty first']] : bench.on ? bench.text ? [['', bench.text]] : [['', tr('{0} of {1}', bench.count, kind.full)], ...HINTS[bench.phase] ?? []]
        : bench.near && !shooter.busy ? [...kind.fills ? [['U', 'Fill a magazine']] : [], ...shooter.strips ? [['N', 'Take it apart']] : []] : [];
      s.data.fps = s.loop.fps;
    },
    paint(g, w, h, s, real) {
      page?.frame();
      if (s.ui.screen === 'range') return wounds.paint(g, w, h, 100);
      if (!out) return;
      if (FLOWN.includes(s.ui.screen)) return flyover.paint(g, w, h, real, page || s.ui.screen !== 'menu' ? 0 : undefined);
      const t = performance.now(); (showcase.on ? showcase : portrait.on ? portrait : crate.on ? crate : table)?.look(Math.min(0.1, (t - seen) / 1000)); seen = t;
    },
    onScreen(id, s) {
      const was = out;
      const packing = showcase.on || portrait.on || crate.on, opens = id === 'menu-crates', hangs = id === 'menu-loadout', stands = id === 'menu-character';
      out = id.startsWith('menu');
      onMenu(out);
      flyover.show(FLOWN.includes(id));
      sheet?.show(id === 'menu-modes');
      page?.show(id);
      if (id === 'range') flyover.leave();
      body?.show(!out);   // nobody stands at the table behind the menu
      music.menu(id !== 'range', !out);
      behind(s, !(page && out) && !['range', 'menu', 'menu-loadout', 'menu-character', 'menu-crates'].includes(id));
      // What goes away first gives back the lamps
      if (showcase.on && !hangs) showcase.show(false);
      if (portrait.on && !stands) portrait.show(false);
      if (crate.on && !opens) { crate.show(false); s.data.crate = ''; }
      if (opens && !crate.on) crate.show(true);
      if (hangs && !showcase.on) showcase.show(true);
      if (stands && !portrait.on) portrait.show(true);
      if (hangs || stands) { stock(); closet.open(hangs ? 'weapons' : 'character'); portrait.prepare(); } else closet.rest();   // see duel/closet.js
      if (packing && !hangs && !stands && !opens) packed();
      if (out && !was) { table?.show(true); const best = bestScore(); s.data.arena_best = best ? tr('Best {0}', best) : ''; }
      if (id === 'range') { s.data.begun = true; if (was) { table.look(0); table.leave(); } } else { shooter.letGo(); if (was && !out) table?.show(false); }
    },
    onUse
  });
  function onUse(el, kind, id, s) {
    if (kind !== 'do') return;
    if (id.startsWith('claim')) {
      const much = id === 'claim-all' ? claimAll() : claim(id === 'claim' ? el.now : id.slice(6));
      s.uiSounds.use(el, much > 0);
      if (much) shooter.sfx.play('brass-earned', { much: Math.min(1, much / 60) });
      return false;
    }
    if (id === 'knock') { crate.knock(); return false; }
    if (id === 'allow' || id === 'refuse') { if (s.ui.time > ASKED) { s.uiSounds.use(el); telemetry.answer(id === 'allow'); menu.first(); } return false; }
    if (s.ui.screen === 'menu-welcome' && s.ui.time <= ASKED) return false;
    if (id === 'crate-open') { s.uiSounds.use(el, open(s.data)); return false; }
    s.uiSounds.use(el);
    if (packs(id, s.ui.screen)) return false;
    if (id === 'continue') s.enter('range');
    else if (id === 'range') play();
    else if (id === 'arena') arena();
    else if (id === 'free') free();
    else if (id === 'teams') teams();
    else if (id === 'assembly') assembly();
    else if (id === 'tutorial') tutorial();
    else if (id === 'untaught') untaught();
    else if (id === 'menu') menu();
    else if (id === 'loadout') { if (out) s.show('menu-loadout'); else loadout(); }
    else if (id === 'settings' || id === 'controls' || id === 'modes' || id === 'achievements') s.show((out ? 'menu-' : 'range-') + id);
    else if (id === 'credits' || id === 'changes') s.show('menu-' + id);
    else if (id === 'crates') { before = s.ui.screen; s.show('menu-crates'); }
    else if (id === 'crate-use') { use(s.data.won); s.data.used = true; }
    else if (id === 'crate-skip') crate.skip();
    else if (id === 'crate-close') { crate.close(); s.data.crate = ''; }
    else if (id === 'back' && s.ui.screen === 'menu-crates' && ['menu-loadout', 'menu-character'].includes(before)) { s.show(before); before = ''; }
    else if (id === 'back') { before = ''; if (out) back(); else s.show('range-away'); }
    else if (id.startsWith('slot-')) { const to = id === 'slot-character' ? 'menu-character' : 'menu-loadout'; if (s.ui.screen !== to) s.show(to); }
    else if (id === 'music') music.toggle();
    else if (id === 'paper') { range.newPaper(); s.enter('range'); }
    else shooter.use(id);
    return false;
  }
  // Pays for a crate and opens it. false = it cannot be, or the last one was seen only a moment ago
  function open(data) {
    if (data.crate === 'opening' || data.crate === 'won' && performance.now() - since < 600) return false;
    const item = collection.open();
    if (!item) return false;
    Object.assign(data, { crate: 'opening', won: item, used: false });
    crate.open(item);
    return true;
  }
  page?.join(stage);
  return Object.assign(stage, { sound: shooter.sound, arm, equip: () => arm().then(() => shooter.equip()) });
}
