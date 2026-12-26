// The crate that is opened on the page Crates (menu/crates.js): it stands in the lane of the range. When it is opened it shakes, becomes better and better in its colour, and what is in it rises over it. Times are in collection/opening.js.
//   const crate = createCrate(stage, { play, fade, onShown }); crate.show(true); crate.look(dt) every picture of that screen; crate.open(item); crate.knock(); crate.skip(); crate.close()
import * as THREE from 'three';
import { box } from 'engine';
import { KNOCK, planOf } from '../collection/opening.js';
import { TIERS } from '../collection/tiers.js';
import { createSurfaces } from '../range/surfaces.js';
import { buildThing } from './thing.js';

const { sin, cos, exp, min, max, tan, random, PI } = Math;
const PLACE = [0, 0, -5.4], EYE = [1.28, 3.25], LOOK = 0.42, FOV = 30, ASIDE = 104;   // m, height of the eyes and how far they are, what they look at, degrees, how far on the right the crate is in game pixels
const W = 0.92, H = 0.34, D = 0.5, LID = 0.11, WALL = 0.03;                             // m
const OVER = 1.02, ROOM = [1.05, 0.62];                                           // m, where the thing hangs and how large it may be
const LAMPS = [{ at: [1.5, 2.6, 2.3], power: 40 }, { at: [-1.7, 2.3, -0.7], power: 46 }];   // two lamps of the lane, as in showcase.js
const SPARKS = 360, RINGS = 3;
const FACING = { weapon: PI / 2, finish: PI / 2, sight: 0.6, muzzle: PI / 2 - 0.4, grip: PI / 2 - 0.3, rail: PI / 2 - 0.6, gloves: 0.25 };      // how the thing is turned to the eyes at the end, radians

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const round = (...stops) => canvas(256, 256, (g, w) => { const f = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (const [at, a] of stops) f.addColorStop(at, `rgba(255,255,255,${a})`); g.fillStyle = f; g.fillRect(0, 0, w, w); });
const rays = () => canvas(512, 512, (g, w) => {
  g.translate(w / 2, w / 2);
  for (let i = 0; i < 18; i++) {
    const wide = 0.05 + (i * 0.37 % 1) * 0.09, long = w / 2 * (0.7 + (i * 0.61 % 1) * 0.3), f = g.createRadialGradient(0, 0, 0, 0, 0, long);
    f.addColorStop(0, 'rgba(255,255,255,.55)'); f.addColorStop(0.35, 'rgba(255,255,255,.22)'); f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, long, i * PI / 9 - wide, i * PI / 9 + wide); g.fill();
  }
});

