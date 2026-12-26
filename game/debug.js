// The debug menu. Over the main menu: training with a dummy where the player sees themselves or tries combos (duel/watch.js), marks where bullets hit (duel/impacts.js), gifts of brass, crates and every single thing, how good the next crates are, and the way back to what the player really had. In the zombie mode: testing of it (arena/testing.js), any kind of zombie, waves, levels and upgrades.
// Players never get it, debug.players.js is in their page instead of this file. It is there only with the editors (developer mode of the engine) and only over screens of the main menu, because places take weapons when they are entered from there, and of the zombie mode, where the key under Esc also stops the game and goes on with it.
//   const debug = createDebug(root, { train() { opens the duel }, zombies() { opens the zombie mode }, asks() { the questions after a game } }); debug.show(true); debug.show(true, stage of the zombie mode)   // the button Debug in the right bottom corner, or the key under Esc
// Create it before the stages, so that it gets its keys first
import { dev } from 'engine';
import { achievements } from '../achievements/own.js';
import { CALLS, tests } from '../arena/testing.js';
import { collection, undress } from '../collection/own.js';
import { CRATE, TIERS, shareOf } from '../collection/tiers.js';
import { showing } from '../duel/impacts.js';
import { training } from '../duel/watch.js';
import { tr } from '../lang/index.js';

const REAL = 'collection-real';   // what the player had before the first gift, in this browser
const GIFTS = [1, 5, 20];         // crates by one click
const CALLED = [1, 5, 10], WAVES = [1, 5, 10, 15, 20, 30];   // zombies by one click, waves to choose from
const STYLE = `
.debug{position:absolute;right:10px;bottom:10px;z-index:3;display:grid;justify-items:end;gap:6px;color:#f1efe9;font:500 14px 'Barlow Condensed',system-ui,sans-serif}
.debug[hidden],.debug [hidden]{display:none}
.debug .body{box-sizing:border-box;width:min(380px,calc(100vw - 20px));max-height:calc(100vh - 70px);overflow-y:auto;overscroll-behavior:contain;padding:12px 14px;border-radius:6px;background:#141412f2;box-shadow:0 8px 24px #000a}
.debug h2{display:flex;align-items:center;gap:8px;margin:14px 0 6px;font:600 15px 'Barlow Condensed',system-ui,sans-serif}
.debug h2:first-child{margin-top:0}
.debug h2 span{margin-right:auto;font-weight:500;opacity:.6}
.debug p{margin:6px 0 0;opacity:.7}
.debug p+.gifts,.debug .taken{margin-top:8px}
.debug .gifts{display:flex;flex-wrap:wrap;gap:4px}
.debug button{padding:4px 8px;border:1px solid #f1efe933;border-radius:4px;background:#2a2a27;color:inherit;font:inherit;cursor:pointer}
.debug button:hover{background:#3b3b37}
.debug button:focus-visible{outline:2px solid #ffd46e;outline-offset:1px}
.debug button.full{opacity:.6}
.debug button:disabled{opacity:.35;cursor:default}
.debug [data-id]{color:var(--tier);opacity:.6}
.debug button[aria-pressed=true]{border-color:var(--tier,#ffd46e);background:color-mix(in srgb,var(--tier,#ffd46e) 26%,#1c1c1a);opacity:1}
.debug i{display:inline-block;width:11px;height:11px;margin-right:5px;border-radius:2px;vertical-align:-1px;box-shadow:0 0 0 1px #f1efe955}`;

