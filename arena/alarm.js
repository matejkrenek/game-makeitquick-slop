// The alarm of the zombie mode: with every boss the power goes out, red lights flash and a siren howls until it is dead. Only data and arithmetic, runs in Node.
// It changes nothing about the boss and the others, only what the player sees and hears. What a map does with it is its own, see mood() in arena/maps/hospital.js
//   const alarm = createAlarm({ siren: force => {}, falls: () => {} });
//   alarm.set(true);  alarm.update(dt);  alarm.mood = { power, red } both 0 to 1: the usual lamps, the red ones;  alarm.jump(yes) = the middle of it at once;  alarm.reset() = calm at once

const { sin, cos, min, max, floor, PI } = Math;
// dies = s the lamps stutter before they go out, back = s they need to come back, waits = s in the dark before the first flash,
// every = s between two flashes, never less than 0.5: quick red flashes are dangerous to some people, loud = so many howls are loud, then `quiet` of it is left, so that steps are heard
export const ALARM = { dies: 1.1, back: 1.3, waits: 0.5, every: 1.7, loud: 5, quiet: 0.4 };
const stutter = t => sin(t * 41) + sin(t * 23 + 1) > 0.1 ? 1 : 0.08;

export function createAlarm({ siren = () => {}, falls = () => {} } = {}) {
  let on = false, t = Infinity, howls = 0;   // t = s since it was switched on or off
  const mood = { power: 1, red: 0 };
  const alarm = {
    mood, get on() { return on; },
    set(yes) { if (yes === on) return; on = yes; t = howls = 0; if (on) falls(); },
    // As if it had been so for long, without a sound: for a film of what was
    jump(yes) { if (yes === on) return; on = yes; howls = 0; t = on ? ALARM.dies + ALARM.waits : Infinity; mood.power = on ? 0 : 1; mood.red = 0; },
    reset() { on = false; t = Infinity; howls = 0; mood.power = 1; mood.red = 0; },
    // heard = false: the lights go on without the siren
    update(dt, heard = true) {
      if (!on && mood.power === 1 && !mood.red) return;
      t += dt;
      if (!on) {
        mood.power = t >= ALARM.back ? 1 : max(min(1, t / ALARM.back) * stutter(t), 0.05); mood.red = max(0, mood.red - 2 * dt);
        return;
      }
      mood.power = t < ALARM.dies ? stutter(t) * (1 - 0.5 * t / ALARM.dies) : 0;
      const since = t - ALARM.dies - ALARM.waits;
      mood.red = since < 0 ? 0 : (0.5 - 0.5 * cos(2 * PI * since / ALARM.every)) ** 1.5;
      if (since >= howls * ALARM.every) { if (heard) siren(howls < ALARM.loud ? 1 : ALARM.quiet); howls = floor(since / ALARM.every) + 1; }
    }
  };
  return alarm;
}
