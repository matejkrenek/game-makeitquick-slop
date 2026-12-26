// What stands close around the skyscraper: two more towers that nobody finished, a helicopter that still looks for somebody. The city far below is ../outside.js
//   const around = await createAround(scene, materials, person);   around.rise(h) = we are h m up;   around.update(dt)
// The towers look the same every TIMES storeys, so they go by however long the hoist rides
import * as THREE from 'three';
import { createKit, dice } from '../../../duel/maps/large/kit.js';
import { pipe } from '../things.js';
import { poster } from './posters.js';
import { cyl, shade } from './site.js';
import { STOREY } from './hoist.js';

const { PI, sin, cos, abs } = Math, TIMES = 10, FROM = -24, TO = 40, LOOP = TIMES * STOREY;
// at, how large [x, z], what its ten storeys are: o = open and dark, l = open with lamps, t = behind a tarpaulin, g = glass, b = glass where somebody left the light on, f = something burns, sign = the side with posters and which ones
const TOWERS = [
  { at: [-44, 3], size: [19, 26], floors: 'ltofgboltt', seed: 5, sign: [PI / 2, 'fashion', 'mayor'] },
  { at: [-12, -43], size: [30, 17], floors: 'gbtlogfttl', seed: 9, sign: [0, 'hugs', 'flip'] }
];
function tower(kit, { at: [x, z], size: [w, d], floors, seed, sign }) {
  const o = { far: true, edge: 0 }, sides = [[0, w, d / 2], [PI, w, d / 2], [PI / 2, d, w / 2], [-PI / 2, d, w / 2]];
  kit.within([x, 0, z], 0, () => {
    kit.box('concrete', 7, (TO - FROM) * STOREY, 6, [0, FROM * STOREY, 0], { ...o, tint: '#7d7b74' });
    for (const a of [-1, -0.34, 0.34, 1]) for (const b of [-1, 0, 1]) if (a * a === 1 || b) kit.box('concrete', 0.6, (TO - FROM) * STOREY, 0.6, [a * (w / 2 - 0.5), FROM * STOREY, b * (d / 2 - 0.5)], { ...o, tint: '#8a877f' });
    for (let i = FROM; i < TO; i++) {
      const k = ((i % TIMES) + TIMES) % TIMES, what = floors[k], y = i * STOREY, rnd = dice(seed * 1009 + k * 131 + 7);
      kit.box('concrete', w, 0.3, d, [0, y - 0.3, 0], { ...o, tint: '#8d8a82' });
      for (const [t, long, out] of sides) kit.within([0, y, 0], t, () => {
        if (what === 't') { kit.put('tarp', new THREE.PlaneGeometry(long, STOREY), [0, STOREY / 2, out + 0.35], { far: true, tint: '#8f9ba0' }); return; }
        if (what === 'g' || what === 'b') { const n = Math.round(long / 1.9); for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * long / n, lit = rnd() < (what === 'b' ? 0.5 : 0.07); if (rnd() < 0.08) continue; kit.box(lit ? 'lit' : 'sheen', long / n - 0.09, STOREY - 0.42, 0.04, [u, 0.05, out - 0.08], { ...o, tint: lit ? rnd.pick(['#d9a662', '#e6c48c', '#9fb7c9']) : shade(rnd, '#2c3a44', 0.3) }); if (lit && rnd() < 0.6) kit.box('dark', 0.5, rnd.of(0.7, 1.9), 0.05, [u + rnd.of(-0.4, 0.4), 0.05, out - 0.06], o); } return; }
        for (const v of [0.55, 1.05]) kit.box('painted', long, 0.05, 0.05, [0, v, out - 0.1], { ...o, tint: '#b08e24' });
        for (let j = 0; j < 3; j++) { const u = rnd.of(-0.42, 0.42) * long; if (rnd() < 0.5) kit.box('ply', rnd.of(1.2, 2.6), rnd.of(0.6, 1.4), 1, [u, 0, out - 1.6], { ...o, tint: '#94805a' }); else kit.box('painted', 1.4, 1.3, 1.2, [u, 0, out - 1.8], { ...o, tint: rnd.pick(['#7a3322', '#33566b', '#8f7a26']) }); }
        for (let u = -long / 2 + 1.4; u < long / 2; u += 2.4) if (rnd() < 0.5) cyl(kit, 'iron', 0.05, STOREY - 0.3, [u, STOREY / 2 - 0.15, out - 2.4], { seg: 5, far: true, tint: '#7e6a3a' });
        if (what === 'l') { for (const u of [-0.3, 0.32]) { kit.box('flood', 0.9, 0.12, 0.1, [u * long, STOREY - 0.6, out - 2.2], { ...o, uv: 'own' }); kit.box('lit', long * 0.34, 0.01, 4, [u * long, STOREY - 0.316, out - 2.8], { ...o, tint: '#4a3a24' }); } kit.box('lit', long - 7, STOREY - 0.4, 0.02, [0, 0, out - 5], { ...o, tint: '#3a2c1a' }); }
        if (what === 'f' && t === (sign[0] ? PI / 2 : 0)) { kit.box('lit', 7, STOREY - 0.4, 0.02, [long * 0.2, 0, out - 4.5], { ...o, tint: '#7a2c0c' }); for (let j = 0; j < 9; j++) kit.put('lit', new THREE.ConeGeometry(rnd.of(0.2, 0.45), rnd.of(0.7, 1.9), 6), [long * 0.2 + rnd.of(-2, 2), 0.5, out - 2.4 + rnd.of(-0.6, 0.6)], { far: true, tint: rnd.pick(['#ff8a24', '#ffb84a', '#e0480e']) }); }
      });
      // Two posters over two storeys before the tarpaulin, once in ten
      if (k === floors.indexOf('tt') + 1) { const [turn, ...names] = sign, out = (turn ? w : d) / 2; kit.within([0, y, 0], turn, () => names.forEach((name, i) => { const u = (i - (names.length - 1) / 2) * 8.6; kit.box('iron', 7, 9.2, 0.12, [u, -4.3, out + 0.42], { ...o, tint: '#2a2e30' }); kit.put('pasted', poster(name, 6.6), [u, 0.3, out + 0.5], { uv: 'own', far: true }); for (const v of [-1.9, 1.9]) kit.box('flood', 0.7, 0.14, 0.1, [u + v, 5.1, out + 1.1], { ...o, uv: 'own' }); })); }
    }
    // A hoist and a chute for rubble on the side that one sees
    kit.within([0, 0, 0], sign[0], () => { const out = (sign[0] ? w : d) / 2, u = (sign[0] ? d : w) / 2 - 2; for (const s of [-1, 1]) kit.box('painted', 0.1, (TO - FROM) * STOREY, 0.1, [-u + s * 0.5, FROM * STOREY, out + 1], { ...o, tint: '#b3861c' }); for (let y = FROM * STOREY; y < TO * STOREY; y += 1.2) { kit.box('painted', 1, 0.07, 0.07, [-u, y, out + 1], { ...o, tint: '#b3861c' }); cyl(kit, 'plastic', 0.28, 1.15, [u, y, out + 0.7], { r2: 0.4, seg: 9, far: true, tint: '#c08a1c' }); } });
  });
}
function helicopter(m, person) {
  const all = new THREE.Group(), kit = createKit({ scene: all, person }, m, null, { cell: 60 }), o = { far: true, tint: '#2b3138' };
  kit.put('painted', new THREE.SphereGeometry(1, 18, 12), [0, 0, 0], { ...o, scale: [1.25, 1.2, 2.3] }); kit.put('sheen', new THREE.SphereGeometry(1, 16, 10), [0, 0.15, 0.75], { ...o, scale: [1.12, 0.95, 1.7], tint: '#1b2a33' }); kit.put('painted', new THREE.CylinderGeometry(0.16, 0.5, 5.4, 10).rotateX(-PI / 2), [0, 0.35, -4.2], o); kit.box('painted', 0.12, 1.9, 0.9, [0, 0.2, -6.7], { ...o, edge: 0 }); kit.box('painted', 0.8, 0.5, 1.7, [0, 1, -0.4], { ...o, edge: 0.1 });
  for (const s of [-1, 1]) { kit.put('iron', pipe([[s * 1.1, -1.6, -2], [s * 1.1, -1.6, 1.6], [s * 1.1, -1.3, 2.1]], 0.06, 6, 10), [0, 0, 0], o); for (const v of [-1, 0.9]) kit.put('iron', pipe([[s * 0.7, -0.8, v], [s * 1.1, -1.6, v]], 0.05, 5, 4), [0, 0, 0], o); }
  cyl(kit, 'iron', 0.1, 0.7, [0, 1.75, -0.4], o); kit.put('flood', new THREE.SphereGeometry(0.2, 10, 8), [0, -1.15, 1.5], { far: true, uv: 'own' });
  return { all, kit };
}
export async function createAround(scene, m, person) {
  const towers = new THREE.Group(), kit = createKit({ scene: towers, person }, m, null, { cell: 60 }), heli = helicopter(m, person), quiet = o => o.traverse(x => { x.raycast = () => {}; x.castShadow = false; });
  for (const o of TOWERS) tower(kit, o);
  await kit.finish(); await heli.kit.finish();
  // Blades, a light that blinks, a beam that looks for somebody
  const blades = new THREE.Group(), thin = new THREE.BufferGeometry(); thin.copy(new THREE.BoxGeometry(0.28, 0.03, 10.4).toNonIndexed()); thin.setAttribute('color', new THREE.BufferAttribute(new Float32Array(thin.attributes.position.count * 3).fill(0.03), 3));
  for (const t of [0, PI / 2]) { const o = new THREE.Mesh(thin, m.painted); o.rotation.y = t; blades.add(o); }
  blades.position.set(0, 2.1, -0.4);
  const LONG = 60, cone = new THREE.CylinderGeometry(0.2, 6.5, LONG, 28, 1, true).translate(0, -LONG / 2, 0), fade = new Float32Array(cone.attributes.position.count * 3); for (let i = 0; i < fade.length / 3; i++) { const k = 0.075 * (1 + cone.attributes.position.getY(i) / LONG); fade.set([k * 0.85, k * 0.93, k], i * 3); }
  cone.setAttribute('color', new THREE.BufferAttribute(fade, 3));
  const beam = new THREE.Mesh(cone, m.beam), blink = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m.warn); beam.position.set(0, -1.2, 1.5); blink.position.set(0, -1.3, -1.4);
  heli.all.add(blades, beam, blink); quiet(towers); quiet(heli.all); scene.add(towers, heli.all);
  let t = 0;
  const around = {
    rise(h) { const y = -(h % LOOP); if (towers.position.y === y) return; towers.position.y = y; towers.updateMatrixWorld(true); },
    update(dt) {
      t = (t + dt) % 6000;
      const a = t * 0.075 + 0.6, r = 62 + 9 * sin(t * 0.11);
      heli.all.position.set(sin(a) * r, 9 + 4 * sin(t * 0.17), 3 - cos(a) * r); heli.all.rotation.set(0.1, -a - PI / 2, 0.16 * sin(t * 0.3), 'YXZ');
      blades.rotation.y = t * 31; blink.visible = t % 1.1 < 0.14; beam.rotation.set(0.35 * sin(t * 0.43) + 0.5, 0, 0.4 * cos(t * 0.31));
    }
  };
  around.update(0);
  return around;
}
