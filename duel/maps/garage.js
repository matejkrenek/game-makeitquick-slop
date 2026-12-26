// An underground car park, 28 x 22 m under a low ceiling: rows of bays with parked cars on both long sides, lifts in the middle, low walls in the aisles.
// Cover is the same for both: everything solid has its twin turned half around the middle. West is orange, east is blue, so one knows where one is
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, createMotes, makeSurface, pace, rough, tiled, turned } from 'engine';
import { breakMerged, breaksOf } from '../../arena/kit.js';
import { photo } from './surfaces/photo.js';
import { namesOf } from '../../range/surfaces.js';
import { carPaint, carShape, coveredCar } from './cars.js';

const X = 14, Z = 11, HIGH = 2.95, BEAM = 2.6, THICK = 0.3, { PI, abs, sin, max } = Math;
const BAYS = [-11.6, -9, -6.4, -3.8, -1.2, 1.4, 4], WIDE = 2.6, DEEP = 5.1, WEST = '#c8641b', EAST = '#2468a4';

export default {
  room: 'garage',
  floors: [[-8.4, 2.6, 1.05, 0.65], [6.8, -3.2, 1.25, 0.6], [3.4, 4.4, 0.55, 0.55]].map(([x, z, ...r]) => ({ ground: 'puddle', at: [x, z], r })),   // the wet places below
  area: { min: [0.6 - X, 0.6 - Z], max: [X - 0.6, Z - 0.6] }, start: [-12, -3.4], air: 12, apart: 15,
  look: { aoReach: [0.55, 0.02], air: { lamps: 0.05, thick: 0.013 } },
  light: [0, 1.6, 3.4],   // the middle is full
  show: { at: [-4.2, 2.1], yaw: 0.42, eye: [-5.22, 1.35, 5.2], look: [-5.15, 1.0, 2.1], fov: 38 },
  surfaces: materials, build: buildGarage
};

