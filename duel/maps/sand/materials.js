// Materials of Desert town. All of them take the tint of a shape on top (vertexColors). What a thing needs only for itself, it has in its own file and is merged in here
import * as THREE from 'three';
import { closeUp, makeSurface, random, rough, tiled } from 'engine';
import { sheltered } from '../large/kit.js';
import { photo } from '../surfaces/photo.js';
import { clayMaterials } from './clay.js';
import { HOUSES, SUN } from './plan.js';
import { propMaterials } from './props.js';
import { stallMaterials } from './stalls.js';
import { wellMaterials } from './well.js';

const { PI, sin, abs, min, max } = Math;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = v => max(0, min(1, v)), step = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// Everything outside is worn: large spots of colour so that the picture does not repeat, and sand blown on the ground of walls and on what looks up
const WORN = `
varying vec3 vPlace;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0)), f.x), f.y); }
`;
export function worn(material, { sand = 0, spots = 0.22 } = {}) {
  material.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vPlace;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WORN)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 at = vPlace.xz + vPlace.y * vec2(0.37, 0.81);
  float n = cloud(at * 0.43) * 0.6 + cloud(at * 1.7) * 0.4;
  diffuseColor.rgb *= 1.0 + (n - 0.5) * ${(2 * spots).toFixed(3)};
  float up = inverseTransformDirection(normalize(vNormal), viewMatrix).y;
  float dust = max(smoothstep(0.75, 0.0, vPlace.y + (n - 0.5) * 0.7), smoothstep(0.6, 0.95, up) * 0.8) * ${sand.toFixed(2)};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.375, 0.23) * (0.85 + 0.3 * n), dust);
}`);
  };
  material.customProgramCacheKey = () => `worn ${sand} ${spots}`;
  return material;
}

export function createMaterials() {
  const cloud = rough('sand-cloud', 3, 3, 5), grit = rough('sand-grit', 64, 64, 3), bend = rough('sand-bend', 3, 3, 3), hair = tiled('sand-hair', 5, 210);
  const surface = (o, wear) => worn(o.isMaterial ? o : makeSurface(o), wear), plain = (color, more, wear) => worn(new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...more }), wear);
  const m = wellMaterials();
  for (const name in m) worn(m[name], { spots: 0.12 });
  // Ripples made by the wind, trodden flat in places, and small stones
  m.sand = surface(photo('sand', { tone: [0.77, 0.655, 0.5], sharp: 16, close: 0.5 }), { spots: 0.2 });
  // Clay and straw
  m.clay = surface(photo('rough', { metres: 2.6, tone: [0.79, 0.7, 0.58], close: 0.7 }), { sand: 0.75 });
  for (const [name, color] of [['ochre', '#f0dabb'], ['white', '#fffaf2'], ['rose', '#efcfb8']]) { const one = m[name] = closeUp(m.clay.clone(), 2.6, 0.7); one.color.multiply(new THREE.Color(color)); if (name === 'white') one.color.multiplyScalar(1.22); worn(one, { sand: 0.75 }); }
  m.stone = surface({ metres: 1.6, close: 1, size: 512, paint(p, x, y) {
    const c = cloud(x, y), g = grit(x, y), bed = sin((y * 11 + bend(x, y) * 3) * 2 * PI) * 0.5 + 0.5;
    p.color = mix([0.66, 0.54, 0.39], [0.82, 0.71, 0.54], c * 0.5 + bed * 0.2 + g * 0.3);
    p.height = c * 0.01 + bed * 0.0015 + g * 0.003;
    p.rough = 0.85 + g * 0.1;
  } }, { sand: 0.4 });
  // Boards bleached by the sun. The grain goes along u
  m.wood = surface(photo('timber', { metres: 0.8, tone: [0.52, 0.4, 0.285], close: 0.5, along: [0.12, 1], roughness: 1.4 }), { sand: 0.25, spots: 0.3 });
  m.door = worn(Object.assign(closeUp(m.wood.clone(), 0.8, 0.5, [0.12, 1]), { color: m.wood.color.clone().multiply(new THREE.Color('#7fc0c4')).multiplyScalar(1.9) }), { sand: 0.3, spots: 0.3 });   // painted long ago
  // Cloth lets a part of the light through, so its lower side is not black
  const cloth = (stripe, k = 0.3) => {
    const one = surface({ metres: 1.2, close: 0.3, size: 256, side: THREE.DoubleSide, paint(p, x, y) {
      const w = (abs(sin(x * 90 * PI)) + abs(sin(y * 90 * PI))) / 2;
      p.color = stripe(x).map(v => v * (0.86 + 0.14 * w) * (0.92 + 0.16 * cloud(x, y)));
      p.height = w * 0.0006; p.rough = 0.92;
    } }, { spots: 0.14 });
    one.emissive.set('#ffffff'); one.emissiveMap = one.map; one.emissiveIntensity = k;
    return one;
  };
  m.red = cloth(x => x * 4 % 1 < 0.5 ? [0.66, 0.17, 0.12] : [0.88, 0.8, 0.66]);
  m.blue = cloth(x => x * 4 % 1 < 0.5 ? [0.15, 0.29, 0.42] : [0.88, 0.8, 0.66]);
  m.sail = cloth(x => x % 1 < 0.08 ? [0.7, 0.56, 0.38] : [0.88, 0.77, 0.6], 0.42);
  m.carpet = worn(new THREE.MeshStandardMaterial({ map: carpet(), roughness: 0.95 }), { spots: 0.12 });
  m.iron = plain('#2d2926', { metalness: 0.7, roughness: 0.6 }, { sand: 0.2 });
  m.rope = plain('#8d7350', { roughness: 0.95 });
  m.dark = plain('#15100c', { roughness: 1 }, { spots: 0 });
  m.water = new THREE.MeshStandardMaterial({ color: '#0d2a2a', roughness: 0.06, metalness: 0.1 });
  m.trunk = surface({ metres: 0.6, size: 256, paint(p, x, y) {
    const k = y * 6 % 1, g = grit(x, y), h = hair(y, x);
    p.color = mix([0.3, 0.22, 0.15], [0.56, 0.44, 0.32], k * 0.6 + g * 0.2 + h * 0.2);
    p.height = k * 0.016 + h * 0.003; p.rough = 0.95;
  } });
  m.leaf = plain('#6c7f3a', { side: THREE.DoubleSide, roughness: 0.6, emissive: '#5b7020', emissiveIntensity: 0.12 }, { spots: 0.4 });
  m.dry = plain('#9c8350', { side: THREE.DoubleSide, roughness: 0.9 }, { spots: 0.4 });
  m.fruit = plain('#d9772a', { roughness: 0.55 }, { spots: 0.3 });
  Object.assign(m, propMaterials(worn), clayMaterials(worn), stallMaterials(SUN));
  for (const name in m) { m[name].name = name; m[name].vertexColors = true; m[name].shadowSide = THREE.DoubleSide; }   // both sides cast, otherwise light gets in under the walls
  return sheltered(m, HOUSES.map(({ x, z, high }) => [x[0], z[0], x[1], z[1], high]), 0.6);
}

function carpet() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 512, H = c.height = 768, dice = random('sand', 'carpet');
  const fill = (color, d) => { g.fillStyle = color; g.fillRect(d, d, W - 2 * d, H - 2 * d); }, rhomb = (x, y, w, h, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.fill(); };
  fill('#d8c39a', 0); fill('#6d1a18', 14); fill('#1f2f4a', 62); fill('#d2b583', 70); fill('#84231c', 78);
  for (let i = 0; i < 12; i++) for (const y of [38, H - 38]) rhomb(50 + i * 37.5, y, 13, 15, i % 2 ? '#d2b583' : '#c0762c');
  for (let i = 0; i < 18; i++) for (const x of [38, W - 38]) rhomb(x, 60 + i * 38, 13, 15, i % 2 ? '#d2b583' : '#c0762c');
  for (const y of [210, 384, 558]) [[130, 105, '#1f2f4a'], [108, 86, '#d2b583'], [92, 72, '#84231c'], [58, 46, '#c0762c'], [30, 24, '#1f2f4a']].forEach(([w, h, color]) => rhomb(W / 2, y, w, h, color));
  for (const y of [122, 297, 471, 646]) for (const x of [118, W - 118]) { rhomb(x, y, 30, 34, '#d2b583'); rhomb(x, y, 20, 23, '#1f2f4a'); }
  for (let i = 0; i < 5200; i++) { g.globalAlpha = 0.05 + dice() * 0.1; g.fillStyle = dice() < 0.5 ? '#000' : '#e6cfa4'; g.fillRect(dice() * W, dice() * H, 1 + dice() * 9, 1); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
