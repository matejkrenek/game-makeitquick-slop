// What a spitter spits: a lump of acid that flies in an arc, burns whom it hits, and stays on the ground for a while as a pool nobody wants to stand in.
//   const acid = createAcid(scene, { walls: person.walls, heights, particles: blood.particles, onHit(harm, one), say }); acid.throw(one, from, to, harm);   every frame: acid.update(dt, person, onBurn);   acid.tape = how it is drawn, one of the `extras` of a replay (3d/replay.js of the engine)
import * as THREE from 'three';
import { rough } from 'engine';
import { SPIT } from './waves.js';

const { max, min, hypot, random, PI } = Math, FLYING = 12, POOLS = 10, GREEN = [0.42, 0.75, 0.05], MIST = [0.3, 0.42, 0.06], FALL = 9.8;

export function createAcid(scene, { walls, heights, particles, onHit, say }) {
  const lumps = [], pools = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), size = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), still = new THREE.Quaternion();
  const instanced = (geo, material, most) => { const o = new THREE.InstancedMesh(geo, material, most); o.count = 0; o.frustumCulled = false; o.raycast = () => {}; scene.add(o); return o; };
  const drops = instanced(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#7fa51c', emissive: '#5f8a0a', emissiveIntensity: 0.7, roughness: 0.15 }), FLYING);
  const flat = instanced(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: '#56741a', emissive: '#3c5a05', emissiveIntensity: 0.18, roughness: 0.12, transparent: true, depthWrite: false, alphaMap: puddle(), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), POOLS);
  flat.receiveShadow = true;
  const inside = p => walls.some(({ min: a, max: b }) => p.x > a.x && p.x < b.x && p.y > a.y && p.y < b.y && p.z > a.z && p.z < b.z);
  const puff = (at, n, { spread = 1, up = 1, life = 0.6 } = {}) => {
    for (let i = 0; i < n; i++) particles.emit({ at: at.clone(), speed: new THREE.Vector3((random() - 0.5) * 3 * spread, random() * 2 * up, (random() - 0.5) * 3 * spread), life: life * (0.5 + random() * 0.6), size: [0.01 + random() * 0.012, 0.004], color: GREEN, opacity: 0.9, shape: 'dot', stretch: 0.012, fade: 0.4, drag: 1.5, fall: FALL, lit: true, floor: 0 });
    for (let i = 0; i < n / 5; i++) particles.emit({ at: at.clone(), speed: new THREE.Vector3((random() - 0.5) * spread, random() * 0.5 * up, (random() - 0.5) * spread), life: life * (1 + random()), size: [0.06, 0.3 + random() * 0.25], color: MIST, opacity: 0.22, rise: 0.25, fade: 1.2, drag: 3, lit: true });
  };
  // y = of the ground or of the thing it lands on
  function land(p, y = 0) {
    p.y = y;
    if (pools.length >= POOLS) pools.shift();
    pools.push({ at: p.clone(), turn: random() * 6, age: 0, smoke: 0 });
    puff(p.setY(y + 0.05), 22, { spread: 1.3, up: 1.2 });
    say('acid-land', { force: 1 }, p);
  }
  function draw(lumps, pools) {
    drops.count = lumps.length;
    lumps.forEach((l, i) => { const long = 1.35 + 0.15 * Math.sin(l.age * 30); drops.setMatrixAt(i, m.compose(l.at, q.setFromUnitVectors(UP, v.copy(l.v).normalize()), size.set(0.06, 0.06 * long, 0.06))); });
    flat.count = pools.length;
    pools.forEach((o, i) => { const k = SPIT.wide * min(1, 0.35 + o.age * 3) * (1 - max(0, o.age - SPIT.stays)); flat.setMatrixAt(i, m.compose(v.copy(o.at).setY(o.at.y + 0.018 + i * 0.0006), still.setFromAxisAngle(UP, o.turn), size.set(k, 1, k))); });
    drops.instanceMatrix.needsUpdate = flat.instanceMatrix.needsUpdate = true;
  }
  const NONE = { lumps: [], pools: [] };
  const tape = {
    take: () => lumps.length || pools.length ? { lumps: lumps.map(l => ({ at: l.at.clone(), v: l.v.clone(), age: l.age })), pools: pools.map(({ at, turn, age }) => ({ at, turn, age })) } : NONE,
    copy: moment => moment, show: a => draw(a.lumps, a.pools)
  };
  return {
    pools, lumps, puff, tape,
    throw(one, from, to, harm) {
      if (lumps.length >= FLYING) return;
      const far = hypot(to.x - from.x, to.z - from.z), t = max(0.12, far / SPIT.speed);
      lumps.push({ one, harm, age: 0, at: from.clone(), v: new THREE.Vector3((to.x - from.x) / t, (to.y - from.y) / t + FALL * t / 2, (to.z - from.z) / t) });
      puff(from, 8, { spread: 0.5, up: 0.5, life: 0.35 });
    },
    // onBurn(harm) = the player stands in it
    update(dt, person, onBurn) {
      const p = person.position;
      for (let i = lumps.length - 1; i >= 0; i--) {
        const l = lumps[i];
        l.age += dt; l.v.y -= FALL * dt; l.at.addScaledVector(l.v, dt);
        if (dt && random() < 0.8) particles.emit({ at: l.at.clone(), speed: l.v.clone().multiplyScalar(0.25), life: 0.35, size: [0.012, 0.004], color: GREEN, opacity: 0.8, shape: 'dot', fade: 0.4, fall: FALL, lit: true, floor: 0 });
        const y = max(p.y + 0.2, min(p.y + person.height, l.at.y));
        if (hypot(l.at.x - p.x, l.at.z - p.z) < 0.42 && Math.abs(l.at.y - y) < 0.3) { puff(l.at, 12); say('acid-land', { force: 1 }, l.at); onHit(l.harm, l.one); land(v.copy(p), heights.top(p.x, p.z, p.y + 0.1, 0.2)); lumps.splice(i, 1); } else if (l.at.y < 0.04) { land(l.at); lumps.splice(i, 1); } else if (inside(l.at)) { const top = heights.top(l.at.x, l.at.z, l.at.y + 0.3, 0.01); if (l.v.y < 0 && top > l.at.y) { land(l.at, top); lumps.splice(i, 1); continue; } puff(l.at, 18); say('acid-land', { force: 0.7 }, l.at); lumps.splice(i, 1); } else if (l.age > 4) lumps.splice(i, 1);
      }
      let burns = false;
      for (let i = pools.length - 1; i >= 0; i--) {
        const o = pools[i];
        o.age += dt;
        if (o.age > SPIT.stays + 1) { pools.splice(i, 1); continue; }
        if (o.age < SPIT.stays) {
          if (Math.abs(p.y - o.at.y) < 0.2 && hypot(o.at.x - p.x, o.at.z - p.z) < SPIT.wide + 0.1) burns = true;
          if ((o.smoke -= dt) < 0) { o.smoke = 0.12 + random() * 0.2; const a = random() * 6.3, r = random() * SPIT.wide * 0.8; particles.emit({ at: v.set(o.at.x + Math.cos(a) * r, o.at.y + 0.05, o.at.z + Math.sin(a) * r).clone(), speed: new THREE.Vector3(0, 0.25, 0), life: 1.1, size: [0.05, 0.35], color: MIST, opacity: 0.16, rise: 0.2, fade: 1.2, drag: 1, lit: true }); }
        }
      }
      if (burns) onBurn(SPIT.burns * dt);
      draw(lumps, pools);
    },
    clear() { lumps.length = pools.length = drops.count = flat.count = 0; }
  };
}
// How much of it is where, white = all: a splash with drops around it
function puddle(all = 128) {
  const data = new Uint8Array(all * all * 4), edge = rough('acid', 7, 7, 3);
  for (let j = 0; j < all; j++) for (let i = 0; i < all; i++) {
    const x = (i + 0.5) / all * 2 - 1, y = (j + 0.5) / all * 2 - 1, r = hypot(x, y), a = Math.atan2(y, x) / (PI * 2) + 0.5, k = max(0, min(1, (0.62 + 0.62 * (edge(a, 0.3) - 0.5) - r) / 0.1)), n = (j * all + i) * 4;
    data[n] = data[n + 1] = data[n + 2] = k * (215 + 40 * edge(x * 0.5 + 0.5, y * 0.5 + 0.5)); data[n + 3] = 255;
  }
  const t = new THREE.DataTexture(data, all, all);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