// Stops for a breath now and then, the menu runs meanwhile. Returns { surround(gun) = what bullets and cases of a weapon hit here, update(dt) }
async function buildGarage(stage, { m, crumble }, own) {
  const rest = pace(), { scene, person } = stage, names = namesOf(m), sheet = signs(), things = [], solids = [], buckets = new Map(), hidden = new THREE.MeshBasicMaterial({ visible: false }), one = new THREE.Vector3(1, 1, 1);
  for (const [k, surface] of [['floor', 'concrete'], ['wall', 'concrete'], ['west', 'concrete'], ['east', 'concrete'], ['tyre', 'rubber'], ['zinc', 'metal'], ['red', 'metal'], ['yellow', 'metal'], ['under', 'metal'], ['rim', 'metal'], ['disc', 'metal'], ['trim', 'metal'], ['cloth', 'foam'], ['orange', 'rubber'], ['white', 'metal']]) names.set(own[k], surface);
  const mats = { ...m, ...own };

  // Everything that stands still is drawn as one mesh per material. For bullets each thing keeps a mesh of its own that nobody sees
  // breaks = it is something hard that breaks where it is shot, see crumble.add() of the engine
  const add = (geo, mat, x, y, z, { breaks = null, solid = false, turn = 0, tip = 0, roll = 0, at = null, shade = true, hit = true } = {}) => {
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, turn, roll, 'YXZ')), one);
    if (at) matrix.premultiply(at);
    const list = buckets.get(mat) ?? buckets.set(mat, { shade, list: [] }).get(mat), g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(matrix);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    list.list.push(g);
    scene.userData.spotter?.put(g, mat);
    breaks = breaksOf(breaks && { ...breaks }, geo, matrix);
    g.userData = { breaks };   // a clone shares it with the first one
    if (!hit) return null;
    const o = new THREE.Mesh(geo, hidden);
    o.applyMatrix4(matrix); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; o.userData.surface = names.get(mat);
    scene.add(o); things.push(o);
    if (breaks) { breaks.target = o; o.userData.mark = { mark: crumble.hit }; }
    if (solid) { const wall = new THREE.Box3().setFromObject(o); wall.surface = o.userData.surface; person.walls.push(wall); solids.push([wall, wall.surface]); if (breaks) breaks.walls = [wall]; }
    return o;
  };
  const block = (b, surface) => { person.solid(b, surface); solids.push([b, surface]); };
  const HALFTURN = new THREE.Matrix4().makeRotationY(PI);
  // The same thing here and turned half around the middle. fn(put, side): side 0 is the north half, 1 the south one
  const onSide = side => (geo, mat, x, y, z, o = {}) => add(geo, mat, x, y, z, { ...o, at: side ? HALFTURN.clone().multiply(o.at ?? new THREE.Matrix4()) : o.at });
  const twice = fn => { for (const side of [0, 1]) fn(onSide(side), side); };
  const flat = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), metric = (geo, w, h) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); return geo; };
  const ground = (w, d, mat, x, z, o = {}) => ({ geo: metric(flat(w, d), w, d), mat, x, y: 0.003, z, o: { ...o, hit: false, shade: false } });
  const lay = (put, q) => put(q.geo, q.mat, q.x, q.y, q.z, q.o);

  const thin = { core: false };   // paint and guards on something that breaks
  // --- Room
  add(box(2 * X + 1, 0.2, 2 * Z + 1, 0), mats.floor, 0, -0.1, 0);
  solids.push([{ min: new THREE.Vector3(-X - 1, -0.2, -Z - 1), max: new THREE.Vector3(X + 1, 0, Z + 1) }, 'concrete']);
  add(box(2 * X, 0.2, 2 * Z, 0), mats.concrete, 0, HIGH + 0.1, 0, { shade: false });
  person.solid(new THREE.Box3(new THREE.Vector3(-X, HIGH, -Z), new THREE.Vector3(X, HIGH + 0.3, Z)), 'concrete');   // nobody gets over the walls from the roof of a car
  for (const x of [-10.3, -5.1, 0.1 - 0.1, 5.1, 10.3]) add(box(0.4, HIGH - BEAM, 2 * Z, 0.01), mats.concrete, x, (HIGH + BEAM) / 2, 0);
  const band = x => x < 0 ? mats.west : mats.east;
  // Walls are white with a band in the colour of the side
  const wall = (put, w, x, z, turn, mat, y = 0, h = HIGH) => { put(box(w, h, THICK, 0), mats.wall, x, y + h / 2, z, { turn, solid: true, breaks: { closed: [true, true, true, true, true, false] } }); };   // only inside
  twice((put, side) => {
    const tint = s => band(side ? -s : s);
    // North wall with the gate of the ramp
    wall(put, 21.4, -X + 10.7, -Z - THICK / 2, 0); wall(put, 1.8, X - 0.9, -Z - THICK / 2, 0);
    put(box(4.8, HIGH - 2.35, THICK, 0), mats.wall, 9.8, (HIGH + 2.35) / 2, -Z - THICK / 2);
    put(box(14, 1.0, 0.02, 0), tint(-1), -7, 0.62, -Z + 0.005, { breaks: thin }); put(box(7.4, 1.0, 0.02, 0), tint(1), 3.7, 0.62, -Z + 0.005, { breaks: thin }); put(box(1.8, 1.0, 0.02, 0), tint(1), X - 0.9, 0.62, -Z + 0.005, { breaks: thin });
    // West wall
    wall(put, 2 * Z, -X - THICK / 2, 0, PI / 2);
    put(box(0.02, 1.0, 2 * Z, 0), tint(-1), -X + 0.005, 0.62, 0, { breaks: thin });
    // Rolling gate, daylight comes in under it
    for (let i = 0; i < 24; i++) put(box(4.8, 0.098, 0.05, 0.018), mats.zinc, 9.8, 0.13 + i * 0.1, -Z - 0.16);
    block(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(9.8, 1.2, -Z - 0.15).applyMatrix4(side ? HALFTURN : new THREE.Matrix4()), new THREE.Vector3(4.8, 2.4, 0.3)), 'metal');
    put(box(4.8, 0.05, 0.02, 0), own.day, 9.8, 0.035, -Z - 0.14, { hit: false });
    for (const s of [-1, 1]) { put(box(0.12, 2.4, 0.12, 0.006), mats.zinc, 9.8 + s * 2.38, 1.2, -Z + 0.03); put(turned([[0, 0], [0, 0.075], [0.85, 0.075], [0.9, 0.05], [0.9, 0]], { bevel: 0.01, seg: 28 }), mats.yellow, 9.8 + s * 2.05, 0, -Z + 0.75, { tip: -PI / 2 }); block(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(9.8 + s * 2.05, 0.45, -Z + 0.75).applyMatrix4(side ? HALFTURN : new THREE.Matrix4()), new THREE.Vector3(0.15, 0.9, 0.15)), 'metal'); }
    put(box(5.0, 0.32, 0.34, 0.02), mats.zinc, 9.8, 2.5, -Z + 0.1);
    put(sheet.plane(1.5, 0.3, (g, w, h) => board(g, w, h, '#0c3f7c', side ? 'EXIT  -2' : 'EXIT  0', 0.2)), sheet.lit, 9.8, 2.5, -Z + 0.275, { hit: false });
    put(box(1.56, 0.36, 0.06, 0.01), mats.black, 9.8, 2.5, -Z + 0.24);
  });

  await rest();
  // --- Lifts in the middle, full height
  add(box(4.4, HIGH, 3, 0.02), mats.wall, 0, HIGH / 2, 0, { solid: true, breaks: { edge: 0.02, closed: [false, false, true, true, false, false] } });
  twice((put, side) => {
    const o = { hit: false };
    put(box(4.42, 0.16, 0.02, 0), mats.black, 0, 0.08, -1.505);
    for (const s of [-1, 1]) { put(box(0.02, 1.0, 3.0, 0), band(side ? -s : s), s * 2.2, 0.62, 0, { ...o, breaks: thin }); put(box(2.2, 1.0, 0.02, 0), band(side ? -s : s), s * 1.1, 0.62, -1.503, { ...o, breaks: thin }); }
    // Doors in a steel frame
    put(box(1.44, 2.24, 0.07, 0.008), mats.brushed, -1.05, 1.12, -1.51);
    put(box(1.12, 2.08, 0.075, 0), mats.under, -1.05, 1.04, -1.512);
    for (const s of [-1, 1]) put(box(0.54, 2.05, 0.03, 0.004), mats.steel, -1.05 + s * 0.274, 1.03, -1.55);
    put(box(0.1, 0.24, 0.02, 0.006), mats.brushed, -0.17, 1.12, -1.515); put(turned([[0, 0], [0, 0.016], [0.006, 0.014], [0.006, 0]], { bevel: 0.001, seg: 20 }), own.glow, -0.17, 1.15, -1.527, { turn: PI, hit: false });
    put(sheet.plane(0.36, 0.16, (g, w, h) => { g.fillStyle = '#050505'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5a1f'; type(g, '-1', w / 2, h / 2, h * 0.8); }), sheet.lit, -1.05, 2.4, -1.512, { turn: PI, hit: false });
    put(sheet.plane(1.1, 0.8, (g, w, h) => { g.fillStyle = '#20262b'; type(g, '-1', w / 2, h * 0.5, h * 1.1); }), sheet.paper, 1.25, 2.2, -1.51, { turn: PI, hit: false });
    // Pay machine beside the doors
    put(box(0.62, 1.55, 0.42, 0.02), mats.trim, 1.25, 0.86, -1.72, { solid: true });
    put(box(0.66, 0.1, 0.46, 0.01), mats.black, 1.25, 0.05, -1.72);
    put(box(0.5, 0.62, 0.02, 0.006), mats.brushed, 1.25, 1.02, -1.93);
    put(sheet.plane(0.32, 0.22, (g, w, h) => { board(g, w, h, '#0b4d73', 'P', 0.5, h * 0.36); g.fillStyle = '#bfe8ff'; type(g, 'Insert ticket', w / 2, h * 0.78, h * 0.18); }), sheet.lit, 1.25, 1.44, -1.933, { turn: PI, hit: false });
    for (const y of [1.18, 1.02]) put(box(0.16, 0.012, 0.012, 0), mats.under, 1.25, y, -1.942, o);
    for (const s of [-1, 1]) for (const e of [-1, 1]) if (e < 0) put(box(0.07, 1.1, 0.07, 0.01), own.stripes, s * 2.2, 0.6, e * 1.5, { ...o, breaks: thin });
    // Way out with a running man
    put(box(0.62, 0.24, 0.05, 0.01), mats.white, -2.55, 2.28, -1.2); put(sheet.plane(0.58, 0.2, exit), sheet.lit, -2.55, 2.28, -1.228, { turn: PI, hit: false }); put(sheet.plane(0.58, 0.2, exit), sheet.lit, -2.55, 2.28, -1.172, { hit: false });
    put(box(0.3, 0.04, 0.04, 0.004), mats.white, -2.3, 2.42, -1.2);
  });

  await rest();
  // --- Pillars
  const NUMBER = ['A', 'B', 'C', 'D', 'E'];
  let count = 0;
  twice((put, side) => {
    for (const [x, z] of [[-7.7, -5.55], [-2.5, -5.55], [2.7, -5.55], [7.35, -5.55], [-6.2, -1.5], [-10.6, 2.3]]) {
      const s = 0.5, tint = band(side ? -x : x), id = NUMBER[count % 5] + (1 + count++ % 9);
      put(box(s, HIGH, s, 0.015), mats.wall, x, HIGH / 2, z, { solid: true, breaks: { edge: 0.015, closed: [false, false, true, true, false, false] } });
      put(box(s + 0.012, 1.0, s + 0.012, 0.015), tint, x, 0.62, z, { breaks: thin });
      for (const a of [-1, 1]) for (const b of [-1, 1]) put(box(0.07, 1.0, 0.07, 0.008), own.stripes, x + a * (s / 2 - 0.022), 0.62, z + b * (s / 2 - 0.022), { hit: false, breaks: thin });
      for (const t of [0, PI / 2, PI, -PI / 2]) put(sheet.plane(0.34, 0.34, (g, w, h) => { g.fillStyle = '#23292e'; type(g, id, w / 2, h / 2, h * 0.72); }, id), sheet.paper, x + sin(t) * (s / 2 + 0.004), 1.62, z + Math.cos(t) * (s / 2 + 0.004), { turn: t, hit: false, breaks: { shred: true } });
    }
  });

  await rest();
  // --- Bays, their lines, stops for the wheels and the cars
  const dark = blob();
  const car = (put, side, shape, paint, x, z, turn) => {
    const at = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z), world = side ? HALFTURN.clone().multiply(at) : at;
    put(shape.body, paint, 0, 0, 0, { at });
    for (const [geo, mat, u, v, w, t = 0] of shape.parts) put(geo, mats[mat], u, v, w, { at, turn: t, hit: mat === 'tyre' || mat === 'under' });
    put(flat(shape.wide + 0.9, shape.long + 0.9), dark, 0, 0.004, 0, { at, hit: false, shade: false });
    for (const s of shape.solids) block(new THREE.Box3(s.min.clone(), s.max.clone()).applyMatrix4(world), 'metal');
  };
  for (const kind of ['sedan', 'van', 'hatch']) { carShape(kind); await rest(); }   // the longest part, they are kept
  const paints = [['sedan', '#5c0d14', 0.3], ['sedan', '#0d1a33', 0.45], ['van', '#dfe0dc', 0], ['van', '#20343a', 0.2], ['hatch', '#8f969c', 0.5]].map(([k, c, metallic]) => { const p = carPaint(carShape(k), c, { metallic }); names.set(p, 'metal'); return p; });
  for (const side of [0, 1]) {   // twice() with rests
    const put = onSide(side);
    for (let i = 0; i <= BAYS.length; i++) lay(put, ground(0.1, DEEP, own.line, BAYS[0] - WIDE / 2 + i * WIDE, -Z + DEEP / 2));
    lay(put, ground(BAYS.length * WIDE + 0.1, 0.1, own.line, -3.8, -Z + DEEP));
    BAYS.forEach((x, i) => {
      put(box(1.7, 0.1, 0.15, 0.03), mats.rubber, x, 0.05, -Z + 0.62);
      for (const s of [-1, 1]) put(box(0.16, 0.104, 0.154, 0.03), own.yellow, x + s * 0.5, 0.05, -Z + 0.62, { hit: false });
      put(sheet.plane(0.62, 0.42, (g, w, h) => { g.fillStyle = 'rgba(226,226,218,0.8)'; type(g, String(101 + i + side * 100), w / 2, h / 2, h * 0.85); }), sheet.paper, x, 0.004, -Z + DEEP - 0.45, { tip: -PI / 2, hit: false });
    });
    await rest();
    car(put, side, carShape('sedan'), paints[side], -9, -Z + 3.0, side ? PI : 0);
    await rest();
    car(put, side, carShape('van'), paints[2 + side], -3.8, -Z + 3.12, PI);
    await rest();
    if (side) car(put, side, coveredCar('hatch'), own.cloth, 1.45, -Z + 2.75, 0); else car(put, side, carShape('hatch'), paints[4], 1.45, -Z + 2.75, PI);
    await rest();
    // Charger on the wall at an empty bay
    put(box(0.3, 0.46, 0.14, 0.03, 3), mats.white, 4, 1.3, -Z + 0.08); put(box(0.2, 0.012, 0.01, 0), own.glow, 4, 1.44, -Z + 0.152, { hit: false }); put(box(0.1, 0.14, 0.09, 0.02), mats.trim, 4, 1.2, -Z + 0.17);
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[4, 1.13, -Z + 0.18], [4.02, 0.7, -Z + 0.22], [4.2, 0.34, -Z + 0.17], [4.42, 0.5, -Z + 0.14], [4.4, 1.0, -Z + 0.09]].map(p => new THREE.Vector3(...p))), 40, 0.013, 8), mats.trim, 0, 0, 0);
    // Arrows of the way around, a crossing to the lifts and a hatched place where nobody parks
    for (const x of [-9.6, 4.6]) put(sheet.plane(1.7, 0.6, arrow), sheet.paper, x, 0.004, -3.45, { tip: -PI / 2, turn: PI, hit: false });
    for (let i = 0; i < 5; i++) lay(put, ground(0.34, 1.5, own.line, -2.0 + i * 0.68, -2.75 - 0.35));
    for (let i = 0; i < 6; i++) lay(put, ground(0.11, 1.5, own.lineYellow, 6.05 + i * 0.0, -9.9 + i * 0.75, { turn: PI / 3 }));
    // Low walls of concrete in the aisles
    for (const [x, z, w, d] of [[-5.0, -3.35, 0.4, 2.3], [9.8, -7.0, 2.6, 0.4], [-10.6, -1.5, 2.2, 0.4]]) {
      put(box(w, 0.98, d, 0.05, 3), mats.concrete, x, 0.49, z, { solid: true, breaks: { edge: 0.05 } });
      const long = max(w, d), t = w > d ? 0 : PI / 2;
      for (const s of [-1, 1]) put(box(long - 0.12, 0.13, 0.008, 0), own.stripes, x + (t ? s * (w / 2 + 0.002) : 0), 0.8, z + (t ? 0 : s * (d / 2 + 0.002)), { turn: t, hit: false, breaks: thin });
    }
    await rest();
    // Things that people left here
    const stack = (x, z, n) => { for (let i = 0; i < n; i++) put(turned([[0, 0.19], [0.01, 0.29], [0.05, 0.325], [0.15, 0.325], [0.19, 0.29], [0.2, 0.19], [0.17, 0.18], [0.03, 0.18], [0, 0.19]], { bevel: 0.012, seg: 44 }), mats.tyre, x + sin(i * 9.1) * 0.025, i * 0.205, z + sin(i * 5.3) * 0.025, { tip: -PI / 2 }); const c = new THREE.Vector3(x, n * 0.1, z); if (side) c.applyMatrix4(HALFTURN); block(new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(0.6, n * 0.205, 0.6)), 'rubber'); };
    stack(-13.45, -10.4, 4); stack(-13.4, -9.7, 2);
    for (const [x, z, s, t, y] of [[13.3, -3.9, 0.9, 0.05, 0], [13.35, -2.9, 0.75, -0.1, 0], [13.3, -3.85, 0.6, 0.3, 0.9]]) {
      put(box(s, s, s, 0.008), mats.wood, x, y + s / 2, z, { turn: t });
      for (const a of [-1, 1]) for (const b of [-1, 1]) put(box(0.05, s + 0.01, 0.05, 0.004), mats.black, x + (a * Math.cos(t) + b * sin(t)) * (s / 2 - 0.02), y + s / 2, z + (b * Math.cos(t) - a * sin(t)) * (s / 2 - 0.02), { turn: t });
      if (!y) { const r = s / 2 * (Math.cos(t) + abs(sin(t))), c = new THREE.Vector3(x, s / 2, z); if (side) c.applyMatrix4(HALFTURN); block(new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(2 * r, s, 2 * r)), 'wood'); }
    }
    const cone = (x, z) => { put(box(0.32, 0.03, 0.32, 0.01), mats.rubber, x, 0.015, z); put(turned([[0.03, 0], [0.03, 0.12], [0.2, 0.09], [0.52, 0.026], [0.53, 0]], { bevel: 0.004, seg: 28 }), own.orange, x, 0, z, { tip: -PI / 2 }); put(turned([[0.24, 0.0], [0.24, 0.0835], [0.36, 0.0605], [0.36, 0]], { bevel: 0.001, seg: 28 }), own.white, x, 0, z, { tip: -PI / 2, hit: false }); };
    cone(7.1, -6.8); cone(12.4, -6.9); cone(-5.0, -1.95);
    // Fire hose in a red box, an extinguisher beside it
    put(box(0.18, 0.72, 0.72, 0.012), mats.red, -X + 0.1, 1.35, 5.2); put(sheet.plane(0.3, 0.3, (g, w, h) => { board(g, w, h, '#a80f12', 'H', 0.7); }), sheet.paper, -X + 0.195, 1.42, 5.2, { turn: PI / 2, hit: false });
    put(turned([[0, 0], [0, 0.075], [0.42, 0.075], [0.48, 0.03], [0.55, 0.026], [0.55, 0]], { bevel: 0.012, seg: 28 }), mats.red, -X + 0.13, 0.75, 6.0, { tip: -PI / 2 }); put(box(0.05, 0.05, 0.16, 0.01), mats.black, -X + 0.13, 1.32, 6.0);
    put(sheet.plane(2.6, 1.5, (g, w, h) => { g.fillStyle = 'rgba(32,38,43,0.88)'; type(g, side ? 'EAST' : 'WEST', w / 2, h / 2, h * 0.6); }), sheet.paper, -X + 0.012, 2.05, 0, { turn: PI / 2, hit: false });
  }

  await rest();
  // --- Pipes, air and cables under the ceiling
  const pipe = (put, mat, r, long, x, y, z, along) => put(new THREE.CylinderGeometry(r, r, long, 16).rotateZ(PI / 2), mat, x, y, z, { turn: along === 'z' ? PI / 2 : 0 });
  twice(put => {
    pipe(put, mats.red, 0.045, 2 * X, 0, 2.5, -5.0, 'x');
    for (let x = -12.5; x < 14; x += 2.5) { put(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), mats.red, x, 2.43, -5.0, { hit: false }); put(new THREE.CylinderGeometry(0.03, 0.012, 0.012, 12), mats.brushed, x, 2.38, -5.0, { hit: false }); put(box(0.02, 0.42, 0.02, 0), mats.zinc, x + 0.8, 2.74, -5.0, { hit: false }); }
    // Air: a square duct with joints and grilles
    for (let i = 0; i < 11; i++) { const x = -13.1 + i * 1.6; put(box(1.57, 0.32, 0.62, 0.008), mats.zinc, x, 2.4, -9.6); put(box(0.03, 0.36, 0.66, 0.004), mats.zinc, x + 0.8, 2.4, -9.6, { hit: false }); if (i % 3 === 1) for (let k = 0; k < 6; k++) put(box(0.6, 0.012, 0.03, 0), mats.black, x, 2.29 + k * 0.04, -9.283, { hit: false }); }
    // Tray with cables
    put(box(2 * X, 0.012, 0.26, 0), mats.zinc, 0, 2.52, -2.35, { hit: false }); for (const s of [-1, 1]) put(box(2 * X, 0.05, 0.006, 0), mats.zinc, 0, 2.54, -2.35 + s * 0.13, { hit: false });
    for (let i = 0; i < 5; i++) put(new THREE.CylinderGeometry(0.014, 0.014, 2 * X, 8).rotateZ(PI / 2), mats.trim, 0, 2.542, -2.44 + i * 0.045, { hit: false });
    for (const x of [-13.8, 6.6]) { put(new THREE.CylinderGeometry(0.055, 0.055, HIGH, 18), mats.trim, x, HIGH / 2, -Z + 0.12); put(new THREE.CylinderGeometry(0.066, 0.066, 0.08, 18), mats.trim, x, 1.9, -Z + 0.12, { hit: false }); }
  });

  // --- Water and oil on the ground
  for (const [x, z, w, d, t, mat] of [[-8.4, 2.6, 2.6, 1.7, 0.4, own.wet], [6.8, -3.2, 3.1, 1.5, 2.8, own.wet], [3.4, 4.4, 1.6, 1.1, 1, own.wet], [-1.2, -7.4, 0.9, 1.2, 0, own.oil], [6.4, 8.2, 1.0, 1.0, 2, own.oil], [-6.4, -8.6, 0.8, 1, 1, own.oil], [11.2, 1, 1.1, 0.8, 0.5, own.oil]]) add(flat(w, d), mat, x, 0.0045, z, { turn: t, hit: false, shade: false });
  for (const [z, s] of [[-3.1, 1], [3.2, -1]]) for (const u of [-0.75, 0.75]) add(metric(flat(9, 0.2), 9, 0.2), own.skid, s * 1.5, 0.0035, z + u, { hit: false, shade: false });

  await rest();
  // --- Lamps: tubes under the ceiling, six of them with shadows
  const tubes = [], lamps = [];
  const tube = (x, z, mat = own.tube) => { add(box(1.56, 0.06, 0.16, 0.01), mats.white, x, 2.56, z, { shade: false }); for (const s of [-0.035, 0.035]) add(new THREE.CylinderGeometry(0.013, 0.013, 1.46, 10).rotateZ(PI / 2), mat, x, 2.515, z + s, { shade: false, hit: false }); for (const s of [-0.6, 0.6]) add(box(0.01, 0.4, 0.01, 0), mats.black, x + s, 2.76, z, { shade: false, hit: false }); };
  for (const x of [-8.2, 0, 8.2]) for (const s of [-1, 1]) {
    const poor = x > 0 && s < 0;
    tube(x, s * 4.1, poor ? own.tubePoor : own.tube);
    const l = new THREE.SpotLight(x ? '#eaf2f2' : '#fff0d8', 62, 0, 1.36, 0.55, 1.6);
    l.position.set(x, 2.46, s * 4.1); l.target.position.set(x, 0, s * 4.4);
    l.castShadow = true; l.userData.detail = 0.36; l.shadow.radius = 2.6; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.camera.near = 0.12; l.shadow.camera.far = 13;
    scene.add(l, l.target);
    lamps.push(l); if (poor) tubes.push(l);
  }
  for (const x of [-11.6, -5, 1.6]) twice(put => { put(box(1.26, 0.06, 0.12, 0.01), mats.white, x, 2.62, -8.6, { shade: false, hit: false }); put(new THREE.CylinderGeometry(0.013, 0.013, 1.16, 10).rotateZ(PI / 2), own.tube, x, 2.58, -8.6, { shade: false, hit: false }); });
  // Bounced light of the bays and daylight under the gates
  for (const s of [-1, 1]) { const l = new THREE.PointLight('#cfe2ff', 1.6, 5, 2); l.position.set(s * 9.8, 0.25, -s * (Z - 0.4)); scene.add(l); }
  scene.add(new THREE.HemisphereLight('#e9efee', '#74736d', 0.25));
  scene.environmentIntensity = 0.8;

  const flatOnes = new Set([own.rim, own.disc, own.stripes, own.white, mats.brushed]);   // too small or in the shadow of others, six lamps are spared of them
  for (const [mat, { shade, list }] of buckets) {
    await rest();
    const o = new THREE.Mesh(mergeGeometries(list), mat);
    o.castShadow = shade && !mat.transparent && !flatOnes.has(mat); o.receiveShadow = true; o.matrixAutoUpdate = false; o.raycast = () => {};
    scene.add(o); breakMerged(crumble, o, list);
    for (const g of list) g.dispose();
  }
  sheet.done();
  scene.updateMatrixWorld(true);

  // One of the tubes is near its end: it goes out for a moment now and then
  let time = 0, next = 4, off = 0;
  const motes = createMotes(scene, { lamps, count: 500, box: [11, 2.7, 11], size: 0.005, dim: 0.02, power: 0.5 });
  const full = own.tubePoor.emissiveIntensity, power = tubes[0].intensity;
  return {
    surround(gun) {
      for (const o of things) if (o.userData.surface) gun.target(o, o.userData.surface, o.userData.mark);
      for (const [b, surface] of solids) gun.solid(b, surface);
    },
    update(dt) {
      time += dt; motes.update(dt);
      if (time > next) { off = 0.05 + Math.random() * 0.09; next = time + off + (Math.random() < 0.6 ? 0.08 + Math.random() * 0.15 : 5 + Math.random() * 9); }
      off -= dt;
      const k = off > 0 ? 0.25 : 1;
      own.tubePoor.emissiveIntensity = full * k; tubes[0].intensity = power * k;
    }
  };
}

