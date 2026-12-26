// Boxes that lie on the floor of the zombie mode: rounds and first aid. Whoever walks over one takes it. When they come and how much is in them is in supply.js
//   const boxes = createBoxes(stage, { say, onTake: what => took it });   boxes.enter(map); boxes.put('ammo', flow, near); boxes.update(dt); boxes.paint(g, w, h);
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { write } from '../ui/draw.js';
import { placeFor } from './supply.js';

const { min, max, sin, abs, hypot, round, PI } = Math;
const TAKES = 1, HIGH = 1.5, RISE = 0.35, EACH = { ammo: 4, aid: 2 };   // m from which it is taken, m the feet may be over it, s it takes to appear, how many of each there are at most
const EDGE = 26, NEAR = 3;                                               // game pixels from the edge of the picture to a mark, m from which the mark is not needed
const COLOR = { ammo: '#ffb547', aid: '#5dff8c' };

const box = (w, h, d, [x, y, z], color, turn = 0) => {
  const g = new THREE.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z), c = new THREE.Color(color), list = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < list.length; i += 3) c.toArray(list, i);
  return g.setAttribute('color', new THREE.BufferAttribute(list, 3));
};
// [what is painted, what shines]
const SHAPES = {
  // A steel can for rounds with a lid, a latch and a handle
  ammo: () => [
    [box(0.36, 0.2, 0.18, [0, 0.1, 0], '#4c5a33'), box(0.38, 0.045, 0.2, [0, 0.215, 0], '#5b6b3d'), box(0.03, 0.12, 0.1, [0.195, 0.17, 0], '#2c3420'), box(0.18, 0.014, 0.022, [0, 0.275, 0], '#23291a'), ...[-1, 1].map(s => box(0.014, 0.05, 0.022, [s * 0.09, 0.255, 0], '#23291a')), ...[-1, 1].map(s => box(0.37, 0.012, 0.19, [0, 0.1 + s * 0.055, 0], '#3f4b2a'))],
    [-1, 1].flatMap(s => [-1, 0, 1].map(i => box(0.022, 0.066, 0.004, [i * 0.045, 0.1, s * 0.096], COLOR.ammo)))
  ],
  // A white case with a green cross, on the lid too
  aid: () => [
    [box(0.38, 0.22, 0.16, [0, 0.11, 0], '#d9ddd6'), box(0.386, 0.012, 0.166, [0, 0.15, 0], '#8f9791'), box(0.14, 0.016, 0.026, [0, 0.262, 0], '#3a403c'), ...[-1, 1].map(s => box(0.016, 0.045, 0.026, [s * 0.07, 0.24, 0], '#3a403c')), ...[-1, 1].map(s => box(0.04, 0.05, 0.012, [s * 0.12, 0.15, 0.084], '#6d7570'))],
    [-1, 1].flatMap(s => [box(0.1, 0.032, 0.004, [0, 0.085, s * 0.082], COLOR.aid), box(0.032, 0.1, 0.004, [0, 0.085, s * 0.082], COLOR.aid)])
  ]
};
// A soft light on the floor around it, so that it is seen in the dark
function halo() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, 'rgba(255,255,255,.9)'); f.addColorStop(0.35, 'rgba(255,255,255,.32)'); f.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// say(id, values, at) plays a sound at a place, onTake(what) = the player stands at it, true = it is taken. For others in the same game: onPut(i, x, z) = the box number i came, onTook(i) = this player has it
export function createBoxes({ scene, person }, { say, onTake, onPut = () => {}, onTook = () => {} }) {
  const all = [], v = new THREE.Vector3(), glow = halo(), painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  let map = null, time = 0;
  for (const [what, n] of Object.entries(EACH)) {
    const [body, shine] = SHAPES[what]().map(list => mergeGeometries(list)), light = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLOR[what]).multiplyScalar(1.5) });
    const floor = new THREE.PlaneGeometry(1.5, 1.5).rotateX(-PI / 2), round = new THREE.MeshBasicMaterial({ map: glow, color: COLOR[what], transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let i = 0; i < n; i++) {
      const root = new THREE.Group(), ring = new THREE.Mesh(floor, round.clone()), solid = new THREE.Mesh(body, painted);
      ring.position.y = 0.015; solid.receiveShadow = true;
      root.add(solid, new THREE.Mesh(shine, light), ring); root.visible = false; scene.add(root);
      all.push({ what, root, ring, on: false, age: 0 });
    }
  }
  const lying = () => all.filter(p => p.on), far = p => hypot(p.root.position.x - person.position.x, p.root.position.z - person.position.z);
  const boxes = {
    list: all,
    count: what => lying().filter(p => p.what === what).length,
    clear() { for (const p of all) p.on = p.root.visible = false; },
    // Another map, or another floor of it
    enter(next) { boxes.clear(); map = next; },
    // One more box somewhere the player can get to, who = another person whom it should be near to. false = there is no place or none is left, ask again
    put(what, flow, near = false, who = person) {
      const p = all.find(p => p.what === what && !p.on);
      if (!p || !flow || !map) return false;
      flow.aim(who.position.x, who.position.z);
      const at = placeFor(flow, { area: map.area, gates: map.gates, others: lying().map(({ root: { position: { x, z } } }) => [x, z]), near });
      if (!at) return false;
      boxes.place(all.indexOf(p), ...at);
      onPut(all.indexOf(p), ...at);
      return true;
    },
    // The box number i is there, or somebody else took it
    place(i, x, z) {
      const p = all[i];
      if (!p) return;
      p.root.position.set(x, 0, z); p.root.rotation.y = Math.random() * 2 * PI;
      p.on = p.root.visible = true; p.age = 0;
      say('box-comes', { force: 0.7 }, p.root.position);
    },
    drop(i) { const p = all[i]; if (p) p.on = p.root.visible = false; },
    get lying() { return all.flatMap((p, i) => p.on ? [{ i, x: p.root.position.x, z: p.root.position.z }] : []); },
    update(dt) {
      time += dt;
      for (const p of all) {
        if (!p.on) continue;
        p.age += dt;
        const k = min(1, p.age / RISE);
        p.root.scale.setScalar(k * (2 - k));
        p.ring.material.opacity = 0.34 + 0.12 * sin(time * 3);
        if (k === 1 && far(p) < TAKES && abs(person.position.y - p.root.position.y) < HIGH && onTake(p.what)) { p.on = p.root.visible = false; onTook(all.indexOf(p)); }
      }
    },
    // Marks over them, at the edge of the picture when they are out of sight
    paint(g, w, h) {
      const { camera } = person;
      for (const p of all) {
        if (!p.on || far(p) < NEAR) continue;
        v.copy(p.root.position); v.y += 0.62; v.applyMatrix4(camera.matrixWorldInverse);
        const behind = v.z > -0.1;
        let x, y;
        if (behind) { x = v.x < 0 ? -9 : 9; y = 0; } else { v.applyMatrix4(camera.projectionMatrix); ({ x, y } = v); }
        const left = EDGE, right = w - EDGE, px = max(left, min(right, (x + 1) * w / 2)), py = max(62, min(h - 74, behind ? h / 2 : (1 - y) * h / 2));
        const mid = hypot(px - w / 2, py - h / 2);
        g.save();
        g.globalAlpha *= (0.35 + 0.5 * min(1, mid / 90)) * min(1, p.age / RISE);   // never bright over the sights
        icon(g, p.what, px, py);
        write(g, `${round(far(p))} m`, px, py + 11.5, { align: 0.5, raw: true });
        g.restore();
      }
    }
  };
  return boxes;
}
function icon(g, what, x, y) {
  g.fillStyle = 'rgba(12,15,13,.8)'; g.strokeStyle = COLOR[what]; g.lineWidth = 0.8;
  g.beginPath(); g.roundRect(x - 6.5, y - 6.5, 13, 13, 2.5); g.fill(); g.stroke();
  g.fillStyle = COLOR[what];
  if (what === 'aid') { g.fillRect(x - 1.3, y - 4, 2.6, 8); g.fillRect(x - 4, y - 1.3, 8, 2.6); return; }
  for (const u of [-3, 0, 3]) { g.beginPath(); g.moveTo(x + u - 1, y + 3.8); g.lineTo(x + u - 1, y - 1.6); g.quadraticCurveTo(x + u, y - 5.4, x + u + 1, y - 1.6); g.lineTo(x + u + 1, y + 3.8); g.fill(); }
}
