// How tense it is, as a number from 0 (nothing happens) to 1 (the worst), for the music. Only arithmetic, runs in Node
const { max, min } = Math, unit = x => max(0, min(1, x));
const FAR = 15, NEAR = 3;   // m: from where somebody is felt, from where it can not be worse

// foes = [{ far: metres, weight: 1 = an ordinary one }], on = they are coming or the round goes on, health 0 to 1, heat 0 to 1 = shots a moment ago
export function tensionOf({ foes = [], on = false, health = 1, heat = 0 }) {
  if (!on && !foes.length) return 0.25 * unit(heat);
  const calm = foes.reduce((left, { far, weight = 1 }) => left * (1 - min(0.9, 0.42 * weight) * unit((FAR - far) / (FAR - NEAR))), 1);
  return unit(0.2 + 0.65 * (1 - calm) + 0.15 * unit(heat) + 0.3 * unit((0.6 - health) / 0.6));
}
// Shots warm it up and it cools down by itself: heat.add() at a shot, heat.update(dt)
export function createHeat(cools = 6) {
  let now = 0;
  return { get now() { return now; }, add(k = 0.2) { now = min(1, now + k); }, update(dt) { now = max(0, now - dt / cools); }, reset() { now = 0; } };
}
// Songs take turns by chance, none is heard again before the others
export function createTurns(ids, random = Math.random) {
  let left = [], last = null;
  const draw = () => { if (!left.length) left = ids.filter(id => id !== last || ids.length === 1); return left.splice(Math.floor(random() * left.length), 1)[0]; };
  let next = draw();
  return { get next() { return next; }, take() { last = next; next = draw(); return last; } };
}