const type = (g, text, x, y, size) => { g.font = `600 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + size * 0.05); };
function board(g, w, h, color, text, size, y = h / 2) { g.fillStyle = color; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8eef0'; g.lineWidth = h * 0.03; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); g.fillStyle = '#f2f5f5'; type(g, text, w / 2, y, size < 0.45 ? h * 0.7 : h * size); }
function exit(g, w, h) {
  g.fillStyle = '#0a7a3c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = '#f1fff5'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = h * 0.1;
  const u = h, x = w * 0.2, go = p => { g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(x + a * u, b * u) : g.moveTo(x + a * u, b * u)); g.stroke(); };
  g.beginPath(); g.arc(x + 0.12 * u, 0.2 * u, 0.085 * u, 0, 7); g.fill();
  go([[0.04, 0.38], [-0.04, 0.6], [0.12, 0.7], [0.08, 0.88]]); go([[-0.04, 0.6], [-0.14, 0.76], [-0.3, 0.76]]); go([[0.04, 0.38], [0.2, 0.5], [0.32, 0.44]]); go([[0.04, 0.38], [-0.14, 0.4], [-0.2, 0.54]]);
  g.fillRect(w * 0.36, h * 0.12, w * 0.15, h * 0.76);
  g.beginPath(); g.moveTo(w * 0.58, h * 0.42); g.lineTo(w * 0.76, h * 0.42); g.lineTo(w * 0.76, h * 0.22); g.lineTo(w * 0.93, h * 0.5); g.lineTo(w * 0.76, h * 0.78); g.lineTo(w * 0.76, h * 0.58); g.lineTo(w * 0.58, h * 0.58); g.fill();
}
function arrow(g, w, h) {
  g.fillStyle = 'rgba(226,226,218,0.78)';
  g.beginPath(); g.moveTo(w * 0.03, h * 0.4); g.lineTo(w * 0.62, h * 0.4); g.lineTo(w * 0.62, h * 0.12); g.lineTo(w * 0.97, h * 0.5); g.lineTo(w * 0.62, h * 0.88); g.lineTo(w * 0.62, h * 0.6); g.lineTo(w * 0.03, h * 0.6); g.fill();
  worn(g, w, h);
}
// Rubbed off by wheels and feet
function worn(g, w, h) { g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { g.globalAlpha = 0.2 + (i * 0.37) % 0.6; g.fillRect((i * 97.13) % w, (i * 61.7) % h, 1 + i % 7, 1 + i % 3); } g.restore(); }

// All signs are in one picture: plane(w, h, draw, key) is a sheet w x h metres, the same key is drawn once. paper = lit by lamps, lit = shines
function signs() {
  const W = 2048, H = 2048, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), places = new Map(), map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  let x = 0, y = 0, row = 0;
  return {
    plane(w, h, draw, key = draw) {
      let p = places.get(key);
      if (!p) {
        const k = Math.min(360, 560 / Math.max(w, h)), pw = Math.ceil(w * k), ph = Math.ceil(h * k);
        if (x + pw > W) { x = 0; y += row + 4; row = 0; }
        if (y + ph > H) throw new Error('No room for another sign');
        g.save(); g.beginPath(); g.rect(x, y, pw, ph); g.clip(); g.translate(x, y); draw(g, pw, ph); g.restore();
        places.set(key, p = [x, y, pw, ph]);
        x += pw + 4; row = Math.max(row, ph);
      }
      const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setXY(i, (p[0] + uv.getX(i) * p[2]) / W, 1 - (p[1] + (1 - uv.getY(i)) * p[3]) / H);
      return geo;
    },
    paper: new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    lit: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: map, emissiveIntensity: 1.7, roughness: 0.3 }),
    done() { map.needsUpdate = true; }
  };
}
// A dark place under a car
function blob() {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 256 }), g = c.getContext('2d');
  g.filter = 'blur(13px)'; g.fillStyle = '#000'; g.fillRect(25, 25, 78, 206);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
}

function materials() {
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = v => Math.max(0, Math.min(1, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const cloud = rough('garage', 3, 3, 5), grit = rough('garage-grit', 60, 60, 2), stain = rough('garage-stain', 2, 2, 5), spots = tiled('garage-spot', 90), rub = rough('garage-rub', 3, 23, 4);
  // Sealed concrete, polished by tyres
  const floor = photo('floor', { tone: [0.42, 0.425, 0.42], sharp: 16, close: 0.5, roughness: 0.62 });
  // Painted walls, scuffed and with runs of water
  const coat = (name, [r, g0, b]) => photo('plaster', { tone: [r, g0, b].map(v => v * 0.93), close: 0.5, roughness: 0.75 });
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  // Lines on the ground, half rubbed off
  const wearing = canvasOf(512, (g, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); worn(g, n, n); worn(g, n, n); });
  wearing.wrapS = wearing.wrapT = THREE.RepeatWrapping;
  const decal = (o, order = 2) => new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order, ...o });
  const puddle = seed => canvasOf(256, (g, n) => {
    const d = g.createImageData(n, n), edge = rough(seed, 4, 4, 3);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const u = i / n * 2 - 1, v = j / n * 2 - 1; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * soft(0.0, 0.1, 0.95 - Math.hypot(u, v) - edge(i / n, j / n) * 0.75 + 0.05); }
    g.putImageData(d, 0, 0);
  });
  const striped = canvasOf(256, (g, n) => { g.fillStyle = '#c99a12'; g.fillRect(0, 0, n, n); g.fillStyle = '#121212'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } });
  striped.wrapS = striped.wrapT = THREE.RepeatWrapping; striped.repeat.set(2.5, 2.5);
  const plain = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const skid = canvasOf(256, (g, n) => { const d = g.createImageData(n, n), f = rough('skid', 3, 30, 3); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) d.data[k + 3] = 150 * soft(0, 0.2, j / n) * soft(1, 0.8, j / n) * soft(0.3, 0.75, f(i / n, j / n)); g.putImageData(d, 0, 0); });
  skid.wrapS = THREE.RepeatWrapping; skid.repeat.set(0.35, 5);
  const shine = (emissive, emissiveIntensity) => plain('#000', 0.5, 0, { emissive, emissiveIntensity });
  return {
    floor, wall: coat('white', [0.7, 0.7, 0.67]), west: coat('west', rgb(WEST)), east: coat('east', rgb(EAST)), stripes: plain('#fff', 0.6, 0, { map: striped }),
    zinc: plain('#a3a8aa', 0.42, 0.9), steel: plain('#9ea2a3', 0.4, 0.55), red: plain('#8e1512', 0.38), yellow: plain('#c4920f', 0.5), white: plain('#c9cbc8', 0.45), orange: plain('#d9480c', 0.6), cloth: plain('#6d747b', 0.88, 0, { side: THREE.DoubleSide }),
    under: plain('#070707', 1), tyre: plain('#151515', 0.9), rim: plain('#a5a8ac', 0.3, 1), disc: plain('#5d5d5d', 0.45, 1), trim: plain('#141516', 0.55),
    line: decal({ map: wearing, color: '#d8d8d0', roughness: 0.7 }), lineYellow: decal({ map: wearing, color: '#c4920f', roughness: 0.7 }), wet: decal({ map: puddle('puddle'), color: '#1c1e1f', roughness: 0.03, opacity: 0.5 }, 3), oil: decal({ map: puddle('oil'), color: '#0c0b0a', roughness: 0.22, opacity: 0.75 }, 3), skid: decal({ map: skid, color: '#101010', roughness: 0.8 }, 1),
    tube: shine('#eef6f4', 22), tubePoor: shine('#e4f3ee', 22), day: shine('#cfe2ff', 5), glow: shine('#3dff8a', 3)
  };
}
function canvasOf(n, draw) { const c = Object.assign(document.createElement('canvas'), { width: n, height: n }); draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
