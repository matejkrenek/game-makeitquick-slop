// The lift: its cabin, two pairs of doors with narrow windows, signs, and the shaft that goes by behind those windows during a ride. Who rides in it is up to arena/journey.js
// The same portal and doors stand at the ends of corridors, see gates.js
//   surfaces: () => ({ ...materials, ...liftMaterials() });   cabin(kit) while the map is built;   const doors = createDoors(scene, materials, kit);
//   doors.open = 0 to 1;  doors.call(true) = green, one may go in;  doors.inside(position), doors.between(position)
//   doors.ride(m) = the shaft is behind the windows, the cabin went so many metres up in it, null = the floor is there again;  doors.shine(k) = how bright its light is, 1 = as always
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeSurface, rough } from 'engine';
import { blend, canvasTexture, clamp, dice, soft } from '../../duel/maps/large/kit.js';
import { mark } from './hospital-surfaces.js';
import { HIGH, LIFT, SOUTH, T } from './plan.js';
import { pipe } from './things.js';

const AWAY = -60, { PI, abs, sin, cos, floor } = Math, FRONT = SOUTH - T / 2, IN = SOUTH + T / 2;   // m under the ground, where a wall is that is not there now, the wall of the foyer and that of the cabin
export const SHAFT = 3.6;   // m from one floor to the next one
const SLOT = { x: 0.3, wide: 0.15, y0: 1.08, y1: 1.78 };   // the window of a leaf, m from where the leaves meet

