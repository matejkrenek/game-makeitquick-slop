// The arena: a concrete hall 22 x 22 m with cover to walk around and four dark gates from which they come
import * as THREE from 'three';
import { box, turned } from 'engine';
import { createSurfaces, namesOf } from '../range/surfaces.js';

const HALF = 11, HIGH = 5, GATE = 1.4, TALL = 2.5, DEEP = 4.5, THICK = 0.3;
export const SIZE = HALF + DEEP;

// Returns { gates: [{ at: [x, z] where they start, way: [x, z] into the hall, alarm(on) }], surround(gun) for a weapon of somebody else, update(dt) }
export async function buildArena(stage, shooter) {
  const { scene, person } = stage, m = createSurfaces(), names = namesOf(m), things = [];
  const add = (geo, mat, x, y, z, { solid = false, turn = 0, parent = scene } = {}) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z); o.rotation.y = turn; o.castShadow = o.receiveShadow = true;
    parent.add(o); o.updateWorldMatrix(true, false);
    things.push(o);
    if (solid) person.solid(o);
    return o;
  };
  const dark = new THREE.MeshStandardMaterial({ color: '#101113', roughness: 0.95 });
  names.set(dark, 'concrete');
  add(box(2 * SIZE + 1, 0.2, 2 * SIZE + 1, 0), m.floor, 0, -0.1, 0);
  add(box(2 * HALF, 0.2, 2 * HALF, 0), m.concrete, 0, HIGH + 0.1, 0).castShadow = false;
  // Beams under the ceiling
  for (const x of [-7.3, 0, 7.3]) add(box(0.28, 0.42, 2 * HALF, 0.01), m.paint, x, HIGH - 0.21, 0).castShadow = false;

  // Each side of the hall is the same one turned: a wall with a gate and a tunnel behind it
  const gates = [0, 1, 2, 3].map(i => {
    const side = new THREE.Group();
    side.rotation.y = i * Math.PI / 2;
    scene.add(side);
    const put = (geo, mat, x, y, z, o) => add(geo, mat, x, y, z, { ...o, parent: side }), wing = HALF - GATE;
    for (const s of [-1, 1]) {
      put(box(wing, HIGH, THICK, 0), m.concrete, s * (GATE + wing / 2), HIGH / 2, -HALF - THICK / 2, { solid: true });
      put(box(THICK, TALL, DEEP, 0), dark, s * (GATE + THICK / 2), TALL / 2, -HALF - THICK - DEEP / 2, { solid: true });
      put(box(0.12, TALL + 0.1, 0.1, 0.006), m.paint, s * (GATE + 0.02), TALL / 2, -HALF + 0.02);   // frame
    }
    put(box(2 * GATE, HIGH - TALL, THICK, 0), m.concrete, 0, (HIGH + TALL) / 2, -HALF - THICK / 2);
    put(box(2 * GATE + 0.28, 0.14, 0.12, 0.006), m.paint, 0, TALL + 0.05, -HALF + 0.02);
    put(box(2 * GATE, THICK, DEEP, 0), dark, 0, TALL + THICK / 2, -HALF - THICK - DEEP / 2);
    put(box(2 * GATE + 1, TALL, THICK, 0), dark, 0, TALL / 2, -HALF - THICK - DEEP, { solid: true });
    // Yellow and black stripes on the threshold
    put(new THREE.PlaneGeometry(2 * GATE, 0.34).rotateX(-Math.PI / 2), stripes(), 0, 0.003, -HALF + 0.2).castShadow = false;
    // A lamp above the gate that turns red when somebody comes
    const glow = new THREE.MeshStandardMaterial({ color: '#1a0403', emissive: '#ff2a12', emissiveIntensity: 0.4 });
    put(turned([[0, 0], [0, 0.075], [0.09, 0.07], [0.12, 0.045], [0.13, 0]], { bevel: 0.01, seg: 24 }), glow, 0, TALL + 0.34, -HALF);
    put(box(0.24, 0.24, 0.03, 0.006), m.black, 0, TALL + 0.34, -HALF + 0.005);
    const at = side.localToWorld(new THREE.Vector3(0, 0, -HALF - DEEP + 0.4)), way = new THREE.Vector3(0, 0, 1).applyQuaternion(side.quaternion);
    let left = 0, time = 0;
    return { at: [at.x, at.z], way: [way.x, way.z], alarm(t = 1.6) { left = t; }, update(dt) { left = Math.max(0, left - dt); time += dt; glow.emissiveIntensity = left ? 14 * (0.55 + 0.45 * Math.sin(time * 14)) : 0.4; } };
  });

  // Cover: four pillars, low walls, crates and drums. Never so near each other that a crowd would get stuck
  for (const x of [-5.2, 5.2]) for (const z of [-5.2, 5.2]) {
    add(box(0.75, HIGH, 0.75, 0.02), m.concrete, x, HIGH / 2, z, { solid: true });
    add(box(0.8, 1.1, 0.8, 0.01), m.foam, x, 1.0, z);
  }
  for (const [x, z, w, d] of [[-1.9, -4.2, 2.6, 0.4], [1.9, 4.2, 2.6, 0.4], [4.2, -1.9, 0.4, 2.6], [-4.2, 1.9, 0.4, 2.6]]) {
    add(box(w, 1.0, d, 0.03), m.concrete, x, 0.5, z, { solid: true });
    add(box(w + 0.02, 0.05, d + 0.02, 0.008), m.paint, x, 1.0, z);
  }
  const crate = (x, z, s, turn, y = 0) => {
    const o = add(box(s, s, s, 0.008), m.wood, x, y + s / 2, z, { turn });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { add(box(0.06, s + 0.02, 0.06, 0.004), m.black, a * (s / 2 - 0.02), 0, b * (s / 2 - 0.02), { parent: o }); }
    if (!y) { const r = s / 2 * (Math.abs(Math.cos(turn)) + Math.abs(Math.sin(turn))); person.solid({ min: [x - r, 0, z - r], max: [x + r, s, z + r] }); }
  };
  crate(-8.9, -8.8, 1.1, 0.08); crate(-7.6, -9.1, 0.9, -0.12); crate(-8.8, -8.9, 0.8, 0.3, 1.1);
  crate(8.8, 8.9, 1.1, -0.06); crate(9.0, 7.6, 0.85, 0.2); crate(8.9, -8.9, 1.0, 0.12);
  const drum = [[0, 0], [0, 0.29], [0.28, 0.29], [0.29, 0.3], [0.31, 0.3], [0.32, 0.29], [0.57, 0.29], [0.58, 0.3], [0.6, 0.3], [0.61, 0.29], [0.88, 0.29], [0.88, 0.27], [0.86, 0.27], [0.86, 0]];
  for (const [x, z] of [[-9.1, 8.9], [-8.4, 9.3], [-9.4, 8.2], [9.3, -7.7]]) {
    add(turned(drum, { bevel: 0.004, seg: 40 }), m.paint, x, 0, z).rotation.x = -Math.PI / 2;
    person.solid({ min: [x - 0.29, 0, z - 0.29], max: [x + 0.29, 0.88, z + 0.29] });
  }

  // Lamps hang above the four quarters
  const strip = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff0dc', emissiveIntensity: 20 });
  for (const [x, z] of [[-3.6, -3.6], [3.6, 3.6], [3.6, -3.6], [-3.6, 3.6]]) {
    add(box(1.9, 0.07, 0.34, 0.01), m.paint, x, 4.42, z).castShadow = false;
    add(box(1.8, 0.02, 0.24, 0.004), strip, x, 4.38, z).castShadow = false;
    for (const s of [-0.8, 0.8]) add(box(0.012, 0.5, 0.012, 0), m.black, x + s, 4.7, z).castShadow = false;
    const l = new THREE.SpotLight('#ffeedd', 260, 0, 1.24, 0.8, 2);
    l.position.set(x, 4.34, z); l.target.position.set(x * 1.12, 0, z * 1.12);
    l.castShadow = true; l.userData.detail = 0.5; l.shadow.radius = 2.5; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025; l.shadow.camera.near = 0.3; l.shadow.camera.far = 16;
    scene.add(l, l.target);
  }
  // Light that comes back from everywhere, without shadows of its own
  const back = new THREE.HemisphereLight('#fff1e0', '#8d8a84', 0.28);
  scene.add(back);
  scene.environmentIntensity = 1;
  scene.updateMatrixWorld(true);
  // What bullets and cases of a weapon hit here
  const surround = gun => {
    for (const o of things) {
      const surface = names.get(o.material);
      if (!surface) continue;
      gun.target(o, surface);
      if (o.position.y < 3 || o.parent !== scene) gun.solid(o, surface);
    }
  };
  await shooter.arm(stage, surround);
  return { gates, surround, update(dt) { for (const g of gates) g.update(dt); } };
}

let striped = null;
function stripes() {
  if (striped) return striped;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 1024; c.height = 128;
  g.fillStyle = '#b98a12'; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#141414';
  for (let x = -128; x < 1024; x += 128) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 64, 128); g.lineTo(x + 192, 0); g.lineTo(x + 128, 0); g.fill(); }
  // Worn by feet
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) { const x = (i * 97.13) % 1024, y = (i * 61.7) % 128; g.globalAlpha = 0.25 + (i * 0.37) % 0.6; g.fillRect(x, y, 2 + i % 17, 1 + i % 4); }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return striped = new THREE.MeshStandardMaterial({ map, roughness: 0.85, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
