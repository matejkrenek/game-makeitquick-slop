// One thing of the hospital alone, for the Objects view, see hospital-exhibit.js
//   const one = await createPiece('piece', 'bed');   what `live` of an object has to give
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, dice } from '../../duel/maps/large/kit.js';
import { COLOR, SHAPES } from '../boxes.js';
import { createGateDoors, hallLift, stairs } from './gates.js';
import { clock, hangingPanel, hangingWire, ledges, page, plate, radiator, tubes } from './hospital.js';
import { FILMS, LIT, SHEETS, film, lit, sheet } from './hospital-pictures.js';
import { display } from './hospital-screens.js';
import { MORE } from './hospital-rooms.js';
import { MARKS, WORDS, board, createMaterials, mark } from './hospital-surfaces.js';
import { DRAW, bag, body } from './hospital-things.js';
import { FLOOR, HANG, LIE, ON, arrowBoard, cableTray, duct, fan, handrail, hotPipes, leaf } from './hospital-walls.js';
import { cabin, createDoors, liftMaterials } from './lift.js';
import { HALLWAY, HIGH, ROOMS } from './plan.js';
import { brokenWindow, wholeWindow, windowMaterials } from './windows.js';

const LOOKS = 6, { PI } = Math;   // how many different ones of a thing drawn by chance are offered
const HOLE = { w: 1.9, y0: 0.9, y1: 2.5 }, EXIT = WORDS.indexOf('EXIT'), title = t => t[0] + t.slice(1).toLowerCase();
// A piece of the wall behind what hangs there, m
const wall = (kit, w, y0, y1) => kit.box('plaster', w + 0.12, y1 - y0, 0.05, [0, y0, -0.025], { edge: 0, tint: '#c3cbbd' });
const lay = (kit, name, w, d, what) => kit.put(name, what ? mark(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), what) : new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), [0, 0.004, 0], { uv: 'own' });
// A box from the floor of the zombie mode, it is not made with the kit
const found = what => (kit, rnd, kind, scene) => { const [body, shine] = SHAPES[what]().map(list => mergeGeometries(list)); for (const [geo, material] of [[body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 })], [shine, new THREE.MeshBasicMaterial({ color: new THREE.Color(COLOR[what]).multiplyScalar(1.5) })]]) scene.add(new THREE.Mesh(geo, material)); };

