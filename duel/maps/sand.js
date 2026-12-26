// The sand map of the duel: a desert town with its market, 42 x 32 m, in the low sun, for one against one as well as for five. Where everything stands is numbers in sand/plan.js, this file only puts it together.
// Four houses to walk through, two courtyards of broken walls, a well under a sail in the middle, stalls, carts and sandbags. Behind the walls there are only things to look at.
// How things look is in sand/: buildings.js, stalls.js, cart.js, well.js, props.js, all of them are drawn with the kit of the large maps
import * as THREE from 'three';
import { box, createAfar, createMotes, pace } from 'engine';
import { createKit, dice as numbers, sunlight, upright } from './large/kit.js';
import { house, houseFront, ruin, ruinZ } from './sand/buildings.js';
import { cart } from './sand/cart.js';
import { THICK, wall } from './sand/clay.js';
import { createMaterials } from './sand/materials.js';
import { pen } from './sand/pen.js';
import { AWNINGS, BAGS, CARTS, CRATES, FRONTS, HOMES, JARS, PALMS, PENNANTS, POLES, ROPES, RUGS, RUINS, SAIL, STALLS, SUN, X, Z } from './sand/plan.js';
import { crate, hungRug, jar, palm, pennants, rug, sandbags } from './sand/props.js';
import { awning, sail, stall, tentPole } from './sand/stalls.js';
import { well } from './sand/well.js';

const HAZE = [0.86, 0.72, 0.54];
const { PI, sin, cos, abs, hypot } = Math, step = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

function sky() {
  const o = new THREE.Mesh(new THREE.SphereGeometry(185, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { sun: { value: new THREE.Vector3(...SUN) }, haze: { value: new THREE.Vector3(...HAZE) } },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vWay; uniform vec3 sun, haze;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0)), f.x), f.y); }
