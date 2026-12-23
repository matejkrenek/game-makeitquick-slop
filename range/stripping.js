// Taking a pistol apart and putting it together by one hand, without any picture. It says what the hand can take, what it does with it and how long all of it took. Runs in Node.
//   const work = createStripping(weapon); work.grab('barrel'); work.move(px); work.near(true); work.release(); work.update(dt);
// Everything goes through the weapon, so what does not go now is refused by it. Units and their order are in its `strip`. The lock is either a lever that frees the unit `takedown.frees` and stays open,
// or as in the Glock a catch of the slide itself: the trigger must be pulled first, the slide goes a little back while the catch is pulled down, and the catch jumps up by itself when the slide comes back
// The hand holds one thing at a time, `mode` says how it moves:
//   turn = the lock, path = a unit on the last piece of the way to its place (k 0 = in its place, 1 = free), rails = the slide on the frame, rack = the slide of a whole weapon, carry = free in the hand
const { min, max } = Math, clamp = v => max(0, min(1, v));
const TURN = 95, PULL = 85, SLACK = 0.12, MM = 0.42, RACK = 0.5;   // pixels to turn the lever and to pull a unit out, how far it is pulled before it moves, mm of the slide for a pixel

export function createStripping(weapon) {
  const { strip, takedown: { frees, rail, best, relock }, slide: { travel } } = weapon.spec, latch = !frees, inside = strip.slice(strip.indexOf('slide') + 1);
  let id = null, mode = '', k = 0, barred = false, together = false, times = null, clock = 0, mistakes = 0, helped = false, result = null;
  const state = () => weapon.state, off = unit => !!state().off[unit], whole = () => !strip.some(off) && !state().takedown.open;
  const hold = (what, how, at = 0) => { id = what; mode = how; k = at; };
  const drop = () => { id = null; mode = ''; k = 0; };
  weapon.on(e => {
    if (!times) return;
    if (e.name === 'refused') mistakes++;
    if (e.name === 'function-check') {
      if (together) result = { apart: times.apart, together: clock - times.apart, total: clock, mistakes, helped };
      times = null; together = false;
    }
  });
  const work = {
    get id() { return id; }, get mode() { return mode; }, get k() { return k; },
    get whole() { return whole(); },
    get together() { return together; },          // everything was off, now it goes back
    get time() { return times ? clock : 0; }, get running() { return !!times; }, get mistakes() { return mistakes; },
    get result() { return result; },              // { apart, together, total: seconds, mistakes, helped } of the last whole work
    latch,
    // Whether there is something to do with the lock now
    get lockable() { return latch ? !state().takedown.open && !off('slide') : true; },
    // Where a unit is: 'gun', 'slide' = it lies in the slide that is off, 'mat', 'hand', '' = hidden in the weapon
    where(unit) {
      if (id === unit && mode !== 'rack' && mode !== 'turn') return 'hand';
      if (off(unit)) return 'mat';
      return inside.includes(unit) ? off('slide') ? 'slide' : '' : 'gun';
    },
    // What to do next: 'lock', a unit, 'rack', 'trigger', '' = done
    get next() {
      const s = state();
      if (id && mode !== 'turn') return mode === 'rack' ? 'rack' : id;
      if (latch && !s.check && whole() && s.striker.set) return 'trigger';
      if (!together) return !s.takedown.open && !(latch && off('slide')) ? (s.check ? s.check === 'cycle' ? 'rack' : 'trigger' : 'lock') : strip.find(u => !off(u)) ?? '';
      return [...strip].reverse().find(off) ?? (s.slide.coming || latch && s.takedown.open ? 'slide' : s.takedown.open ? 'lock' : s.check === 'cycle' ? 'rack' : s.check === 'trigger' ? 'trigger' : '');
    },
    // The hand takes 'lock' or a unit. false = it does not go now
    grab(what) {
      if (id) return false;
      const s = state(), begin = () => { if (!times) { times = { apart: 0 }; clock = 0; mistakes = 0; helped = false; result = null; } return true; };
      if (what === 'lock') {
        if (!work.lockable) return false;
        const gone = s.takedown.open && strip.some(off);
        if (gone) return weapon.unlock(false);
        hold('lock', 'turn', s.takedown.open ? 1 : 0);
        if (latch) weapon.grab();
        return begin();
      }
      if (off(what)) { hold(what, 'carry'); barred = false; return begin(); }
      if (what === 'slide' && whole()) { hold('slide', 'rack'); weapon.grab(); return true; }
      if (weapon.blocked(what)) return weapon.take(what);   // it says why
      if (what === 'slide') { hold('slide', 'rails', clamp(-s.slide.x / rail)); weapon.grab(); }
      else hold(what, 'path');
      return begin();
    },
    // The hand moves by pixels, plus = away from the place of the thing, or the lever to its open side, or the slide back when it is only pulled
    move(px) {
      if (mode === 'turn') {
        k = clamp(k + px / TURN); weapon.turn(k);
        const { open } = state().takedown;
        if (latch) weapon.drag(best * min(1, k * 1.6), 100);
        if (open ? k <= 0.02 : k >= 0.98) {
          if (latch && state().slide.x < best * 0.9) return '';   // the slide is on its way
          weapon.unlock(!open); weapon.turn(null);
          if (latch) { weapon.unlock(false); weapon.let(); }
          drop(); return 'done';
        }
      } else if (mode === 'path') {
        const was = k;
        k = clamp(k + px / PULL);
        if (!off(id)) { if (k > SLACK) weapon.take(id); }
        else if (k >= 1 && was < 1) { mode = 'carry'; barred = true; return 'free'; }
        else if (k <= 0) { weapon.put(id); drop(); return 'done'; }
      } else if (mode === 'rails') {
        const { slide } = state();
        k = max(latch ? -(relock + 2) / rail : 0, min(1, k + px * MM / rail));
        weapon.drag(-k * rail, 700);
        if (off('slide')) { mode = 'carry'; barred = true; return 'free'; }
        if (latch && !state().takedown.open) { weapon.let(); drop(); return 'done'; }
        if (!latch && !slide.coming && k <= 0 && slide.x >= 0 && px < 0) { weapon.let(); drop(); return 'done'; }
      } else if (mode === 'rack') { k = clamp(k + px * RACK / travel); weapon.drag(k * travel); }
      return '';
    },
    // Whether the carried unit is at the place where it belongs. There it goes on its way in, or the weapon says what is in the way
    near(at) {
      if (mode !== 'carry') return false;
      if (!at) { barred = false; return false; }
      if (barred) return false;
      const why = weapon.blocked(id);
      if (why) { barred = true; return weapon.put(id); }
      if (id === 'slide') { if (!weapon.put('slide')) return false; mode = 'rails'; k = 1; } else { mode = 'path'; k = 1; }
      return true;
    },
    // Opens the fingers. 'mat' = the unit falls out of the hand, 'home' = it stays on the weapon
    release() {
      const was = mode, what = id;
      if (!id) return '';
      drop();
      if (was === 'turn') { weapon.turn(null); if (latch) weapon.let(); return 'home'; }
      if (was === 'rails' || was === 'rack') { weapon.let(); return off('slide') ? 'mat' : 'home'; }
      if (was === 'path' && !off(what)) return 'home';
      return 'mat';
    },
    help() { helped = true; },
    // Seconds of the work, not of slow motion
    update(dt) {
      if (!times) return;
      clock += dt;
      if (mode === 'rails' && off('slide')) { mode = 'carry'; barred = true; }
      ready();
    },
    // Gives the work up, for a weapon that is whole again
    stop() { drop(); times = null; together = false; }
  };
  function ready() { if (!id && !together && times && strip.every(off)) { together = true; times.apart = clock; } }
  return work;
}
// The better of two results. One with help never counts, a mistake costs 2 s
export const scoreOf = r => r.total + 2 * r.mistakes;
export const better = (a, b) => !a || a.helped ? b : !b || scoreOf(a) < scoreOf(b) ? a : b;