// { draw(kit, rnd, kind, scene, materials), kinds: [names of its versions], flat: it lies there and has no front, back: its front already looks to -z, more: () => other materials it needs, late: draw after everything is merged }
const PARTS = {
  bag: { draw: (kit, rnd) => bag(kit, Math.floor(rnd() * 97)) }, body: { draw: kit => body(kit, [0, 0, 0]) },
  page: { flat: true, draw: kit => page(kit, [0, 0.004, 0]) },
  plate: { kinds: WORDS.slice(0, EXIT).concat('LIFT').map(title), draw: (kit, rnd, kind) => plate(kit, kind.toUpperCase()) },
  arrow: { kinds: ['To the right', 'To the left'], draw(kit, rnd, kind) { const [w, y0, y1] = HANG.arrow; wall(kit, w, y0, y1); arrowBoard(kit, kind === 'To the left' ? -1 : 1); } },
  blood: { kinds: WORDS.slice(WORDS.indexOf('LIFT') + 1).map(title), draw(kit, rnd, kind) { wall(kit, 2.7, 1.6, 2.3); kit.put('sign', board(WORDS.indexOf(kind.toUpperCase()), 2.6, 2.6 * 0.19), [0, 1.95, 0.006], { uv: 'own', tint: '#6a0a06' }); } },
  marks: { flat: true, kinds: MARKS.map(title), draw(kit, rnd, kind) { const what = kind.toLowerCase(), i = MARKS.indexOf(what); lay(kit, i < 5 ? 'grime' : 'blood', ...what === 'hand' ? [0.23, 0.23] : [1.2, 1.2], what); } },
  puddle: { flat: true, draw: kit => lay(kit, 'wet', 2.8, 1.8) }, ammo: { draw: found('ammo') }, firstaid: { draw: found('aid') },
  door: { kinds: ['Blue', 'Brown', 'Green', 'Children', 'Boiler room', 'Chapel', 'Isolation'], draw: (kit, rnd, kind) => leaf(kit, 0.78, { Blue: '#6f8f94', Brown: '#8a7f62', Green: '#7f9a86', Children: '#b98a3a', 'Boiler room': '#5f6664', Chapel: '#5f4530', Isolation: '#8a8f8a' }[kind]) },
  gate: { more: liftMaterials, draw: kit => stairs(kit, { side: 1 }) }, halllift: { more: liftMaterials, kinds: ['Open', 'Shut'], draw: (kit, rnd) => hallLift(kit, { side: 1 }, rnd, 'B'), late(kit, kind, scene, m) { createGateDoors(scene, m, [{ at: [0, 0], turn: 0, hall: true }]).open = kind === 'Open' ? 1 : 0; } }, window: { more: windowMaterials, draw: (kit, rnd) => kit.within([0, HOLE.y0, 0], 0, () => wholeWindow(kit, HOLE, rnd)) }, broken: { more: windowMaterials, draw: (kit, rnd) => kit.within([0, HOLE.y0, 0], 0, () => brokenWindow(kit, HOLE, rnd)) },
  ledge: { back: true, draw: kit => ledges(kit, { broken: [{ at: [0, 0], turn: 0 }] }) },
  lift: { back: true, more: liftMaterials, kinds: ['Open', 'Shut'], draw: kit => cabin(kit), late(kit, kind, scene, m) { const doors = createDoors(scene, m, kit); doors.open = kind === 'Open' ? 1 : 0; doors.call(kind === 'Open'); } },
  lamp: { kinds: ['On', 'Off'], draw: (kit, rnd, kind) => tubes(kit, kind === 'On' ? 'tube' : 'off') }, fan: { draw: fan }, duct: { draw: kit => duct(kit, 5, 0) }, hot: { draw: kit => hotPipes(kit, 4, 0) }, tray: { draw: (kit, rnd) => cableTray(kit, -3, 3, 0, rnd) }, panel: { draw: kit => hangingPanel(kit, 0, 0) }, wire: { draw: kit => hangingWire(kit, 0, 0) },
  radiator: { draw: radiator }, rail: { draw(kit) { wall(kit, 3, 0.7, 1.1); handrail(kit, 3); } }, clock: { draw(kit) { wall(kit, 0.5, 2.1, 2.6); clock(kit); } }
};
const inRooms = (list, id) => Object.entries(list).filter(([, all]) => all.includes(id)).map(([room]) => room);
const standsIn = id => [...Object.entries(ROOMS).filter(([, o]) => [...(o.mid ?? []), ...(o.wall ?? [])].some(([what]) => what === id) || o.line?.includes(id) || o.rows === id || o.front === id).map(([room]) => room), ...HALLWAY.some(([what]) => what === id) ? ['corridor'] : []];
const KINDS = {
  // Shelves of the pharmacy have medicine on them
  piece: id => ({ ...['vending', 'washer', 'washers', 'stall'].includes(id) ? { more: windowMaterials } : {}, ...['shelf', 'long'].includes(id) ? { kinds: ['Storage', 'Pharmacy'] } : {}, rooms: standsIn(id), draw: (kit, rnd, kind) => ({ ...DRAW, ...MORE })[id](kit, rnd, kind?.toLowerCase() ?? standsIn(id)[0]) }),
  wall: id => ({ rooms: inRooms(ON, id), draw(kit, rnd) { const [w, y0, y1, draw] = HANG[id]; wall(kit, w, y0, y1); draw(kit, rnd, (...all) => rnd.pick(all)); } }),
  floor: id => ({ flat: true, rooms: inRooms(FLOOR, id), draw: LIE[id] }),
  sheet: id => ({ draw(kit) { wall(kit, 0.45, 1, 1.72); kit.put('posters', sheet(SHEETS[id], 0.45, 0.6), [0, 1.36, 0.004], { uv: 'own' }); } }),
  lit: id => ({ draw(kit) { const [w, h] = id === 'window' ? [0.86, 1.48] : [0.42, 0.52]; kit.box('steel', w + 0.06, h + 0.06, 0.04, [0, 0, -0.022], { tint: '#2a2f30', edge: 0.006 }); kit.put(...id in LIT ? ['shown', lit(LIT[id], w, h)] : ['films', film(FILMS[id], w, h)], [0, h / 2 + 0.03, 0.001], { uv: 'own' }); } }),
  screen: id => ({ draw(kit) { kit.box('steel', 0.62, 0.45, 0.04, [0, 0, -0.022], { tint: '#2a2f30', edge: 0.006 }); kit.put('screens', display(id, 0.58, 0.4), [0, 0.225, 0.001], { uv: 'own' }); } }),
  part: id => PARTS[id]
};

