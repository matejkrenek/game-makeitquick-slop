// The main menu: HTML over the picture of the game. It owns what all pages share: the logo, the title, tabs, Back, the way by keys, the song, brass and the player. Pages are in pages.js, how to write one is in README.md, Menu
//   const menu = createMenu(host, { act, join });   // before the stage is made: the keys have to come here first
//   menu.join(stage) once it is made; menu.show(id) in its onScreen, false = no page is of that screen; menu.frame() in every paint
// Any stage may have one, each has its own. act(id) = what an action `do:<id>` of the screens does, join(code) = to the game of a friend
import { fullscreen } from 'engine';
import { collection } from '../collection/own.js';
import { telemetry } from '../game/telemetry.js';
import { language } from '../lang/index.js';
import { keys } from '../ui/keys.js';
import { VERSION } from '../ui/changes.js';
import { settings } from '../ui/settings.js';
import { BRASS, esc, number, picture, t, word } from './kit.js';
import { PAGES, pageOf } from './pages.js';
import { createMe } from './me.js';
import { createSong } from './song.js';
import { menuSounds } from './sounds.js';
import { wonLow } from './won.js';

const WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
const LEAP = 170;   // ms a chosen word jumps before anything happens
const corners = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, LARGER = corners('M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15'), SMALLER = corners('M9 3V9H3M21 9H15V3M15 21V15H21M3 15H9V21');
const FRAME = `<div id="shade"></div><div id="frame"><h1 id="name"><img src="${picture('logo')}" alt="Deadstunt" draggable="false"></h1><h2 id="where"></h2><div id="heads" role="tablist"></div><nav id="words"></nav><div id="panel"></div><div id="quick"></div><div id="corner"><div id="brass"></div><div id="me"></div></div><div id="music"></div><div id="foot"></div><div id="over"></div></div>`;

