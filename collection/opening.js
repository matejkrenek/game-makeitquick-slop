// The way a crate opens, as times. Runs in Node. Every crate comes as a common one. It is charged, and then it either becomes better and is charged again, or it opens: until it opens nobody knows where it stops
import { TIERS } from './tiers.js';

const DROP = 0.55, SETTLE = 0.4;                       // s until it lies on the floor, s it shines in its new colour before it goes on
const CHARGE = [0.95, 0.85, 0.95, 1.1, 1.35, 1.6];     // s of charging in every tier, the better the longer
const HUSH = [0, 0, 0.1, 0.35, 0.6, 0.9];              // s of dark and silence before a good one opens
const RISE = [0.7, 0.75, 0.85, 1.1, 1.4, 1.7];         // s until the thing hangs over the crate and its name is seen
export const KNOCK = 0.16;                             // s a blow of the player saves

// [{ at, what, tier }] in the order they come: land, charge, upgrade (tier = the new one), hush, open, shown
export function planOf(tier) {
  const plan = [{ at: DROP, what: 'land', tier: 0 }];
  let t = DROP + 0.15;
  for (let n = 0; n <= tier; n++) {
    plan.push({ at: t, what: 'charge', tier: n, long: CHARGE[n] });
    t += CHARGE[n];
    if (n < tier) { plan.push({ at: t, what: 'upgrade', tier: n + 1 }); t += SETTLE; }
  }
  if (HUSH[tier]) { plan.push({ at: t, what: 'hush', tier }); t += HUSH[tier]; }
  plan.push({ at: t, what: 'open', tier, long: RISE[tier] }, { at: t + RISE[tier], what: 'shown', tier });
  return plan;
}
export const longest = planOf(TIERS.length - 1).at(-1).at;