export async function createPiece(type, id) {
  const { draw, kinds, flat, back, more, late, rooms } = KINDS[type](id), root = new THREE.Group(), materials = { ...createMaterials(), ...more?.() }, nothing = () => {};
  let kind = kinds?.[0], look = 1, now = null, turn = 0;
  const one = { root, size: [1, 1, 1], at: new THREE.Vector3(), moves: [{ id: 'stand', name: 'Stand', group: '' }], play: nothing, update: nothing, choices: [], note: rooms?.length ? 'In: ' + rooms.map(r => (ROOMS[r]?.name ?? r).toLowerCase()).join(', ') : '' };
  async function build() {
    const mine = ++turn, scene = new THREE.Group(), rnd = dice(look * 7919);
    // Whoever draws may ask for things that stop people or break, here they do nothing
    const kit = createKit({ scene, person: { solid: ({ min, max }) => ({ min: new THREE.Vector3(...min), max: new THREE.Vector3(...max) }) } }, materials, { hide: nothing, panes: { add: nothing, hit: nothing }, crumble: { add: nothing, shred: nothing, hit: nothing } });
    const { put } = kit, drawn = new THREE.Box3();
    kit.put = (...all) => { const g = put(...all); drawn.union(g.boundingBox); return g; };
    draw(kit, rnd, kind, scene, materials);
    if (flat) { const [x0, , z0] = drawn.min, [x1, , z1] = drawn.max; put('lino', new THREE.PlaneGeometry(x1 - x0 + 0.3, z1 - z0 + 0.3).rotateX(-PI / 2), [(x0 + x1) / 2, 0, (z0 + z1) / 2], { tint: '#8f8d86' }); }   // a piece of the floor under it
    const chance = rnd() !== dice(look * 7919)();   // somebody asked the dice, so it can look otherwise
    await kit.finish();
    if (mine !== turn) return chance;   // another one was chosen meanwhile
    late?.(kit, kind, scene, materials);
    // Its front looks to -z as the view expects, it stands on the ground and in the middle
    if (!flat && !back) scene.rotation.y = PI;
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene), middle = box.getCenter(new THREE.Vector3());
    scene.position.set(-middle.x, 0.002 - box.min.y, -middle.z);
    one.size = box.getSize(new THREE.Vector3()).toArray();
    if (now) { now.removeFromParent(); now.traverse(o => o.geometry?.dispose()); }
    root.add(now = scene);
    return chance;
  }
  const again = () => build().catch(console.error);
  if (kinds) one.choices.push({ name: 'Which one', options: kinds.map(k => ({ id: k, name: k })), get: () => kind, pick(k) { kind = k; again(); } });
  if (await build()) one.choices.push({ name: 'By chance', options: Array.from({ length: LOOKS }, (_, i) => ({ id: i + 1, name: String(i + 1) })), get: () => look, pick(n) { look = n; again(); } });
  return one;
}
