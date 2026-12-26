// The machine of the Defibrillator: a crash cart that it drags behind itself on cables. It charges, then the shock jumps into everything of metal around, and whoever stands beside that is hurt. A bullet into the machine shorts it: all zombies near it are stunned and it never works again.
//   const defib = createDefib(scene, { person, heights, particles, say, hush, onHurt(share, one), onStun(one, s) });   defib.metal = [{ min, max }] of the map;   for (const o of defib.targets) gun.target(o.mesh, 'metal', { marks: 0, onHit: hit => defib.struck(o, hit) }), true = it is shorted now
//   defib.join(one) when it comes, defib.leave(one) when its body is gone;   defib.begins(one) and, JOLT.charges s later, defib.fires(one);   defib.short(one);   every frame: defib.update(dt, live, sees);   defib.tape = how it is drawn, one of the `extras` of a replay
// No lamp is added: the number of lights may not change, see README, Hospital. A shock is one flash and never comes sooner than JOLT.apart after another one, quick flashes are dangerous for people with epilepsy
import * as THREE from 'three';
import { CART, MACHINE, SOCKETS, materials, modelOf } from './defib-model.js';
import { beside, touches, within } from './metal.js';
import { JOLT } from './waves.js';

const { min, max, hypot, atan2, sin, cos, sqrt, exp, random, PI } = Math;
const MANY = 6, ROPE = 1.25, SLACK = 1.75, THICK = 0.0075, BENDS = 14, TURNS = 5, WIRES = MANY * (4 * BENDS + 2 * TURNS), BITS = 1500;   // machines at once, m between it and its cart, length of a cable, its radius, parts of one and of its curve around the body, parts of all arcs
const AGAIN = 0.07, BLUE = [5, 9, 22], FAR = -1000, SMOKES = 6, JERK = 0.2, PULLS = 70, ROLLS = 5, WHEELS = 0.75;   // s after which an arc has another shape, s a broken machine smokes, s between two jerks of who is stunned, how hard the cables pull at the cart and how soon it stops without them, m it rolls from one sound of its wheels to the next
const NONE = { machines: [], arcs: [] }, some = (a, b) => a + random() * (b - a), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * PI)) * 2 * PI; };

