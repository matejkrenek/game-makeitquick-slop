// Map of the duel: a snowy square on Christmas Eve, 26 x 26 m. A large fir in the middle, market stalls one can walk through, houses around. All in code, no files are loaded.
// What stands on one side stands turned on the opposite one too, so no place to start from is better
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pace } from 'engine';
import { createKit, dice } from './christmas/kit.js';
import { createMaterials } from './christmas/materials.js';
import * as made from './christmas/props.js';

const HALF = 13;
const { PI, sin, cos, hypot, abs, max, min } = Math, TREE = 7.6, PLINTH = 0.62, MOON = [-15, 21, 11];
const STALLS = [6.8, -4.4];   // the first one, the others are turned by a quarter
const WARM = '#ffb56b';

export default {
  area: { min: [-HALF, -HALF], max: [HALF, HALF] }, start: [4, 0], air: -6,
  light: [2.6, 2.2, 4.6],   // not in the middle, there is the tree
  show: { at: [2.2, 5.2], yaw: 0.42, eye: [1.18, 1.35, 8.3], look: [1.25, 1.0, 5.2], fov: 38 },
  room: 'square', ground: 'snow',
  look: { exposure: 1.02, bloom: 0.1, aoReach: [0.55, 0.02], air: { beams: 0.14, lamps: 0.35, thick: 0.0045, low: 0.06, reach: 34 } },
  surfaces: createMaterials, build
};

