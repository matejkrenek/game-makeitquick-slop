// What is worth Focus: a hit pays by how much it harms and by how it was done. Only data and arithmetic, runs in Node.
//   const style = createStyle(); style.did('frontflip'); style.update(dt, person); const { worth, names } = style.hit({ harm, head, far });
// A new move = a line in STYLES and one shooter.focus?.did('<its id>') when it begins

// hit = share of the bar for taking all 100 of health that way, on top of PLAIN. after = s after its end when a hit still counts.
// does = for the move alone, without a hit, at most once in REST s for each: a flip through fire is brave, but one alone in a corner must not fill the bar
export const STYLES = {
  near: { name: 'Close', hit: 0.3 },
  head: { name: 'Head', hit: 0.15 },
  slide: { name: 'Slide', hit: 0.5, after: 0.3 },
  air: { name: 'In the air', hit: 0.55, after: 0.2 },
  dodge: { name: 'Dodge', hit: 0.5, after: 0.4 },
  dive: { name: 'Dive', hit: 0.55, after: 1.1, does: 0.03 },
  kick: { name: 'After a kick', hit: 0.5, after: 1.2 },
  'roll-forward': { name: 'Roll', hit: 0.6, after: 1.1, does: 0.05 },
  'roll-back': { name: 'Roll back', hit: 0.6, after: 1.1, does: 0.05 },
  frontflip: { name: 'Frontflip', hit: 0.8, after: 1.3, does: 0.08 },
  sideflip: { name: 'Sideflip', hit: 0.8, after: 1.3, does: 0.08 },
  backflip: { name: 'Backflip', hit: 0.8, after: 1.3, does: 0.08 }
};
export const PLAIN = 0.2, NEAR = 3.5, REST = 4;   // share for a hit without any style, m
const HEALTH = 100;

export function createStyle() {
  const left = {}, rests = {};   // s for which each move still counts, s before it pays alone again
  return {
    // A move begins. Returns what it is worth alone, 0 = nothing. An unknown one does nothing
    did(id) {
      const s = STYLES[id];
      if (!s?.after) return 0;
      left[id] = s.after;
      if (!s.does || rests[id] > 0) return 0;
      rests[id] = REST;
      return s.does;
    },
    // dt = time of the player. Moves the player is in are seen here, nobody has to say them
    update(dt, { sliding, airborne, dodging }) {
      for (const id in left) left[id] -= dt;
      for (const id in rests) rests[id] -= dt;
      if (sliding) left.slide = STYLES.slide.after;
      if (airborne) left.air = STYLES.air.after;
      if (dodging) left.dodge = STYLES.dodge.after;
    },
    // harm out of 100, far = m to who was hit. Of moves that go on at once only the best one counts
    hit({ harm, head = false, far = Infinity }) {
      const move = Object.keys(left).filter(id => left[id] > 0).sort((a, b) => STYLES[b].hit - STYLES[a].hit)[0], all = [move, far < NEAR && 'near', head && 'head'].filter(Boolean);
      return { worth: Math.min(HEALTH, Math.max(0, harm)) / HEALTH * all.reduce((sum, id) => sum + STYLES[id].hit, PLAIN), names: all.map(id => STYLES[id].name) };
    },
    clear() { for (const of of [left, rests]) for (const id in of) delete of[id]; }
  };
}
