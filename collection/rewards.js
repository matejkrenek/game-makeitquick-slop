// How much brass a game brings. Only numbers, runs in Node. A crate is a victory and a defeat in a duel of 1000 points on `normal`, see CRATE in tiers.js. The range pays nothing: nobody there shoots back
const { round } = Math;
// won, lost: a duel to 1000 points on `normal`, trio, four, five = a victory in a match of so many players. wave = every wave of zombies, later = more for each one before it, boss = every boss of the zombies, further = more for each one before it, end = the end of that, record = a new best score there
export const PAYS = { won: 75, lost: 25, trio: 110, four: 140, five: 170, wave: 20, later: 5, boss: 60, further: 30, end: 20, record: 50 };
// An achievement, by its rank in achievements/list.js. Each is paid once, when the player takes it
export const PRIZES = { bronze: 25, silver: 50, gold: 100, platinum: 250 };
export const LEVELS = { easy: 0.7, normal: 1, hard: 1.5 };   // of the opponent in a duel, a friend is `normal`

// Zombies: every wave that is cleared, later ones more. At the end something for playing until it, and for a new best score
export const forWave = n => PAYS.wave + PAYS.later * (n - 1);
export const forBoss = n => PAYS.boss + PAYS.further * (n - 1);
export const forArena = ({ waves, record }) => waves ? PAYS.end + (record ? PAYS.record : 0) : 0;   // waves = how many were cleared
// The duel: only its end pays, the rounds nothing. to = points that win it, a short match pays less. people = how many play against each other, with more of them a victory is more rare
export const forDuel = ({ won, level, to = 1000, people = 2 }) => round((won ? { 3: PAYS.trio, 4: PAYS.four, 5: PAYS.five }[people] ?? PAYS.won : PAYS.lost) * LEVELS[level] * to / 1000);
