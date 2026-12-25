// What the player and the opponent can do, as numbers. Only data, runs in Node. The Database view changes them, see data/tuning.js, so read them when they are needed and never keep a copy.
//   health; speed, runSpeed, aimSpeed, lowSpeed (walking, in a hurry, while aiming, in a crouch, m/s), leap (m/s off the ground), slip, dodge: see createPerson of the engine
//   clumsy = how often a flip and a way over a thing go wrong, see `clumsy` in 3d/person.js of the engine: they come down flat and stay lying. Never twice in a row
const fighter = () => ({
  health: 100, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2, lowSpeed: 1, leap: 2.9,
  slip: { push: 1.2, hold: 0.45, brake: 12 }, dodge: { speed: 7.6, time: 0.34, rest: 0.5 },
  clumsy: { flip: 0.15, vault: 0.08 }
});
export const FIGHTERS = { player: fighter(), bot: fighter() };
