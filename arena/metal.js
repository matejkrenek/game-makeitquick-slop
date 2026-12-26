// What a shock jumps into, see defib.js: boxes { min, max } with x, y, z in metres. No three.js here, runs in Node too
const { max, min, hypot } = Math;
// How far (x, z) is from a box seen from above
export const beside = ({ min: a, max: b }, x, z) => hypot(max(a.x - x, 0, x - b.x), max(a.z - z, 0, z - b.z));
// The part of all boxes that is within `reach` of a place, a long rail is live only near it. Those far over or under who stands there are not
export function within(boxes, { x, y, z }, reach) {
  const found = [];
  for (const o of boxes) if (beside(o, x, z) < reach && o.min.y < y + 1.4 && o.max.y > y + 0.2) found.push({ min: { x: max(o.min.x, x - reach), y: o.min.y, z: max(o.min.z, z - reach) }, max: { x: min(o.max.x, x + reach), y: o.max.y, z: min(o.max.z, z + reach) } });
  return found;
}
// Whether somebody at p is within `near` m of one of them, also when they stand on it
export const touches = (boxes, p, near) => boxes.some(o => beside(o, p.x, p.z) < near && p.y < o.max.y + 0.3);
// For a map that does not say what is of metal: all that stops people there and sounds like it
export const metalOf = walls => walls.filter(b => b.surface === 'metal' && b.max.y < 2.4 && b.min.y < 1);
