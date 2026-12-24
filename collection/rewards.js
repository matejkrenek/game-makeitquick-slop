// How much brass a game brings. Only numbers, runs in Node. A player who is learning gets about one crate from the first game, see PRICE in tiers.js. The range pays nothing: nobody there shoots back
const { round } = Math;
export const LEVELS = { easy: 0.7, normal: 1, hard: 1.5 };   // of the opponent in a duel, a friend is `normal`

// The arena: every wave that is cleared, later ones more. At the end something for playing until it, and for a new best score
export const forWave = n => 5 + 5 * n;
export const forArena = ({ waves, record }) => waves ? 20 + (record ? 50 : 0) : 0;   // waves = how many were cleared
// The duel: every round won, the end of it, and the victory
export const forRound = level => round(15 * LEVELS[level]);
export const forDuel = ({ won, level }) => round((25 + (won ? 60 : 0)) * LEVELS[level]);
