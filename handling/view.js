// Handling view: the whole pistol worked by sliders and buttons without a picture, to judge its sound. Fast and slow, soft and hard moves
// go into the weapon as they are. Hands and the table will replace it
import { ROOMS, WEAPON_EVENTS, createPistol, createSampler, createWeaponPanel, createWeaponSound } from 'engine';
import { mechanics as spec } from '../weapons/glock-19/mechanics.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const { slide: S, trigger: T, magazine: M, takedown: D } = spec;
const PRESSED = 0.6;   // on the slider of a round: down until here, then back under the lips

export function createHandlingView(root) {
  const sfx = createSampler(), weapon = createPistol(spec).set({ magazine: false });
  let mag = weapon.magazine(0), sound = null, frame = 0, last = 0, held = null, falls = [];

  const now = el('p', { className: 'h-now' }), said = el('p', { className: 'h-said', role: 'status' }), sliders = [];
  // A slider moves with the weapon, a hand on it moves the weapon. to(value, speed in units per second)
  function slider(name, min, max, { start, to, end, value }) {
    const range = el('input', { type: 'range', min, max, step: 'any', ariaLabel: name });
    let at = 0, from = 0, speed = 0;
    const begin = () => { if (held === range) return; held = range; at = performance.now(); from = +range.value; speed = 0; start?.(); };
    const finish = () => { if (held !== range) return; held = null; end?.(); };
    range.addEventListener('pointerdown', begin);
    range.addEventListener('input', () => {
      begin();
      const t = performance.now(), dt = Math.max(8, t - at) / 1000, v = +range.value;
      speed = speed * 0.4 + Math.abs(v - from) / dt * 0.6;
      to(v, Math.max((max - min) * 0.2, speed));
      at = t; from = v;
    });
    for (const type of ['pointerup', 'pointercancel', 'change', 'blur']) range.addEventListener(type, finish);
    sliders.push(() => { if (held !== range) range.value = value(); });
    return el('label', { className: 'h-slider' }, el('span', { textContent: name }), range);
  }
  const button = (name, down, up) => {
    const b = el('button', { type: 'button', textContent: name });
    if (!up) { b.addEventListener('click', down); return b; }
    b.addEventListener('pointerdown', down);
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, up);
    b.addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat) down(); });
    b.addEventListener('keyup', e => { if (e.key === ' ') up(); });
    return b;
  };
  const group = (name, ...kids) => el('section', {}, el('h2', { textContent: name }), ...kids);
  const part = (id, name) => button(name, () => { if (weapon.state.off[id]) weapon.put(id); else if (weapon.take(id)) fall(0.12, 'part-land', { part: id }); });

  const place = el('select', { ariaLabel: 'Place' }, ...Object.entries(ROOMS).map(([id, r]) => new Option(r.name, id, false, id === sfx.room())));
  place.addEventListener('change', () => sfx.room(place.value));
  const panel = el('div');
  root.append(el('div', { className: 'h-top' }, now, said, place), el('div', { className: 'h-groups' },
    group('Magazine in the hand',
      slider('Round: down, then under the lips', 0, 1, {
        start: () => mag?.offer(),
        to: (v, speed) => { if (!mag) return; mag.press(v / PRESSED, speed * M.pitch); if (v > PRESSED) mag.tuck((v - PRESSED) / (0.9 - PRESSED), speed * 30); },
        end: () => { if (mag?.let()) fall(0.1, 'round-land', { surface: 'mat' }); },
        value: () => 0
      }),
      button('Push a round out', () => { if (mag?.take()) fall(0.1, 'round-land', { surface: 'mat' }); }),
      button('Fill it up', () => { while (mag && !mag.full) { mag.offer(); mag.state.hand.press = 1; mag.tuck(1); } })),
    group('Magazine in the grip',
      slider('Push in', -M.length, 0, {
        start: () => { if (mag && weapon.insert(mag)) mag = null; },
        to: (v, speed) => weapon.push(-v, speed),
        end: () => weapon.letMagazine(),
        value: () => -(weapon.state.magazine?.depth ?? M.length)
      }),
      button('Magazine catch', () => weapon.catch(true), () => weapon.catch(false))),
    group('Slide',
      slider('Forward and back', -D.rail, S.travel, {
        start: () => { if (weapon.state.off.slide) weapon.put('slide'); else weapon.grab(); },
        to: (v, speed) => weapon.drag(v, speed),
        end: () => weapon.let(),
        value: () => weapon.state.off.slide ? -D.rail : weapon.state.slide.x
      }),
      button('Slide stop up', () => weapon.thumb(1), () => weapon.thumb(0)), button('Slide stop down', () => weapon.thumb(-1), () => weapon.thumb(0))),
    group('Trigger',
      slider('Pull', 0, T.travel, { to: (v, speed) => weapon.pull(v, speed), end: () => weapon.free(), value: () => weapon.state.trigger.x }),
      button('Shoot', () => weapon.pull(T.travel, 250), () => weapon.free())),
    group('Taking apart', button('Slide lock', () => weapon.unlock(true), () => weapon.unlock(false)), part('recoil', 'Recoil spring'), part('barrel', 'Barrel'))
  ), panel);
  const demos = createWeaponPanel(panel, { spec, show() {}, sound: sfx });

  // Things that fall. Only for this view, in the game the physics of the table and floor says when and how hard
  function fall(height, id, values, bounces = 0) {
    let speed = Math.sqrt(2 * 9.81 * height), t = speed / 9.81;
    for (let i = 0; i <= bounces && speed > 0.25; i++) {
      falls.push({ left: t, id, values: { ...values, force: Math.min(1, speed / 5) } });
      speed *= 0.35 + Math.random() * 0.2;
      t += 2 * speed / 9.81;
    }
  }
  weapon.on(e => {
    said.textContent = WEAPON_EVENTS[e.name].split('. ')[0];
    if (e.name === 'eject') if (e.live) fall(1, 'round-land', { surface: 'concrete' }, 3); else fall(1.4, 'case-land', { surface: 'concrete' }, 5);
    if (e.name === 'magazine-out') { mag = e.magazine; fall(0.3, 'magazine-land', { surface: 'mat', load: mag.count / M.rounds }); }
    if (e.name === 'slide-off') fall(0.12, 'part-land', { part: 'slide' });
  });
  function tick(t) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    weapon.update(dt);
    sound.update(dt);
    for (const f of falls) if ((f.left -= dt) <= 0) sfx.play(f.id, f.values);
    falls = falls.filter(f => f.left > 0);
    for (const f of sliders) f();
    const s = weapon.state, inside = s.magazine?.mag, off = Object.keys(s.off);
    now.textContent = [inside ? `Magazine in the grip: ${inside.count}` : `Magazine in the hand: ${mag?.count ?? 0}`, `chamber: ${s.chamber ? s.chamber.kind === 'live' ? 'round' : 'case' : 'empty'}`,
      off.length ? `off: ${off.join(', ')}` : s.stop.held ? 'slide open' : s.striker.set ? 'striker set' : 'striker down'].join(', ');
  }
  return {
    weapon, sfx,
    show() { sfx.prepare(); sound = createWeaponSound(weapon, sfx); last = performance.now(); frame = requestAnimationFrame(tick); },
    hide() { cancelAnimationFrame(frame); demos.stop(); sound.stop(); falls = []; sfx.stop(); }
  };
}
