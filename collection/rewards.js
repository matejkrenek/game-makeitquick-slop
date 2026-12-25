// How much brass a game brings. Only numbers, runs in Node. A player who is learning gets about one crate from the first game, see PRICE in tiers.js. The range pays nothing: nobody there shoots back
const { round } = Math;
export const LEVELS = { easy: 0.7, normal: 1, hard: 1.5 };   // of the opponent in a duel, a friend is `normal`

// The arena: every wave that is cleared, later ones more. At the end something for playing until it, and for a new best score
export const forWave = n => 5 + 5 * n;
export const forArena = ({ waves, record }) => waves ? 20 + (record ? 50 : 0) : 0;   // waves = how many were cleared
// The duel: every round won by its points, so combos pay too, the end of it, and the victory. A short match, to = points that win it, pays less for its end
export const forRound = (level, points = 100) => round(0.075 * points * LEVELS[level]);
export const forDuel = ({ won, level, to = 1000 }) => round((25 + (won ? 60 : 0)) * LEVELS[level] * to / 1000);