export function createMenu(host, { act, join }) {
  const root = host.appendChild(document.createElement('div')), $ = id => root.querySelector('#' + id), song = createSong((root.className = 'ds-menu', root.innerHTML = FRAME, $('music'))), me = createMe($('me'));
  let stage = null, def = null, seen = '', late = false, on = 0, leaps = 0, coins = -1, said = '';
  root.hidden = true;
  settings.on(() => { late = true; });

  const page = {
    id: '', box: $('panel'), menu: $('words'), quick: $('quick'), over: $('over'), hold: false,
    get data() { return stage.data; },
    get stage() { return stage; },
    act, join, redraw,
    focus(name) { const el = root.querySelector(`[data-f="${name}"]`); el?.focus({ preventScroll: true, focusVisible: false }); el?.select?.(); },
    tabs(list, now, pick) {
      const box = $('heads');
      box.innerHTML = list.map(([id, name, count]) => `<button role="tab" data-f="tab-${esc(id)}" aria-selected="${id === now}">${esc(name)}${count ? `<sup>${count}</sup>` : ''}</button>`).join('');
      [...box.children].forEach((b, i) => { b.onclick = () => { pick(list[i][0]); redraw(true); }; });
    },
    // The row of words the chosen one grows in, for a page with layout 'l2': [text, action, { count, now }]. now = the click itself does it, for what takes the mouse
    words(list) {
      page.menu.innerHTML = list.map(([text, id, { count = 0, now = false } = {}], i) => `<button class="item ${i ? '' : 'big'}" data-f="${esc(id)}" data-do="${esc(id)}" ${now ? 'data-now' : ''} style="--grow:min(9.5cqw,${46 / text.length}cqw)">${word(text)}${count ? `<sup>${count}</sup>` : ''}</button>`).join('');
    },
    sound(name) { menuSounds().play(name); }
  };

  // What is written on it. What had the focus gets it back, a list stays where it was unless something else is in it
  function redraw(anew = false) {
    if (!def || page.hold) { late = true; return; }
    late = false;
    const had = document.activeElement, name = root.contains(had) ? had.dataset.f : '', shown = name && had.matches(':focus-visible'), rolls = [...page.box.querySelectorAll('[data-roll]')].map(el => el.scrollTop);
    seen = watched();
    said = language.id;
    $('where').textContent = typeof def.title === 'function' ? def.title(stage.data) : t(def.title ?? '');
    page.menu.replaceChildren();
    $('foot').innerHTML = `<button data-f="changes" data-do="changes">${esc(VERSION)}</button><button data-f="credits" data-do="credits">${esc(t('Credits'))}</button>${telemetry.reachable ? `<button data-f="feedback" data-do="feedback">${esc(t('Feedback'))}</button>` : ''}${fullscreen.able ? `<button data-f="fullscreen" data-do="fullscreen">${fullscreen.on ? SMALLER : LARGER}${esc(t(fullscreen.on ? 'Leave fullscreen' : 'Fullscreen'))}</button>` : ''}`;
    def.draw(page);
    if (def.back === 'back') page.menu.insertAdjacentHTML('beforeend', `<button class="item leave" data-f="back" data-do="back">${word(t(stage.data.packing ? 'Loading…' : 'Back'))}</button>`);
    if (anew !== true) [...page.box.querySelectorAll('[data-roll]')].forEach((el, i) => { el.scrollTop = rolls[i] ?? 0; });
    pick(on);
    if (name) root.querySelector(`[data-f="${CSS.escape(name)}"]`)?.focus({ preventScroll: true, focusVisible: !!shown });
  }
  const watched = () => `${def.watch?.(stage.data) ?? ''} ${stage.data.packing} ${fullscreen.on}`;

  // The chosen word or card of the first two pages, others have none
  const words = () => def?.layout === 'modes page' ? [] : [...page.menu.children];
  function pick(i) {
    const all = words();
    if (!all.length) return;
    on = Math.max(0, Math.min(all.length - 1, i));
    all.forEach((b, k) => b.classList.toggle('on', k === on));
    def.pick?.(all, on);
  }
  function show(id) {
    const name = id ? pageOf(id) : null, next = name === null ? null : PAGES[name];
    me.close();
    root.hidden = !next;
    wonLow(name === 'over');
    clearTimeout(leaps); leaps = 0;
    if (def && def !== next) { def.leave?.(page); page.hold = false; $('heads').innerHTML = $('words').innerHTML = $('quick').innerHTML = $('over').innerHTML = page.box.innerHTML = ''; }
    const fresh = def !== next;
    def = next;
    if (!next) return false;
    page.id = id;
    if (fresh) { on = 0; if (root.contains(document.activeElement)) document.activeElement.blur(); }
    next.layout ??= 'modes page'; next.back ??= 'back';
    root.className = `ds-menu ${next.layout} on-${next.place ?? 'film'} p-${name || 'home'}`;
    redraw(fresh);
    page.box.scrollTop = 0;
    return true;
  }

  // ---- The mouse
  root.addEventListener('click', e => {
    const b = e.target.closest('button,a');
    if (!b?.dataset.do?.startsWith('fullscreen')) fullscreen.back();
    if (!b || !def || leaps || keys.asking) return;
    if (b.dataset.song) { song.does(b.dataset.song); return; }
    if ('me' in b.dataset) { me.write(); return; }
    const { do: does } = b.dataset;
    if (!does) return;
    if (does === 'fullscreen') { fullscreen.toggle(); return; }
    if (def.does?.[does]) { def.does[does](b, page); return; }
    if (!b.matches('.item') || 'now' in b.dataset) { act(does); return; }
    // The browser lets the mouse be taken only soon after a click, so nothing waits for longer
    b.classList.add('go');
    leaps = setTimeout(() => { leaps = 0; b.classList.remove('go'); act(does); }, LEAP);
  });
  // Cards run from under a mouse that stands, so only one that moves chooses
  root.addEventListener('pointermove', e => {
    if (!e.movementX && !e.movementY) return;
    const b = e.target.closest?.('.item'), i = words().indexOf(b);
    if (i >= 0 && i !== on) { pick(i); if (!document.activeElement?.matches('input')) b.focus({ preventScroll: true, focusVisible: false }); }
  });
  root.addEventListener('focusin', e => { const i = words().indexOf(e.target); if (i >= 0 && i !== on) pick(i); });
  // A finger or the mouse leaves no focus on a button of the song, it would stay open
  root.addEventListener('pointerup', e => { if (e.target.closest('#music')) document.activeElement?.blur?.(); });

  // ---- Keys. Arrows go to the nearest thing that way, Tab to the next one, Enter and Space press it, Esc goes back
  const places = () => { const open = $('over').firstElementChild; return [...(open ?? root).querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')].filter(el => el.checkVisibility({ visibilityProperty: true }) || el.closest('#music')); };
  const start = all => $('over').firstElementChild ? all[0] : words()[on] ?? all.find(el => el.matches('[aria-selected=true]')) ?? all.find(el => page.box.contains(el)) ?? all[0];
  function go(to) {
    to?.focus({ preventScroll: true, focusVisible: true });
    // Only its own list goes to it, never the page around
    const roll = to?.closest('.roll');
    if (!roll || roll === to) return;
    const a = roll.getBoundingClientRect(), b = to.getBoundingClientRect(), edge = b.height * 0.2;
    if (b.top < a.top + edge) roll.scrollTop -= a.top + edge - b.top; else if (b.bottom > a.bottom - edge) roll.scrollTop += b.bottom - a.bottom + edge;
  }
  function move([x, y]) {
    const all = places(), from = all.includes(document.activeElement) ? document.activeElement : null;
    if (!from) { const first = start(all); if (!words().includes(first)) { go(first); return; } first.focus({ preventScroll: true }); }
    const a = (from ?? document.activeElement).getBoundingClientRect(), sides = r => x ? [r.left, r.right, r.top, r.bottom] : [r.top, r.bottom, r.left, r.right], [near, far, top, low] = sides(a), way = x || y;
    let best = null, least = Infinity, last = null, most = -Infinity;
    for (const el of all) {
      if (el === from) continue;
      const [n, f, t0, l0] = sides(el.getBoundingClientRect()), ahead = way > 0 ? n - far : near - f, middle = ((n + f) - (near + far)) / 2 * way, aside = Math.max(0, t0 - low, top - l0), off = Math.abs(t0 + l0 - top - low) / 2;
      if (middle > 1 && ahead > -Math.min(f - n, far - near) * 0.5 && !(x && aside)) { const score = Math.max(0, ahead) + aside * 2.5 + off * 0.3; if (score < least) { least = score; best = el; } }
      if (x && !aside && -middle > most) { most = -middle; last = el; }
    }
    if (!best && x && words().includes(from)) best = last;   // round to the other end
    if (best) go(best);
  }
  addEventListener('keydown', e => {
    if (!def || root.hidden || !stage?.loop.running || keys.asking || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target, writes = el.matches?.('input:not([type=range],[type=checkbox]),textarea'), done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (me.key(e) || def.key?.(e, page) || song.key(e)) { done(); return; }
    // A longer text has its own arrows and Enter
    if (el.matches?.('textarea') && !/^(Escape|Tab)$/.test(e.key)) { e.stopImmediatePropagation(); return; }
    const way = !(writes && e.code.startsWith('Key')) && WAYS[e.code], slides = way && way[0] && el.matches?.('input');
    if (slides) return;
    if (way) move(way);
    else if (e.key === 'Tab') { const all = places(), i = all.indexOf(document.activeElement); go(i < 0 ? start(all) : all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]); }
    else if (e.key === 'Enter' || e.key === ' ' && !writes) { if (!e.repeat) (root.contains(document.activeElement) ? document.activeElement : $('over').firstElementChild ? null : words()[on])?.click(); }
    else if (e.key === 'Escape') { if (writes) el.blur(); else if (!e.repeat && def.back === 'back') page.menu.querySelector('.leave').click(); else if (!e.repeat && def.back) act(def.back); }
    else return;
    done();
  }, { capture: true });

  return {
    join(made) { stage = made; menuSounds().attach(root); },
    show,
    frame() {
      if (!def) return;
      const { brass } = collection;
      if (brass !== coins) { coins = brass; $('brass').innerHTML = BRASS + `<span>${number(brass)}</span>`; }
      root.classList.toggle('asks', !!keys.asking);
      song.frame(); me.frame();
      if (late && said === language.id && def.layout !== 'modes page') late = false;   // no setting but the language is seen there
      if (late || seen !== watched()) redraw();
    }
  };
}
