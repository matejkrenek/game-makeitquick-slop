// Filling a magazine by the mouse, without any picture: a round lies on the magazine, down presses it in, to the right slides it under the lips. Runs in Node.
//   const filling = createFilling(); filling.start(magazine, round); filling.move(dx, dy); filling.update(dt); filling.release();
const { min, max } = Math;
export const DEEP = 0.85;                                    // pressed this far, it fits under the lips
const DOWN = 90, STIFF = 1.6, ASIDE = 80, UP = 45, BACK = 0.5;  // pixels to press the first round, how much more the last one, pixels to slide it in and to lift it away, how quickly a full spring lifts the thumb

export function createFilling() {
  let magazine = null, lifted = 0;
  const f = {
    press: 0, tuck: 0,
    get on() { return !!magazine; },
    // false = the magazine is full
    start(m, round) {
      if (!m.offer(round)) return false;
      magazine = m; f.press = f.tuck = lifted = 0;
      return true;
    },
    // What happened: 'in' = the round is in the magazine, 'away' = it was lifted off again, '' = nothing yet
    move(dx, dy, dt = 1 / 60) {
      if (!magazine) return '';
      const load = magazine.load, before = f.press, was = f.tuck;
      if (f.press >= DEEP && dx > 0) {
        f.tuck = min(1, f.tuck + dx / ASIDE);
        magazine.tuck(f.tuck, (f.tuck - was) * 17 / max(dt, 0.001));
        if (f.tuck >= 1) { magazine = null; return 'in'; }
      }
      if (!f.tuck) {
        f.press = max(0, min(1, f.press + dy / (DOWN * (1 + STIFF * load))));
        if (f.press !== before) magazine.press(f.press, Math.abs(f.press - before) * magazine.spec.pitch / max(dt, 0.001));
        lifted = f.press ? 0 : max(0, lifted - dy);
        if (lifted > UP) { f.release(); return 'away'; }
      }
      return '';
    },
    // The spring pushes against the thumb until the round is deep enough
    update(dt) {
      if (!magazine || f.tuck || !f.press || f.press >= DEEP) return;
      f.press = max(0, f.press - dt * BACK * magazine.load);
      magazine.press(f.press);
    },
    // The thumb lets go. Returns { round, slip }: slip = how hard it jumps out, 0 = it only lies there
    release() {
      if (!magazine) return null;
      const slip = f.press > 0.1 ? f.press * magazine.load : 0, round = magazine.let();
      magazine = null; f.press = f.tuck = 0;
      return { round, slip };
    }
  };
  return f;
}