// It has a kit of its own, because everything here is merged into a few meshes, see christmas/kit.js
// Stops for a breath now and then, the menu runs meanwhile
async function build(stage, { crumble }, surfaces) {
  const rest = pace(), { scene } = stage, bulb = glowing(), m = { ...surfaces, lit: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(7, 5.6, 4) }) }, kit = createKit(stage, m, crumble), time = { value: 0 };

  // ---- Ground: cobbles, and snow that is thin where people walk
  kit.put('cobble', flat(30, 1), [0, 0, 0]);
  kit.put('ground', snowfield(), [0, 0, 0]);
  kit.solid(30, 0.4, 30, [0, -0.4, 0], 'snow', { walk: false });

  await rest();
  // ---- The tree
  kit.put('stone', ring(2.15, PLINTH - 0.1), [0, 0, 0]); kit.put('stone', ring(2.25, 0.1), [0, PLINTH - 0.1, 0], { tint: '#d9d9de' });
  kit.put('snow', mound(2.2, 0.16), [0, PLINTH, 0]); kit.put('snow', skirt(2.2, 0.55, 0.17), [0, 0, 0]);
  for (const [w, d] of [[4.3, 1.8], [1.8, 4.3], [3.2, 3.2]]) kit.solid(w, PLINTH + 0.05, d, [0, 0, 0], 'concrete', { shot: false });
  kit.shape(new THREE.CylinderGeometry(2.2, 2.2, PLINTH, 32), kit.place([0, PLINTH / 2, 0]), 'concrete');
  kit.shape(new THREE.CylinderGeometry(2.15, 2.2, 0.08, 32), kit.place([0, PLINTH + 0.05, 0]), 'snow');
  const reach = made.fir(kit, { high: TREE, low: 1.05, wide: 2.15, seed: 3, step: 0.2 });
  kit.solid(2.0, 2.2, 2.0, [0, PLINTH, 0], 'snow', { shot: false });
  kit.shape(new THREE.ConeGeometry(1.75, TREE - 1.1, 20), kit.place([0, (TREE + 1.1) / 2, 0]), 'snow');
  made.star(kit, [0, TREE + 0.22, 0], 0.36, 0.5);
  await rest();
  const rnd = dice(11), papers = [['red', 'gold'], ['green', 'red'], ['cream', 'red'], ['blue', 'silver'], ['gold', 'wine'], ['wine', 'cream']];
  for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI + rnd.of(-0.1, 0.1), r = rnd.of(1.35, 1.75), s = rnd.of(0.24, 0.46); made.present(kit, s, s * rnd.of(0.5, 1), s * rnd.of(0.7, 1.1), [cos(a) * r, PLINTH + 0.09, sin(a) * r], rnd.of(0, 3), ...rnd.pick(papers)); }
  await rest();
  // Balls and lights in a spiral, on the tips of branches
  const lights = [], ball = new THREE.SphereGeometry(1, 10, 7), GLASS = ['#b3141b', '#cf9c36', '#b3141b', '#d8dce4', '#cf9c36'];
  for (let i = 0; i < 150; i++) { const y = 1.15 + (TREE - 1.9) * (1 - Math.sqrt(1 - (i + 0.5) / 150 * 0.97)), a = i * 2.39996, r = reach(y) * 0.95, s = rnd.of(0.05, 0.085); kit.put('gloss', ball, [cos(a) * r, y - 0.12 - r * 0.1, sin(a) * r], { scale: s, tint: GLASS[i % 5] }); }
  for (let t = 0; t < 1; t += 0.0021) { const k = 1 - Math.sqrt(1 - t * 0.985), y = 1.0 + (TREE - 1.15) * k, a = t * 2 * PI * 13, r = reach(y) * rnd.of(0.9, 1.03); lights.push([cos(a) * r, y - r * 0.08, sin(a) * r, 0.017, rnd() < 0.8 ? [15, 7.6, 2.5] : rnd() < 0.5 ? [16, 2, 1] : [3, 6.5, 14]]); }

  await rest();
  // ---- Market and cover
  const corner = i => {
    kit.within([STALLS[0], 0, STALLS[1]], -PI / 2, () => {
      made.stall(kit, i);
      for (let k = 0; k <= 22; k++) { const p = kit.place([-1.8 + k * 3.6 / 22, 2.3 - 0.07 * abs(sin(k * PI / 5.5)), 1.52]); lights.push([p.x, p.y, p.z, 0.021, [14, 7.4, 2.6]]); }
      const p = kit.place([0.25, 1.95, 0.3]), l = new THREE.PointLight(WARM, 9, 5.5, 2);
      l.position.copy(p); scene.add(l);
    });
    kit.within([-0.8, 0, 6.9], 0, () => made.wall(kit, 2.5));
    kit.within([4.35, 0, 4.35], PI / 4, () => {
      made.lamp(kit);
      const l = new THREE.PointLight(WARM, 26, 11, 2);
      l.position.copy(kit.place([0, 3.0, 0])); scene.add(l);
    });
    kit.within([10.9, 0, 10.9], i, () => {
      made.fir(kit, { high: 3.7, low: 0.25, wide: 1.25, seed: 20 + i, step: 0.2, gap: 0.3 });
      for (let k = 0; k < 90; k++) { const y = 0.4 + 3.1 * (1 - Math.sqrt(1 - k / 92)), a = k * 0.62, r = (1.25 * (1 - (y - 0.25) / 3.45) ** 0.88 + 0.06) * 0.97, p = kit.place([cos(a) * r, y - r * 0.08, sin(a) * r]); lights.push([p.x, p.y, p.z, 0.015, [14, 8, 3]]); }
      for (const [j, a] of [0.4, 2.3, 4.2].entries()) made.present(kit, 0.4, 0.3, 0.36, [cos(a) * 1.05, 0, sin(a) * 1.05], a, ...papers[(i + j) % 6]);
    });
    kit.solid(1.5, 1.9, 1.5, [10.9, 0, 10.9], 'snow', { shot: false });
    kit.shape(new THREE.ConeGeometry(1.05, 3.5, 16), kit.place([10.9, 1.8, 10.9]), 'snow');
  };
  const side = () => {
    kit.within([0.2, 0, 10.4], 0.0, () => made.sleigh(kit));
    kit.within([10.5, 0, -0.6], PI / 2, () => made.logs(kit));
    kit.within([-8.2, 0, 9.9], 0, () => made.presents(kit));
    kit.within([9.7, 0, 7.3], -2.3, () => made.snowman(kit));
    for (const [x, z] of [[8.9, 2.5], [2.6, -9.6], [-4.6, 10.7]]) kit.within([x, 0, z], x, () => made.barrel(kit));
  };
  // The same on all four sides, or on two opposite ones, as kit.four() and kit.two() do it, only with a rest after each
  for (let i = 0; i < 4; i++) { kit.within([0, 0, 0], i * PI / 2, () => corner(i)); await rest(); }
  for (let i = 0; i < 2; i++) { kit.within([0, 0, 0], i * PI, side); await rest(); }

  await rest();
  // ---- Houses on all four sides, and one long wall in front of each row that nobody passes
  const rows = [
    [{ w: 6.6, h: 5.8, tint: '#b5926e', gable: true, timber: true, door: 1, seed: 1 }, { w: 7.4, h: 6, tint: '#986155', door: 0, shutters: '#e2dccd', seed: 2 }, { w: 5.6, h: 8.7, tint: '#cdc2a2', door: 1, seed: 3, shutters: '#2f5a45' }, { w: 7, h: 5.8, tint: '#8d99a2', gable: true, door: 2, seed: 4, shutters: '#28384a' }],
    [{ w: 7.2, h: 5.8, tint: '#d5cfc3', timber: true, door: 2, seed: 5 }, { w: 6.4, h: 8.7, tint: '#85978b', door: 0, seed: 6, shutters: '#e2dccd' }, { w: 6, h: 5.8, tint: '#b28472', gable: true, door: 1, seed: 7, shutters: '#3c2a22' }, { w: 7, h: 6, tint: '#ccba91', door: 1, seed: 8, shutters: '#7e2a22' }],
    [{ w: 7, h: 8.7, tint: '#a67767', door: 1, seed: 9, shutters: '#e2dccd' }, { w: 5.8, h: 5.8, tint: '#dfdad0', gable: true, timber: true, door: 0, seed: 10 }, { w: 7.6, h: 6, tint: '#94a2aa', door: 1, seed: 11, shutters: '#28384a' }, { w: 6.2, h: 5.8, tint: '#bea277', gable: true, door: 0, seed: 12, shutters: '#2f5a45' }],
    [{ w: 6.2, h: 6, tint: '#d2cdb6', door: 1, seed: 13, shutters: '#7e2a22' }, { w: 7.2, h: 5.8, tint: '#ae8e71', gable: true, timber: true, door: 2, seed: 14 }, { w: 6.2, h: 5.8, tint: '#9ba595', door: 0, seed: 15, shutters: '#e2dccd' }, { w: 7, h: 8.7, tint: '#c6bbac', door: 1, seed: 16, shutters: '#37506e' }]
  ];
  for (const [i, row] of rows.entries()) {
    let x = -13.3;
    for (const house of row) { kit.within([0, 0, 0], i * PI / 2, () => kit.within([x + house.w / 2, 0, -HALF], 0, () => made.house(kit, house))); x += house.w; await rest(); }
  }
  kit.four(() => {
    kit.solid(2 * HALF + 2, 9, 1, [0, 0, -HALF - 0.5], 'concrete');
    kit.put('snow', made.drift(26, 0.95, 0.24), [0, -0.02, -HALF + 0.12]);
  });
  kit.within([-7.5, 0, -24], 0.25, () => made.church(kit));

  await rest();
  // ---- Strings of lights from the top of the tree to the houses
  const wires = [];
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4 + PI / 8, k = HALF / max(abs(cos(a)), abs(sin(a))), from = [0, TREE - 0.5, 0], to = [cos(a) * (k - 0.1), 5.1, sin(a) * (k - 0.1)], n = 26;
    const at = t => new THREE.Vector3(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 4 * 1.0 * t * (1 - t), from[2] + (to[2] - from[2]) * t);
    wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, j) => at(j / 13))), 26, 0.007, 4));
    for (let j = 1; j < n; j++) { const p = at(j / n); if (hypot(p.x, p.z) > 1) lights.push([p.x, p.y - 0.045, p.z, 0.034, [15, 8.2, 3.2]]); }
  }
  kit.put('metal', mergeGeometries(wires), [0, 0, 0]);
  await kit.finish(['cobble', 'ground', 'lit', 'window', 'ice']);

  await rest();
  // ---- Bulbs: all of them at once, some of them twinkle
  const bulbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), bulb, lights.length), o = new THREE.Object3D(), c = new THREE.Color();
  lights.forEach(([x, y, z, r, rgb], i) => { o.position.set(x, y, z); o.scale.setScalar(r); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); bulbs.setColorAt(i, c.setRGB(...rgb)); });
  bulbs.raycast = () => {}; bulbs.frustumCulled = false;
  bulb.userData.time = time;
  scene.add(bulbs);

  // ---- Light: the moon with the only shadows, the lamps, and the sky
  const moon = new THREE.DirectionalLight('#a9c4ff', 2.1);
  moon.position.set(...MOON); moon.castShadow = true; moon.userData.detail = 1;
  Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 60 });
  moon.shadow.radius = 2; moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  scene.add(new THREE.HemisphereLight('#7f9bd6', '#8a8fa6', 0.38));
  const glow = new THREE.PointLight('#ffa860', 34, 13, 2);   // from the tree
  glow.position.set(0, 3.1, 0); scene.add(glow);
  scene.fog = new THREE.FogExp2('#22304f', 0.011);
  scene.environmentIntensity = 0.8;
  scene.add(sky(), snowfall(time));
  // Bullets meet a flat ground, blood has to lie on the snow over it
  return { surround: kit.surround, seen: scene.children.filter(o => o.name === 'ground'), update(dt) { time.value += dt; } };
}

