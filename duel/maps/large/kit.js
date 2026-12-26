// What the large maps are put together with. Everything that never moves is merged by material and by squares of the ground, so what is behind the back or behind the fog is not drawn.
// Bullets, cases and people meet plain boxes, not the drawn shapes, that is what solid() makes. What is round or open is drawn with `hit`, then bullets meet just what is seen, and shaped() cuts boxes for people out of it. Materials take the colour of a vertex on top (vertexColors), so one steel is enough for containers of all colours
//   const kit = createKit(stage, materials, base); kit.twice(() => kit.block('wood', 2, 1, 1, [4, 0, -3], 'wood')); await kit.finish(); return { surround: kit.surround };
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { alone, pace, turned } from 'engine';
import { breakMerged, breaksOf } from '../../../arena/kit.js';
import { slabsOf } from './slabs.js';

const HIDDEN = new THREE.MeshBasicMaterial({ visible: false }), FEW = 1200, { PI, abs, max, min, floor, sin, cos } = Math, ONE = new THREE.Vector3(1, 1, 1);

// Always the same numbers, so a map looks the same every time
export function dice(s) { const next = () => (s = (s * 16807) % 2147483647) / 2147483647; next.of = (a, b) => a + (b - a) * next(); next.pick = list => list[floor(next() * list.length)]; return next; }
export const clamp = v => max(0, min(1, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); }, blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const upright = (profile, seg = 20, bevel = 0.004) => turned(profile, { bevel, seg }).rotateX(-PI / 2);   // turned parts stand
// A box with cut edges: 44 triangles, its large sides stay flat in the light and the edges catch it
export function chamfer(w, h, d, e = 0.01) {
  const pos = [], nor = [], half = [w / 2, h / 2, d / 2];
  e = min(e, w / 2.2, h / 2.2, d / 2.2);
  // The corner s of the side `axis`, with the normal of that side
  const at = (axis, s) => ({ p: s.map((v, i) => v * (half[i] - (i === axis ? 0 : e))), n: s.map((v, i) => i === axis ? v : 0) });
  const tri = (a, b, c) => {
    const u = b.p.map((v, i) => v - a.p[i]), v = c.p.map((q, i) => q - a.p[i]), out = (u[1] * v[2] - u[2] * v[1]) * (a.p[0] + b.p[0] + c.p[0]) + (u[2] * v[0] - u[0] * v[2]) * (a.p[1] + b.p[1] + c.p[1]) + (u[0] * v[1] - u[1] * v[0]) * (a.p[2] + b.p[2] + c.p[2]);
    for (const q of out < 0 ? [a, c, b] : [a, b, c]) { pos.push(...q.p); nor.push(...q.n); }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3, k = (i + 2) % 3, corner = (a, b, c) => { const s = [0, 0, 0]; s[i] = a; s[j] = b; s[k] = c; return s; };
    for (const a of [-1, 1]) quad(at(i, corner(a, -1, -1)), at(i, corner(a, 1, -1)), at(i, corner(a, 1, 1)), at(i, corner(a, -1, 1)));
    for (const b of [-1, 1]) for (const c of [-1, 1]) quad(at(j, corner(-1, b, c)), at(j, corner(1, b, c)), at(k, corner(1, b, c)), at(k, corner(-1, b, c)));   // the edge along i
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(at(0, [x, y, z]), at(1, [x, y, z]), at(2, [x, y, z]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

// Shapes of one material in the order of the places where they are, and which corners belong to which, as afar.add() of the engine wants them: { list, parts }. Large faces are apart, they hide what is behind them
const PLACE = 4, WIDE = 6, BULKY = 0.01, HIDES = 1;   // m, side of a place, m from which a thing is one by itself, m² of a triangle of what hides others, on average, and of all such things in one place
function piecesOf(list) {
  const places = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const [i, g] of list.entries()) {
    const { position } = g.attributes, { min: from, max: to } = g.boundingBox, triangles = position.count / 3;
    let area = 0;
    for (let k = 0; k < position.count; k += 3) { c.fromBufferAttribute(position, k); area += a.fromBufferAttribute(position, k + 1).sub(c).cross(b.fromBufferAttribute(position, k + 2).sub(c)).length() / 2; }
    const bulky = area / triangles > BULKY, key = (bulky ? 'a' : 'b') + (max(to.x - from.x, to.z - from.z) > WIDE ? i : [floor((from.x + to.x) / 2 / PLACE), floor((from.z + to.z) / 2 / PLACE)]);
    if (!places.has(key)) places.set(key, { bulky, list: [], area: 0 });
    const place = places.get(key);
    place.list.push(g); place.area += area;
  }
  for (const o of places.values()) o.bulky &&= o.area > HIDES;
  const all = [...places.values()].sort((a, b) => b.bulky - a.bulky);
  let from = 0;
  return { list: all.flatMap(o => o.list), parts: all.map(({ bulky, list }) => { const count = list.reduce((n, g) => n + g.attributes.position.count, 0); from += count; return { from: from - count, count, bulky }; }) };
}

// base = the kit of the arena, for what hides but does not stop. cell = side of a square that is one mesh, m. rooms = createRooms() of the engine: what lies in one of them whole is a mesh of its own, and is not drawn while nobody sees into it. afar = createAfar() of the engine: simpler from a distance
export function createKit(stage, materials, base = null, { cell = 24, quiet = [], rooms = null, afar = null } = {}) {
  const { scene, person } = stage, piles = new Map(), hits = new Map(), shapes = [], stops = [], color = new THREE.Color(), rnd = dice(4711), p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const spotter = scene?.userData.spotter;   // finds the things of the map for the Objects view, see ../found.js. A single thing is made without a scene, such as in arena/box-models.js
  let frame = new THREE.Matrix4();
  const matrix = ([x, y, z], turn = 0, scale = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(Array.isArray(turn) ? new THREE.Euler(...turn, 'YXZ') : new THREE.Euler(0, turn, 0)), Array.isArray(scale) ? new THREE.Vector3(...scale) : ONE.clone().multiplyScalar(scale));
  // uv in metres by the way each triangle faces, for wood along its longest side
  function map(g, grain) {
    const pos = g.attributes.position, uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    let long = -1, shift = 0;
    if (grain) { g.computeBoundingBox(); const s = g.boundingBox.getSize(p).toArray(); long = s.indexOf(max(...s)); shift = rnd() * 7; }
    for (let i = 0; i < pos.count; i += 3) {
      p.fromBufferAttribute(pos, i); a.fromBufferAttribute(pos, i + 1).sub(p); b.fromBufferAttribute(pos, i + 2).sub(p);
      const [nx, ny, nz] = n.crossVectors(a, b).toArray().map(abs), side = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2;
      let u = side === 0 ? 2 : 0, v = side === 1 ? 2 : 1;
      if (v === long) [u, v] = [v, u];
      for (let k = i; k < i + 3; k++) uv.setXY(k, pos.getComponent(k, u) + shift, pos.getComponent(k, v) + shift * 1.7);
    }
    g.setAttribute('uv', uv);
  }
  const kit = {
    materials, rnd,
    // Everything made in fn is moved and turned. name = what the Objects view calls it, for things over 9 m
    within(at, turn, fn, name) { const old = frame; frame = old.clone().multiply(matrix(at, turn)); spotter ? spotter.within(fn, name) : fn(); frame = old; },
    // The same here and turned half around the middle, so that no side is better to start on. fn(side): 0 or 1
    twice(fn) { for (let i = 0; i < 2; i++) kit.within([0, 0, 0], i * PI, () => fn(i)); },
    place: (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(frame),
    // breaks = it is something hard that breaks where it is shot, see crumble.add() of the engine. Only a box, or with a `form`. { shred: true } = a thin thing on it
    // hit = a surface: bullets meet what is drawn, joined with everything else of that surface in the same square, so it costs them next to nothing. Only for closed shapes, how thick it is they find on it. Not together with solid() that stops bullets too
    // uv: 'metres' as it lies in the world, 'grain' along the thing, 'own' as the shape has it. far = nobody gets there: no shadow
    put(name, geo, at = [0, 0, 0], { turn = 0, tint, scale = 1, uv = 'metres', far = false, breaks = null, pane = null, hit = null } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(key)) g.deleteAttribute(key);
      g.clearGroups();
      const { count } = g.attributes.position, own = g.attributes.color;
      if (uv === 'grain') map(g, true);
      if (!own || own.itemSize !== 3 || tint) {
        const c = color.set(tint ?? '#fff'), list = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) { list[i * 3] = c.r * (own ? own.getX(i) : 1); list[i * 3 + 1] = c.g * (own ? own.getY(i) : 1); list[i * 3 + 2] = c.b * (own ? own.getZ(i) : 1); }
        g.setAttribute('color', new THREE.BufferAttribute(list, 3));
      }
      const at4 = frame.clone().multiply(matrix(at, turn, scale));
      g.userData = { breaks: breaksOf(breaks, g, at4), pane: pane && breaksOf(pane, g, at4) };   // a clone shares it with the first one
      g.applyMatrix4(at4);
      if (uv === 'metres') map(g, false);
      g.computeBoundingBox(); g.boundingBox.getCenter(p);
      const side = far ? 2 * cell : cell, room = rooms && !far ? rooms.of(g.boundingBox) : -1, key = room < 0 ? [name, far, floor(p.x / side), floor(p.z / side)].join() : name + ' in ' + room;
      if (!piles.has(key)) piles.set(key, { name, far, room, list: [] });
      piles.get(key).list.push(g);
      if (!far) spotter?.put(g, name, frame);
      if (hit) {
        const key = [hit, floor(p.x / cell), floor(p.z / cell)].join();
        if (!hits.has(key)) hits.set(key, { surface: hit, list: [] });
        hits.get(key).list.push(g.attributes.position.array);
      }
      return g;
    },
    // Something round that stands on the ground, `high` m: bullets meet what is seen, people and cases boxes cut out of it, see slabs.js. levels = shares of the height between which they lie, rows = into how many parts the widest is cut
    shaped(name, geo, at, surface, { high, levels = [0, 0.3, 0.58, 0.82, 1], rows = 4, ...o }) {
      const y = kit.place(...at).y;
      for (const { min, max } of slabsOf(kit.put(name, geo, at, { ...o, hit: surface }).attributes.position.array, { cuts: levels.map(k => y + k * high), rows })) {
        person.solid({ min, max }).surface = surface;
        stops.push([new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max)), surface]);
      }
    },
    // `at` of a box is the middle of its bottom. edge = m that is cut off its edges, 0 for walls and small things
    box(name, w, h, d, [x, y, z], { edge = 0.012, ...o } = {}) { kit.put(name, edge ? chamfer(w, h, d, edge) : new THREE.BoxGeometry(w, h, d), [x, y + h / 2, z], o); },
    // Stops people and bullets, `at` = the middle of its bottom, surface = what bullets and feet know it as. walk = false: only bullets, shot = false: only people, with cases: true cases still fall on it.
    // cut = into how many parts along x it is cut for people, for long things that stand askew: what stops them lies along the axes.
    // hollow = m, thickness of the sheet it is made of: strong bullets go through both of its sides
    solid(w, h, d, [x, y, z], surface = 'wood', { walk = true, shot = true, cases = shot, cut = 1, hollow } = {}) {
      const walls = [];
      if (walk) for (let i = 0; i < cut; i++) {
        const part = new THREE.Box3(new THREE.Vector3(x - w / 2 + w * i / cut, y, z - d / 2), new THREE.Vector3(x - w / 2 + w * (i + 1) / cut, y + h, z + d / 2)).applyMatrix4(frame);
        const wall = person.solid({ min: part.min.toArray(), max: part.max.toArray() });
        wall.surface = surface; walls.push(wall);
        if (cases && part.min.y < 3) stops.push([part, surface]);
      }
      return { walls, target: shot ? kit.shape(new THREE.BoxGeometry(w, h, d), [x, y + h / 2, z], surface, 0, { hollow }) : null };
    },
    // Another shape that bullets hit
    shape(geo, at, surface, turn = 0, how = {}) {
      const o = new THREE.Mesh(geo, HIDDEN);
      o.applyMatrix4(frame.clone().multiply(matrix(at, turn))); o.updateMatrixWorld(true); o.matrixAutoUpdate = false;
      shapes.push([o, surface, how]);
      return o;
    },
    // Both at once: what is seen and what stops
    block(name, w, h, d, at, surface, o = {}) {
      const breaks = o.breaks && { surface, edge: o.edge ?? 0.012, ...o.breaks };
      kit.box(name, w, h, d, at, { ...o, breaks });
      const stop = kit.solid(w, h, d, at, surface, o);
      if (breaks) { Object.assign(breaks, stop); kit.breaking(stop.target); }
    },
    // A pane of glass of the material `name`, which has to be transparent: a kick or whoever runs into it breaks all of it, and so does a bullet after `holds` others that only crack it, see 3d/panes.js of the engine.
    // teeth = edges where pieces stay in a frame: 'all', 'bottom', 'none'. on(add) = things that lie on the glass and go with it: add(name, geo, at, o) as in put()
    pane(name, w, h, d, at, { holds = 1, teeth = 'all', on = null, ...o } = {}) {
      const { walls: [wall] } = kit.solid(w, h, d, at, 'tile', { shot: false }), target = kit.shape(new THREE.BoxGeometry(w, h, max(d, 0.02)), [at[0], at[1] + h / 2, at[2]], 'glass', 0, { through: 0.97, mark: base.panes.hit });
      wall.clear = target.userData.pane = true;
      kit.box(name, w, h, d, at, { edge: 0, ...o, pane: { target, wall, holds, teeth } });
      on?.((name, geo, at, o) => { kit.put(name, geo, at, o).userData.glued = target; });
    },
    // Bullets break it: a shape from shape() that is the `target` of something with `breaks`
    breaking(o) { shapes.find(s => s[0] === o)[2].mark = base.crumble.hit; },
    // The ground: flat at 0 for people and bullets, everything seen on it is a picture
    ground(w, d, surface) { const o = kit.shape(new THREE.BoxGeometry(w, 0.4, d), [0, -0.2, 0], surface); stops.push([new THREE.Box3().setFromObject(o), surface]); },
    // Hides from the opponent and does not stop, such as a crown of a tree
    hide(w, h, d, [x, y, z]) { const v = new THREE.Box3(new THREE.Vector3(x - w / 2, y, z - d / 2), new THREE.Vector3(x + w / 2, y + h, z + d / 2)).applyMatrix4(frame); base?.hide({ min: v.min.toArray(), max: v.max.toArray() }); },
    surround(gun) { for (const s of shapes) gun.target(...s); for (const [limits, surface] of stops) gun.solid(limits, surface); },
    // Merges it all
    async finish() {
      const rest = pace();
      let count = 0;
      // A few triangles of a room cost less when they are always drawn, together with those of others, than a draw of their own
      for (const [key, { name, far, room, list }] of [...piles]) if (room >= 0 && list.reduce((n, g) => n + g.attributes.position.count, 0) < 3 * FEW) {
        piles.delete(key);
        for (const g of list) { const at = g.boundingBox.getCenter(p), all = [name, far, floor(at.x / cell), floor(at.z / cell)].join(); if (!piles.has(all)) piles.set(all, { name, far, room: -1, list: [] }); piles.get(all).list.push(g); }
      }
      // From a distance every place of a few metres is simpler by itself, or not drawn at all when it is out of the picture, so all of a material may be one mesh, whatever its size. What may break changes its corners, so it stays in its square
      if (afar) for (const [key, pile] of [...piles]) {
        const { name, far, room } = pile, firm = pile.list.filter(({ userData: d }) => !d.breaks && !d.pane && !d.glued), all = room < 0 ? [name, far, 'all'].join() : key;
        piles.delete(key);
        if (firm.length < pile.list.length) piles.set(key + ' breaks', { ...pile, list: pile.list.filter(g => !firm.includes(g)) });
        if (!firm.length) continue;
        if (piles.has(all)) piles.get(all).list.push(...firm); else piles.set(all, { name, far, room, firm: true, list: firm });
      }
      for (const pile of piles.values()) if (pile.firm) Object.assign(pile, piecesOf(pile.list));
      for (const { name, far, room, list, parts = null } of piles.values()) {
        await rest();
        const o = new THREE.Mesh(mergeGeometries(list), materials[name]);
        o.castShadow = !far && !quiet.includes(name) && !materials[name].transparent; o.receiveShadow = !far; o.name = name; o.matrixAutoUpdate = false;
        count += o.geometry.attributes.position.count / 3;
        scene.add(o);
        if (room >= 0) rooms.add(o, room);
        if (base) breakMerged(base.crumble, o, list);
        let from = 0;
        for (const g of list) { const { count } = g.attributes.position, { pane, glued } = g.userData; if (pane) base.panes.add({ ...pane, mesh: o, from, count }); else if (glued) base.panes.join(glued, { mesh: o, from, count }); from += count; }
        for (const g of list) g.dispose();
        if (afar) for (const _ of afar.add(o, parts)) await rest();
      }
      piles.clear();
      for (const { surface, list } of hits.values()) {
        const all = new Float32Array(list.reduce((n, a) => n + a.length, 0)), o = new THREE.Mesh(new THREE.BufferGeometry(), HIDDEN);
        let from = 0;
        for (const a of list) { all.set(a, from); from += a.length; }
        o.geometry.setAttribute('position', new THREE.BufferAttribute(all, 3)); o.matrixAutoUpdate = false;
        shapes.push([o, surface, {}]);
      }
      hits.clear();
      return count;
    }
  };
  return kit;
}