export function createDefib(scene, { person, heights, particles, say, hush = () => {}, onHurt = () => {}, onStun = () => {} }) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), size = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), w = new THREE.Vector3(), color = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), made = materials();
  const instanced = (geometry, material, most, casts = false) => { const o = new THREE.InstancedMesh(geometry, material, most); o.count = 0; o.frustumCulled = false; o.raycast = () => {}; o.castShadow = casts; o.receiveShadow = material !== made.shine; scene.add(o); return o; };
  const cart = modelOf('cart').map(([name, geometry]) => instanced(geometry, made[name], MANY, name === 'paint')), glass = cart.find(o => o.material === made.shine), [paddles] = modelOf('paddle').map(([name, g]) => instanced(g, made[name], MANY * 2)), [pads] = modelOf('pads').map(([name, g]) => instanced(g, made[name], MANY));
  const wires = instanced(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), new THREE.MeshStandardMaterial({ color: '#131517', roughness: 0.55 }), WIRES), bits = instanced(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), BITS);
  for (const [o, n] of [[glass, MANY], [bits, BITS]]) for (let i = 0; i < n; i++) o.setColorAt(i, color.setRGB(1, 1, 1));
  // What bullets hit, see puppet.js of the engine: never drawn, it is put where it belongs
  const unseen = new THREE.MeshBasicMaterial({ visible: false }), shapes = { machine: new THREE.BoxGeometry(MACHINE.wide, MACHINE.high, MACHINE.deep).translate(-0.02, CART.high + MACHINE.high / 2, 0.01), cart: new THREE.BoxGeometry(CART.wide, CART.high - 0.14, CART.deep).translate(0, CART.high / 2 + 0.07, 0) };
  const pool = Array.from({ length: MANY }, () => {
    const it = { one: null };
    it.targets = Object.entries(shapes).map(([what, geometry]) => { const mesh = new THREE.Mesh(geometry, unseen); mesh.matrixAutoUpdate = false; mesh.matrixWorld.makeTranslation(0, FAR, 0); return { what, it, mesh }; });
    return it;
  });
  const arcs = [], stunned = new Map();
  let metal = [], apart = 0, now = NONE;
  const of = one => pool.find(it => it.one === one) ?? null, works = one => { const it = of(one); return !!it && !it.broken; };
  const top = it => new THREE.Vector3(it.x, it.y + CART.high + MACHINE.high * 0.8 - it.one.sunk, it.z);
  const free = it => { it.one = null; for (const { mesh } of it.targets) mesh.matrixWorld.makeTranslation(0, FAR, 0); };

  // ---- Electricity ----
  // A crooked way between two places, with a branch. As numbers: [x, y, z, x, y, z, thick] for each part
  function crooked(a, b, r, wild) {
    const parts = [], split = (p, o, n, r, off) => {
      if (!n) { parts.push([p.x, p.y, p.z, o.x, o.y, o.z, r]); return; }
      const c = p.clone().lerp(o, some(0.35, 0.65)).add(v.set(some(-off, off), some(-off, off), some(-off, off)));
      split(p, c, n - 1, r, off * 0.52); split(c, o, n - 1, r, off * 0.52);
      if (n === 3 && random() < 0.7) split(c, c.clone().add(w.subVectors(o, p).multiplyScalar(some(0.15, 0.3))).add(v.set(some(-off, off), some(-off, off * 0.4), some(-off, off)).multiplyScalar(2)), 2, r * 0.5, off * 0.4);
    };
    split(a, b, 4, r, a.distanceTo(b) * wild);
    return parts;
  }
  const arc = (a, b, { r = 0.0035, wild = 0.13, power = 1, life = 0.16, late = 0 } = {}) => { if (arcs.length < 90) arcs.push({ a: a.clone(), b: b.clone(), r, wild, power, life, age: -late, next: 0, parts: [] }); };
  // Somewhere on the outside of a box, mostly at its upper edges, where one sees it
  function spot({ min: a, max: b }, to = new THREE.Vector3()) {
    to.set(some(a.x, b.x), random() < 0.65 ? b.y : some(max(a.y, b.y - 0.6), b.y), some(a.z, b.z));
    if (random() < 0.5) to.x = random() < 0.5 ? a.x : b.x; else to.z = random() < 0.5 ? a.z : b.z;
    return to;
  }
  // From one place on it to another not far away
  function crawl(box, power, life) { const a = spot(box), b = spot(box); const far = a.distanceTo(b), k = min(1, 0.7 / (far || 1)); b.lerpVectors(a, b, k); arc(a, b, { r: 0.0042 * (0.6 + 0.5 * power), wild: 0.2, power, life }); }
  function sparks(at, n, { fast = 3, hot = [12, 6, 1.6], fall = 9.8 } = {}) { for (let i = 0; i < n; i++) { const u = random() * 6.3, s = fast * some(0.3, 1); particles.emit({ at: at.clone(), speed: new THREE.Vector3(cos(u) * s, some(0, 1.2) * fast * 0.8, sin(u) * s), life: some(0.2, 0.6), size: [0.009, 0.003], color: hot, opacity: 0, shape: 'spark', stretch: 0.02, fade: 0.6, drag: 1.5, fall, floor: 0 }); } }
  const glow = (at, wide, life, k = 1) => particles.emit({ at: at.clone(), speed: new THREE.Vector3(), life, size: [wide, wide * 0.6], color: [0.5 * k, 0.95 * k, 2.4 * k], opacity: 0, shape: 'dot', fade: 1.4 });

  // ---- What it does ----
  // Metal that the shock would reach from there, nothing behind a wall
  function around(at) {
    return within(metal, at, JOLT.reach).filter(o => {
      const x = max(o.min.x, min(o.max.x, at.x)), z = max(o.min.z, min(o.max.z, at.z)), y = min(o.max.y, at.y + 1), far = hypot(at.x - x, at.z - z) || 1, k = 0.03 / far;
      return heights.sight(at.x, at.y + 1.3, at.z, x + (at.x - x) * k, y, z + (at.z - z) * k);
    });
  }
  function stops(it) { if (it.t === null) return; it.t = null; it.hot = []; hush(); }
  const defib = {
    get targets() { return pool.flatMap(it => it.targets); }, set metal(list) { metal = list; }, get metal() { return metal; }, works,
    get machines() { return pool.filter(it => it.one); },   // for tests
    join(one) {
      const it = pool.find(it => !it.one) ?? pool.find(it => it.one.limp);
      if (!it) return false;
      const { x, y, z } = one.position, s = sin(one.yaw), c = cos(one.yaw);
      Object.assign(it, { one, x: x + s * ROPE * 0.95, y, z: z + c * ROPE * 0.95, yaw: one.yaw, way: [], broken: false, t: null, hot: [], full: 0, smoke: 0, crackle: 0, fast: 0, leans: 0, rolled: random() * WHEELS, lean: 0, seed: random() * 9 });
      return true;
    },
    leave(one) { const it = of(one); if (it) { stops(it); free(it); } stunned.delete(one); },
    // Whether it is worth it for the one at p: they are near metal that it reaches, or near to it
    tempts(one, p) { return apart <= 0 && works(one) && (hypot(p.x - one.position.x, p.z - one.position.z) < JOLT.own || touches(around(one.position), p, JOLT.tempts)); },
    begins(one) {
      const it = of(one);
      if (!it || it.broken) return;
      it.t = 0; it.hot = around(one.position); apart = JOLT.charges + JOLT.apart;
      say('defib-charge', { force: 1 }, top(it));
    },
    // The shock is there. In every game it is felt by the player of that game
    fires(one) {
      const it = of(one);
      if (!it || it.broken || it.t === null) return;
      const { hot } = it, from = ['hand_L', 'hand_R'].filter(p => !one.gone.has(p)).map(p => new THREE.Vector3(0, -0.18, -0.02).applyMatrix4(one.frames[p])), p = person.position;
      if (!from.length) from.push(new THREE.Vector3().setFromMatrixPosition(one.frames.chest));
      it.t = null; it.hot = []; it.full = 1; apart = JOLT.apart;
      hot.sort((a, b) => beside(a, p.x, p.z) - beside(b, p.x, p.z)).slice(0, 12).forEach((box, i) => {
        const to = spot(box), long = { life: some(0.26, 0.36), power: 1.6 };
        arc(from[i % from.length], to, { r: 0.0058, ...long });
        for (let k = 0; k < 3; k++) crawl(box, 1.3, some(0.25, 0.45));
        sparks(to, 7, { hot: [6, 9, 18] }); glow(to, 0.55, 0.3, 0.7);
      });
      for (let i = 0; i < 2; i++) arc(from[0], v.set(one.position.x + some(-0.5, 0.5), one.position.y + 0.02, one.position.z + some(-0.5, 0.5)).clone(), { power: 1.3, life: 0.3 });
      glow(from[0], 0.9, 0.3);
      say('defib-shock', { force: 1 }, from[0]);
      const near = hypot(p.x - one.position.x, p.z - one.position.z) < JOLT.own && Math.abs(p.y - one.position.y) < 1.6;
      if (!near && !touches(hot, p, JOLT.near)) return;
      const chest = new THREE.Vector3(p.x, p.y + person.height * 0.6, p.z), box = near ? null : hot.find(o => touches([o], p, JOLT.near));
      arc(box ? new THREE.Vector3(max(box.min.x, min(box.max.x, p.x)), min(box.max.y, p.y + 1), max(box.min.z, min(box.max.z, p.z))) : from[0], chest, { r: 0.004, power: 1.4, life: 0.3 });
      onHurt(JOLT.harm, one);
    },
    // A bullet met one of the targets. true = this one shorted it
    struck({ it, what }, { point, normal }) {
      sparks(point.clone().addScaledVector(normal, 0.01), what === 'machine' ? 14 : 6);
      say('defib-hit', { force: 1 }, point);
      return what === 'machine' && !!it.one && !it.broken && it.one;
    },
    // quiet = it was broken before this game knew of it
    short(one, live = [], quiet = false) {
      const it = of(one);
      if (!it || it.broken) return;
      stops(it); it.broken = true; it.full = 0;
      if (quiet) return;
      it.smoke = SMOKES; it.lean = 0.16;
      const at = top(it), near = o => hypot(o.position.x - it.x, o.position.z - it.z) < JOLT.stuns && Math.abs(o.position.y - it.y) < 2;
      sparks(at, 60, { fast: 5 }); glow(at, 1.2, 0.35, 1.2);
      for (let i = 0; i < 5; i++) particles.emit({ at: at.clone(), speed: new THREE.Vector3(some(-0.8, 0.8), some(0.5, 1.4), some(-0.8, 0.8)), life: some(0.8, 1.5), size: [0.2, 0.9], color: [0.14, 0.14, 0.15], opacity: 0.3, rise: 0.2, fade: 1.2, drag: 3, lit: true });
      for (let i = 0; i < 3; i++) arc(at, at.clone().add(v.set(some(-0.9, 0.9), -CART.high - MACHINE.high * 0.75, some(-0.9, 0.9))), { r: 0.004, life: 0.3 });
      say('defib-short', { force: 1 }, at);
      for (const o of live) if (near(o)) {
        for (let i = 0; i < 2; i++) arc(at, v.set(some(-0.15, 0.15), some(0, 0.2), -0.1).applyMatrix4(o.frames.chest).clone(), { r: 0.005, life: some(0.25, 0.4), power: 1.4 });
        const lasts = o.data.kind.boss ? JOLT.boss : JOLT.lasts;
        stunned.set(o, { left: lasts, jerk: 0 }); onStun(o, lasts);
      }
    },
    clear() { for (const it of pool) if (it.one) { stops(it); free(it); } stunned.clear(); apart = 0; defib.tidy(); now = NONE; draw(NONE); },
    tidy() { arcs.length = 0; for (const it of pool) it.smoke = 0; },
    // sees(one) = whether anything of it can be seen from where the player is, null = always
    update(dt, live, sees = null) {
      apart -= dt;
      for (const it of pool) if (it.one) {
        follow(it, dt); charges(it, dt);
        m.compose(v.set(it.x, it.y - it.one.sunk, it.z), q.setFromEuler(e.set(it.lean, it.yaw, 0)), size);
        for (const { mesh } of it.targets) mesh.matrixWorld.copy(m);
      }
      for (const [one, o] of stunned) {
        if ((o.left -= dt) <= 0 || !live.includes(one)) { stunned.delete(one); continue; }
        if ((o.jerk -= dt) > 0) continue;
        o.jerk = JERK * some(0.7, 1.4);
        const parts = ['head', 'arm_L', 'arm_R', 'hand_L', 'hand_R', 'thigh_L', 'shin_R'].filter(p => !one.gone.has(p)), at = () => new THREE.Vector3(0, some(-0.12, 0.1), -0.08).applyMatrix4(one.frames[parts[Math.floor(random() * parts.length)] ?? 'chest']);
        one.hit(random() < 0.6 ? 'chest' : 'head', v.set(some(-1, 1), 0, some(-1, 1)).normalize().clone(), 0.45);
        arc(at(), at(), { r: 0.002, wild: 0.25, power: 0.8, life: 0.12 });
      }
      for (let i = arcs.length - 1; i >= 0; i--) {
        const o = arcs[i];
        if ((o.age += dt) > o.life) { arcs.splice(i, 1); continue; }
        if (o.age >= 0 && (o.next -= dt) <= 0) { o.next = AGAIN; o.parts = crooked(o.a, o.b, o.r, o.wild); }
      }
      now = !arcs.length && !pool.some(it => it.one) ? NONE : {
        machines: pool.filter(it => it.one).map(it => ({ at: [it.x, it.y - it.one.sunk, it.z, it.lean, it.yaw], floor: it.y, full: it.broken ? -1 : it.full, seed: it.seed, dead: it.one.limp, seen: !sees || sees(it.one) || sees({ position: it, scale: 1 }), chest: it.one.frames.chest.clone(), hands: ['hand_L', 'hand_R'].map(p => it.one.gone.has(p) ? null : it.one.frames[p].clone()) })),
        arcs: arcs.filter(o => o.age >= 0).map(o => ({ parts: o.parts, k: o.power * min(1, (1 - o.age / o.life) * 2.5) }))
      };
      draw(now, true);
    },
    tape: { take: () => now, copy: moment => moment, show: a => draw(a) }
  };

  // The cart goes where its owner went, so it never cuts a corner. The cables pull at it like springs: its owner hauls it by every step, it rolls after them and slows down again
  function follow(it, dt) {
    const { one, way } = it, at = one.position, last = way.at(-1) ?? it;
    if (it.lean > 0.05) it.lean += (0.05 - it.lean) * (1 - exp(-dt * 7));
    if (one.limp) return;
    if (hypot(at.x - last.x, at.z - last.z) > 0.12) way.push({ x: at.x, y: at.y, z: at.z });
    const chest = one.frames.chest.elements, far = hypot(at.x - it.x, at.z - it.z), ahead = -((chest[12] - at.x) * sin(one.yaw) + (chest[14] - at.z) * cos(one.yaw)), tight = far - ROPE + 1.5 * (ahead - (it.leans += (ahead - it.leans) * (1 - exp(-dt * 1.5))));   // how the trunk surges with the steps
    it.fast = max(0, it.fast + (tight > 0 ? tight * PULLS * dt : 0)) * exp(-dt * ROLLS);
    let much = min(max(it.fast * dt, far - ROPE - 0.3), max(0, far - ROPE + 0.2), 1);
    const x0 = it.x, z0 = it.z;
    while (much > 1e-4 && way.length) {
      const to = way[0], far = hypot(to.x - it.x, to.z - it.z);
      if (far <= much) { it.x = to.x; it.z = to.z; it.y = to.y; way.shift(); much -= far; continue; }
      const k = much / far; it.x += (to.x - it.x) * k; it.z += (to.z - it.z) * k; it.y += (to.y - it.y) * k; much = 0;
    }
    if (way.length > 60) way.shift();
    if ((it.rolled += hypot(it.x - x0, it.z - z0)) > WHEELS) { it.rolled = 0; say('defib-roll', { force: min(1, 0.45 + it.fast * 0.35) }, new THREE.Vector3(it.x, it.y + 0.1, it.z)); }
    if (hypot(it.x - x0, it.z - z0) > dt * 0.1) it.yaw += turnTo(it.yaw, atan2(-(at.x - it.x), -(at.z - it.z))) * (1 - exp(-dt * 5));
  }
  function charges(it, dt) {
    const { one } = it;
    if (it.smoke > 0) { it.smoke -= dt; if (random() < dt * 9) particles.emit({ at: top(it), speed: new THREE.Vector3(some(-0.1, 0.1), 0.5, some(-0.1, 0.1)), life: 1.4, size: [0.07, 0.4], color: [0.1, 0.1, 0.1], opacity: 0.2, rise: 0.2, fade: 1.2, drag: 1, lit: true }); if (random() < dt * 3) sparks(top(it), 5, { fast: 1.6 }); }
    if (it.t === null) { it.full = max(it.broken ? 0 : 0.12, it.full - dt * 1.6); return; }
    if (one.limp || one.down || !one.striking) { stops(it); return; }
    it.t += dt; it.full = min(1, it.t / JOLT.charges);
    // Metal that will be live crackles, more and more
    if ((it.crackle -= dt) > 0) return;
    it.crackle = 0.11 - 0.06 * it.full;
    for (const box of it.hot) if (random() < 0.5 + 0.5 * it.full) { crawl(box, 0.5 + 0.6 * it.full, some(0.12, 0.22)); if (random() < 0.3 * it.full) sparks(spot(box), 2, { fast: 1.2, hot: [6, 9, 18] }); }
    const [a, b] = ['hand_L', 'hand_R'].map(p => one.gone.has(p) ? null : new THREE.Vector3(0, -0.185, -0.02).applyMatrix4(one.frames[p]));
    if (a && b) arc(a, b, { r: 0.0022 + 0.0014 * it.full, power: 0.5 + 0.7 * it.full, life: 0.1 });
    arc(top(it), new THREE.Vector3(some(-0.1, 0.1), some(0, 0.15), 0.1).applyMatrix4(one.frames.chest), { r: 0.002, power: 0.5 * it.full, life: 0.1 });
  }

  // ---- How it looks ----
  // A round bar from a to b into place i of an InstancedMesh
  function bar(o, i, ax, ay, az, bx, by, bz, r) {
    const long = hypot(bx - ax, by - ay, bz - az) || 1e-5;
    q.setFromUnitVectors(UP, v.set((bx - ax) / long, (by - ay) / long, (bz - az) / long));
    o.setMatrixAt(i, m.compose(v.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), q, w.set(r, long * 1.04, r)));
  }
  // A cable hangs between two places, as deep as it is long, and lies on the floor when it gets there
  function hang(a, b, floor, seed, from) {
    const far = a.distanceTo(b), deep = sqrt(max(0, 0.375 * far * (SLACK - far))) + 0.04, side = 0.06 * sin(seed * 7), nx = -(b.z - a.z) / (far || 1), nz = (b.x - a.x) / (far || 1), low = floor + THICK + 0.004 * (seed % 1);
    let x = a.x, y = a.y, z = a.z, i = from;
    for (let n = 1; n <= BENDS && i < WIRES; n++) {
      const t = n / BENDS, off = side * sin(t * PI * 2) + 0.05 * sin(t * PI) * sin(seed * 3), u = a.x + (b.x - a.x) * t + nx * off, f = max(min(low, b.y), a.y + (b.y - a.y) * t - 4 * deep * t * (1 - t)), g = a.z + (b.z - a.z) * t + nz * off;
      bar(wires, i++, x, y, z, u, f, g, THICK); x = u; y = f; z = g;
    }
    return i;
  }
  // Around a corner in a curve
  function bent(a, corner, b, from) {
    let x = a.x, y = a.y, z = a.z, i = from;
    for (let n = 1; n <= TURNS && i < WIRES; n++) { const t = n / TURNS, p = (1 - t) ** 2, r = 2 * t * (1 - t), k = t * t, u = a.x * p + corner.x * r + b.x * k, f = a.y * p + corner.y * r + b.y * k, g = a.z * p + corner.z * r + b.z * k; bar(wires, i++, x, y, z, u, f, g, THICK); x = u; y = f; z = g; }
    return i;
  }
  const spare = new THREE.Vector3(), other = new THREE.Vector3(), third = new THREE.Vector3(), place = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  function draw({ machines, arcs }, hides = false) {
    let n = 0, hands = 0, line = 0, bit = 0;
    for (const it of machines) {
      if (hides && !it.seen) continue;
      const [x, y, z, lean, yaw] = it.at;
      place.compose(v.set(x, y, z), q.setFromEuler(e.set(lean, yaw, 0)), one);
      for (const o of cart) o.setMatrixAt(n, place);
      pads.setMatrixAt(n, it.chest);
      const k = it.full < 0 || it.dead ? 0.02 : 0.5 + 5 * it.full ** 2; glass.setColorAt(n++, color.setRGB(k, k, k * (1 + max(0, it.full))));
      for (const h of it.hands) if (h) paddles.setMatrixAt(hands++, h);
      // Two cables to the chest go around the body, two to the hands
      const ends = [[-0.1, 0.1, -1], [0.105, -0.03, 1]].map(([u, h, s]) => [spare.set(u, h, -0.182), other.set(s * 0.24, h - 0.16, -0.02)].map(p => p.applyMatrix4(it.chest).clone()));
      ends.forEach(([from, side], i) => { const to = third.set(...SOCKETS[i ? 3 : 0]).applyMatrix4(place), far = side.distanceTo(to) || 1, end = other.copy(side).lerp(to, min(1, 0.13 / far)); end.y -= 0.12; line = bent(from, side, end, line); line = hang(end, to, it.floor, it.seed + i, line); });
      it.hands.forEach((h, i) => { if (h) line = hang(spare.set(0, -0.12, 0.03).applyMatrix4(h), third.set(...SOCKETS[1 + i]).applyMatrix4(place), it.floor, it.seed + 2 + i, line); });
    }
    for (const { parts, k } of arcs) for (const [ax, ay, az, bx, by, bz, r] of parts) { if (bit >= BITS) break; bar(bits, bit, ax, ay, az, bx, by, bz, r); bits.setColorAt(bit++, color.setRGB(BLUE[0] * k, BLUE[1] * k, BLUE[2] * k)); }
    const all = [...cart.map(o => [o, n]), [pads, n], [paddles, hands], [wires, line], [bits, bit]];
    for (const [o, many] of all) { if (many || o.count) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } o.count = many; }
  }
  return defib;
}
