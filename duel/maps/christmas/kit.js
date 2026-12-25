// What the square is put together with. Everything that never moves is merged into one mesh for each material, so a whole town costs about a dozen draws.
// Bullets, cases and people do not meet the drawn shapes but plain boxes, that is what solid() makes
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, pace } from 'engine';

const HIDDEN = new THREE.MeshBasicMaterial({ visible: false }), WHITE = new THREE.Color(1, 1, 1);

export function createKit(stage, materials) {
  const { scene, person } = stage, piles = new Map(), blocks = [], solids = [], color = new THREE.Color();
  let frame = new THREE.Matrix4();
  const matrix = ([x, y, z], [rx, ry, rz] = [0, 0, 0], scale = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3().setScalar(scale));
  const kit = {
    materials,
    // Everything made in fn is moved and turned
    within(at, turn, fn, scale = 1) { const old = frame; frame = old.clone().multiply(matrix(at, [0, turn, 0], scale)); fn(); frame = old; },
    // The same thing on all four sides of the square, or on two opposite ones, so that no side is better to start on
    four(fn) { for (let i = 0; i < 4; i++) kit.within([0, 0, 0], i * Math.PI / 2, () => fn(i)); },
    two(fn) { for (let i = 0; i < 2; i++) kit.within([0, 0, 0], i * Math.PI, () => fn(i)); },
    place: at => new THREE.Vector3(...at).applyMatrix4(frame),
    put(name, geo, at = [0, 0, 0], { turn, tint, scale } = {}) {
      let g = geo.index ? geo.toNonIndexed() : geo.clone();
      for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(key)) g.deleteAttribute(key);
      g.clearGroups();
      const n = g.attributes.position.count;
      if (!g.attributes.color || tint) {
        const c = tint ? color.set(tint) : WHITE, old = g.attributes.color?.array, list = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { list[i * 3] = c.r * (old ? old[i * 3] : 1); list[i * 3 + 1] = c.g * (old ? old[i * 3 + 1] : 1); list[i * 3 + 2] = c.b * (old ? old[i * 3 + 2] : 1); }
        g.setAttribute('color', new THREE.BufferAttribute(list, 3));
      }
      g.applyMatrix4(frame.clone().multiply(matrix(at, turn, scale)));
      if (!piles.has(name)) piles.set(name, []);
      piles.get(name).push(g);
    },
    box(name, w, h, d, at, { edge = 0.01, ...o } = {}) { kit.put(name, box(w, h, d, edge, 1), at, o); },
    // Stops people and bullets. at = the middle of its bottom, surface = what bullets know it as. walk = false: only bullets, shot = false: only people, hollow = m, thickness of its walls when bullets may go through
    solid(w, h, d, [x, y, z], surface = 'wood', { walk = true, shot = true, hollow } = {}) {
      const b = new THREE.Box3(new THREE.Vector3(x - w / 2, y, z - d / 2), new THREE.Vector3(x + w / 2, y + h, z + d / 2)).applyMatrix4(frame), limits = { min: b.min.toArray(), max: b.max.toArray() };
      if (walk) person.solid(limits, surface);
      if (!shot) return;
      const size = b.getSize(new THREE.Vector3());
      if (hollow) kit.shape(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).applyMatrix4(frame), new THREE.Vector3(), surface, 0, { hollow });   // exactly as it is drawn, so that holes are where the thing is
      else kit.shape(new THREE.BoxGeometry(size.x, size.y, size.z), b.getCenter(new THREE.Vector3()), surface);
      if (b.min.y < 3) solids.push([limits, surface]);
    },
    // Another shape that bullets hit, `at` in the world
    shape(geo, at, surface, turn = 0, how = {}) {
      const o = new THREE.Mesh(geo, HIDDEN);
      o.position.copy(at); o.rotation.y = turn;
      scene.add(o); o.updateMatrixWorld();
      blocks.push([o, surface, how]);
    },
    surround(gun) { for (const b of blocks) gun.target(...b); for (const [limits, surface] of solids) gun.solid(limits, surface); },
    // Merges it all. quiet = materials that cast no shadow
    async finish(quiet = []) {
      const rest = pace();
      for (const [name, list] of piles) {
        await rest();
        const o = new THREE.Mesh(mergeGeometries(list), materials[name]);
        o.castShadow = !quiet.includes(name); o.receiveShadow = true; o.name = name;
        o.matrixAutoUpdate = false;
        scene.add(o);
      }
      piles.clear();
    }
  };
  return kit;
}

// Always the same numbers, so the square looks the same every time
export function dice(s) { const next = () => (s = (s * 16807) % 2147483647) / 2147483647; next.of = (a, b) => a + (b - a) * next(); next.pick = list => list[Math.floor(next() * list.length)]; return next; }
