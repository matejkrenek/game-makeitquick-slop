// Sounds of the menu, the basic ones of the engine (Interface in its sound/sounds.js), the same as on the canvas. They are heard by themselves, a page only says what is different: data-hover="" data-press="deny" on a button, '' = silence.
//   const sounds = menuSounds(); sounds.attach(root); sounds.play('found')   // one for all menus of the page
import { createUiSounds } from 'engine';
import { settings } from '../ui/settings.js';

// What a page or a rule may ask for besides 'hover', 'press' and 'deny': the sound of the engine that plays
export const SOUNDS = { open: 'open-window', close: 'close-window', found: 'confirm' };

// [selector, when it is touched or chosen, when it is pressed], the first that fits. '' = nothing
export const RULES = [
  ['[role=slider], input[type=range]', 'hover', ''],
  ['[aria-haspopup=dialog]', 'hover', 'open'],
  ['#shut, #ready', 'hover', 'close'],
  ['button, a[href], [role=button], [role=radio], [role=switch], [role=tab], [aria-pressed], [aria-checked]', 'hover', 'press']
];
const HEARD = 'button, a[href], [role], [data-hover], [data-press], input[type=range]';

// What an element says: what = 'hover' or 'press'
export function soundOf(el, what) {
  if (what === 'press' && el.getAttribute('aria-disabled') === 'true') return 'deny';
  if (el.dataset[what] !== undefined) return el.dataset[what];
  return RULES.find(([selector]) => el.matches(selector))?.[what === 'hover' ? 1 : 2] ?? '';
}

let made = null;
export const menuSounds = () => made ??= createMenuSounds();
export function createMenuSounds() {
  const ui = createUiSounds();
  ui.prepare([{ id: 'menu', els: [{ snd: SOUNDS }] }]);
  settings.on(now => ui.volume(now.volume ** 2));

  // 'hover', 'press', 'deny' or one of SOUNDS
  function play(name) {
    if (name === 'hover') ui.on('hover', { type: 'button' });
    else if (name) ui.use(name in SOUNDS ? { snd: { press: SOUNDS[name] } } : {}, name !== 'deny');
  }
  const sound = (el, what) => play(soundOf(el, what));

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
        // Words and cards sound when they become the chosen one, by the mouse and by keys alike
        if (el.matches('.item.on') && !had(m, 'on') && !fresh.has(el) && chosen !== el) { chosen = el; sound(el, 'hover'); }
        // What was refused shakes
        if (el.classList.contains('no') && !had(m, 'no')) play('deny');
      }
    });
    classes.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    on('pointerover', e => {
      const el = e.target.closest?.(HEARD), before = over, still = e.clientX === spot[0] && e.clientY === spot[1];
      over = el; spot = [e.clientX, e.clientY];
      if (el && !still && !same(el, before) && e.pointerType === 'mouse' && !el.matches('.item') && !el.disabled) sound(el, 'hover');
    });
    for (const type of ['pointermove', 'pointerdown']) on(type, e => { spot = [e.clientX, e.clientY]; });
    on('focusin', e => { const el = e.target; if (!same(el, over) && performance.now() - clicked > 80 && el.matches(HEARD) && !el.matches('.item') && el.matches(':focus-visible')) sound(el, 'hover'); });
    on('click', e => { const el = e.target.closest?.(HEARD); if (el && !el.disabled) { clicked = performance.now(); sound(el, 'press'); } });
    on('input', e => { if (e.target.type === 'range' && !e.target.matches(':active')) play('hover'); });   // moved by keys
    return () => { ending.abort(); classes.disconnect(); };
  }

  return { play, attach };
}
