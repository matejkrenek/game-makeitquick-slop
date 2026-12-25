// How much brass a game brings. Only numbers, runs in Node. A crate is a victory and a defeat in a duel of 1000 points on `normal`, see PRICE in tiers.js. The range pays nothing: nobody there shoots back
const { round } = Math;
export const LEVELS = { easy: 0.7, normal: 1, hard: 1.5 };   // of the opponent in a duel, a friend is `normal`

// The arena: every wave that is cleared, later ones more. At the end something for playing until it, and for a new best score
export const forWave = n => 5 + 5 * n;
export const forArena = ({ waves, record }) => waves ? 20 + (record ? 50 : 0) : 0;   // waves = how many were cleared
// The duel: only its end pays, the rounds nothing. to = points that win it, a short match pays less. three = with two opponents, where a victory is more rare
export const forDuel = ({ won, level, to = 1000, three = false }) => round((won ? three ? 110 : 75 : 25) * LEVELS[level] * to / 1000);