void main() {
  vec3 d = normalize(vWay);
  float up = max(d.y, 0.0), near = max(dot(d, sun), 0.0);
  vec3 c = mix(haze, vec3(0.17, 0.38, 0.82), pow(smoothstep(0.0, 0.75, up), 0.62));
  c += vec3(1.0, 0.72, 0.42) * (0.35 * pow(near, 8.0) + 0.9 * pow(near, 90.0));
  vec2 p = d.xz / (up + 0.12) * vec2(0.9, 2.3);
  float veil = cloud(p) * 0.5 + cloud(p * 2.1 + 7.0) * 0.27 + cloud(p * 4.3 + 3.0) * 0.15 + cloud(p * 9.0) * 0.08;
  c = mix(c, vec3(1.05, 0.98, 0.9), smoothstep(0.52, 0.85, veil) * smoothstep(0.03, 0.3, up) * 0.55);
  c += vec3(30.0, 25.0, 18.0) * smoothstep(0.99972, 0.99985, dot(d, sun));
  gl_FragColor = vec4(c, 1.0);
}` }));
  o.frustumCulled = false; o.renderOrder = -10;
  return o;
}

// ---- The town ----
// All that is inside, in small steps. Needs no picture, tools/tests/sand.test.js builds it too
export async function layout(kit, rest = () => {}) {
  const dice = numbers(2603), q = pen(kit);
  q.put(new THREE.PlaneGeometry(2 * X + 0.6, 2 * Z + 0.6).rotateX(-PI / 2), 'sand', undefined, 0, { hit: null });
  kit.ground(2 * X + 2, 2 * Z + 2, 'sand');
  for (const side of [0, 1]) {
    const half = fn => kit.within([0, 0, 0], side * PI, fn), all = async (list, draw) => { for (const o of list) { half(() => { const [x, z, turn, ...more] = o; kit.within([x, 0, z], turn, () => draw(...more)); }); await rest(); } };
    for (const { mats, inner = [], ...o } of HOMES) {
      half(() => house(kit, dice, { ...o, mat: mats[side], lamp: !inner.length }));
      half(() => { for (const { x, holes } of inner) kit.within([x - THICK / 2, 0, 0], -PI / 2, () => wall(kit, { x0: o.z[0] + THICK - 0.05, x1: o.z[1] - THICK + 0.05, high: o.high + 0.05, holes, tint: 'white' })); });
      await rest();
    }
    for (const o of RUINS) { half(() => 'x' in o ? ruinZ(kit, dice, o) : ruin(kit, dice, o)); await rest(); }
    await all(STALLS, (kind, cloth) => stall(kit, dice, { kind: kind[side], cloth: cloth[side] }));
    await all(CARTS, kind => cart(kit, dice, { kind: kind[side] }));
    await all(CRATES.map(([x, z, turn, size, y = 0]) => [x, z, turn, size, y]), (size, y) => kit.within([0, y, 0], 0, () => crate(kit, dice, { size })));
    await all(BAGS, (count, rows) => sandbags(kit, dice, { count, rows }));
    await all(JARS.map(([x, z, ...o]) => [x, z, 0, ...o]), (kind, size) => jar(kit, dice, { kind, size }));
    await all(PALMS.map(([x, z, high]) => [x, z, 0, high]), high => palm(kit, dice, { high: high[side], solid: true }));
    await all(RUGS, kind => rug(kit, dice, { kind: kind[side] }));
    await all(AWNINGS, cloth => awning(kit, dice, { cloth: cloth[side] }));
    await all(POLES.map(([x, z]) => [x, z, 0]), () => tentPole(kit, dice));
    half(() => { for (const [from, to] of PENNANTS) pennants(kit, dice, { from, to }); });
    await rest();
  }
  kit.within([0, 0, 0], 0, () => well(kit, dice));
  sail(kit, dice, { corners: SAIL, ropes: ROPES });
  await rest();

  let hung = 1;
  for (const { turn, at, list } of FRONTS) for (const [x0, x1, high, mat, { cloth, rug, ...o }] of list) {
    kit.within([0, 0, 0], turn, () => {
      houseFront(kit, dice, mat, x0, x1, -at, high, o);
      if (cloth) kit.within([o.door, 0, -at], 0, () => awning(kit, dice, { w: cloth.w ?? 2, deep: 1.25, high: 2.95, low: 2.45, cloth: cloth.of }));
      if (rug !== undefined) kit.within([rug, 0, -at], 0, () => hungRug(kit, dice, { kind: hung++ % 3 }));
    });
    await rest();
  }
  drifts(kit);
  await rest();
}
// Sand blown against the houses around
function drifts(kit) {
  for (const [turn, long, at] of [[0, X, Z], [PI, X, Z], [PI / 2, Z, X], [-PI / 2, Z, X]]) kit.within([0, 0, 0], turn, () => {
    const n = 60, pos = [], index = [], shift = turn * 3 + 5;
    for (let i = 0; i <= n; i++) { const x = -long + 2 * long * i / n, k = 0.55 + 0.45 * sin(x * 0.9 + shift) * sin(x * 0.37 + shift * 2); for (let j = 0; j <= 4; j++) { const v = j / 4; pos.push(x, 0.17 * k * (1 - v) ** 2 + (v === 1 ? -0.004 : 0.002), -at + (0.25 + 0.5 * k) * v); if (i < n && j < 4) { const a = i * 5 + j; index.push(a, a + 1, a + 5, a + 5, a + 1, a + 6); } } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    kit.put('sand', g);
  });
}
// The town and the desert behind them
async function behind(kit, rest) {
  const q = pen(kit, true), dice = numbers(77);
  const dune = (x, z) => { const r = hypot(x, z), k = step(34, 78, r); return -0.05 + k * (5.5 * (0.5 + 0.5 * sin(x * 0.075 + 1.6 * sin(z * 0.043))) ** 1.7 + 3 * (0.5 + 0.5 * sin(z * 0.061 + x * 0.03))); };
  const ground = new THREE.PlaneGeometry(340, 340, 90, 90).rotateX(-PI / 2), gp = ground.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, hypot(gp.getX(i), gp.getZ(i)) < 30 ? -0.3 : dune(gp.getX(i), gp.getZ(i)));
  ground.computeVertexNormals();
  q.put(ground, 'sand');
  const mats = ['clay', 'ochre', 'white', 'rose'];
  for (let i = 0; i < 38; i++) {
    const a = i / 38 * 2 * PI + dice() * 0.12, r = 26.5 + dice() * 14, x = cos(a) * r * 1.16, z = sin(a) * r, w = 3.5 + dice() * 4, d = 3.5 + dice() * 4, h = 3.5 + dice() * 4.5, mat = dice.pick(mats), turn = dice.pick([0, 0.1, -0.12, 0.25]);
    q.put(box(w, h + 1, d, 0.06), mat, [x, h / 2 - 0.5, z], turn);
    if (dice() < 0.4) q.put(box(w * 0.5, 2.2, d * 0.55, 0.06), mat, [x + w * 0.15, h + 1.1, z], turn);
    if (dice() < 0.22) q.put(new THREE.SphereGeometry(w * 0.32, 24, 12, 0, 2 * PI, 0, PI / 2), 'white', [x, h, z]);
    for (let j = 0; j < 4; j++) q.put(box(0.6, 0.9, 0.6, 0), 'dark', [x - Math.sign(x) * (abs(z) > abs(x) ? 0 : w / 2 - 0.27) + (abs(z) > abs(x) ? (j - 1.5) * 1.1 : 0), h - 1.1, z - Math.sign(z) * (abs(z) > abs(x) ? d / 2 - 0.27 : 0) + (abs(z) > abs(x) ? 0 : (j - 1.5) * 1.1)], turn);
  }
  await rest();
  // A tower with a dome
  for (const [x, z, k] of [[-24, -36, 1], [41, 24, 0.8]]) {
    q.put(box(3 * k, 15 * k, 3 * k, 0.08), 'white', [x, 7.5 * k, z]);
    q.put(box(3.7 * k, 0.4, 3.7 * k, 0.05), 'stone', [x, 15 * k, z]); q.put(box(2 * k, 3.4 * k, 2 * k, 0.05), 'ochre', [x, 16.8 * k, z]);
    for (const s of [0, PI / 2]) q.put(box(0.7 * k, 1.9 * k, 2.04 * k, 0), 'dark', [x, 17 * k, z], s);
    q.put(upright([[0, 1.15], [0.5, 1.25], [1.1, 1.05], [1.7, 0.55], [2.1, 0.12], [2.9, 0.03], [2.9, 0]].map(p => p.map(v => v * k)), 24), 'door', [x, 18.5 * k, z], 0, { uv: 'metres' });
  }
  for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * PI + dice() * 0.3; const r = 27.5 + dice() * 5, high = 6 + dice() * 3.5; kit.within([cos(a) * r, 0, sin(a) * (r - 4)], 0, () => palm(kit, dice, { high, solid: false, far: true })); }
  // Table mountains at the horizon
  for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI + dice() * 0.3, r = 128 + dice() * 22, h = 9 + dice() * 15, w = 14 + dice() * 20; q.put(upright([[-2, w * 1.35], [h * 0.45, w * 1.02], [h * 0.5, w * 0.86], [h * 0.96, w * 0.8], [h, w * 0.76], [h, 0]], 9, 0.3), 'rose', [cos(a) * r, 0, sin(a) * r], dice() * 3); }
}

export default {
  room: 'yard', ground: 'sand',
  floors: [-1, 1].flatMap(s => RUGS.map(([x, z, turn]) => ({ ground: 'carpet', at: [s * x, s * z], r: abs(sin(turn)) > 0.7 ? [1.3, 0.9] : [0.9, 1.3] }))),
  area: { min: [0.4 - X, 0.4 - Z], max: [X - 0.4, Z - 0.4] }, start: [0, -4], air: 34, apart: 18,
  light: [2.6, 2, -1.6],
  look: { aoReach: [0.55, 0.02], air: { beams: 1, thick: 0.0012, low: 0.12, reach: 40, tint: '#ffe8c8' } },
  show: { at: [4.6, 1.6], yaw: 1.6, eye: [7, 1.35, 3.6], look: [3.78, 1, 2.22], fov: 38 },
  surfaces: createMaterials,
  async build(stage, base, m) {   // stops for a breath now and then, the menu runs meanwhile
    const rest = pace(), { scene, person } = stage, afar = createAfar(), kit = createKit(stage, m, base, { cell: 22, quiet: ['dark'], afar });
    await layout(kit, rest);
    await behind(kit, rest);
    await kit.finish();
    scene.userData.afar = afar;
    scene.add(sky());
    scene.fog = new THREE.Fog(new THREE.Color(...HAZE), 40, 330);
    const sun = sunlight(scene, '#ffe6c4', 6.6, SUN, [X, Z], { high: 6 });
    scene.add(new THREE.HemisphereLight('#9fc4ff', '#c9b397', 0.35));
    scene.environmentIntensity = 0.72;
    for (const s of [-1, 1]) { const side = (u, v, w, d) => person.solid({ min: [u - w, 0, v - d], max: [u + w, 9, v + d], surface: 'concrete' }); side(s * (X + 1.6), 0, 0.3, Z + 2); side(0, s * (Z + 1.6), X + 2, 0.3); }   // nobody jumps over the houses
    const motes = createMotes(scene, { sun, count: 900, box: [16, 4, 16], size: 0.006, color: [1, 0.84, 0.62], dim: 0.05, drift: [0.55, -0.03, 0.2], sway: 0.35, power: 1.4 });   // blown sand
    return { surround: kit.surround, update: motes.update };
  }
};
