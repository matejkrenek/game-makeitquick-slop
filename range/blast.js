// A grenade that goes off: who is caught by it, what it breaks, how it is heard and felt, and the black mark it leaves. What it takes from whom says the place: arena/view.js and duel/view.js, the numbers are in BLASTS of arena/waves.js.
//   if (kind.blast) the shooter calls   shooter.onBlast({ at, normal, id })   where its grenade met something, after it was drawn. Doubles of other players do not (`shooter.dud`), their game sends the place and shooter.blow({ at, normal }) shows it
//   caught({ x, y, z }, [points of a body], boxes, reach)   how much of it somebody gets, 0 to 1. Only numbers, runs in Node
import { InstancedMesh, MeshBasicMaterial, DataTexture, LinearFilter, Matrix4, PlaneGeometry, Quaternion, RGBAFormat, Vector3 } from 'three';
import { clear } from '../duel/brain.js';
import { BLASTS } from '../arena/waves.js';

const { cos, exp, hypot, max, min, random, sin, PI } = Math, list = p => [p.x, p.y, p.z];

// All of it within `near` m of the nearest point, a sixth at the edge, nothing behind it. What is hidden behind a box counts for so many points less
export function caught(at, points, solids, { near, reach }) {
  let far = Infinity, seen = 0;
  for (const p of points) { far = min(far, hypot(p.x - at.x, p.y - at.y, p.z - at.z)); if (clear(list(at), list(p), solids)) seen++; }
  return far >= reach ? 0 : (1 - 5 / 6 * max(0, far - near) / (reach - near)) * seen / points.length;
}
// Where it counts from: a little off the wall, so that the wall it hit hides nobody. The box of a round or a leaning thing reaches further than what is seen of it, so out of that one too
export function heart({ at, normal }, solids = []) {
  const from = at.clone().addScaledVector(normal, 0.15), out = from.clone();
  for (let i = 0; i < 12; i++) { if (clear(list(out), [out.x, out.y + 0.01, out.z], solids)) return out; out.addScaledVector(normal, 0.08); }
  return from;
}
// Where a body is hit: feet, hips and head of a person, or of a figure of the engine
export const bodyOf = ({ position: { x, y, z }, height = 1.6 }) => [0.12, height * 0.55, height].map(h => ({ x, y: y + h, z }));
// From the explosion to somebody, a bit upwards. Somebody right in it goes up
export const away = (at, { x, y, z }) => { const d = hypot(x - at.x, z - at.z) || 1; return new Vector3((x - at.x) / d, 0.45, (z - at.z) / d).normalize(); };

// Glass around it and a pit in the wall. place = the map with its `panes` and `crumble`, gun = whose grenade it was, so that only one of the games says what broke
export function breaks({ panes, crumble }, { at, normal, id }, gun) {
  panes?.blast(at, BLASTS[id].glass, gun);
  if (!crumble) return;
  const side = new Vector3(normal.y, normal.z, normal.x).cross(normal).normalize(), up = side.clone().cross(normal);
  for (let i = 0; i < 4; i++) { const a = i * 2.1 + random(), r = i ? 0.1 : 0; crumble.hit({ point: at.clone().addScaledVector(side, cos(a) * r).addScaledVector(up, sin(a) * r), normal, speed: 260, surface: 'concrete' }, gun); }
}
// Heard and felt by the player, wherever it went off
const v = new Vector3();
export function boom(stage, sfx, at) {
  const { camera } = stage.person, distance = v.copy(at).applyMatrix4(camera.matrixWorldInverse).length();
  sfx.play('grenade-blast', { force: 1, distance, pan: distance ? 0.8 * v.x / distance : 0 });
  const near = max(0, 1 - distance / 14);
  if (near) stage.senses?.feel({ shake: [1.5, 1.2, 1.5], punch: 2, daze: 0.8, strain: 0.5, ring: 0.6 }, near);
}

// ---- Black marks, all of a scene are drawn at once
const MOST = 40, WIDE = 0.95, marks = new WeakMap();
function soot() {
  const n = 128, data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1, r = hypot(x, y), a = Math.atan2(y, x), rays = 0.72 + 0.16 * sin(a * 7 + 1) * sin(a * 3) + 0.1 * sin(a * 17 + 2) + 0.06 * sin(a * 31), k = r / rays;
    data[(j * n + i) * 4 + 3] = 255 * min(0.86, 1.05 * exp(-2.6 * k * k)) * min(1, max(0, (1 - r) * 5));
  }
  const map = new DataTexture(data, n, n, RGBAFormat);
  map.minFilter = map.magFilter = LinearFilter; map.needsUpdate = true;
  return map;
}
// now, rewind() and resume() as those of the glass, for a replay: 3d/panes.js of the engine
export function scorches(scene) {
  if (marks.has(scene)) return marks.get(scene);
  const mesh = new InstancedMesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({ color: '#0b0908', map: soot(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), MOST), all = [];
  mesh.count = 0; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.name = 'scorches';
  scene.add(mesh);
  const m = new Matrix4(), q = new Quaternion(), roll = new Quaternion(), size = new Vector3(), Z = new Vector3(0, 0, 1);
  const draw = until => {
    const seen = all.filter(o => o.born <= until);
    mesh.count = seen.length;
    seen.forEach((o, i) => mesh.setMatrixAt(i, m.compose(o.at, o.turn, size.setScalar(o.wide))));
    mesh.instanceMatrix.needsUpdate = true;
  };
  const one = {
    now: 0, mesh, get count() { return all.length; },
    // Only as large as the thing is flat there: solids = boxes [{ min, max }], the ground is at 0
    add({ at, normal }, solids) {
      const side = new Vector3(normal.y, normal.z, normal.x).cross(normal).normalize(), up = side.clone().cross(normal), p = new Vector3();
      const lies = r => { for (let i = 0; i < 8; i++) { p.copy(at).addScaledVector(normal, -0.03).addScaledVector(side, cos(i * PI / 4) * r).addScaledVector(up, sin(i * PI / 4) * r); if (p.y > 0 && !solids.some(({ min: a, max: b }) => p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y && p.z >= a.z && p.z <= b.z)) return false; } return true; };
      const wide = [1, 0.75, 0.5, 0.3].map(k => k * WIDE).find(r => lies(r * 0.8));
      if (!wide) return;
      if (all.length === MOST) all.shift();
      all.push({ at: at.clone().addScaledVector(normal, 0.004 + 0.0004 * (all.length % 8)), turn: q.setFromUnitVectors(Z, normal).clone().multiply(roll.setFromAxisAngle(Z, random() * 6.3)), wide, born: one.now });
      draw(Infinity);
    },
    rewind(t) { draw(t); }, resume() { draw(Infinity); },
    clear() { all.length = 0; draw(Infinity); }
  };
  marks.set(scene, one);
  return one;
}
