// Surfaces of the range, computed in code. metres = size of one repetition, see 3d/surfaces.js of the engine
import * as THREE from 'three';
import { makeSurface, rough, tiled } from 'engine';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = v => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const bent = rough('bend', 2, 5, 3), fibres = tiled('fibre', 14, 420), scratches = tiled('scratch', 7, 256), scratches2 = tiled('scratch2', 21, 200);
const scratch = (x, y) => scratches(x, y) * 0.6 + scratches2(x, y) * 0.4;

// Made once (by gradually() of the engine in build.js) and shared by all places, it takes a few seconds. Do not change them, make a clone
let made = null;
export const createSurfaces = () => made ??= compute();
function compute() {
  const cloud = rough('cloud', 3, 3, 5), grit = rough('grit', 48, 48, 3), pore = tiled('pore', 170), stain = rough('stain', 2, 2, 4), fine = tiled('fine', 256);
  const concrete = makeSurface({ metres: 2.4, close: 0.9, size: 1024, paint(p, x, y) {
    const c = cloud(x, y), g = grit(x, y), hole = step(0.93, 0.98, pore(x, y)) * step(0.4, 0.6, stain(y, x));
    // Seams of the boards it was cast in
    const seam = Math.min(Math.abs(y * 2 % 1 - 0.5), Math.abs(x * 1 % 1 - 0.5) * 2) * 1.2, line = 1 - step(0.001, 0.006, seam);
    p.color = mix([0.45, 0.445, 0.43], [0.62, 0.61, 0.59], c * 0.75 + g * 0.25).map(v => v * (1 - hole * 0.35 - line * 0.3));
    p.height = c * 0.003 + g * 0.0011 - hole * 0.003 - line * 0.003;
    p.rough = 0.8 + g * 0.15;
  } });
  const floor = makeSurface({ metres: 3, close: 0.7, size: 1024, paint(p, x, y) {
    const c = cloud(y, x), g = grit(x, y), worn = stain(x, y), w = step(0.42, 0.68, worn);
    p.color = mix([0.27, 0.275, 0.28], [0.4, 0.4, 0.395], c * 0.6 + g * 0.25 + w * 0.15);
    p.height = g * 0.0005 + c * 0.001;
    p.rough = clamp(0.62 - w * 0.27 + g * 0.16);
  } });
  const wood = makeSurface({ metres: 1.2, close: 0.3, along: [0.12, 1], size: 1024, paint(p, x, y) {
    const bend = bent(x, y), ring = Math.sin((y * 17 + bend * 7) * Math.PI * 2) * 0.5 + 0.5, hair = fibres(x, y), dark = stain(x, y);
    p.color = mix(mix([0.36, 0.25, 0.165], [0.47, 0.34, 0.23], ring * 0.35 + hair * 0.65), [0.26, 0.18, 0.12], step(0.55, 0.8, dark) * 0.35);
    p.height = hair * 0.00025 + ring * 0.0001;
    p.rough = 0.42 + hair * 0.2;
  }, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  const rubber = makeSurface({ metres: 0.25, size: 512, paint(p, x, y) {
    const n = grit(x, y), f = fine(x, y);
    p.color = [0.12, 0.123, 0.128].map(v => v + n * 0.03);
    p.height = n * 0.0004 + f * 0.0001;
    p.rough = 0.75 + f * 0.2;
  } });
  // Wedges of sound absorbing foam, every other square turned
  const foam = makeSurface({ metres: 0.6, size: 512, paint(p, x, y) {
    const i = Math.floor(x * 2), j = Math.floor(y * 2), u = (i + j) % 2 ? x * 2 % 1 : y * 2 % 1, k = Math.abs(u * 4 % 1 - 0.5) * 2, n = grit(x, y), edge = Math.min(x * 2 % 1, y * 2 % 1);
    p.color = [0.24, 0.245, 0.255].map(v => v * (0.55 + 0.6 * k) + n * 0.03 - (edge < 0.012 ? 0.05 : 0));
    p.height = k * 0.03 + n * 0.0003;
    p.rough = 0.95;
  } });
  const paint = makeSurface({ metres: 0.5, size: 512, paint(p, x, y) {
    const n = grit(x, y), s = cloud(x, y);
    p.color = mix([0.24, 0.265, 0.275], [0.28, 0.305, 0.315], s);
    p.height = n * 0.00012;
    p.rough = 0.42 + n * 0.2;
  } });
  // Steel. The colour of a metal is the colour of its reflections
  const brushed = makeSurface({ metres: 0.08, size: 512, paint(p, x, y) {
    const l = scratch(x, y), s = stain(x, y);
    p.color = [0.77, 0.765, 0.75];
    p.height = l * 0.0000045;
    p.rough = clamp(0.24 + l * 0.14 + s * 0.1); p.metal = 1;
  } });
  const black = makeSurface({ metres: 0.06, size: 512, paint(p, x, y) {
    const g = grit(x, y), f = fine(x, y), s = stain(x, y);
    p.color = [0.36, 0.362, 0.375].map(v => v + s * 0.03);
    p.height = f * 0.0000012;
    p.rough = clamp(0.27 + g * 0.05 + f * 0.05 + s * 0.12); p.metal = 1;
  } });
  const knurl = makeSurface({ metres: 0.012, size: 256, paint(p, x, y) {
    const a = Math.abs((x + y) * 6 % 1 - 0.5) * 2, b = Math.abs(((x - y) * 6 % 1 + 1) % 1 - 0.5) * 2, h = Math.min(a, b);
    p.color = [0.2, 0.2, 0.21].map(v => v + step(0.75, 1, h) * 0.32);
    p.height = Math.min(h, 0.8) * 0.0005;
    p.rough = 0.46 - step(0.7, 1, h) * 0.12; p.metal = 1;
  } });
  const brass = new THREE.MeshPhysicalMaterial({ color: '#d9b25f', metalness: 1, roughness: 0.8, roughnessMap: brushed.roughnessMap });
  return { concrete, floor, wood, rubber, foam, paint, brushed, black, knurl, brass };
}
// What bullets and cases know each of them as
export const namesOf = m => new Map([[m.concrete, 'concrete'], [m.floor, 'concrete'], [m.wood, 'wood'], [m.rubber, 'rubber'], [m.foam, 'foam'], [m.paint, 'metal'], [m.brushed, 'metal'], [m.black, 'metal'], [m.brass, 'metal']]);
