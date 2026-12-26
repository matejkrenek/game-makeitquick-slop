// What a skyscraper that is being built is made of, on top of the materials of the hospital, whose things stand here too. Computed once for the page: the next floor is only other shapes
import * as THREE from 'three';
import { photo } from '../../../duel/maps/surfaces/photo.js';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { drumSheet } from './barrels.js';
import { cementMaterials } from './cement.js';
import { energySheet } from './energy.js';
import { gensetSheet } from './generator.js';
import { helicopterMaterials } from './helicopter.js';
import { STOREY } from './hoist.js';
import { machineSheet } from './machines.js';
import { lineMaterials } from './lines.js';
import { labelSheet } from './glass.js';
import { lunchSheet } from './lunch.js';
import { pasted } from './posters.js';
import { rollMaterials } from './rolls.js';
import { sheetMaterials } from './sheets.js';
import { rackSheet } from './racks.js';
import { mixerSheet } from './mixer.js';
import { pailSheet } from './buckets.js';
import { fittedSheet } from './shaft.js';
import { signSheet } from './signs.js';
import { smallSheet } from './small.js';
import { neighbourMaterials } from './towers.js';
import { tarpMaterials } from './tarps.js';
import { toiletSheet } from './toilet.js';

const { PI, floor, sin } = Math;
let made = null;
export function towerMaterials() {
  if (made) return made;
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), over = (texture, metres) => { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.setScalar(1 / metres); return texture; };
  // The tarpaulin over the scaffolding of the facade, one storey of it: folds, eyelets with ropes, the edge of the floor behind it, dirt that ran down. It repeats, so the hoist may stop at any storey
  const tarp = over(canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(3107), k = n / STOREY;
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 8) { const u = x / n * 2 * PI, v = 0.5 + 0.22 * sin(u * 3 + 0.5 * sin(y / n * 2 * PI)) + 0.13 * sin(u * 7 + sin(y / n * 4 * PI)) + 0.06 * sin(u * 17); g.fillStyle = `rgb(${50 + v * 40},${74 + v * 52},${88 + v * 58})`; g.fillRect(x, y, 8, 2); }
    for (let i = 0; i < 60; i++) { const x = rnd() * n, y = rnd() * n, h = rnd.of(80, 420), w = rnd.of(3, 26); for (const q of [0, -n]) { const s = g.createLinearGradient(0, y + q, 0, y + q + h); s.addColorStop(0, 'rgba(26,28,26,0.22)'); s.addColorStop(1, 'rgba(26,28,26,0)'); g.fillStyle = s; g.fillRect(x, y + q, w, h); } }
    // Where the floor is, the sheets overlap over the edge of the concrete
    g.fillStyle = 'rgba(14,20,24,0.55)'; g.fillRect(0, n - 0.32 * k, n, 0.05 * k); g.fillStyle = 'rgba(160,172,170,0.14)'; g.fillRect(0, n - 0.27 * k, n, 0.27 * k); g.fillStyle = 'rgba(12,16,20,0.7)'; g.fillRect(0, n - 0.03 * k, n, 0.03 * k);
    for (let i = 0; i < 12; i++) for (const y of [0.1, STOREY - 0.38]) { const x = (i + 0.5) / 12 * n; g.fillStyle = '#c9cdc6'; g.beginPath(); g.arc(x, y * k, 7, 0, 7); g.fill(); g.fillStyle = '#0c1013'; g.beginPath(); g.arc(x, y * k, 4, 0, 7); g.fill(); g.strokeStyle = 'rgba(215,205,180,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y * k); g.lineTo(x + 9, y * k - 30); g.stroke(); }
    for (const [x, y, a] of [[0.2, 0.42, 0.2], [0.68, 0.55, -0.35]]) { g.save(); g.translate(x * n, y * n); g.rotate(a); g.fillStyle = '#070a0d'; g.beginPath(); g.ellipse(0, 0, 60, 13, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(180,195,195,0.35)'; g.lineWidth = 3; g.stroke(); g.restore(); }
  }), STOREY);
  // Woven wire and nets, and the bars of masts and cranes: a square metre or two of each
  const wire = (size, metres, cells, thick, color, more = () => {}) => over(canvasTexture(size, size, (g, n) => { g.clearRect(0, 0, n, n); g.strokeStyle = color; g.lineWidth = thick * n / metres; for (let i = 0; i <= cells; i++) { const v = i * n / cells; g.beginPath(); g.moveTo(v, 0); g.lineTo(v, n); g.moveTo(0, v); g.lineTo(n, v); g.stroke(); } more(g, n); }), metres);
  const grid = (map, o) => plain({ map, transparent: true, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide, roughness: 0.6, ...o });
  const lattice = over(canvasTexture(256, 256, (g, n) => { g.clearRect(0, 0, n, n); g.strokeStyle = '#fff'; g.lineWidth = n * 0.075; g.beginPath(); g.moveTo(0, 0); g.lineTo(n, n / 2); g.lineTo(0, n); g.moveTo(0, n / 2); g.lineTo(n, n / 2); g.moveTo(0, 0); g.lineTo(n, 0); g.moveTo(0, n); g.lineTo(n, n); g.stroke(); g.lineWidth = n * 0.16; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, n); g.moveTo(n, 0); g.lineTo(n, n); g.stroke(); }), 1);
  // Stripes that warn, and what is written on things
  const stripes = over(canvasTexture(128, 128, (g, n) => { g.fillStyle = '#d9a514'; g.fillRect(0, 0, n, n); g.fillStyle = '#15140f'; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(i * n, n); g.lineTo(i * n + n / 2, n); g.lineTo(i * n + n * 1.5, 0); g.lineTo(i * n + n, 0); g.fill(); } }), 0.4);
  const boards = signSheet();
  // A hole through the floor: its sides and the dark floor below are worked out from how one looks into it. uv = m from its middle
  const pit = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vAt; varying vec2 vUv; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vAt; varying vec2 vUv;
