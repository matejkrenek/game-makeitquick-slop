// The covered range: a room 5 x 17 m, a stand with a table, a lane with one paper target at 10 m. The shooter stands at z 0 and shoots to -Z
import * as THREE from 'three';
import { box, createCrumble, gradually, spareLamps, spring, turned } from 'engine';
import { createSurfaces, namesOf } from './surfaces.js';
import { createTarget } from './target.js';

// shooter = the player with weapons, see shooter.js. The room stands at once, arm() brings the weapons later: the menu does not need them. Returns { arm(), gun: the one in the hand, holes(), newPaper(), update(dt) }
export async function buildRange(stage, shooter) {
  const { scene, person } = stage, m = await gradually(createSurfaces, { spend: 30 }), things = [];
  const crumble = createCrumble(scene, { walls: person.walls }), breaking = new Set();
  const names = namesOf(m);
  const add = (geo, mat, x, y, z, solid) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); things.push(o); if (solid) { o.updateMatrixWorld(); person.solid(o, names.get(mat)); } return o; };
  // Room: 5 m wide, the shooter stands at z 0 and shoots to -Z
  const L = 17, mid = 3 - L / 2;
  // A wall of the room, `inside` = its side that is seen: 0 to 5 as in crumble.add() of the engine
  const wall = (w, h, d, x, y, z, inside) => { const o = add(box(w, h, d, 0), m.concrete, x, y, z, true); o.updateMatrixWorld(); crumble.add({ mesh: o, target: o, size: [w, h, d], frame: o.matrixWorld, closed: [0, 1, 2, 3, 4, 5].map(i => i !== inside) }); breaking.add(o); };
  add(box(5, 0.2, L, 0), m.floor, 0, -0.1, mid);
  add(box(5, 0.2, L, 0), m.concrete, 0, 2.95, mid, true);
  for (const s of [-1, 1]) {
    wall(0.2, 3, L, s * 2.6, 1.4, mid, s < 0 ? 1 : 0);
    add(box(0.05, 1.8, 9.6, 0.004), m.foam, s * 2.475, 1.75, -5.6);
    add(box(0.07, 0.07, 9.7, 0.004), m.paint, s * 2.465, 0.82, -5.6);
  }
  wall(5.4, 3, 0.2, 0, 1.4, 3.1, 4);
  wall(5.4, 3, 0.2, 0, 1.4, 3 - L - 0.1, 5);
  crumble.join();
  // Rubber wall that stops the shots, made of blocks
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) add(box(0.542, 0.392, 0.16, 0.012), m.rubber, -2.2 + i * 0.55, 0.2 + j * 0.4, -12.7 + (i * 7 + j * 3) % 5 * 0.004);
  // Table across the lane
  add(box(2.3, 0.045, 0.72, 0.004), m.wood, 0, 0.955, -0.95);
  person.solid({ min: [-1.15, 0, -1.31], max: [1.15, 0.98, -0.59], surface: 'wood' });
  const mat = add(box(0.62, 0.005, 0.42, 0.002), m.rubber, 0, 0.98, -0.93);
  for (const x of [-1.05, 1.05]) {
    for (const z of [-1.24, -0.66]) add(box(0.05, 0.93, 0.05, 0.004), m.paint, x, 0.465, z);
    add(box(0.04, 0.04, 0.55, 0.003), m.paint, x, 0.16, -0.95);
  }
  for (const z of [-1.24, -0.66]) add(box(2.06, 0.06, 0.03, 0.003), m.paint, 0, 0.9, z);
  // Side panels of the stand
  for (const s of [-1, 1]) { add(box(0.05, 2.1, 1.3, 0.005), m.paint, s * 1.32, 1.05, -1.0, true); add(box(0.056, 1.0, 0.9, 0.004), m.foam, s * 1.318, 1.45, -1.0); }
  // On the table: pieces that show the materials
  const steel = add(turned([[0, 0], [0, 0.022], [0.079, 0.022], [0.079, 0]], { bevel: 0.002 }), m.brushed, 0.47, 0.978, -0.95);
  steel.rotation.x = -Math.PI / 2;
  const ring = add(turned([[0, 0.014], [0, 0.026], [0.012, 0.026], [0.012, 0.014], [0, 0.014]]), m.brass, 0.4, 0.978, -0.84);
  ring.rotation.x = -Math.PI / 2;
  add(box(0.15, 0.05, 0.1, 0.003, 3), m.black, -0.47, 1.0035, -0.98).rotation.y = 0.35;
  // Target 10 m from the shooter on a hanger
  const paper = createTarget();
  paper.position.set(0, 1.5, -10);
  paper.castShadow = paper.receiveShadow = true;
  scene.add(paper);
  add(box(0.54, 0.02, 0.012, 0.002), m.paint, 0, 1.86, -10.01);
  for (const x of [-0.22, 0.22]) add(turned([[0, 0.004], [0.92, 0.004]]), m.brushed, x, 1.87, -10.01).rotation.x = -Math.PI / 2;
  add(box(0.06, 0.05, 12.2, 0.004), m.paint, 0, 2.82, -6.4);
  // Lamps: a bright strip and a light under it
  const strip = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff0dc', emissiveIntensity: 18 });
  const lamp = (x, z, wide, power, detail, to = [x, 0, z], angle = detail ? 1.2 : 1.42) => {
    add(box(wide + 0.06, 0.05, 0.16, 0.006), m.paint, x, 2.8, z).castShadow = false;
    add(box(wide, 0.015, 0.1, 0.004), strip, x, 2.772, z).castShadow = false;
    const l = new THREE.SpotLight('#ffeedd', power, 0, angle, 1, 2);
    l.position.set(x, 2.75, z); l.target.position.set(...to);
    if (detail) { l.castShadow = true; l.userData.detail = detail; l.shadow.radius = 2; l.shadow.bias = -0.0002; l.shadow.normalBias = 0.012; l.shadow.camera.near = 0.1; l.shadow.camera.far = 6; }
    scene.add(l, l.target);
  };
  lamp(-0.55, -0.55, 1.1, 40, 1, [-0.1, 0.5, -0.8]);
  lamp(0.7, 1.7, 1.1, 75, 1);
  lamp(0, -5, 1.1, 40, 0.5);
  lamp(0, -8.6, 1.1, 20, 0.5, [0, 0.9, -9.6]);

  scene.environmentIntensity = 0.85;

  spareLamps(scene, 1);   // the flash of the weapons, they come later

  // Weapons, what their bullets hit and what their cases fall on
  const swing = spring(60, 2.2), top = 1.5 + 0.3535;   // paper hangs by its top edge, a bullet swings it
  scene.updateMatrixWorld();
  const surround = gun => {
    for (const o of things) {
      const surface = names.get(o.material);
      if (!surface) continue;
      gun.target(o, surface, breaking.has(o) ? { mark: crumble.hit } : undefined);
      if (!(o.material === m.rubber && o !== mat)) gun.solid(o, o === mat ? 'mat' : surface);
    }
    gun.solid({ min: [-2.5, 0, -12.8], max: [2.5, 3, -12.62] }, 'rubber');   // the wall of blocks as one
    gun.target(paper, 'paper', { moves: true, onHit: () => { swing.v -= 0.25; } });
  };
  return {
    paper,
    arm: () => shooter.arm(stage, surround),
    get gun() { return shooter.gun; },
    holes: () => shooter.every.flatMap(gun => gun.marksOn(paper)),
    newPaper() { for (const gun of shooter.every) gun.mend(paper); swing.v += 0.6; },
    update(dt) {
      crumble.update(dt);
      swing.step(dt);
      paper.rotation.x = swing.x;
      paper.position.set(0, top - 0.3535 * Math.cos(swing.x), -10 - 0.3535 * Math.sin(swing.x));
      paper.updateMatrixWorld();
    }
  };
}
