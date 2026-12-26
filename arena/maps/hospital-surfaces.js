// What the floors of the hospital are made of. Computed once for the page: the next floor is only other shapes, nothing new goes to the graphics card but them
import * as THREE from 'three';
import { makeSurface, rough } from 'engine';
import { aged } from './aged.js';
import { createLitter } from './hospital-litter.js';
import { createPictures } from './hospital-pictures.js';
import { createScreens } from './hospital-screens.js';
import { signMaterials } from './hospital-signs.js';
import { createWares } from './hospital-shop.js';
import { photo } from '../../duel/maps/surfaces/photo.js';
import { canvasTexture, dice, spotted } from '../../duel/maps/large/kit.js';

const { PI, sin, abs } = Math;
export const WORDS = ['RECEPTION', 'WARD', 'LABORATORY', 'SURGERY', 'STORAGE', 'CANTEEN', 'MORGUE', 'OFFICE', 'RADIOLOGY', 'PHARMACY', 'INTENSIVE CARE', 'EMERGENCY', 'CHILDREN', 'CHAPEL', 'LAUNDRY', 'BOILER ROOM', 'DENTIST', 'WASHROOM', 'THERAPY', 'ARCHIVE', 'KITCHEN', 'STAFF ROOM', 'ISOLATION', 'MERCHANT', 'EXIT', 'LIFT'];
// Written in blood by hand, two by two in their picture, SIDE m large with everything that ran down from it. Made by tools/blood-writing.py
export const WRITTEN = ['They hear you', 'Do not sleep', 'No way out', 'He is still operating'], SIDE = 1.6;
export const writing = text => { const g = new THREE.PlaneGeometry(SIDE, SIDE), uv = g.attributes.uv, i = WRITTEN.indexOf(text); for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + i % 2) / 2, (uv.getY(k) + 1 - Math.floor(i / 2)) / 2); return g; };
// Marks in their picture, from the top on the left
export const MARKS = ['run', 'run2', 'pipe', 'dirt', 'dirt2', 'hand', 'wiped', 'splash', 'pool'];
// A flat shape shows only the mark `name`
export const mark = (g, name) => { const uv = g.attributes.uv, i = MARKS.indexOf(name); for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i % 3) / 3, (uv.getY(k) + 2 - Math.floor(i / 3)) / 3); return g; };
// How deep water is: round drops that flowed together, a sharp edge all around and a few splashes beside it
function puddle(g, w, h) {
  const rnd = dice(9), drops = [...Array.from({ length: 13 }, () => [w / 2 + rnd.of(-140, 140), h / 2 + rnd.of(-52, 52), rnd.of(26, 58)]), ...Array.from({ length: 12 }, () => { const a = rnd() * 7; return [w / 2 + rnd.of(200, 238) * Math.cos(a), h / 2 + rnd.of(92, 116) * sin(a), rnd.of(2, 6)]; })], data = g.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { let much = 0; for (const [a, b, r] of drops) much += (r * r / ((x - a) ** 2 + (y - b) ** 2 + 1)) ** 1.5; const edge = Math.min(x, y, w - x, h - y) / 10; data.data.fill(255 * 0.62 * Math.max(0, Math.min(1, (much - 1) * 3.5, edge)), i, i + 3); data.data[i + 3] = 255; }
  g.putImageData(data, 0, 0);
}
let made = null;
export const createMaterials = () => made ??= make();
function make() {
  const cloud = rough('ward-cloud', 3, 3, 5);
  const paint = o => makeSurface({ size: 512, vertexColors: true, ...o });
  // Photographs of ambientCG, light enough to take the colour of each thing
  const tiles = aged(photo('glazed', { vertexColors: true, tone: [0.9, 0.92, 0.9] }), 'wall'), plaster = aged(photo('peeling', { vertexColors: true, tone: [0.93, 0.93, 0.89], close: 0.35 }), 'wall', 1, [0.95, 0.95, 0.91]);
  const check = aged(photo('checker', { vertexColors: true, tone: [0.62, 0.62, 0.59], sharp: 16 }), 'floor'), white = aged(photo('terrazzo', { vertexColors: true, tone: [0.72, 0.72, 0.69], sharp: 16 }), 'floor'), lino = aged(photo('speckled', { vertexColors: true, tone: [0.74, 0.74, 0.71], sharp: 16 }), 'floor');
  const panels = aged(photo('panels', { vertexColors: true, tone: [0.76, 0.76, 0.72], close: 0.7 }), 'ceiling'), steel = aged(photo('enamel', { vertexColors: true, tone: [0.9, 0.9, 0.88], relief: 0.4 }), 'thing');
  const cloth = paint({ metres: 0.4, size: 256, side: THREE.DoubleSide, paint(p, x, y) { const w = (abs(sin(x * 60 * PI)) + abs(sin(y * 60 * PI))) / 2; p.color = [1, 1, 1].map(v => v * (0.78 + 0.16 * w) * (0.85 + 0.15 * cloud(x, y))); p.height = w * 0.0003; p.rough = 0.92; } });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (...c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }), flat = o => plain({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
  // Blood and dirt are nine photographed marks, see mark(): how much of it lies there and how thick
  const { map: much, normalMap: thick } = photo('marks'), left = o => flat({ alphaMap: much, ...o });
  // Writing: the picture says how much blood lies there, a thin layer lets the wall through and is red, a thick one is nearly black and still wet
  function bloody({ map, normalMap }) {
    const o = flat({ alphaMap: map, normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.6 });
    o.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', `float blood = texture2D( alphaMap, vAlphaMapUv ).g, thick = smoothstep( 0.25, 0.85, blood );
diffuseColor = vec4( diffuseColor.rgb * mix( vec3( 0.21, 0.009, 0.003 ), vec3( 0.05, 0.0024, 0.0012 ), thick ), 0.97 * smoothstep( 0.02, 0.3, blood ) );`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( roughness, 0.2, thick );'); };
    o.customProgramCacheKey = () => 'bloody';
    return o;
  }
  const night = canvasTexture(64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#16233c'); s.addColorStop(1, '#31486a'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  const m = {
    ...createPictures(), litter: createLitter(),
    tiles, check, white, lino, plaster, panels, steel, cloth, lawn: spotted(photo('grass', { tone: [0.1, 0.11, 0.08], close: 0.3 }), { spots: 0.3 }), bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.3, 0.25, 0.21] }), wood: photo('planks', { vertexColors: true, tone: [0.8, 0.76, 0.7], close: 0.4, along: [0.12, 1] }), leather: photo('leather', { metres: 0.5, vertexColors: true, roughness: 0.95 }),
    card: photo('plaster', { vertexColors: true, tone: [0.95, 0.95, 0.95], close: 0.3 }), trim: aged(plain({ roughness: 0.55 }), 'thing'), white2: aged(plain({ roughness: 0.25 }), 'thing', 0.7), plastic: aged(plain({ roughness: 0.45 }), 'thing', 0.8), rubber: plain({ roughness: 0.85 }), dark: plain({ color: '#0b0d0d', roughness: 0.6 }), gloom: plain({ color: '#17191a', roughness: 1, envMapIntensity: 0.05 }), glow: shine(7, 8, 7.4), lampRed: shine(5, 0.35, 0.15), beacon: shine(0.16, 0.012, 0.008), lampGreen: shine(0.3, 5, 1.2), hollow: shine(0.004, 0.005, 0.005), paper: plain({ roughness: 0.9 }), glass: plain({ roughness: 0.08, metalness: 0.1 }), chrome: plain({ roughness: 0.17, metalness: 0.78 }), mirror: plain({ color: '#cfd8d4', roughness: 0.06, metalness: 1 }), stripes: plain({ color: '#b08a1c', roughness: 0.6 }),
    tube: shine(9, 11, 10), tube1: shine(9, 11, 10), tube2: shine(11, 9, 6), off: plain({ color: '#7d8682', roughness: 0.3 }), exit: shine(0.05, 0.75, 0.32), screens: createScreens(), wares: createWares(), night: new THREE.MeshBasicMaterial({ map: night }),
    blood: left({ color: '#3d0403', normalMap: thick, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.16 }), dried: left({ color: '#380604', roughness: 0.6 }), grime: left({ color: '#33271a', opacity: 0.85, roughness: 0.9 }), wet: new THREE.MeshStandardMaterial({ color: '#2a332f', transparent: true, depthWrite: false, roughness: 0.03, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, alphaMap: canvasTexture(512, 256, puddle, { srgb: false }) }),
    written: bloody(photo('writing')), ...signMaterials(WORDS, plain)
  };
  // The number of the floor over the doors of the lift, m.number.show(n)
  const ink = canvasTexture(96, 64, () => {}), pen = ink.image.getContext('2d');
  m.number = Object.assign(new THREE.MeshBasicMaterial({ map: ink, color: new THREE.Color(2.4, 2.4, 2.4) }), { show(n) { pen.fillStyle = '#120302'; pen.fillRect(0, 0, 96, 64); pen.fillStyle = '#ff4a24'; pen.font = '700 54px monospace'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(n, 48, 35, 88); ink.needsUpdate = true; } });
  m.number.show('1');
  return m;
}
