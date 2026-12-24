// What a bullet in a body sounds like: the short knock `body-hit` of cues.js.
//   const flesh = createFlesh({ play: sfx.play, ear: point => ({ distance, pan }) }); flesh.follow(figure);   everything else comes from figure.onHit
//   every frame, after the bullets: flesh.update(real dt)
const APART = 0.06;               // s in which more pellets are one hit
const LATE = 0.035, SOUND = 343;  // s after the shot, so that its bang does not cover the hit, m/s

export const forceOf = power => Math.min(1, 0.3 + 0.3 * power);

export function createFlesh({ play, ear = () => ({ distance: 2, pan: 0 }) }) {
  const all = [];
  let time = 0;
  return {
    follow(figure) {
      const one = { now: null, last: -1 }, before = figure.onHit;
      all.push(one);
      figure.onHit = e => {
        before?.(e);
        if (e.blunt || !e.at) return;   // a kick has its own sound, a friend says that somebody died of the hit that was heard already
        const now = one.now ??= { place: 'body', power: 0, at: e.at.clone() };
        if (e.part === 'head') now.place = 'head';
        now.power += e.power;
      };
      return figure;
    },
    update(dt) {
      time += dt;
      for (const one of all) {
        const { now, last } = one;
        one.now = null;
        if (!now || last >= 0 && time - last < APART) continue;
        one.last = time;
        const { distance, pan } = ear(now.at);
        play('body-hit', { force: forceOf(now.power), place: now.place, distance }, { pan, delay: LATE + distance / SOUND });
      }
    }
  };
}