// play(id, values) = a sound, fade(id) = the rest of it goes silent, onShown() = the name of the thing may be seen now
export function createCrate({ scene, camera, picture, senses }, { play = () => {}, fade = () => {}, onShown = () => {} } = {}) {
  const m = createSurfaces(), root = new THREE.Group(), crate = new THREE.Group(), lid = new THREE.Group(), pivot = new THREE.Group(), inner = new THREE.Group(), v = new THREE.Vector3(), white = new THREE.Color('#ffeedd');
  const tone = new THREE.Color(TIERS[0].colour), wanted = tone.clone(), paint = new THREE.Color(TIERS[0].tint), painted = paint.clone();
  const shell = m.paint.clone(), light = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveIntensity: 1, roughness: 0.4 });
  const lamps = scene.children.filter(o => o.isSpotLight && o.position.z < -3).slice(0, LAMPS.length).map((lamp, i) => ({ lamp, ...LAMPS[i], home: [lamp.position.clone(), lamp.target.position.clone(), lamp.intensity, lamp.color.clone()] }));
  root.position.set(...PLACE); root.visible = false;
  scene.add(root);
  root.add(crate, pivot); pivot.add(inner);

  // --- The crate: painted walls in a frame of black steel, light shines out of the seam under the lid and between the ribs
  const put = (geo, mat, x, y, z, parent = crate) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = mat !== light; parent.add(o); return o; };
  put(box(W, 0.03, D, 0.006), shell, 0, 0.035, 0);
  for (const s of [-1, 1]) {
    put(box(W, H - 0.03, WALL, 0.008), shell, 0, 0.02 + H / 2, s * (D - WALL) / 2);
    put(box(WALL, H - 0.03, D, 0.008), shell, s * (W - WALL) / 2, 0.02 + H / 2, 0);
    put(box(0.018, 0.05, 0.2, 0.006), m.black, s * (W / 2 + 0.022), H * 0.62, 0);   // handles
    for (const e of [-1, 1]) {
      put(box(0.062, H + 0.012, 0.062, 0.008), m.black, s * (W / 2 - 0.022), 0.012 + H / 2, e * (D / 2 - 0.022));
      put(box(0.07, 0.02, 0.07, 0.004), m.rubber, s * (W / 2 - 0.03), 0.01, e * (D / 2 - 0.03));
      put(box(0.03, 0.03, 0.03, 0.004), m.black, s * (W / 2 + 0.012), H * 0.62, e * 0.085);
    }
    put(box(0.05, H - 0.02, 0.026, 0.006), m.black, s * 0.2, 0.02 + H / 2, D / 2 + 0.002);
    put(box(0.012, H - 0.09, 0.012, 0.004), light, s * 0.2, 0.02 + H / 2, D / 2 + 0.014);
    put(box(W + 0.004, 0.016, 0.012, 0.004), light, 0, H + 0.013, s * (D / 2 - 0.006));
    put(box(0.012, 0.016, D, 0.004), light, s * (W / 2 - 0.004), H + 0.013, 0);
  }
  const inside = put(box(W - 0.07, 0.01, D - 0.07, 0), light, 0, H - 0.03, 0);
  lid.position.set(0, H + 0.022, -D / 2);
  crate.add(lid);
  put(box(W, LID, D, 0.014, 3), shell, 0, LID / 2, D / 2, lid);
  for (const s of [-1, 1]) {
    put(box(0.05, LID + 0.012, D + 0.012, 0.008), m.black, s * 0.2, LID / 2, D / 2, lid);
    put(box(0.014, 0.01, D * 0.62, 0.004), light, s * 0.2, LID + 0.007, D / 2, lid);
    put(box(0.062, LID + 0.01, 0.062, 0.008), m.black, s * (W / 2 - 0.022), LID / 2, D - 0.022, lid);
    put(box(0.062, LID + 0.01, 0.062, 0.008), m.black, s * (W / 2 - 0.022), LID / 2, 0.022, lid);
  }
  const latches = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.33, 0.03, D + 0.006); lid.add(g); put(box(0.07, 0.1, 0.018, 0.005), m.brushed, 0, -0.045, 0.004, g); put(box(0.04, 0.03, 0.02, 0.004), m.black, 0, -0.078, 0.01, g); return g; });

  // --- Light in the air: nothing of it is lit, so it costs only where it is seen
  const glowing = (map, more) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, ...more });
  const dot = round([0, 1], [0.25, 0.7], [1, 0]), soft = round([0, 0.6], [0.4, 0.2], [1, 0]), hoop = round([0, 0], [0.72, 0], [0.9, 0.9], [1, 0]);
  const flat = (map, size) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), glowing(map)); root.add(o); return o; };
  const halo = flat(soft, 2.3), star = flat(rays(), 2.5), rings = Array.from({ length: RINGS }, () => Object.assign(flat(hoop, 1), { age: 9 }));
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), glowing(canvas(128, 128, (g, w, h) => {   // wider and weaker to the top, without edges
    for (let y = 0; y < h; y++) { const up = 1 - y / h, half = w * (0.16 + 0.3 * up), f = g.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0), a = 0.8 * (1 - up) ** 1.6; f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.5, `rgba(255,255,255,${a})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(w / 2 - half, y, half * 2, 1); }
  })));
  beam.position.set(0, H + 1.08, -0.12);
  root.add(beam);
  const sparks = { at: new Float32Array(SPARKS * 3), colour: new Float32Array(SPARKS * 3), list: Array.from({ length: SPARKS }, () => ({ left: 0, long: 1, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, fall: 1, r: 1, g: 1, b: 1 })), next: 0 };
  const cloud = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.034, map: dot, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  cloud.geometry.setAttribute('position', new THREE.BufferAttribute(sparks.at, 3)); cloud.geometry.setAttribute('color', new THREE.BufferAttribute(sparks.colour, 3));
  cloud.frustumCulled = false; root.add(cloud);

  function spark(x, y, z, vx, vy, vz, long, fall, pale = random() * 0.6) {
    const p = sparks.list[sparks.next]; sparks.next = (sparks.next + 1) % SPARKS;
    Object.assign(p, { x, y, z, vx, vy, vz, long, left: long, fall, r: wanted.r + (1 - wanted.r) * pale, g: wanted.g + (1 - wanted.g) * pale, b: wanted.b + (1 - wanted.b) * pale });
  }
  // Out of the seam to all sides
  function burst(n, power, up = 1.6) {
    for (let i = 0; i < n; i++) { const a = random() * PI * 2, k = power * (0.4 + random()); spark(cos(a) * W / 2, H, sin(a) * D / 2, cos(a) * k, up * (0.3 + random()), sin(a) * k, 0.5 + random() * 0.7, 3.2); }
  }
  function ring(size, height = 0.02, flatOnFloor = true) {
    const o = rings.reduce((a, b) => a.age > b.age ? a : b);
    Object.assign(o, { age: 0, size }); o.position.set(0, height, 0); o.rotation.set(flatOnFloor ? -PI / 2 : 0, 0, 0); o.material.color.copy(wanted);
  }

  // --- What goes on
  let on = false, time = 0, plan = null, at = 0, step = 0, tier = 0, asked = 0, waits = false, charging = null, hush = false, opened = -1, shown = false, open = 0, flash = 0, jolt = 0, spin = 0, fallen = 1, rattle = 0, facing = 0, still = 1;
  function become(n, now = false) { tier = n; wanted.set(TIERS[n].colour); painted.set(TIERS[n].tint); if (now) { tone.copy(wanted); paint.copy(painted); } }
  // How much of the shaking and flashing the player wants, Screen shake in Settings
  const much = () => ({ full: 1, mild: 0.5, off: 0.12 })[senses?.level] ?? 1;
  function reset() {
    plan = charging = null; at = step = open = flash = jolt = spin = 0; hush = shown = false; opened = -1; fallen = 1;
    become(0, true); inner.clear(); pivot.visible = false;
    for (const p of sparks.list) p.left = 0;
    for (const r of rings) r.age = 9;
  }
  const quiet = () => { charging = null; fade('crate-charge'); };
  const does = {
    land() { fallen = 1; jolt = 0.5; ring(1.6); play('crate-land', { force: 1 }); },
    charge(e) { charging = { ...e, from: e.at }; rattle = 0; play('crate-charge', { tier: e.tier }); },
    upgrade(e) { quiet(); become(e.tier); flash = 1; jolt = 1; burst(40 + e.tier * 22, 0.9 + e.tier * 0.25, 1.4 + e.tier * 0.25); ring(2 + e.tier * 0.45); play('crate-upgrade', { tier: e.tier }); },
    hush() { quiet(); hush = true; play('crate-hush', {}); },
    open(e) {
      quiet(); hush = false; opened = 0; flash = 1 + e.tier * 0.25; jolt = 0.8 + e.tier * 0.2; pivot.visible = true;
      burst(60 + e.tier * 45, 0.8 + e.tier * 0.22, 2 + e.tier * 0.4); ring(2.2 + e.tier * 0.6); if (e.tier > 2) ring(3.2 + e.tier * 0.5, H);
      play('crate-open', { tier: e.tier }); play('crate-win', { tier: e.tier });
    },
    shown() { shown = true; onShown(); }
  };
  function go(dt) {
    if (!plan || shown) return;
    const next = plan[step];
    // The lid waits for a model that is still on its way: it only shakes a little longer
    if (next.what === 'open' && waits) { at = min(at + dt, next.at - 0.001); return; }
    at += dt;
    while (plan[step] && at >= plan[step].at) { const e = plan[step]; if (e.what === 'open' && waits) return; step++; does[e.what](e); }
  }
  // The thing in the middle of its own group, as large as there is room
  function place(object, kind) {
    const b = new THREE.Box3(), size = new THREE.Vector3();
    facing = FACING[kind] ?? 0.32;
    inner.clear(); inner.position.set(0, 0, 0); inner.scale.setScalar(1);
    object.updateMatrixWorld(true);
    // Skinned meshes as they are in their files
    object.traverse(o => { if (o.isMesh && o.visible) { o.castShadow = false; o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    b.getSize(size); b.getCenter(v);
    const wide = max(size.x * Math.abs(cos(facing)) + size.z * Math.abs(sin(facing)), 0.001), k = min(ROOM[0] / wide, ROOM[1] / size.y, 14);
    inner.add(object); inner.scale.setScalar(k); inner.position.copy(v).multiplyScalar(-k);
  }

  function lamp() { for (const { lamp, home: [from, to, was, colour] } of lamps) { lamp.position.copy(from); lamp.target.position.copy(to); lamp.intensity = was; lamp.color.copy(colour); } }
  function draw(dt) {
    time += dt;
    const big = much(), k = 1 - exp(-dt * 14), power = charging ? min(1, (at - charging.from) / charging.long) : 0, good = tier / (TIERS.length - 1);
    tone.lerp(wanted, k); paint.lerp(painted, k);
    flash *= exp(-dt * 5); jolt *= exp(-dt * 6); still += ((hush ? 0.12 : 1) - still) * (1 - exp(-dt * 12));
    if (opened >= 0) opened += dt;
    open += ((opened >= 0 ? 1 : 0) - open) * (1 - exp(-dt * 11));
    // It falls in, then stands, shakes the more the nearer the end of the charge is, and jumps when it is hit
    if (plan && at < plan[0].at) fallen = (at / plan[0].at) ** 2;
    const shake = power ** 2 * (0.5 + good) * big, beat = sin(time * 47) * shake;
    crate.position.set(sin(time * 61) * 0.006 * shake, (1 - fallen) * 1.9 + Math.abs(sin(time * 23)) * 0.02 * shake + jolt * 0.05 * big, cos(time * 53) * 0.006 * shake);
    crate.rotation.set(beat * 0.012 - jolt * 0.03 * big, -0.32 + sin(time * 0.5) * 0.05 * (plan ? 0 : 1) + sin(time * 41) * 0.012 * shake, sin(time * 37) * 0.02 * shake + (1 - fallen) * 0.25);
    crate.scale.set(1 + jolt * 0.04, 1 - jolt * 0.05 + power * 0.02, 1 + jolt * 0.04);
    lid.rotation.x = -open * 1.85 - Math.abs(sin(time * 31)) * 0.035 * shake;
    for (const l of latches) l.rotation.x = -min(1, open * 1.6) * 2.1;
    if (charging && (rattle -= dt) < 0) {
      rattle = 0.16 - 0.1 * power; play('crate-rattle', { force: 0.25 + 0.75 * power });
      for (let i = 0; i < 2 + tier; i++) { const a = random() * PI * 2; spark(cos(a) * W * 0.8, 0.05 + random() * 0.8, sin(a) * D * 0.9, -cos(a) * 0.9, 0.2, -sin(a) * 0.7, 0.45, 0); }   // light is pulled in
    }
    shell.color.copy(paint).multiplyScalar(3.4 * (0.35 + 0.65 * still));
    light.emissive.copy(tone).lerp(paint, 0.45); light.emissiveIntensity = (1.1 + sin(time * 2.2) * 0.3 + power * (1.6 + tier * 0.5) + flash * 7 * (0.4 + 0.6 * big) + open * 1.2) * still;
    inside.visible = open > 0.01;
    for (const { lamp, at: from, power: full } of lamps) {
      lamp.position.set(PLACE[0] + from[0], from[1], PLACE[2] + from[2]); lamp.target.position.set(PLACE[0], 0.35 + open * 0.6, PLACE[2]);
      lamp.intensity = full * still * (1 + flash * 0.8 * big) * (1 - power * 0.35) * (1 + open * 0.6); lamp.color.copy(white).lerp(tone, (0.12 + 0.3 * power + 0.25 * min(1, flash)) * (1 - open * 0.7));   // what came out is seen in its own colours
    }
    // The thing comes up, turning quickly at first
    if (opened >= 0) {
      const long = plan ? plan.at(-1).at - plan.at(-2).at : 1, r = min(1, opened / long), e = 1 - (1 - r) ** 3;
      spin += dt;
      pivot.position.set(0, H * 0.6 + (OVER - H * 0.6) * e + sin(spin * 1.4) * 0.014 * e, 0.06);
      pivot.rotation.set(0.05, facing + (1 - e) * (-5 - tier * 1.6) + sin(spin * 0.7) * 0.38 * e, 0);
      pivot.scale.setScalar(max(0.001, 0.15 + 0.85 * min(1, e * 1.15)));
      if (random() < dt * (4 + tier * 9)) spark((random() - 0.5) * W * 0.8, H, (random() - 0.5) * D * 0.6, (random() - 0.5) * 0.25, 0.35 + random() * 0.6, (random() - 0.5) * 0.2, 1.2 + random(), -0.05);
    }
    const lit = opened >= 0 ? min(1, opened * 3) : 0;
    halo.position.set(0, opened >= 0 ? pivot.position.y : 0.35, -0.4); halo.quaternion.copy(camera.quaternion); halo.material.color.copy(tone); halo.material.opacity = lit * (0.16 + 0.24 * good) + flash * 0.35 * big + power * 0.16;
    star.position.copy(halo.position); star.quaternion.copy(camera.quaternion).multiply(turn.setFromAxisAngle(ahead, time * 0.16)); star.material.color.copy(tone); star.material.opacity = tier > 1 ? lit * (0.1 + 0.32 * good) : 0; star.scale.setScalar(0.65 + 0.45 * good + 0.05 * sin(time * 1.7));
    beam.material.color.copy(tone); beam.material.opacity = lit * (0.25 + 0.4 * good) * (0.9 + 0.1 * sin(time * 9)) + min(1, flash) * 0.15 * open;
    for (const r of rings) { r.age += dt; const g = min(1, r.age / 0.55); r.visible = g < 1; r.scale.setScalar(0.3 + (r.size ?? 1) * (1 - (1 - g) ** 3)); r.material.opacity = (1 - g) * 0.8 * (0.4 + 0.6 * big); }
    sparks.list.forEach((p, i) => {
      const l = p.left > 0 ? p.left / p.long : 0;
      if (l) { p.left -= dt; p.vy -= p.fall * dt; p.vx *= exp(-dt * 1.5); p.vz *= exp(-dt * 1.5); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.015) { p.y = 0.015; p.vy *= -0.35; } }
      sparks.at.set([p.x, l ? p.y : -9, p.z], i * 3); sparks.colour.set([p.r * l * 1.6, p.g * l * 1.6, p.b * l * 1.6], i * 3);
    });
    cloud.geometry.attributes.position.needsUpdate = cloud.geometry.attributes.color.needsUpdate = true;
    // The eyes come nearer while it is charged and rise with the thing
    near += ((charging ? 0.1 + 0.22 * power + 0.05 * tier : hush ? 0.5 : opened >= 0 ? 0.06 : 0) - near) * (1 - exp(-dt * 5)); high += ((opened >= 0 ? 0.32 : 0) - high) * (1 - exp(-dt * 3.5));
    aside += ((plan && opened < 0 ? 22 : ASIDE) - aside) * (1 - exp(-dt * 3));   // in the middle while it opens
    const [y, far] = EYE, unit = 2 * tan(FOV * PI / 360) * (far - near) / 360, side = PLACE[0] - aside * unit, bump = jolt * 0.02 * big;
    camera.position.set(side + sin(time * 71) * bump, y + high * 0.6 + sin(time * 83) * bump, PLACE[2] + far - near);
    camera.lookAt(side, LOOK + high, PLACE[2]); camera.fov = FOV;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  const turn = new THREE.Quaternion(), ahead = new THREE.Vector3(0, 0, 1);
  let near = 0, high = 0, aside = ASIDE;
  reset();
  return {
    get on() { return on; }, get busy() { return !!plan && !shown; }, get shown() { return shown; }, get tier() { return tier; }, root,   // for tests
    show(yes) {
      if (on === yes) return;
      on = yes;
      if (!on) { root.visible = false; lamp(); asked++; quiet(); reset(); return; }
      reset(); near = high = 0; aside = ASIDE;
      // Its materials are made ready before it is seen
      const mine = ++asked;
      draw(0);
      picture.compile(root, camera, scene).catch(console.error).then(() => { if (on && mine === asked) root.visible = true; });
    },
    // item = what is in it, see collection/. It is already the player's
    open(item) {
      reset(); root.visible = true; fallen = 0; waits = true; plan = planOf(item.tier);
      const mine = ++asked;
      buildThing(item).then(async object => {
        if (mine !== asked) return;
        place(object, item.kind);
        await picture.upload(object);
        await picture.compile(pivot, camera, scene);
      }).catch(console.error).finally(() => { if (mine === asked) waits = false; });   // without its model at least its name is seen
    },
    // The player hits it: it jumps and the charge is quicker
    knock() { if (!charging || jolt > 0.6) return; at = min(at + KNOCK, plan[step].at - 0.02); jolt = max(jolt, 0.45); burst(6, 0.5, 0.8); play('crate-knock', { force: 0.7 }); },
    // Straight to what was in it
    skip() {
      if (!plan || shown) return;
      const { tier: last } = plan.at(-1);
      become(last, true); fallen = 1; quiet(); hush = false;
      step = plan.findIndex(e => e.what === 'open'); at = plan[step].at;
    },
    close: reset,
    look(dt) { go(dt); draw(dt); }
  };
}