float dice1(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float cloud1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice1(i), dice1(i + vec2(1.0, 0.0)), f.x), mix(dice1(i + vec2(0.0, 1.0)), dice1(i + vec2(1.0)), f.x), f.y); }
void main() {
  vec3 d = normalize(vAt - cameraPosition); float down = max(-d.y, 0.02); vec2 s = d.xz / down, a = vec2(1.3);
  vec2 t = abs(a * sign(s) - vUv) / (abs(s) + 1e-4); float q = min(t.x, t.y);
  vec3 c;
  if (q < 0.34) { vec2 w = t.x < t.y ? vec2(vUv.y + s.y * q, q) : vec2(vUv.x + s.x * q, q); c = vec3(0.16, 0.155, 0.145) * (0.6 + 0.6 * cloud1(w * 9.0)) * (1.0 - q * 2.0); c = mix(c, vec3(0.10, 0.045, 0.02), step(abs(q - 0.17), 0.012)); }
  else { vec2 p = vUv + s * 3.6; float lamp = exp(-dot(p - vec2(1.2, -0.8), p - vec2(1.2, -0.8)) / 5.0); c = vec3(0.012, 0.014, 0.018) + vec3(0.20, 0.10, 0.035) * lamp * (0.5 + 0.7 * cloud1(p * 2.0)); c *= 1.0 - 0.6 * step(0.62, cloud1(p * 1.1 + 7.0)); }
  gl_FragColor = vec4(c, 1.0);
}` });
  return made = {
    ...helicopterMaterials(),
    drums: plain({ map: drumSheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.6 }),
    ...sheetMaterials(), ...rollMaterials(), ...lineMaterials(), ...neighbourMaterials(),
    pails: plain({ map: pailSheet(), roughness: 0.5 }),
    fitted: plain({ map: fittedSheet(), alphaTest: 0.5, roughness: 0.45 }),   // doors of the shaft and the deck
    mixer: plain({ map: mixerSheet(), alphaTest: 0.5, roughness: 0.55 }),
    ...cementMaterials(), concrete: photo('concrete', { vertexColors: true, tone: [0.66, 0.65, 0.62] }), ply: photo('planks', { vertexColors: true, tone: [0.82, 0.72, 0.55], close: 0.4, along: [0.12, 1] }),
    iron: plain({ roughness: 0.5, metalness: 0.55 }), painted: plain({ roughness: 0.5, metalness: 0.1 }), rust: photo('rough', { vertexColors: true, tone: [0.45, 0.27, 0.17], metalness: 0.2 }),
    tarp: plain({ map: tarp, roughness: 0.75 }), stripes: plain({ map: stripes, roughness: 0.55 }), boards: plain({ map: boards, roughness: 0.5 }), racks: plain({ map: rackSheet(), roughness: 0.5 }), pit, genset: plain({ map: gensetSheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.6 }),
    energy: plain({ map: energySheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.55 }),
    machines: plain({ map: machineSheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.6 }),
    bits: plain({ map: smallSheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.5 }),
    pasted: pasted(), lunch: plain({ map: lunchSheet(), roughness: 0.6, side: THREE.DoubleSide }), labels: plain({ map: labelSheet(), roughness: 0.55 }),
    ...tarpMaterials(plain, over), wire: grid(wire(256, 0.4, 8, 0.0034, '#6f7679')), net: grid(wire(256, 0.6, 8, 0.007, '#b85c22')), lattice: plain({ map: lattice, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.2 }),
    loo: plain({ map: toiletSheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, roughness: 0.5 }), dome: plain({ roughness: 0.4, emissive: '#aebfc4', emissiveIntensity: 0.12 }),   // see toilet.js
    cagelight: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.8, 5.6) }), flood: new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 11.5, 8) }), floodBad: new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 11.5, 8) }), warn: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.25, 0.1) }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.75, 1.5) }), beam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), sheen: plain({ roughness: 0.08, metalness: 0.35 })
  };
}