export function createDebug(root, { train, zombies, asks }) {
  const el = (tag, more, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
  const button = (text, click, more) => { const b = el('button', { type: 'button', ...more }, text); b.addEventListener('click', click); return b; };
  let arena = null, stopped = false, many = 1, filmed = false;   // the stage of the zombie mode when it is open, it was stopped by the key, zombies by one click, the zombie mode is opened for its film
  let wanted = false, luck = -1;   // over the main menu, tier of the next crates or -1 = by chance

  // --- What it does. Before the first change what the player really has is put aside
  const real = () => { try { return JSON.parse(localStorage.getItem(REAL)); } catch { return null; } };
  function put(next) {
    try { if (!real()) localStorage.setItem(REAL, JSON.stringify(collection.all)); } catch {}
    collection.put(next);
    undress();
  }
  const have = (ids, yes) => { const own = new Set(collection.all.own); for (const id of ids) if (yes) own.add(id); else own.delete(id); put({ own: [...own] }); };
  const crates = n => put({ brass: collection.brass + n * CRATE.price });
  function back() {
    const kept = real();
    if (!kept) return;
    try { localStorage.removeItem(REAL); } catch {}
    luck = -1;
    collection.put(kept); undress();
  }
  // The first number a crate asks for chooses its tier, the others what of it comes
  const { open } = collection;
  collection.open = random => {
    if (luck < 0 || !dev.on) return open(random);
    put({ dry: 0 });   // otherwise the promise of something epic would change the odds
    const below = TIERS.slice(0, luck).reduce((sum, t) => sum + shareOf(t), 0);
    let first = true;
    return open(() => { if (!first) return Math.random(); first = false; return below + shareOf(TIERS[luck]) / 2; });
  };

  // --- What is seen
  const kinds = Map.groupBy(collection.items, i => i.kind), all = collection.items.map(i => i.id);
  const things = new Map(collection.items.map(i => {
    const b = button(i.name, () => have([i.id], !collection.owns(i.kind, i.value)), { title: `${TIERS[i.tier].name}, ${i.of.toLowerCase()}` });
    b.dataset.id = i.id; b.style.setProperty('--tier', TIERS[i.tier].colour);
    if (i.value.startsWith('#')) { const dot = el('i'); dot.style.background = i.value; b.prepend(dot); }
    return [i.id, b];
  }));
  const groups = [...kinds].map(([kind, items]) => {
    const ids = items.map(i => i.id), count = el('span'), whole = () => items.every(i => collection.owns(i.kind, i.value)), every = button('', () => have(ids, !whole()));
    return { items, count, every, whole, parts: [el('h2', {}, kind === 'weapon' ? 'Weapons' : items[0].of, count, every), el('div', { className: 'gifts' }, ...ids.map(id => things.get(id)))] };
  });
  const brass = el('span'), total = el('span');
  const chances = [[-1, 'By chance'], ...TIERS.map((t, n) => [n, t.name])].map(([n, name]) => { const b = button(name, () => { luck = n; refresh(); }); if (n >= 0) { b.style.setProperty('--tier', TIERS[n].colour); b.style.color = TIERS[n].colour; } return [n, b]; });
  const restore = button('Back to what I really had', back);
  const impacts = button('Show impacts', () => { showing.on = !showing.on; refresh(); });
  // --- Zombies
  const inGame = [], flips = [], flip = (name, key, title) => { const b = button(name, () => { tests[key] = !tests[key]; refresh(); }, { title }); flips.push([b, key]); return b; };
  const gifts = (...inside) => el('div', { className: 'gifts' }, ...inside), does = (name, f, title = '') => button(name, () => { f(arena.testing); refresh(); }, { title });
  const gives = (...how) => { const b = does(...how); inGame.push(b); return b; };   // only once a game goes on, a new one begins without any of it
  const counts = CALLED.map(n => [n, button(`${n}×`, () => { many = n; refresh(); })]), waves = WAVES.map(n => [n, button(`${n}`, () => { tests.wave = n; refresh(); })]);
  const ending = button('Show the film at the end', () => { unfold(false); arena.testing.film(); });
  const queue = el('span'), taken = el('div', { className: 'taken' }), field = el('div', {},
    el('h2', {}, 'Testing'),
    gifts(flip('Testing', 'on'), flip('Waves', 'waves', 'They come as in a game'), flip('They attack', 'attacks'), flip('They walk', 'walks', 'Off: they only stand'), flip('I cannot die', 'immortal'), flip('Endless rounds', 'endless')),
    el('p', {}, 'The others work only while Testing is on. A game in which anything here was used gives no brass, records or achievements. The key under Esc opens this in the middle of a game and goes on with it'),
    el('h2', {}, 'The end'), gifts(ending),
    el('p', {}, 'The film after a game. A game in which you killed somebody ends at once with what was in it, otherwise the game plays a short one by itself'),
    el('h2', {}, 'Call a zombie', queue),
    gifts(...counts.map(([, b]) => b)), el('p', {}, 'They appear in front of you once the game goes on. N in the game calls the last kind again'),
    gifts(...Object.entries(CALLS).map(([id, { name }]) => does(name, t => t.call(id, many))), does('Remove all', t => t.clear())),
    el('h2', {}, 'Wave'), gifts(...waves.map(([, b]) => b)), el('p', {}, 'Zombies you call are as tough as in this wave'),
    gifts(gives('Start this wave', t => t.start(tests.wave)), gives('Start the boss after it', t => t.boss(tests.wave)), gives('Lift', t => t.climb(), 'To the merchant, from him to the next floor'), gives('Alarm on or off', t => t.alarm(), 'The power goes out, red lights and a siren. After it is switched off by a click or by the end of a wave it is calm again')),
    el('h2', {}, 'Gifts'),
    gifts(gives('+1 level', t => t.level(1)), gives('+5 levels', t => t.level(5)), gives('Big reward', t => t.prize(), 'As for a boss'), gives('+$1000', t => t.cash(1000)), gives('Heal me', t => t.heal())),
    el('p', {}, 'Upgrades: a click gives one, the right button takes it back'), taken);
  const goes = () => arena.data.begun && arena.ui.screen !== 'arena-over';
  // Weapons come and go, so it is made anew
  function table() {
    const { upgrades, shop } = arena.testing, on = goes(), part = (name, buttons) => [el('h2', {}, name), gifts(...buttons)];
    const goods = (what, prefix = '') => shop.goods(what).map(o => { const b = button(prefix + o.name, () => { arena.testing.free(o.what, o.id); refresh(); }, { title: tr(o.text) }); b.classList.toggle('full', o.on); b.setAttribute('aria-pressed', o.on); b.disabled = !on; return b; });
    const things = shop.guns.flatMap(gun => { shop.gun = gun.id; return shop.shelves.filter(s => s.id !== 'weapon' && s.id !== 'finish').flatMap(s => { const list = goods(s.id, `${gun.name}, `); for (const b of list) b.addEventListener('click', () => { shop.gun = gun.id; }, { capture: true }); return list; }); });
    taken.replaceChildren(...[...Map.groupBy(upgrades, u => u.group[0].toUpperCase() + u.group.slice(1))].flatMap(([name, all]) => part(name, all.map(u => {
      const b = button(u.level ? `${u.name} ${u.level}/${u.most}` : u.name, () => { arena.testing.give(u.id); refresh(); }, { title: tr(u.text) });
      b.classList.toggle('full', !u.free); b.setAttribute('aria-pressed', u.level > 0); b.disabled = !on;
      b.addEventListener('contextmenu', e => { e.preventDefault(); arena.testing.drop(u.id); refresh(); });
      return b;
    }))), ...part('Weapons of the merchant', goods('weapon')), ...things.length ? part('On your weapons', things) : []);
  }
  const trains = (name, how) => button(name, () => { Object.assign(training, { dummy: true, ...how }); unfold(false); train(); });
  const home = el('div', {},
    el('h2', {}, 'Zombies'), gifts(button('Test zombies', () => { tests.on = true; unfold(false); zombies(); }), button('Show the film at the end', () => { filmed = true; unfold(false); zombies(); })),
    el('p', {}, 'No waves and no attacks until you switch them on. Debug, or the key under Esc in the game, calls zombies and gives levels and upgrades. For the film after a game it plays a short one by itself'),
    el('h2', {}, 'See yourself'),
    el('div', { className: 'gifts' }, trains('Train with a dummy', { view: 'behind', chain: true, combos: false }), trains('Test combos on a dummy', { view: 'own', chain: false, combos: true })),
    el('p', {}, 'With combos, moves multiply the points of the next kill as in a match, and the dummy shows what each one brought'),
    el('p', {}, 'Keys in every Free for all of two: P view, O dummy, J dummy in front of me, M combos on or off, U chain of moves, T slow motion'),
    el('h2', {}, 'Hitboxes'), el('div', { className: 'gifts' }, impacts),
    el('p', {}, 'Where bullets hit in a match without friends, N turns it on and off there. Green: exact, yellow: up to 8 cm from what is seen, red: nothing seen there, pink: seen, but no hitbox'),
    el('h2', {}, 'Questions'), el('div', { className: 'gifts' }, button('Ask how the game was', () => { unfold(false); asks(); })),
    el('h2', {}, 'Crates', brass),
    el('div', { className: 'gifts' }, ...GIFTS.map(n => button(n === 1 ? '+1 crate' : `+${n} crates`, () => crates(n))), button('No brass', () => put({ brass: 0 }))),
    el('h2', {}, 'What the next crates give'), el('div', { className: 'gifts' }, ...chances.map(([, b]) => b)),
    el('h2', {}, 'Achievements'), el('div', { className: 'gifts' }, button('Finish all', () => achievements.finish(achievements.list.map(i => i.id))), button('Forget all, also what was real', () => achievements.forget())),
    el('h2', {}, 'Everything', total),
    el('div', { className: 'gifts' }, button('Give me everything', () => have(all, true)), button('New player', () => put({ brass: 0, opened: 0, dry: 0, own: [] })), restore),
    ...groups.flatMap(g => g.parts));
  const body = el('div', { className: 'body', hidden: true }, home, field);
  const toggle = button('Debug', () => unfold(body.hidden)), box = el('div', { className: 'debug', hidden: true }, el('style', {}, STYLE), body, toggle);
  toggle.setAttribute('aria-expanded', false);
  root.append(box);

  function refresh() {
    if (box.hidden || body.hidden) return;
    home.hidden = !!arena; field.hidden = !arena;
    if (arena) {
      const { waiting } = arena.testing;
      queue.textContent = waiting ? `${waiting} on the way` : '';
      for (const [b, key] of flips) { b.setAttribute('aria-pressed', tests[key]); b.disabled = key !== 'on' && !tests.on; }
      for (const [n, b] of counts) b.setAttribute('aria-pressed', n === many);
      for (const [n, b] of waves) b.setAttribute('aria-pressed', n === tests.wave);
      const going = goes();
      for (const b of inGame) b.disabled = !going;
      table();
      return;
    }
    brass.textContent = `${collection.brass} brass, for ${collection.crates}`;
    total.textContent = `${collection.items.filter(i => collection.owns(i.kind, i.value)).length} / ${all.length}`;
    restore.hidden = !real(); impacts.setAttribute('aria-pressed', showing.on);
    for (const i of collection.items) things.get(i.id).setAttribute('aria-pressed', collection.owns(i.kind, i.value));
    for (const g of groups) { g.count.textContent = `${g.items.filter(i => collection.owns(i.kind, i.value)).length} / ${g.items.length}`; g.every.textContent = g.whole() ? 'Take all' : 'Give all'; }
    for (const [n, b] of chances) b.setAttribute('aria-pressed', n === luck);
  }
  function unfold(yes) { body.hidden = !yes; toggle.setAttribute('aria-expanded', yes); if (yes) refresh(); else if (box.contains(document.activeElement)) document.activeElement.blur(); }
  const playing = () => arena?.ui.screen === 'arena';
  function place() { box.hidden = !(wanted && dev.on) || playing(); if (playing()) { unfold(false); stopped = false; } refresh(); }
  collection.on(refresh);
  dev.watch(place);
  addEventListener('keydown', e => {
    if (wanted && dev.on && playing() && e.code === 'Backquote' && !e.ctrlKey && !e.metaKey && !e.altKey && root.getClientRects().length) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) { arena.show('arena-away'); stopped = true; unfold(true); }
      return;
    }
    if (box.hidden || !root.getClientRects().length || e.ctrlKey || e.metaKey || e.altKey) return;
    const inside = box.contains(e.target);
    if (e.code === 'Backquote' || e.key === 'Escape' && !body.hidden) { e.preventDefault(); if (!e.repeat) { const back = stopped && e.code === 'Backquote' && !body.hidden && arena?.ui.screen === 'arena-away'; unfold(e.code === 'Backquote' && body.hidden); if (back) arena.enter('arena'); } } else if (!inside) return;
    e.stopImmediatePropagation();   // the game would take keys that belong to the buttons
  }, { capture: true });
  const heard = new WeakSet();
  return {
    show(yes, stage = null) {
      wanted = yes; arena = yes ? stage : null; stopped = false;
      unfold(false);
      if (arena && !heard.has(arena)) { heard.add(arena); arena.testing.watch(() => { if (arena) place(); }); }
      place();
      if (arena && filmed) arena.testing.film();
      if (yes) filmed = false;
    }
  };
}