// ---- Shapes of the ground ----
const wave = (x, z) => sin(x * 0.9 + 1.3 * sin(z * 0.55)) * 0.5 + sin(z * 1.27 + 1.1 * sin(x * 0.7 + 2)) * 0.35 + sin(x * 2.9 + z * 2.1) * 0.12 + sin(x * 5.3 - z * 4.7) * 0.08;
const smooth = (a, b, v) => { const k = max(0, min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
function flat(size) { const g = new THREE.PlaneGeometry(size, size).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getZ(i)); return g; }
// The snow goes under the cobbles where it is trodden: around the tree, before the stalls and between the houses
function snowfield() {
  const g = new THREE.PlaneGeometry(27, 27, 170, 170).rotateX(-PI / 2), p = g.attributes.position, colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = hypot(x, z), n = wave(x, z);
    const path = max(1 - smooth(0.7, 1.9, abs(r - 3.9) + n * 0.5), (1 - smooth(0.3, 1.2, min(abs(x + 2.2 * sin(z * 0.3)), abs(z - 2.2 * sin(x * 0.3))) + n * 0.4)) * smooth(3, 5, r), (1 - smooth(0.2, 1.1, abs(max(abs(x), abs(z)) - 9) + n * 0.5)) * 0.72);
    // Prints of feet in what is left
    const foot = 0.006 * smooth(0.2, 0.75, sin(x * 13 + 3 * sin(z * 2)) * sin(z * 9 + 2 * sin(x * 3)));
    p.setY(i, 0.024 + n * 0.007 - foot - path * (0.03 + 0.012 * sin(x * 7) * cos(z * 6)));
    g.attributes.uv.setXY(i, x, z);
    const v = 1 - path * 0.16 - foot * 12; colors.set([v, v, v * 1.01], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
function ring(r, h) { const g = new THREE.CylinderGeometry(r, r * 1.015, h, 64, 1).translate(0, h / 2, 0), { position: p, uv, normal } = g.attributes; for (let i = 0; i < p.count; i++) normal.getY(i) > 0.5 ? uv.setXY(i, p.getX(i), p.getZ(i)) : uv.setXY(i, uv.getX(i) * 2 * PI * r, p.getY(i)); return g; }
function mound(r, h) {
  const g = new THREE.CircleGeometry(r, 64, 0, 2 * PI).toNonIndexed(), rings = new THREE.RingGeometry(0.01, r, 64, 14).rotateX(-PI / 2), p = rings.attributes.position;
  g.dispose();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = max(0, min(1, (r - hypot(x, z)) / 0.2)); p.setY(i, h * Math.sqrt(max(0, 1 - (1 - e) ** 2)) * (0.8 + 0.2 * wave(x * 3, z * 3)) - (e < 0.01 ? 0.01 : 0)); rings.attributes.uv.setXY(i, x, z); }
  rings.computeVertexNormals();
  return rings;
}
// Snow swept to the foot of the ring
function skirt(r, wide, h) {
  const g = new THREE.RingGeometry(r - 0.06, r + wide, 72, 6).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = max(0, 1 - (hypot(x, z) - r + 0.06) / wide); p.setY(i, h * k * k * (0.75 + 0.5 * wave(x * 2, z * 2)) - 0.01); g.attributes.uv.setXY(i, x, z); }
  g.computeVertexNormals();
  return g;
}

// ---- Things that shine and move ----
function glowing() {
  const m = new THREE.MeshBasicMaterial({ fog: false });
  m.onBeforeCompile = s => {
    s.uniforms.time = m.userData.time;
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      float turn = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9, 78.2, 37.7))) * 43758.5);
      vColor *= turn > 0.55 ? 0.35 + 0.65 * smoothstep(-0.5, 0.5, sin(time * (0.8 + turn) + turn * 60.0)) : 1.0;`);
  };
  return m;
}
function sky() {
  const way = new THREE.Vector3(...MOON).normalize();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { moon: { value: way } },
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 at; uniform vec3 moon;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main() {
        vec3 d = normalize(at);
        float h = max(d.y, 0.0), k = dot(d, moon);
        vec3 c = mix(vec3(0.105, 0.125, 0.23), vec3(0.012, 0.022, 0.07), pow(h, 0.55));
        vec3 q = d * 130.0, cell = floor(q);
        float s = hash(cell), star = step(0.985, s) * smoothstep(0.42, 0.0, length(fract(q) - 0.5)) * smoothstep(0.1, 0.4, h);
        vec3 u = vec3(d.xz / (h + 0.25) * 1.6, 0.0);
        float cloud = smoothstep(0.5, 0.85, noise(u) * 0.6 + noise(u * 2.3) * 0.28 + noise(u * 5.1) * 0.12);
        c += star * (s - 0.985) * 70.0 * vec3(0.8, 0.9, 1.0) * (1.0 - cloud);
        float disc = smoothstep(0.99925, 0.99945, k);
        c += disc * vec3(5.0, 5.2, 5.6) * (0.75 + 0.25 * noise(d * 90.0)) + pow(max(k, 0.0), 300.0) * vec3(0.3, 0.36, 0.5) + pow(max(k, 0.0), 12.0) * vec3(0.03, 0.045, 0.08);
        c = mix(c, vec3(0.06, 0.08, 0.15) + pow(max(k, 0.0), 20.0) * vec3(0.16, 0.2, 0.3), cloud * 0.6);
        gl_FragColor = vec4(c, 1.0);
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(95, 40, 24), m);
  o.renderOrder = -1; o.raycast = () => {};
  return o;
}
// Flakes in a box of 18 m that goes with the eyes, none of them under a roof
function snowfall(time) {
  const n = 3200, g = new THREE.BufferGeometry(), rnd = dice(99), seeds = new Float32Array(n * 4), S = 18;
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const roofs = [0, 1, 2, 3].map(i => { const a = i * PI / 2, x = STALLS[0] * cos(a) + STALLS[1] * sin(a), z = -STALLS[0] * sin(a) + STALLS[1] * cos(a); return new THREE.Vector4(x, z, i % 2 ? 1.85 : 1.55, i % 2 ? 1.55 : 1.85); });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, roofs: { value: roofs }, high: { value: 1 } },
    vertexShader: `attribute vec4 seed; uniform float time, high; uniform vec4 roofs[4]; varying float seen;
      void main() {
        float fall = 0.55 + seed.w * 0.6;
        vec3 p = seed.xyz * ${S}.0 + vec3(time * 0.22 + 0.35 * sin(time * (0.5 + seed.w) + seed.x * 40.0), -time * fall, 0.3 * cos(time * (0.6 + seed.y) + seed.z * 40.0));
        p = mod(p - cameraPosition, ${S}.0) - ${S / 2}.0 + cameraPosition;
        seen = step(0.02, p.y);
        for (int i = 0; i < 4; i++) if (p.y < 2.9 && abs(p.x - roofs[i].x) < roofs[i].z && abs(p.z - roofs[i].y) < roofs[i].w) seen = 0.0;
        vec4 v = modelViewMatrix * vec4(p, 1.0);
        float size = (0.007 + 0.009 * seed.w) * high * projectionMatrix[1][1] / max(0.1, -v.z);
        seen *= smoothstep(0.25, 0.9, -v.z) * smoothstep(9.0, 6.5, -v.z) * min(1.0, size / 1.6);
        gl_Position = projectionMatrix * v; gl_PointSize = seen > 0.0 ? clamp(size, 1.6, 40.0) : 0.0;
      }`,
    fragmentShader: 'varying float seen; void main() { if (seen <= 0.0) discard; float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.62, 0.68, 0.8), seen * 0.85 * smoothstep(1.0, 0.35, r)); }' });
  const o = new THREE.Points(g, m), size = new THREE.Vector2();
  o.frustumCulled = false; o.raycast = () => {};
  o.onBeforeRender = renderer => { m.uniforms.high.value = (renderer.getRenderTarget()?.height ?? renderer.getSize(size).y) / 2 * 2; m.uniformsNeedUpdate = true; };
  return o;
}