const SHADE = `
varying vec3 vAt; uniform float gone, shine;
float dice1(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float cloud1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice1(i), dice1(i + vec2(1.0, 0.0)), f.x), mix(dice1(i + vec2(0.0, 1.0)), dice1(i + vec2(1.0)), f.x), f.y); }
float inside(float v, float a, float b) { return smoothstep(a - 0.004, a + 0.004, v) * smoothstep(b + 0.004, b - 0.004, v); }
void main() {
  // The wall of the shaft is a bit further than this plane
  vec3 look = vAt - cameraPosition; vec2 p = vAt.xy + look.xy * (0.16 / max(abs(look.z), 0.05));
  float up = p.y + gone, n = floor(up / ${SHAFT.toFixed(1)}), y = up - n * ${SHAFT.toFixed(1)}, x = p.x, id = dice1(vec2(n, 4.0));
  // Concrete between floors, with marks of boards, damp and a cable
  vec3 c = vec3(0.062, 0.06, 0.054) * (0.65 + 0.5 * cloud1(vec2(x * 9.0, up * 9.0))) * (0.7 + 0.5 * cloud1(vec2(x * 3.0, up * 0.5)));
  c *= 1.0 - 0.45 * inside(fract(up / 0.4), 0.0, 0.05); c = mix(c, vec3(0.02), inside(x, 0.62, 0.65) + inside(x, -0.72, -0.70));
  // Doors of a floor from behind: ribs, the edge of its ground, what is behind their windows
  if (y < ${LIFT.high.toFixed(2)}) {
    c = vec3(0.045, 0.048, 0.048) * (0.75 + 0.4 * cloud1(vec2(x * 40.0, up * 1.5))); c *= 1.0 - 0.5 * inside(fract(y / 0.55), 0.0, 0.06) - 0.8 * inside(abs(x), 0.0, 0.006);
    float hole = inside(abs(x), ${(SLOT.x - SLOT.wide / 2).toFixed(3)}, ${(SLOT.x + SLOT.wide / 2).toFixed(3)}) * inside(y, ${SLOT.y0.toFixed(2)}, ${SLOT.y1.toFixed(2)});
    vec3 hall = id < 0.3 ? vec3(0.9, 0.12, 0.05) : id < 0.6 ? vec3(0.55, 0.8, 0.62) : id < 0.8 ? vec3(0.95, 0.72, 0.4) : vec3(0.02);
    hall *= (0.2 + 0.35 * smoothstep(0.9, 1.8, y)) * (0.7 + 0.5 * cloud1(p * 6.0));
    // On some floors somebody stands right behind the glass
    float who = dice1(vec2(n, 9.0)), a = (who - 0.5) * 0.7 + (who > 0.5 ? 0.1 : -0.1); vec2 h = vec2(x - a, y - 1.6);
    float edge = 0.012 + 0.01 * cloud1(vec2(y * 30.0, n)), body = max(smoothstep(0.1 + edge, 0.1 - edge, length(h * vec2(1.25, 0.9))), max(smoothstep(0.05 + edge, 0.05 - edge, abs(h.x)) * step(h.y, 0.0), smoothstep(0.23 + edge, 0.23 - edge, abs(h.x)) * smoothstep(-0.15, -0.21, h.y + 0.35 * abs(h.x))));
    if (dice1(vec2(n, 21.0)) > 0.3) hall *= 1.0 - 0.96 * body;
    c = mix(c, hall / max(shine, 0.15) * 0.8, hole);
  } else if (y < ${(LIFT.high + 0.12).toFixed(2)}) c = vec3(0.09, 0.07, 0.015) * (step(0.5, fract((x + y) * 7.0)) * 0.9 + 0.1);
  gl_FragColor = vec4(c * shine * 1.25, 1.0);
}`;
let made = null;
export function liftMaterials() {
  if (made) return made;
  // Brushed steel: hair along it, scratches, greasy hands at the height where they lean
  const hair = rough('lift-hair', 230, 2, 2, 0.7), cloud = rough('lift-cloud', 3, 3, 5), smear = rough('lift-smear', 9, 6, 4);
  // Scratches by beds and trolleys, drawn into a list of numbers
  const N = 1024, cuts = new Float32Array(N * N), rnd = dice(1207);
  for (let i = 0; i < 90; i++) { const a = rnd() < 0.7 ? rnd.of(-0.12, 0.12) : rnd.of(-1.2, 1.2), long = rnd.of(20, 260), deep = rnd.of(0.25, 1), bend = rnd.of(-0.0015, 0.0015); let x = rnd() * N, y = rnd() * N; for (let k = 0; k < long; k++) { x += cos(a + bend * k); y += sin(a + bend * k); const q = (Math.floor(y) & N - 1) * N + (Math.floor(x) & N - 1); cuts[q] = Math.max(cuts[q], deep * Math.min(1, k / 12, (long - k) / 30)); } }
  const panel = makeSurface({ metres: 1.3, size: 1024, sharp: 8, close: 0.25, vertexColors: true, metalness: 0.55, envMapIntensity: 1.5, paint(p, x, y) {
    const h = hair(x, y), s = soft(0.5, 0.76, smear(x, y)), cut = cuts[(Math.floor(y * N) & N - 1) * N + (Math.floor(x * N) & N - 1)], rust = soft(0.68, 0.82, cloud(x, y) * 0.7 + smear(y, x) * 0.3);
    p.color = blend(blend([0.64, 0.665, 0.67].map(v => v * (0.94 + 0.09 * h)), [0.47, 0.46, 0.42], s * 0.4), [0.3, 0.17, 0.09], rust * 0.5).map(v => v * (1 - cut * 0.3)); p.height = h * 0.00005 - cut * 0.0003; p.rough = clamp(0.3 + h * 0.14 + s * 0.3 + rust * 0.4);
  } });
  // On one picture: numbers beside the buttons, a plate, a notice that came off at a corner
  const prints = canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(41), font = (px, w = 700) => { g.font = `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; }, text = (t, x, y, w = 440) => g.fillText(t, x, y, w);
    g.fillStyle = '#8f9493'; g.fillRect(0, 0, 512, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '20,20,20'},0.05)`; g.fillRect(rnd() * 512, 0, 1.5, 1024); }
    g.fillStyle = '#17191a'; for (let j = 0; j < 6; j++) for (const s of [0, 1]) { font(62); text(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'][j * 2 + s], 92 + s * 250, 905 - j * 128); }
    g.strokeStyle = '#17191a'; g.lineWidth = 5; g.strokeRect(20, 20, 472, 984); font(34, 600); text('ST. AGNES HOSPITAL', 256, 74); g.fillRect(60, 104, 392, 3);
    g.fillStyle = '#c4c0ae'; g.fillRect(512, 0, 512, 512); g.fillStyle = '#23211c'; font(56); text('MAXIMUM LOAD', 768, 86); font(150); text('1600 KG', 768, 214); font(62, 600); text('21 PERSONS', 768, 334); font(32, 600); text('LAST INSPECTION   03 / 11', 768, 430);
    g.fillStyle = '#b3aa8e'; g.fillRect(512, 512, 512, 512); g.fillStyle = '#8f1710'; g.fillRect(536, 536, 464, 118); g.fillStyle = '#e4dcc4'; font(92); text('QUARANTINE', 768, 600); g.fillStyle = '#26221b'; font(54); for (const [i, t] of ['DO NOT LEAVE', 'YOUR FLOOR', 'STAFF ONLY'].entries()) text(t, 768, 722 + i * 72);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(70,46,18,${rnd.of(0.03, 0.1)})`; g.beginPath(); g.ellipse(rnd.of(530, 1010), rnd.of(20, 1010), rnd.of(8, 70), rnd.of(8, 50), 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,8,5,0.85)'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(560, 700); g.lineTo(980, 760); g.moveTo(560, 800); g.lineTo(960, 740); g.stroke();
  });
  // Small plates: which lift it is, warnings, papers on doors. Eight places, see PLATES
  const plates = canvasTexture(1024, 512, g => {
    const rnd = dice(88), at = (i, back, fn) => { g.save(); g.beginPath(); g.rect(i % 4 * 256, floor(i / 4) * 256, 256, 256); g.clip(); g.translate(i % 4 * 256, floor(i / 4) * 256); g.fillStyle = back; g.fillRect(0, 0, 256, 256); fn(); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(60,42,20,${rnd.of(0.03, 0.12)})`; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, rnd.of(4, 40), rnd.of(4, 26), rnd() * 3, 0, 7); g.fill(); } g.restore(); };
    const say = (t, y, px, color, w = 700, x = 128, wide = 232) => { g.fillStyle = color; g.font = `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, x, y, wide); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [i, t] of ['A', 'B', 'C', 'D'].entries()) at(i, '#23282a', () => { g.strokeStyle = '#a9afac'; g.lineWidth = 6; g.strokeRect(12, 12, 232, 232); say('LIFT', 56, 52, '#c4c9c5', 600); say(t, 156, 160, '#dfe3df'); });
    at(4, '#c9c3ad', () => { say('OUT OF', 62, 78, '#a3170f'); say('ORDER', 134, 84, '#a3170f'); say('USE THE STAIRS', 206, 40, '#25211a', 600); });
    at(5, '#c7a51e', () => { g.fillStyle = '#1a1813'; g.beginPath(); g.moveTo(128, 20); g.lineTo(204, 146); g.lineTo(52, 146); g.fill(); g.fillStyle = '#c7a51e'; g.beginPath(); g.moveTo(128, 46); g.lineTo(184, 136); g.lineTo(72, 136); g.fill(); say('!', 104, 84, '#1a1813'); say('OPEN SHAFT', 184, 46, '#1a1813'); say('DANGER OF FALLING', 226, 28, '#1a1813', 600); });
    at(6, '#8f1710', () => { say('IN CASE OF FIRE', 58, 40, '#ece6d6'); say('DO NOT USE', 116, 56, '#ece6d6'); say('THE LIFT', 176, 64, '#ece6d6'); });
    at(7, '#2e4a3c', () => { say('SERVICE', 66, 58, '#dbe2d6'); say('STAIRS', 136, 80, '#dbe2d6'); say('NO ENTRY FOR PATIENTS', 206, 28, '#dbe2d6', 600); });
  });
  const wired = canvasTexture(128, 512, (g, w, h) => { g.fillStyle = 'rgba(150,170,162,0.14)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(20,22,22,0.7)'; g.lineWidth = 1.6; for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(i * w / 5, 0); g.lineTo(i * w / 5, h); g.stroke(); } for (let i = 0; i <= 22; i++) { g.beginPath(); g.moveTo(0, i * h / 22); g.lineTo(w, i * h / 22); g.stroke(); } const s = g.createLinearGradient(0, h * 0.5, 0, h); s.addColorStop(0, 'rgba(60,8,6,0)'); s.addColorStop(1, 'rgba(60,8,6,0.5)'); g.fillStyle = s; g.fillRect(w * 0.55, h * 0.5, w * 0.2, h * 0.5); });
  const shaft = new THREE.ShaderMaterial({ uniforms: { gone: { value: 0 }, shine: { value: 1 } }, vertexShader: 'varying vec3 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: SHADE });
  return made = { panel, shaft, plates: new THREE.MeshStandardMaterial({ map: plates, vertexColors: true, roughness: 0.55 }), prints: new THREE.MeshStandardMaterial({ map: prints, vertexColors: true, roughness: 0.5 }), wired: new THREE.MeshStandardMaterial({ map: wired, transparent: true, forceSinglePass: true, depthWrite: false, roughness: 0.15, side: THREE.DoubleSide }), ceiling: new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 5, 4.4) }), key: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.3, 0.35) }) };
}
const CEILING = [5.2, 5, 4.4];
// One of the pictures in `prints`: [u0, v0, u1, v1]
export const PLATES = { A: 0, B: 1, C: 2, D: 3, broken: 4, shaft: 5, fire: 6, stairs: 7 };
export const plateOf = (w, h, name) => { const i = PLATES[name], u = i % 4 / 4, v = 1 - floor(i / 4) / 2; return print(w, h, [u, v - 0.5, u + 0.25, v]); };
const print = (w, h, [u0, v0, u1, v1]) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i)); return g; };

// ---- What never moves ----
export function cabin(kit) {
  const { wide: W, deep: D, door } = LIFT, z = IN + D / 2, H = 2.55, far = IN + D, dark = { tint: '#24282a', edge: 0 }, sheet = { tint: '#c9cecb', edge: 0.005 }, rail = { tint: '#e2e5e2', hit: 'metal' };
  const tube = (points, r) => kit.put('panel', pipe(points, r, 10), [0, 0, 0], rail);
  // The shell stops everything, on it are sheets with dark joints between them
  for (const s of [-1, 1]) kit.block('steel', 0.2, HIGH, D + 0.2, [s * (W / 2 + 0.1), 0, z + 0.1], 'metal', dark);
  kit.block('steel', W, HIGH, 0.2, [0, 0, far + 0.1], 'metal', dark); kit.block('steel', W, 0.3, D, [0, H, z], 'metal', dark);
  for (const s of [-1, 1]) for (const v of [-0.86, 0, 0.86]) { kit.box('panel', 0.022, 1.28, 0.835, [s * (W / 2 - 0.011), 1.06, z + v], sheet); kit.box('panel', 0.022, 0.8, 0.835, [s * (W / 2 - 0.011), 0.235, z + v], { ...sheet, tint: '#a9aeab' }); }
  for (const v of [-0.86, 0, 0.86]) kit.box('panel', 0.84, 0.8, 0.022, [v, 0.235, far - 0.011], { ...sheet, tint: '#a9aeab' });
  for (const s of [-1, 1]) kit.box('panel', 0.03, 0.2, D, [s * (W / 2 - 0.015), 0, z], { tint: '#6f7674', edge: 0.004 });
  kit.box('panel', W, 0.2, 0.03, [0, 0, far - 0.015], { tint: '#6f7674', edge: 0.004 });
  // A mirror in a frame, dirty and cracked by a blow
  kit.box('mirror', 2.36, 1.16, 0.01, [0, 1.12, far - 0.012], { edge: 0, uv: 'own' });
  for (const y of [1.07, 2.27]) kit.box('panel', 2.5, 0.06, 0.03, [0, y, far - 0.02], sheet); for (const s of [-1, 1]) kit.box('panel', 0.07, 1.26, 0.03, [s * 1.21, 1.07, far - 0.02], sheet);
  for (const [x, q, w] of [[-0.62, 'dirt', 1.1], [0.5, 'dirt2', 1.15]]) kit.put('grime', mark(new THREE.PlaneGeometry(w, 1.14), q), [x, 1.7, far - 0.02], { uv: 'own', turn: PI });
  const rnd = dice(63), [cx, cy] = [0.52, 1.62];
  for (let i = 0; i < 15; i++) { let a = i / 15 * 2 * PI + rnd.of(-0.15, 0.15), x = cx, y = cy; for (let k = 0; k < 4; k++) { const l = rnd.of(0.06, 0.2), x1 = x + cos(a) * l, y1 = y + sin(a) * l; if (abs(x1) > 1.15 || y1 < 1.15 || y1 > 2.24) break; kit.put('dark', new THREE.BoxGeometry(l, 0.0022, 0.002).rotateZ(a), [(x + x1) / 2, (y + y1) / 2, far - 0.019], { tint: '#8a9490' }); x = x1; y = y1; a += rnd.of(-0.4, 0.4); } }
  // Rails on brackets
  for (const s of [-1, 1]) { const x = s * (W / 2 - 0.075); tube([[s * (W / 2 - 0.02), 0.93, z - 1.12], [x, 0.93, z - 1.06], [x, 0.93, z], [x, 0.93, z + 1.06], [s * (W / 2 - 0.02), 0.93, z + 1.12]], 0.019); for (const v of [-0.6, 0.6]) kit.put('panel', new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8).rotateZ(PI / 2), [s * (W / 2 - 0.045), 0.93, z + v], rail); }
  tube([[-1.05, 0.93, far - 0.02], [-1, 0.93, far - 0.075], [0, 0.93, far - 0.075], [1, 0.93, far - 0.075], [1.05, 0.93, far - 0.02]], 0.019);
  // Ground: rubber with studs in a frame of steel
  kit.box('rubber', W, 0.012, D, [0, 0, z], { edge: 0, tint: '#262a2a' });
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) if ((i * 7 + j * 3) % 29) kit.put('rubber', new THREE.CylinderGeometry(0.026, 0.032, 0.005, 8), [-W / 2 + 0.11 + i * 0.125, 0.014, IN + 0.12 + j * 0.125], { tint: '#33383a' });
  // Posts in the corners, sheets that beds may hit, slots for air under them
  for (const s of [-1, 1]) for (const v of [IN + 0.13, far - 0.045]) kit.put('panel', new THREE.CylinderGeometry(0.05, 0.05, H, 16), [s * (W / 2 - 0.04), H / 2, v], { tint: '#d5d9d6' });
  for (const s of [-1, 1]) { kit.box('rubber', 0.045, 0.13, D - 0.3, [s * (W / 2 - 0.035), 0.42, z], { tint: '#2a2e2f', edge: 0.018 }); for (const v of [-0.86, 0, 0.86]) for (let i = 0; i < 5; i++) kit.box('dark', 0.004, 0.012, 0.5, [s * (W / 2 - 0.0235), 0.72 + i * 0.03, z + v], { edge: 0 }); }
  kit.box('rubber', W - 0.3, 0.13, 0.045, [0, 0.42, far - 0.035], { tint: '#2a2e2f', edge: 0.018 });
  for (const s of [-1, 1]) for (const v of [-0.43, 0.43]) for (const y of [1.12, 2.28]) kit.put('panel', new THREE.CylinderGeometry(0.008, 0.008, 0.006, 8).rotateZ(PI / 2), [s * (W / 2 - 0.024), y, z + v + 0.05], { tint: '#f0f2ef' });
  // A telephone for help on its cord, somebody let it hang
  kit.box('steel', 0.05, 0.3, 0.2, [W / 2 - 0.045, 1.2, z - 0.86], { tint: '#8d1c14', edge: 0.012, hit: 'metal' }); kit.box('dark', 0.004, 0.2, 0.12, [W / 2 - 0.0715, 1.25, z - 0.86], { edge: 0 });
  kit.put('rubber', pipe([[W / 2 - 0.08, 1.23, z - 0.8], [W / 2 - 0.12, 1.05, z - 0.79], [W / 2 - 0.1, 0.86, z - 0.77], [W / 2 - 0.13, 0.72, z - 0.78]], 0.006, 6), [0, 0, 0], { tint: '#17181a' });
  kit.put('rubber', pipe([[W / 2 - 0.1, 0.5, z - 0.78], [W / 2 - 0.15, 0.53, z - 0.78], [W / 2 - 0.16, 0.62, z - 0.78], [W / 2 - 0.15, 0.71, z - 0.78], [W / 2 - 0.1, 0.74, z - 0.78]], 0.019, 10), [0, 0, 0], { tint: '#8d1c14' });
  // A lower ceiling with a line of light around it and round lamps, one is dead, and a way out that somebody left open
  kit.box('panel', W - 0.24, 0.03, D - 0.24, [0, H - 0.09, z], { tint: '#6b716f', edge: 0.008 });
  for (const s of [-1, 1]) kit.box('ceiling', 0.03, 0.012, D - 0.5, [s * (W / 2 - 0.085), H - 0.094, z], { edge: 0, uv: 'own' });
  for (const x of [-0.72, 0.72]) for (const [i, v] of [-0.82, 0, 0.82].entries()) { kit.put('panel', new THREE.TorusGeometry(0.1, 0.014, 8, 28).rotateX(PI / 2), [x, H - 0.092, z + v], { tint: '#d8dcd9' }); kit.put(x > 0 && i === 2 ? 'dark' : 'ceiling', new THREE.CylinderGeometry(0.09, 0.09, 0.008, 28), [x, H - 0.093, z + v], { uv: 'own' }); }
  kit.box('dark', 0.62, 0.012, 0.62, [0, H - 0.1, z + 0.35], { edge: 0 }); kit.put('panel', new THREE.BoxGeometry(0.62, 0.015, 0.62), [0.2, H - 0.2, z + 0.35], { turn: [0, 0, -0.42], tint: '#7d8481', hit: 'metal' });
  kit.put('rubber', pipe([[-0.2, H - 0.09, z + 0.2], [-0.17, H - 0.3, z + 0.23], [-0.2, H - 0.42, z + 0.2], [-0.12, H - 0.52, z + 0.24]], 0.008, 6), [0, 0, 0], { tint: '#1d0806' });
  // Beside the door inside: buttons, a plate, a notice
  for (const s of [-1, 1]) { kit.block('steel', (W - door) / 2, H, 0.06, [s * (door / 2 + (W - door) / 4), 0, IN + 0.03], 'metal', dark); kit.box('panel', (W - door) / 2 - 0.012, H - 0.02, 0.016, [s * (door / 2 + (W - door) / 4), 0.005, IN + 0.066], sheet); }
  kit.box('panel', door, H - LIFT.high, 0.05, [0, LIFT.high, IN + 0.03], sheet);
  kit.box('panel', 0.31, 1.72, 0.012, [-1.125, 0.36, IN + 0.076], { tint: '#b9bfbc', edge: 0.004 }); kit.box('panel', 0.27, 0.54, 0.012, [-1.125, 0.98, IN + 0.08], { tint: '#e2e5e2', edge: 0.004 });
  for (let i = 0; i < 25; i++) kit.put('dark', new THREE.CircleGeometry(0.005, 8), [-1.165 + i % 5 * 0.02, 1.62 + floor(i / 5) * 0.02, IN + 0.0835], { uv: 'own' }); kit.put('prints', print(0.25, 0.52, [0, 0, 0.5, 1]), [-1.125, 1.25, IN + 0.087], { uv: 'own' });
  for (let j = 0; j < 6; j++) for (const s of [0, 1]) { const at = [-1.25 + 0.25 * (s ? 0.875 : 0.385), 1.25 - 0.26 + 0.52 * (1 - (905 - j * 128) / 1024), IN + 0.092]; kit.put('panel', new THREE.CylinderGeometry(0.017, 0.019, 0.014, 20).rotateX(PI / 2), at, { tint: '#f0f2ef' }); if (j === 3 && s) kit.put('key', new THREE.TorusGeometry(0.0185, 0.0024, 6, 24), [at[0], at[1], at[2] + 0.005], { uv: 'own' }); }
  kit.put('prints', print(0.27, 0.27, [0.5, 0.5, 1, 1]), [1.125, 1.62, IN + 0.077], { uv: 'own' }); kit.put('prints', print(0.27, 0.27, [0.5, 0, 1, 0.5]), [1.127, 1.27, IN + 0.08], { uv: 'own', turn: [0.02, 0, 0.09] });
  kit.put('blood', mark(new THREE.PlaneGeometry(0.24, 0.24), 'hand'), [W / 2 - 0.024, 1.2, z + 0.5], { uv: 'own', turn: -PI / 2 }); kit.put('blood', mark(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-PI / 2), 'splash'), [-0.5, 0.021, z + 0.5], { uv: 'own', turn: 2 });
  kit.within([0, 0, SOUTH], PI, () => portal(kit, 'A'));
}
// A lift from outside, for a hole LIFT.door wide in the wall: pillars and a beam of steel in steps, a dark box for the number, a plate with buttons. Seen from the hall: its front looks to +z, the wall is at z 0. letter = which lift
export function portal(kit, letter) {
  const w = LIFT.door, h = LIFT.high, face = T / 2, sheet = { tint: '#f4f7f4', edge: 0.006, hit: 'metal' }, dim = { tint: '#aab1ad', edge: 0.004, hit: 'metal' }, bright = { tint: '#f0f2ef' };
  for (const s of [-1, 1]) {
    kit.box('panel', 0.09, h + 0.05, 0.05, [s * (w / 2 + 0.045), 0, face + 0.025], dim); kit.box('dark', 0.012, h + 0.05, 0.03, [s * (w / 2 + 0.096), 0, face + 0.015], { edge: 0 });
    kit.box('panel', 0.19, h + 0.5, 0.12, [s * (w / 2 + 0.197), 0, face + 0.06], { ...sheet, edge: 0.014 }); kit.box('panel', 0.1, h - 0.5, 0.012, [s * (w / 2 + 0.197), 0.42, face + 0.122], dim);
    kit.box('panel', 0.225, 0.26, 0.15, [s * (w / 2 + 0.197), 0, face + 0.075], { ...dim, edge: 0.012 }); for (const v of [-0.075, 0.075]) for (const y of [0.05, 0.21]) kit.put('panel', new THREE.CylinderGeometry(0.009, 0.009, 0.008, 6).rotateX(PI / 2), [s * (w / 2 + 0.197) + v, y, face + 0.152], bright);
    kit.box('panel', 0.02, h, T + 0.02, [s * (w / 2 - 0.008), 0, 0.02], { ...sheet, hit: null });
  }
  // The beam: a step over the doors, the box for the number between two grooves, a cap
  kit.box('panel', w + 0.2, 0.07, 0.05, [0, h, face + 0.025], dim); kit.box('panel', w + 0.2, 0.44, 0.07, [0, h + 0.06, face + 0.035], sheet);
  for (const y of [h + 0.085, h + 0.45]) kit.box('dark', w + 0.16, 0.01, 0.004, [0, y, face + 0.071], { edge: 0 });
  kit.box('panel', 1.34, 0.34, 0.03, [0, h + 0.1, face + 0.068], dim); kit.box('dark', 1.24, 0.3, 0.03, [0, h + 0.12, face + 0.075], { edge: 0.008, tint: '#fff' });
  kit.box('panel', w + 0.68, 0.055, 0.16, [0, h + 0.5, face + 0.08], { ...sheet, edge: 0.014 });
  // Rails of the doors in the ground
  kit.box('panel', w, 0.01, T + 0.06, [0, 0.003, 0.02], { tint: '#9aa09d', edge: 0 }); for (const v of [-0.075, -0.055, 0.05, 0.07]) kit.box('dark', w, 0.002, 0.009, [0, 0.0135, -v], { edge: 0 });
  // Buttons, a keyhole for firemen, what to do in a fire, which lift it is
  const x = w / 2 + 0.42;
  kit.box('panel', 0.18, 0.5, 0.014, [x, 0.94, face + 0.007], { ...dim, edge: 0.005 }); kit.box('panel', 0.15, 0.45, 0.012, [x, 0.965, face + 0.016], { tint: '#dfe2df', edge: 0.005 });
  for (const [i, y] of [1.27, 1.13].entries()) { kit.put('panel', new THREE.CylinderGeometry(0.03, 0.033, 0.016, 24).rotateX(PI / 2), [x, y, face + 0.026], bright); kit.put('dark', new THREE.CircleGeometry(0.013, 3).rotateZ(i ? -PI / 2 : PI / 2), [x, y, face + 0.0345], { uv: 'own' }); }
  kit.put('panel', new THREE.TorusGeometry(0.014, 0.003, 6, 18), [x, 1.02, face + 0.022], bright); kit.box('dark', 0.004, 0.014, 0.002, [x, 1.013, face + 0.023], { edge: 0 });
  kit.put('plates', plateOf(0.15, 0.15, 'fire'), [x, 1.62, face + 0.006], { uv: 'own' }); kit.put('plates', plateOf(0.15, 0.15, letter), [-(w / 2 + 0.197), 1.72, face + 0.131], { uv: 'own' });
}

// ---- What moves ----
// A leaf is a sheet around its window. s = which side it goes to, out = which way its better face looks
export function leafShape(m, s, out) {
  const w = LIFT.door / 2, parts = [], add = (x0, x1, y0, y1, deep, k, z = 0) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, deep).translate((x0 + x1) / 2, (y0 + y1) / 2, z).toNonIndexed(), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + s * 0.3 + out * 0.17, p.getY(i)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(k), 3)); parts.push(g); };
  const { x, wide, y0, y1 } = SLOT, a = x - wide / 2, b = x + wide / 2, D = 0.036, at = (u0, u1, ...more) => s > 0 ? add(u0, u1, ...more) : add(-u1, -u0, ...more);
  at(0.001, a, 0.012, LIFT.high, D, 0.62); at(b, w, 0.012, LIFT.high, D, 0.62); at(a, b, 0.012, y0, D, 0.62); at(a, b, y1, LIFT.high, D, 0.62);
  // A frame around the window, a rubber edge, a sheet against kicks
  for (const [u0, u1, v0, v1] of [[a - 0.022, a, y0 - 0.022, y1 + 0.022], [b, b + 0.022, y0 - 0.022, y1 + 0.022], [a, b, y0 - 0.022, y0], [a, b, y1, y1 + 0.022]]) at(u0, u1, v0, v1, D + 0.012, 0.12);
  at(0, 0.012, 0.012, LIFT.high, D + 0.004, 0.02); at(0.05, w - 0.04, 0.05, 0.34, D + 0.008, 0.36);
  // Pressed fields with a rim, ribs beside the window, bolts of the sheet
  for (const [v0, v1] of [[0.42, 0.98], [1.88, 2.22]]) { at(0.06, w - 0.05, v0, v0 + 0.014, D + 0.008, 0.72); at(0.06, w - 0.05, v1 - 0.014, v1, D + 0.008, 0.5); at(0.06, 0.074, v0, v1, D + 0.008, 0.7); at(w - 0.064, w - 0.05, v0, v1, D + 0.008, 0.5); at(0.1, w - 0.09, v0 + 0.05, v1 - 0.05, D + 0.005, 0.56); }
  for (let i = 0; i < 9; i++) at(0.47 + i * 0.045, 0.482 + i * 0.045, 1.06, 1.8, D + 0.007, 0.7);
  for (const u of [0.075, w - 0.065]) for (const v of [0.075, 0.315]) at(u - 0.006, u + 0.006, v - 0.006, v + 0.006, D + 0.014, 0.8);
  const o = new THREE.Mesh(mergeGeometries(parts), m.panel), glass = new THREE.Mesh(new THREE.PlaneGeometry(wide, y1 - y0).translate(s * x, (y0 + y1) / 2, 0), m.wired);
  glass.raycast = () => {}; glass.receiveShadow = true; o.add(glass);
  const note = new THREE.Mesh(plateOf(0.13, 0.13, 'fire'), m.plates); note.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); note.position.set(s * 0.6, 1.98, out * (D / 2 + 0.004)); if (out < 0) note.rotation.y = PI; note.raycast = () => {}; if (s > 0) o.add(note);
  o.receiveShadow = true; o.userData.side = s;
  return o;
}
export function createDoors(scene, m, kit) {
  const w = LIFT.door / 2, light = new THREE.PointLight('#fff1d8', 1, 5.5, 2), wall = kit.solid(LIFT.door, LIFT.high, 0.1, [0, 0, SOUTH], 'metal', { shot: false, cases: false }).walls[0];
  const mesh = (geo, material, x, y, z) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.updateMatrix(); o.matrixAutoUpdate = false; o.raycast = () => {}; scene.add(o); return o; };
  const leafOf = (s, out) => { const o = leafShape(m, s, out); o.position.set(0, 0, out < 0 ? SOUTH - 0.065 : SOUTH + 0.06); scene.add(o); return o; };
  const leaves = [-1, 1].flatMap(out => [-1, 1].map(s => leafOf(s, out)));
  const shaft = mesh(new THREE.PlaneGeometry(LIFT.door, LIFT.high), m.shaft, 0, LIFT.high / 2, SOUTH - 0.004);
  shaft.visible = false;
  light.position.set(0, 2.05, IN + LIFT.deep / 2); scene.add(light); scene.userData.lamps?.add(light);
  // Arrows on both sides of the number, and the ring of the button
  const arrow = new THREE.CircleGeometry(0.075, 3).rotateZ(PI / 2).rotateY(PI), sign = [-0.42, 0.42].map(x => mesh(arrow, m.lampRed, x, LIFT.high + 0.26, FRONT - 0.093));
  sign.push(mesh(new THREE.TorusGeometry(0.035, 0.0035, 6, 28), m.lampRed, -LIFT.door / 2 - 0.42, 1.27, FRONT - 0.028));
  mesh(new THREE.PlaneGeometry(0.38, 0.22).rotateY(PI), m.number, 0, LIFT.high + 0.27, FRONT - 0.092); mesh(new THREE.PlaneGeometry(0.3, 0.17), m.number, 0, LIFT.high + 0.12, IN + 0.058);
  const { y: low } = wall.min, { y: high } = wall.max;
  let open = 1;
  const doors = {
    wall, leaves, light, dim: 6,
    get open() { return open; },
    set open(k) {
      open = k;
      for (const o of leaves) { o.position.x = o.userData.side * w * 0.985 * k; o.updateMatrixWorld(); }
      const shut = k < 0.75; wall.min.y = shut ? low : AWAY - 1; wall.max.y = shut ? high : AWAY;
      doors.shine(1);
    },
    call(go) { for (const o of sign) o.material = go ? m.lampGreen : m.lampRed; },
    ride(gone) { shaft.visible = gone !== null; if (gone !== null) m.shaft.uniforms.gone.value = gone; },
    shine(k) { light.intensity = (6 + 4 * open) * k; m.ceiling.color.setRGB(...CEILING).multiplyScalar(0.03 + 0.97 * k); m.shaft.uniforms.shine.value = k; },
    // Somebody who stands well in it, and somebody where the doors would hit
    inside: ({ x, z }) => abs(x) < LIFT.wide / 2 + 0.1 && z > SOUTH + 0.5,
    between: ({ x, z }) => abs(x) < LIFT.door / 2 + 0.3 && abs(z - SOUTH) < 0.55,
    surround(gun) { for (const o of leaves) gun.target(o, 'metal', { still: false }); }
  };
  doors.open = 1;
  return doors;
}