// ---- Ground ----
// A layer of ground over another one, with an uneven edge: strong(x, z) 0 to 1 = how much of it lies there. Made of squares `grain` m large, only where it is. The material comes from layered()
export function layer(material, [x0, z0, x1, z1], strong, y = 0.004, grain = 0.5) {
  const nx = Math.ceil((x1 - x0) / grain), nz = Math.ceil((z1 - z0) / grain), pos = [], col = [], uv = [], index = [], known = new Map();
  const value = (i, j) => clamp(strong(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz)), grid = Float32Array.from({ length: (nx + 1) * (nz + 1) }, (_, k) => value(k % (nx + 1), floor(k / (nx + 1))));
  const point = (i, j) => { const k = j * (nx + 1) + i; if (!known.has(k)) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; known.set(k, pos.length / 3); pos.push(x, y, z); uv.push(x, z); col.push(1, 1, 1, grid[k]); } return known.get(k); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * (nx + 1) + i;
    if (!(grid[k] || grid[k + 1] || grid[k + nx + 1] || grid[k + nx + 2])) continue;
    const a = point(i, j), b = point(i + 1, j), c = point(i, j + 1), d = point(i + 1, j + 1);
    index.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(index);
  const o = new THREE.Mesh(g, material);
  o.receiveShadow = true; o.matrixAutoUpdate = false; o.raycast = () => {};
  return o;
}
export const NOISE = `
float dice2(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float cloud2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice2(i), dice2(i + vec2(1.0, 0.0)), f.x), mix(dice2(i + vec2(0.0, 1.0)), dice2(i + vec2(1.0)), f.x), f.y); }`;
// Large spots of light and dark, so that a repeating picture is not seen on a wide ground. edge = the material of a layer(): how uneven its border is, null = it covers everything. wet = share of the ground that shines
export function spotted(material, { spots = 0.25, size = 6, edge = null, wet = 0 } = {}) {
  if (edge !== null) { material.transparent = true; material.depthWrite = false; material.polygonOffset = true; material.polygonOffsetFactor = -1; material.polygonOffsetUnits = -1; }
  material.vertexColors = true;
  material.onBeforeCompile = s => {
    s.vertexShader = 'varying vec2 vGround;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 onGround = modelMatrix * vec4(transformed, 1.0); vGround = onGround.xz + onGround.y * vec2(0.37, 0.81);');
    s.fragmentShader = 'varying vec2 vGround;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
float wide = cloud2(vGround / ${size.toFixed(2)}) * 0.6 + cloud2(vGround / ${(size / 3.7).toFixed(2)}) * 0.4;
diffuseColor.rgb *= 1.0 + (wide - 0.5) * ${(2 * spots).toFixed(3)};
${edge === null ? '' : `diffuseColor.a = smoothstep(0.4, 0.6, vColor.a + (cloud2(vGround * 2.3) * 0.5 + cloud2(vGround * 8.1) * 0.3 + cloud2(vGround * 23.0) * 0.2 - 0.5) * ${edge.toFixed(2)});`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
${wet ? `{ float pool = smoothstep(${(0.62 - 0.35 * wet).toFixed(3)}, ${(0.8 - 0.3 * wet).toFixed(3)}, wide); roughnessFactor = mix(roughnessFactor, 0.07, pool); diffuseColor.rgb *= 1.0 - 0.45 * pool; }` : ''}`);
  };
  material.customProgramCacheKey = () => ['spotted', spots, size, edge, wet].join();
  return material;
}

// Cards with leaves or grass look the same from behind: three.js would turn their light around there
export function evenly(material) {
  material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  material.customProgramCacheKey = () => 'evenly';
  return material;
}

// ---- Around ----
// The sky: colours at the horizon and above, the sun or the moon with its glow, clouds. All colours as light, not as on the screen
export function sky({ low, high, sun, way, disc = 0.9994, glow = 40, clouds = 0.5, cloud = [0.5, 0.5, 0.5], stars = 0, radius = 150 }) {
  const rgb = c => new THREE.Vector3(...c);
  const material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { way: { value: new THREE.Vector3(...way).normalize() }, low: { value: rgb(low) }, high: { value: rgb(high) }, sun: { value: rgb(sun) }, cloud: { value: rgb(cloud) } },
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 at; uniform vec3 way, low, high, sun, cloud; ${NOISE}
      void main() {
        vec3 d = normalize(at); float h = max(d.y, 0.0), k = max(dot(d, way), 0.0);
        vec3 c = mix(low, high, pow(h, 0.5));
        ${stars ? `vec3 q = d * 120.0; float s = dice2(floor(q.xy) + floor(q.z) * 17.0); c += step(0.988, s) * smoothstep(0.45, 0.0, length(fract(q) - 0.5)) * ${stars.toFixed(2)} * smoothstep(0.1, 0.4, h);` : ''}
        vec2 u = d.xz / (h + 0.18) * 1.3;
        float f = cloud2(u) * 0.5 + cloud2(u * 2.1 + 3.0) * 0.27 + cloud2(u * 4.7) * 0.15 + cloud2(u * 9.9) * 0.08, over = smoothstep(${(0.75 - 0.5 * clouds).toFixed(3)}, ${(1.0 - 0.4 * clouds).toFixed(3)}, f) * smoothstep(0.0, 0.12, h);
        c += sun * (smoothstep(${disc.toFixed(5)}, ${(disc + 0.0003).toFixed(5)}, k) * 20.0 * (1.0 - over) + pow(k, ${(glow * 8).toFixed(1)}) * 0.8 + pow(k, ${(glow / 5).toFixed(1)}) * 0.22);
        c = mix(c, cloud + sun * pow(k, 6.0) * 0.35, over * 0.85);
        gl_FragColor = vec4(c, 1.0);
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 24), material);
  o.renderOrder = -1; o.raycast = () => {}; o.matrixAutoUpdate = false;
  return o;
}
// The one light with a shadow. half = [x, z] of the ground it has to reach
export function sunlight(scene, color, power, way, [x, z], { high = 8, detail = 1 } = {}) {
  const l = new THREE.DirectionalLight(color, power), far = 60, v = new THREE.Vector3(...way).normalize(), c = l.shadow.camera;
  l.position.copy(v).multiplyScalar(far); l.castShadow = true; l.userData.detail = detail;
  // As small a picture as holds everything, seen from the light
  const view = new THREE.Matrix4().lookAt(l.position, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).setPosition(l.position).invert(), all = new THREE.Box3();
  for (const i of [-x, x]) for (const j of [-z, z]) for (const y of [0, high]) all.expandByPoint(new THREE.Vector3(i, y, j).applyMatrix4(view));
  Object.assign(c, { left: all.min.x, right: all.max.x, bottom: all.min.y, top: all.max.y, near: max(0.5, -all.max.z - 25), far: -all.min.z + 2 });
  l.shadow.radius = 1.6; l.shadow.bias = -0.0005; l.shadow.normalBias = 0.035;
  scene.add(l, l.target);
  return l;
}
// A small lamp without a shadow. It costs only where it shines, so `far` is short
export function lamp(scene, at, color, power, far) { const l = new THREE.PointLight(color, power, far, 2); l.position.copy(at); scene.add(l); return l; }
// Many equal small things in one draw. put(o, i) moves the thing number i, color(i) = its tint or nothing
export function many(scene, geo, material, count, put, { color = null, cast = false } = {}) {
  const mesh = new THREE.InstancedMesh(geo, material, count), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) { o.rotation.set(0, 0, 0); o.scale.setScalar(1); put(o, i); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (color) mesh.setColorAt(i, c.set(color(i))); }
  mesh.castShadow = cast; mesh.receiveShadow = true; mesh.raycast = () => {}; mesh.matrixAutoUpdate = false; mesh.computeBoundingSphere();
  scene.add(mesh);
  return mesh;
}
// Inside of `surfaces` of a map it is drawn a moment later, each one between two pictures of the page
export function canvasTexture(w, h, draw, { srgb = true } = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  alone(() => draw(c.getContext('2d', { willReadFrequently: true }), w, h));
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// Out of focus: all that `draw` draws is blurred at once. `g.filter` for every shape on its own takes seconds
export function blurred(g, w, h, px, draw) {
  const m = 4 * px, c = Object.assign(document.createElement('canvas'), { width: w + 2 * m, height: h + 2 * m }), sharp = c.getContext('2d', { willReadFrequently: true });
  sharp.translate(m, m); draw(sharp);
  g.filter = `blur(${px}px)`; g.drawImage(c, -m, -m); g.filter = 'none';
}
// Under a roof there is less light from the sky. rooms = [[x0, z0, x1, z1, top], ...] in the world, one shader for all materials of the map
export function sheltered(materials, rooms, dark = 0.7) {
  if (!rooms.length) return materials;
  const f = v => v.toFixed(2), code = rooms.map(([x0, z0, x1, z1, top]) => `inside = max(inside, roofed(p, vec4(${f(x0)}, ${f(z0)}, ${f(x1)}, ${f(z1)}), ${f(top)}));`).join('\n');
  for (const m of Object.values(materials)) {
    if (!m.isMeshStandardMaterial) continue;
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r);
      s.vertexShader = 'varying vec3 vRoom;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvRoom = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRoom;
float roofed(vec3 p, vec4 r, float top) { vec2 e = min(p.xz - r.xy, r.zw - p.xz); float d = min(e.x, e.y); return step(-0.03, d) * step(p.y, top + 0.03) * (0.62 + 0.38 * smoothstep(0.0, 2.5, d)); }
float sheltered(vec3 p) { float inside = 0.0;\n${code}\nreturn inside; }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{ float k = 1.0 - ${dark.toFixed(2)} * sheltered(vRoom); reflectedLight.indirectDiffuse *= k; reflectedLight.indirectSpecular *= k; }`);
    };
    m.customProgramCacheKey = () => key + code + dark;
  }
  return materials;
}
