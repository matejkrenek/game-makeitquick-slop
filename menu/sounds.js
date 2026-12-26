// Sounds of the menu: light touches in E minor, `menu-` in sound/cues.js. They are heard by themselves, a page only says what is different: data-hover="touch" data-press="equip" on a button, '' = silence.
//   const sounds = menuSounds(); sounds.attach(root); sounds.play('found'); sounds.search(true)   // one for all menus of the page
import { createSampler } from 'engine';
import { menu } from '../sound/menu.js';
import { settings } from '../ui/settings.js';

// Which of the three versions is heard: 'tap' only a touch, 'rim' the rim of a drum with a hi-hat, 'bell' a cowbell under a hand
export const KIT = 'tap';

// [selector, when it is touched or chosen, when it is pressed], the first that fits. '' = nothing
const pressed = name => el => el.getAttribute(name) === 'true' ? 'off' : 'on';
export const RULES = [
  ['.item.card', 'card', 'play'],
  ['.item.leave, .item[data-k=back]', 'hover', 'back'],
  ['.item.big', 'hover', 'play'],
  ['.item', 'hover', 'press'],
  ['[role=radio]', 'touch', 'tab'],
  ['[aria-pressed]', 'touch', pressed('aria-pressed')],
  ['[role=switch], [aria-checked]', 'touch', pressed('aria-checked')],
  ['[role=tab]', 'touch', 'tab'],
  ['[role=slider], input[type=range]', 'touch', ''],
  ['[aria-haspopup=dialog]', 'touch', 'open'],
  ['#shut, #ready', 'touch', 'close'],
  ['button, a[href], [role=button]', 'touch', 'press']
];
const HEARD = 'button, a[href], [role], [data-hover], [data-press], input[type=range]';
const PASSING = ['hover', 'card', 'touch'];   // the next sound cuts these off, so a quick way over the menu stays clean
const SEARCH = 1000, SIDE = 0.35, TEETH = 20;   // ms between two sounds of a search, how far to the side they go, teeth of a slider

// What an element says: what = 'hover' or 'press'
export function soundOf(el, what) {
  if (what === 'press' && el.getAttribute('aria-disabled') === 'true') return 'deny';
  if (el.dataset[what] !== undefined) return el.dataset[what];
  const name = RULES.find(([selector]) => el.matches(selector))?.[what === 'hover' ? 1 : 2] ?? '';
  return typeof name === 'function' ? name(el) : name;
}

let made = null;
export const menuSounds = () => made ??= createMenuSounds();
function createMenuSounds(kit = KIT) {
  const sfx = createSampler({ room: 'dry' }), teeth = new WeakMap();
  const ready = sfx.prepare(Object.keys(menu[kit]).map(id => `menu-${kit}-${id}`));   // its own few, the menu does not wait for the weapons
  let searching = 0;
  settings.on(now => sfx.volume(now.volume ** 2));

  const sideOf = el => { const r = el.getBoundingClientRect(); return ((r.left + r.width / 2) / innerWidth * 2 - 1) * SIDE; };
  // el = where on the screen it comes from
  function play(name, el = null, values = {}) {
    for (const id of name === 'deny' ? [...PASSING, 'press'] : PASSING) sfx.fade('menu-' + id, 0.03);   // what cannot be done was not pressed either
    sfx.play('menu-' + name, { kit, ...values }, { pan: el ? Math.max(-SIDE, Math.min(SIDE, sideOf(el))) : 0 });
  }
  const sound = (el, what) => { const name = soundOf(el, what); if (name) play(name, el); };
  // A slider, v = 0 to 1: a tooth for every twentieth of its way, higher as it goes up
  function slide(el, v) { const n = Math.round(v * TEETH); if (teeth.get(el) === n) return; teeth.set(el, n); play('step', el, { value: v }); }

  // Everything in root sounds by RULES, also what is drawn there later. Returns a function that ends it
  function attach(root) {
    const ending = new AbortController(), on = (type, f) => root.addEventListener(type, f, { capture: true, signal: ending.signal });
    const had = (m, name) => (m.oldValue ?? '').split(' ').includes(name);
    let over = null, chosen = null, clicked = 0, spot = [];
    // A page draws its buttons again after a press: the same button under the mouse or in focus is not a new touch
    const same = (a, b) => a === b || !!a && !!b && !!(a.dataset.f || a.id) && a.dataset.f === b.dataset.f && a.id === b.id;
    const classes = new MutationObserver(list => {
      const fresh = new Set(list.flatMap(m => [...m.addedNodes]));
      for (const m of list) if (m.type === 'attributes') {
        const el = m.target;
        // A slider that a page draws by itself says where it is
        if (m.attributeName === 'aria-valuenow') { if (m.oldValue !== null) slide(el, (el.ariaValueNow - el.ariaValueMin) / (el.ariaValueMax - el.ariaValueMin)); continue; }
        // Words and cards sound when they become the chosen one, by the mouse and by keys alike
        if (el.matches('.item.on') && !had(m, 'on') && !fresh.has(el) && chosen !== el) { chosen = el; sound(el, 'hover'); }
        // What was refused shakes
        if (el.classList.contains('no') && !had(m, 'no')) play('deny', el);
      }
    });
    classes.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-valuenow'], attributeOldValue: true });
    on('pointerover', e => {
      const el = e.target.closest?.(HEARD), before = over, still = e.clientX === spot[0] && e.clientY === spot[1];
      over = el; spot = [e.clientX, e.clientY];
      if (el && !still && !same(el, before) && e.pointerType === 'mouse' && !el.matches('.item') && !el.disabled) sound(el, 'hover');
    });
    for (const type of ['pointermove', 'pointerdown']) on(type, e => { spot = [e.clientX, e.clientY]; });
    on('focusin', e => { const el = e.target; if (!same(el, over) && performance.now() - clicked > 80 && el.matches(HEARD) && !el.matches('.item') && el.matches(':focus-visible')) sound(el, 'hover'); });
    on('click', e => { const el = e.target.closest?.(HEARD); if (el && !el.disabled) { clicked = performance.now(); sound(el, 'press'); } });
    on('input', e => { const el = e.target; if (el.type === 'range') slide(el, (el.value - el.min) / (el.max - el.min)); else if (el.matches('input:not([type]), input[type=text]')) play('key', el); });
    return () => { ending.abort(); classes.disconnect(); };
  }

  return {
    ready, play, slide, attach,
    // While players are searched for, once a second
    search(on) { clearInterval(searching); searching = on ? setInterval(() => play('search'), SEARCH) : 0; }
  };
}
