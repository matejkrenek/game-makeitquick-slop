// Draws the yard of the tutorial: an open place between concrete walls in the late morning. Where everything stands is in plan.js.
//   const yard = await buildYard(stage); stage.person.climbs = yard.climbs; await shooter.arm(stage, yard.surround); every frame yard.update(dt)
import * as THREE from 'three';
import { gradually, makeSurface, pace, rough } from 'engine';
import { createKit as createBase } from '../arena/kit.js';
import { photo } from '../duel/maps/surfaces/photo.js';
import { canvasTexture, createKit, dice, sky, spotted, sunlight } from '../duel/maps/large/kit.js';
import { createTarget } from '../range/target.js';
import { STRIKES } from '../arena/strikes.js';
import { BAGS, CLIMBS, EDGES, GATES, HIGH, LANES, PAPERS, RUNS, THINGS, WIDE, X, Z } from './plan.js';

const { PI, abs, max, min } = Math, YELLOW = '#d9a21e', OLIVE = '#6d7550', BLACK = '#191a1b', NEAR = 0.52, SUN = [0.55, 0.95, -0.35], SINKS = 0.7;   // NEAR = m from the middle of a bag to the one who stands at it, SINKS = s a gate goes down

function createMaterials() {
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), cloud = rough('yard-cloud', 3, 3, 5), grit = rough('yard-grit', 64, 64, 3);
  const striped = canvasTexture(256, 256, (g, n) => { g.fillStyle = '#d8a61c'; g.fillRect(0, 0, n, n); g.fillStyle = '#151515'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } });
  striped.wrapS = striped.wrapT = THREE.RepeatWrapping; striped.repeat.set(1.6, 1.6);
  // Numbers 2 to 17, four in a row
  const numbers = canvasTexture(1024, 1024, (g, n) => { const s = n / 4; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 16; i++) { const x = (i % 4 + 0.5) * s, y = (Math.floor(i / 4) + 0.5) * s; g.fillStyle = '#151515'; g.beginPath(); g.arc(x, y, s * 0.47, 0, 7); g.fill(); g.fillStyle = '#eee8da'; g.font = `700 ${s * 0.62}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(i + 2, x, y + s * 0.03); } });
  // Corrugated sheet of the containers behind the walls
  const sheet = makeSurface({ metres: 1.2, size: 512, vertexColors: true, paint(p, x, y) { const k = abs((x * 4) % 1 - 0.5) * 2, wave = min(1, max(0, (k - 0.3) / 0.25)); p.color = [0.9, 0.9, 0.9].map(v => v * (0.82 + 0.12 * cloud(x, y) + 0.08 * wave)); p.height = wave * 0.03; p.rough = 0.55 + 0.2 * grit(x, y); } });
  return {
    ground: spotted(photo('rough', { tone: [0.62, 0.6, 0.56], close: 0.8 }), { spots: 0.24, size: 5 }),
    concrete: photo('concrete', { vertexColors: true, tone: [0.78, 0.76, 0.72], close: 0.8 }), wood: photo('planks', { vertexColors: true, tone: [0.8, 0.66, 0.48], close: 0.6 }),
    paint: plain({ roughness: 0.6 }), steel: plain({ roughness: 0.42, metalness: 0.5 }), stripes: plain({ map: striped, roughness: 0.55 }), numbers: new THREE.MeshStandardMaterial({ map: numbers, alphaTest: 0.5, roughness: 0.6 }), sheet
  };
}

export async function buildYard(stage) {
  const m = await gradually(createMaterials, { spend: 12 }), base = createBase(stage), rest = pace(), { scene } = stage, kit = createKit(stage, m, base);
  // ---- The ground, and what is painted on it: the way through and a line before every gate
  kit.ground(2 * X + 2, 2 * Z + 2, 'concrete');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * X + 1, 2 * Z + 1).rotateX(-PI / 2), m.ground), uv = floor.geometry.attributes.uv, pos = floor.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getZ(i));
  floor.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3));
  floor.receiveShadow = true; floor.matrixAutoUpdate = false; scene.add(floor);
  const line = (w, d, x, z, turn = 0) => kit.box('paint', w, 0.006, d, [x, 0.001, z], { edge: 0, tint: YELLOW, turn });
  const arrow = (x, z, turn) => kit.within([x, 0, z], turn, () => { for (const s of [-1, 1]) line(0.16, 0.9, s * 0.27, 0.1, s * PI / 4); });
  const way = lane => lane % 2 ? 1 : -1;
  for (const { lane, max: [, , z] } of GATES) for (const far of [2.2, -2]) arrow(LANES[lane], z - way(lane) * far, lane % 2 ? PI : 0);
  for (let i = 0; i < LANES.length - 1; i++) arrow(LANES[i] + 3.2, way(i) * (Z - 2.2), -PI / 2);
  for (const { min: [a], max: [b, , z] } of GATES) line(b - a, 0.08, (a + b) / 2, z + 0.5);
  await rest();
  // ---- Everything of the plan
  for (const o of [...THINGS, ...EDGES.map(o => ({ kind: 'wall', ...o }))]) {
    const [w, h, d] = o.max.map((v, i) => v - o.min[i]);
    DRAW[o.kind](kit, { ...o, w, h, d, at: [(o.min[0] + o.max[0]) / 2, o.min[1], (o.min[2] + o.max[2]) / 2] });
    await rest();
  }
  // The walls one runs along
  for (const [lane, from, to] of RUNS) for (const s of [-1, 1]) kit.box('paint', 0.012, 1.15, to - from, [LANES[lane] + s * (WIDE / 2 - 0.004), 0.55, (from + to) / 2], { edge: 0, tint: YELLOW });
  await kit.finish();
  const far = createKit(stage, m, null, { cell: 400 });
  around(far);
  await far.finish();
  // ---- Light
  sunlight(scene, '#fff0d8', 4.6, SUN, [X + 1, Z + 1], { high: HIGH }).name = 'sun';
  scene.add(new THREE.HemisphereLight('#bcd3f2', '#8d8573', 1.15));
  scene.fog = new THREE.FogExp2('#c3cdd4', 0.0045);
  scene.environmentIntensity = 0.8;
  scene.add(sky({ low: [0.72, 0.79, 0.86], high: [0.16, 0.31, 0.6], sun: [1.8, 1.6, 1.3], way: SUN, clouds: 0.5, cloud: [0.95, 0.95, 0.95] }));
  // ---- What moves: gates, bags and papers
  const gates = GATES.map((plan, i) => createGate(stage, m, plan, i)), bags = BAGS.map(at => createBag(stage, m, at)), papers = PAPERS.map(at => createPaper(scene, m, at));
  scene.updateMatrixWorld();
  let hit = () => {};
  const surround = gun => {
    base.surround(gun); kit.surround(gun);
    for (const g of gates) gun.target(g.panel, 'metal', { moves: true });
    for (const b of bags) gun.target(b.bag, 'rubber', { moves: true });
    for (const p of papers) gun.target(p.paper, 'paper', { moves: true, onHit: () => { p.swing(); hit(p); } });
  };
  return {
    surround, gates, papers, bags, climbs: { highest: CLIMBS, within: { min: [-X, -Z], max: [X, Z] } },
    set onHit(f) { hit = f; },
    // The gates behind lessons that were done, `after` = the id of one of them. Returns whether there was one
    open(after) { const gate = gates.find(g => g.plan.after === after); gate?.open(); return !!gate; },
    shut() { for (const g of gates) g.shut(); for (const p of papers) p.hit = false; },
    update(dt) { base.crumble.update(dt); for (const g of gates) g.update(dt); for (const b of bags) b.update(dt); for (const p of papers) p.update(dt); }
  };
}

// A panel that goes down into the ground, with the number of the part behind it
function createGate(stage, m, plan, i) {
  const [w, h, d] = plan.max.map((v, i) => v - plan.min[i]), x = (plan.min[0] + plan.max[0]) / 2, z = (plan.min[2] + plan.max[2]) / 2, wall = stage.person.solid({ ...plan }), low = wall.min.y, high = wall.max.y;
  const white = g => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  const geo = white(new THREE.BoxGeometry(w, h, d)), at = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) at.setXY(i, pos.getX(i) + pos.getZ(i), pos.getY(i));
  const panel = new THREE.Mesh(geo, m.stripes);
  panel.position.set(x, h / 2, z); panel.castShadow = panel.receiveShadow = true;
  stage.scene.add(panel);
  const sign = new THREE.PlaneGeometry(1.3, 1.3), on = sign.attributes.uv, side = plan.lane % 2 ? -1 : 1;
  for (let k = 0; k < on.count; k++) on.setXY(k, (i % 4 + on.getX(k)) / 4, 1 - (Math.floor(i / 4) + 1 - on.getY(k)) / 4);
  if (side < 0) sign.rotateY(PI);
  const number = new THREE.Mesh(sign, m.numbers);
  number.position.set(0, 0.2, side * (d / 2 + 0.006)); number.receiveShadow = true; panel.add(number);
  let down = 0, opens = false;
  const place = () => { panel.position.y = h / 2 - (h + 0.05) * down * down * (3 - 2 * down); panel.visible = down < 1; panel.updateMatrixWorld(); };
  return {
    plan, panel,
    // Nobody waits for it: the way is free as soon as it moves
    open() { opens = true; wall.min.y = -101; wall.max.y = -100; },
    shut() { opens = false; down = 0; wall.min.y = low; wall.max.y = high; place(); },
    update(dt) { if (opens && down < 1) { down = min(1, down + dt / SINKS); place(); } }
  };
}
// A bag on a foot. It is somebody to strike, as whomStrikes() of the engine wants them, and it leans away and comes back
function createBag({ scene, person }, m, [x, z]) {
  const pivot = new THREE.Group(), colored = (g, tint) => { const c = new THREE.Color(tint), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c.toArray()[i % 3]), 3)); return g; };
  const add = (geo, tint, y, to) => { const o = new THREE.Mesh(colored(geo, tint), m.paint); o.position.y = y; o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const foot = add(new THREE.CylinderGeometry(0.24, 0.3, 0.3, 28), BLACK, 0.15, scene);
  foot.position.set(x, 0.15, z);
  pivot.position.set(x, 0.3, z); scene.add(pivot);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 14), '#55585a', 0.08, pivot);
  const bag = add(new THREE.CapsuleGeometry(0.19, 1.05, 8, 28), '#8e2f24', 0.88, pivot);
  for (const y of [0.62, 1.2]) add(new THREE.CylinderGeometry(0.193, 0.193, 0.09, 28, 1, true), YELLOW, y, pivot);
  const at = y => ({ x, y, z }), lean = [0, 0], speed = [0, 0];
  return {
    bag, one: { position: at(0), parts: { head: at(1.6), chest: at(1.25), pelvis: at(1), thighL: at(0.85), shinL: at(0.5) }, limp: false },
    strike({ way }, id) { const k = STRIKES[id].push * 2.6; speed[0] += way.x * k; speed[1] += way.z * k; },
    update(dt) {
      // It is no wall, a strike would not get through one, but nobody walks through it
      const p = person.position, dx = p.x - x, dz = p.z - z, far = Math.hypot(dx, dz);
      if (far < NEAR && far > 1e-4) { p.x = x + dx / far * NEAR; p.z = z + dz / far * NEAR; }
      if (![...lean, ...speed].some(v => abs(v) > 1e-4)) return;
      for (const i of [0, 1]) { speed[i] += (-70 * lean[i] - 4.5 * speed[i]) * dt; lean[i] = max(-0.7, min(0.7, lean[i] + speed[i] * dt)); }
      pivot.rotation.set(lean[1], 0, -lean[0]); pivot.updateMatrixWorld(true);
    }
  };
}
// It hangs by its top edge and a bullet swings it
function createPaper(scene, m, [x, y, z]) {
  const paper = createTarget(), half = 0.3535;
  let turn = 0, speed = 0;
  paper.castShadow = paper.receiveShadow = true;
  scene.add(paper);
  const place = () => { paper.rotation.x = turn; paper.position.set(x, y + half - half * Math.cos(turn), z - half * Math.sin(turn)); paper.updateMatrixWorld(); };
  place();
  return { paper, hit: false, swing() { speed -= 0.9; }, update(dt) { if (!turn && !speed) return; speed += (-60 * turn - 2.2 * speed) * dt; turn += speed * dt; if (abs(turn) + abs(speed) < 1e-4) turn = speed = 0; place(); } };
}

// at = the middle of the bottom, w, h, d along x, y, z
const edges = (kit, w, d, [x, , z], y, wide = 0.1) => { for (const s of [-1, 1]) kit.box('paint', w, 0.014, wide, [x, y - 0.002, z + s * (d / 2 - wide / 2)], { edge: 0, tint: YELLOW }); };
const DRAW = {
  // Panels of concrete with a gap between them, olive up to the chest, a coping on the top
  wall(kit, { w, h, d, at: [x, , z] }) {
    const along = w > d, long = max(w, d), thick = min(w, d), n = Math.round(long / 3), size = (a, b, c) => along ? [a, b, c] : [c, b, a], place = v => along ? [x + v, 0, z] : [x, 0, z + v];
    for (let i = 0; i < n; i++) {
      const v = -long / 2 + (i + 0.5) * long / n, [px, , pz] = place(v);
      kit.box('concrete', ...size(long / n - 0.012, h - 0.12, thick - 0.03), [px, 0, pz], { edge: 0.01, tint: ['#e6e2da', '#d6d2ca', '#dedad0'][(i * 5) % 3] });
      kit.box('paint', ...size(long / n - 0.012, 1.1, thick - 0.018), [px, 0, pz], { edge: 0, tint: OLIVE });
    }
    kit.box('concrete', ...size(long - 0.03, h - 0.14, thick - 0.08), [x, 0, z], { edge: 0, tint: '#55534f' });
    kit.box('concrete', ...size(long, 0.12, thick + 0.08), [x, h - 0.12, z], { edge: 0.015 });
    kit.solid(w, h, d, [x, 0, z], 'concrete');
  },
  // One jumps off it, so it is as yellow as the walls that are run along
  pillar(kit, { w, h, d, at: [x, y, z] }) { kit.block('concrete', w, h, d, [x, y, z], 'concrete', { edge: 0.02, tint: '#d8d2c8' }); for (const s of [-1, 1]) kit.box('paint', w - 0.1, 2.2, 0.012, [x, 0.05, z + s * d / 2], { edge: 0, tint: YELLOW }); },
  low(kit, { w, h, d, at: [x, y, z] }) { kit.block('concrete', w, h, d, [x, y, z], 'concrete', { edge: 0.02, tint: '#d8d2c8', breaks: true }); edges(kit, w, d, [x, y, z], h, 0.12); },
  // Boxes of wood across the lane
  block(kit, { w, h, d, at: [x, , z] }) {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const v = x - w / 2 + (i + 0.5) * w / n, s = w / n - 0.02;
      kit.box('wood', s - 0.06, h - 0.06, d - 0.06, [v, 0.02, z], { edge: 0.006, tint: ['#fff', '#e8dcc8', '#f4e8d6'][i] });
      for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('wood', 0.11, h - 0.02, 0.11, [v + a * (s / 2 - 0.055), 0, z + b * (d / 2 - 0.055)], { edge: 0.008, tint: '#b99e78', uv: 'grain' });
      for (const y of [0, h - 0.13]) for (const b of [-1, 1]) kit.box('wood', s - 0.22, 0.13, 0.05, [v, y, z + b * (d / 2 - 0.025)], { edge: 0.006, tint: '#b99e78', uv: 'grain' });
    }
    kit.box('wood', w - 0.02, 0.02, d - 0.02, [x, h - 0.02, z], { edge: 0.004 }); edges(kit, w - 0.04, d, [x, 0, z], h, 0.12); kit.solid(w, h, d, [x, 0, z], 'wood');
  },
  roof(kit, { w, h, d, at: [x, y, z] }) { kit.block('concrete', w, h, d, [x, y, z], 'concrete', { edge: 0.02, tint: '#cfcac0' }); mind(kit, w, d, [x, y, z]); },
  bar(kit, { w, h, d, at: [x, y, z] }) { kit.block('concrete', w, h, d, [x, y, z], 'concrete', { edge: 0.02, tint: '#cfcac0' }); mind(kit, w, d, [x, y, z]); },
  table(kit, { w, h, d, at: [x, , z] }) {
    kit.box('wood', w, 0.06, d, [x, h - 0.06, z], { edge: 0.006 }); kit.solid(w, h, d, [x, 0, z], 'wood');
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) kit.box('wood', 0.09, h - 0.06, 0.09, [x - w / 2 + 0.2 + i * (w - 0.4) / 3, 0, z + s * (d / 2 - 0.08)], { edge: 0.006, tint: '#b99e78', uv: 'grain' });
    kit.box('wood', w - 0.3, 0.5, 0.03, [x, 0.3, z - 0.1], { edge: 0, tint: '#cdb48e' });
    // What stops the shots, and the bars the papers hang on
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) kit.box('paint', w / 10 - 0.008, 0.39, 0.16, [x - w / 2 + (i + 0.5) * w / 10, j * 0.4, -Z + 0.09 + (i * 7 + j * 3) % 5 * 0.004], { edge: 0.012, tint: '#2c2d2e' });
    for (const [px, py, pz] of PAPERS) { kit.box('steel', 0.62, 0.03, 0.03, [px, py + 0.37, pz - 0.02], { edge: 0.004, tint: '#8f9698' }); for (const s of [-1, 1]) { kit.box('steel', 0.03, py + 0.4, 0.03, [px + s * 0.31, 0, pz - 0.02], { edge: 0.004, tint: '#8f9698' }); kit.box('steel', 0.05, 0.03, 0.5, [px + s * 0.31, 0, pz - 0.02], { edge: 0.004, tint: '#8f9698' }); } }
  }
};
// Stripes on both sides where one has to stoop
function mind(kit, w, d, [x, y, z]) { for (const s of [-1, 1]) kit.box('stripes', w, 0.24, 0.012, [x, y + 0.004, z + s * (d / 2 + 0.003)], { edge: 0 }); }

// Behind the walls: containers in stacks and masts with lamps. Nobody gets there
function around(kit) {
  const rnd = dice(77), far = { far: true, edge: 0 }, tints = ['#7b3b2e', '#3c5563', '#8a7a4a', '#596252', '#8d8d86'];
  const stack = (x, z, turn, high) => kit.within([x, 0, z], turn, () => { for (let i = 0; i < high; i++) kit.box('sheet', 2.44, 2.55, 6.06, [rnd.of(-0.15, 0.15), i * 2.6, rnd.of(-0.2, 0.2)], { ...far, tint: rnd.pick(tints) }); });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (rnd() < 0.8) stack(s * rnd.of(20, 23.5), -16 + i * 6.6, 0, 2 + (rnd() < 0.45));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (rnd() < 0.85) stack(-17 + i * 6.8, s * rnd.of(24, 27), PI / 2, 2 + (rnd() < 0.45));
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    kit.box('steel', 0.18, 11, 0.18, [x * 17.8, 0, z * 21.8], { ...far, tint: '#6f7678' });
    for (const s of [-1, 0, 1]) kit.within([x * 17.8, 10.6, z * 21.8], Math.atan2(-x * 17.8, -z * 21.8), () => kit.box('steel', 0.5, 0.36, 0.22, [s * 0.6, 0, 0.12], { ...far, tint: BLACK }));
    kit.within([x * 17.8, 10.72, z * 21.8], Math.atan2(-x * 17.8, -z * 21.8), () => kit.box('steel', 1.9, 0.08, 0.08, [0, 0, 0], { ...far, tint: '#6f7678' }));
  }
}
