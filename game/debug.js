// The debug menu over the main menu: training with a dummy where the player sees themselves (duel/watch.js), marks where bullets hit (duel/impacts.js), gifts of brass, crates and every single thing, how good the next crates are, and the way back to what the player really had.
// Players never get it, debug.players.js is in their page instead of this file. It is there only with the editors (developer mode of the engine) and only over screens of the main menu, because places take weapons when they are entered from there.
//   const debug = createDebug(root, { train() { opens the duel } }); debug.show(true)   // the button Debug in the right bottom corner, or the key under Esc
// Create it before the stages, so that it gets its keys first
import { dev } from 'engine';
import { achievements } from '../achievements/own.js';
import { collection, undress } from '../collection/own.js';
import { CRATE, TIERS, shareOf } from '../collection/tiers.js';
import { showing } from '../duel/impacts.js';
import { training } from '../duel/watch.js';

const REAL = 'collection-real';   // what the player had before the first gift, in this browser
const GIFTS = [1, 5, 20];         // crates by one click
const STYLE = `
.debug{position:absolute;right:10px;bottom:10px;z-index:3;display:grid;justify-items:end;gap:6px;color:#f1efe9;font:500 14px 'Barlow Condensed',system-ui,sans-serif}
.debug[hidden],.debug [hidden]{display:none}
.debug .body{box-sizing:border-box;width:min(380px,calc(100vw - 20px));max-height:calc(100vh - 70px);overflow-y:auto;overscroll-behavior:contain;padding:12px 14px;border-radius:6px;background:#141412f2;box-shadow:0 8px 24px #000a}
.debug h2{display:flex;align-items:center;gap:8px;margin:14px 0 6px;font:600 15px 'Barlow Condensed',system-ui,sans-serif}
.debug h2:first-child{margin-top:0}
.debug h2 span{margin-right:auto;font-weight:500;opacity:.6}
.debug p{margin:6px 0 0;opacity:.7}
.debug .gifts{display:flex;flex-wrap:wrap;gap:4px}
.debug button{padding:4px 8px;border:1px solid #f1efe933;border-radius:4px;background:#2a2a27;color:inherit;font:inherit;cursor:pointer}
.debug button:hover{background:#3b3b37}
.debug button:focus-visible{outline:2px solid #ffd46e;outline-offset:1px}
.debug button:disabled{opacity:.35;cursor:default}
.debug [data-id]{color:var(--tier);opacity:.6}
.debug button[aria-pressed=true]{border-color:var(--tier,#ffd46e);background:color-mix(in srgb,var(--tier,#ffd46e) 26%,#1c1c1a);opacity:1}
.debug i{display:inline-block;width:11px;height:11px;margin-right:5px;border-radius:2px;vertical-align:-1px;box-shadow:0 0 0 1px #f1efe955}`;

export function createDebug(root, { train }) {
  const el = (tag, more, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
  const button = (text, click, more) => { const b = el('button', { type: 'button', ...more }, text); b.addEventListener('click', click); return b; };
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
  const body = el('div', { className: 'body', hidden: true },
    el('h2', {}, 'See yourself'),
    el('div', { className: 'gifts' }, button('Train with a dummy', () => { Object.assign(training, { dummy: true, view: 'behind', chain: true }); unfold(false); train(); })),
    el('p', {}, 'Keys in every Free for all of two: P view, O dummy, J dummy in front of me, L chain of moves, T slow motion'),
    el('h2', {}, 'Hitboxes'), el('div', { className: 'gifts' }, impacts),
    el('p', {}, 'Where bullets hit in a match without friends, N turns it on and off there. Green: exact, yellow: up to 8 cm from what is seen, red: nothing seen there, pink: seen, but no hitbox'),
    el('h2', {}, 'Crates', brass),
    el('div', { className: 'gifts' }, ...GIFTS.map(n => button(n === 1 ? '+1 crate' : `+${n} crates`, () => crates(n))), button('No brass', () => put({ brass: 0 }))),
    el('h2', {}, 'What the next crates give'), el('div', { className: 'gifts' }, ...chances.map(([, b]) => b)),
    el('h2', {}, 'Achievements'), el('div', { className: 'gifts' }, button('Finish all', () => achievements.finish(achievements.list.map(i => i.id))), button('Forget all, also what was real', () => achievements.forget())),
    el('h2', {}, 'Everything', total),
    el('div', { className: 'gifts' }, button('Give me everything', () => have(all, true)), button('New player', () => put({ brass: 0, opened: 0, dry: 0, own: [] })), restore),
    ...groups.flatMap(g => g.parts));
  const toggle = button('Debug', () => unfold(body.hidden)), box = el('div', { className: 'debug', hidden: true }, el('style', {}, STYLE), body, toggle);
  toggle.setAttribute('aria-expanded', false);
  root.append(box);

  function refresh() {
    if (box.hidden || body.hidden) return;
    brass.textContent = `${collection.brass} brass, for ${collection.crates}`;
    total.textContent = `${collection.items.filter(i => collection.owns(i.kind, i.value)).length} / ${all.length}`;
    restore.hidden = !real(); impacts.setAttribute('aria-pressed', showing.on);
    for (const i of collection.items) things.get(i.id).setAttribute('aria-pressed', collection.owns(i.kind, i.value));
    for (const g of groups) { g.count.textContent = `${g.items.filter(i => collection.owns(i.kind, i.value)).length} / ${g.items.length}`; g.every.textContent = g.whole() ? 'Take all' : 'Give all'; }
    for (const [n, b] of chances) b.setAttribute('aria-pressed', n === luck);
  }
  function unfold(yes) { body.hidden = !yes; toggle.setAttribute('aria-expanded', yes); if (yes) refresh(); else if (box.contains(document.activeElement)) document.activeElement.blur(); }
  function place() { box.hidden = !(wanted && dev.on); refresh(); }
  collection.on(refresh);
  dev.watch(place);
  addEventListener('keydown', e => {
    if (box.hidden || !root.getClientRects().length || e.ctrlKey || e.metaKey || e.altKey) return;
    const inside = box.contains(e.target);
    if (e.code === 'Backquote' || e.key === 'Escape' && !body.hidden) { e.preventDefault(); if (!e.repeat) unfold(e.code === 'Backquote' && body.hidden); } else if (!inside) return;
    e.stopImmediatePropagation();   // the game would take keys that belong to the buttons
  }, { capture: true });
  return { show(yes) { wanted = yes; place(); } };
}
