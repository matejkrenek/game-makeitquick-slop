// What a bullet in a body sounds like: a blow, wet flesh and a bone that cracks, by the part that was hit. The sounds are `Body` in cues.js.
//   const flesh = createFlesh({ play: sfx.play, ear: point => ({ distance, pan }) }); flesh.follow(figure);   everything else comes from figure.onHit
//   flesh.follow(body, { own: true })     the body of the player: heard from the inside
//   every frame, after the bullets: flesh.update(real dt)
export const PLACE = { head: 'head', chest: 'chest', pelvis: 'belly' };   // everything else is a limb
const ORDER = ['limb', 'belly', 'chest', 'head'];
const APART = 0.06, SAME = 0.5;   // s in which more pellets are one hit, s in which a death that is told later belongs to the hit before it
const LATE = 0.035, SOUND = 343;  // s after the shot, so that its bang does not cover the hit, m/s

export const forceOf = power => Math.min(1, 0.3 + 0.3 * power);

export function createFlesh({ play, ear = () => ({ distance: 2, pan: 0 }) }) {
  const all = [];
  let time = 0;
  return {
    follow(figure, { own = false } = {}) {
      const one = { own, now: null, last: -1 }, before = figure.onHit;
      all.push(one);
      figure.onHit = e => {
        before?.(e);
        const place = PLACE[e.part.split('_')[0]] ?? 'limb', now = one.now ??= { place, power: 0, deadly: false, seen: false, at: null };
        if (ORDER.indexOf(place) > ORDER.indexOf(now.place)) now.place = place;
        now.power += e.power; now.deadly ||= e.deadly; now.seen ||= !!e.at;
        now.at ??= e.at?.clone() ?? figure.one.parts[e.part]?.clone() ?? null;
      };
      return figure;
    },
    update(dt) {
      time += dt;
      for (const one of all) {
        const { now, last, own } = one;
        if (!now) continue;
        one.now = null;
        const since = last < 0 ? Infinity : time - last, told = now.deadly && !now.seen && since < SAME;   // the friend says that the hit before was the last one
        if (since < APART && !now.deadly) continue;
        const { distance, pan } = own || !now.at ? { distance: 0, pan: 0 } : ear(now.at), values = { force: forceOf(now.power), place: now.place, distance }, how = { pan, delay: own ? 0 : LATE + distance / SOUND };
        one.last = time;
        if (!told && since >= APART) play(own ? 'own-hit' : 'body-hit', values, how);
        if (now.deadly && !own) play('body-break', values, how);
      }
    }
  };
}
