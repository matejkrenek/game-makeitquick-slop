// The numbers of the gates of a map with zombies, without three.js, so that plans can be tried in Node. What is seen of them is in things.js
const { max, min, sin, cos } = Math;

// A gate of kind 'door' is a hole in the outer wall with a room behind it that is wider than the hole. They begin beside the hole, so nobody sees them appear.
// { at: [x, z] the middle of the hole on the line of the wall, turn: where the room lies: 0 = north of it (-z), PI / 2 = west, PI = south, -PI / 2 = east, side: 1 or -1 = on which side of the hole they begin }
export const ROOM = { wide: 4.8, deep: 2.8, high: 2.7 };
// The stairs in such a room take the side where nobody begins: x from the middle of the hole and m from the wall where they start, both to the end of the room. In the frame of the gate, front = z of the inner face of the wall. For people all of it but the lowest step is shut up to the ceiling, so that the big ones get by
export const STEPS = { from: 0.05, front: 1 };
export const stepsOf = (side, front) => { const a = side * (STEPS.from + 0.35), b = side * ROOM.wide / 2; return [min(a, b), front - ROOM.deep, max(a, b), front - STEPS.front - 0.12]; };
export const turned2 = ([x, z], t) => [x * cos(t) + z * sin(t), -x * sin(t) + z * cos(t)];
const tidy = v => Math.round(v * 1000) / 1000 + 0;
export function doorGate({ at, turn, side = 1 }) {
  const [x, z] = turned2([-side * 1.6, -ROOM.deep / 2 - 0.25], turn), [u, v] = turned2([side, 0], turn);
  return { kind: 'door', at: [tidy(at[0] + x), tidy(at[1] + z)], way: [tidy(u), tidy(v)], wide: 0.45 };
}
// A gate of kind 'window': they stand outside and climb in over the sill. at and turn as above, the wall and the hole are of the map, for the player it stays shut
export const SILL = 0.95;
export function windowGate({ at, turn }) {
  const [x, z] = turned2([0, -0.55], turn), [u, v] = turned2([0, 1], turn);
  return { kind: 'window', at: [tidy(at[0] + x), tidy(at[1] + z)], way: [tidy(u), tidy(v)], wide: 0.35, into: 1.3 };
}
// The rectangle on the ground that such a room takes: [x0, z0, x1, z1, top], for sheltered() and for the area
export function roomOf({ at, turn }) {
  const a = turned2([-ROOM.wide / 2, 0], turn), b = turned2([ROOM.wide / 2, -ROOM.deep - 0.3], turn);
  return [at[0] + min(a[0], b[0]), at[1] + min(a[1], b[1]), at[0] + max(a[0], b[0]), at[1] + max(a[1], b[1]), ROOM.high];
}
