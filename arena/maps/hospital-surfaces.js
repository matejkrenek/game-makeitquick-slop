// What the floors of the hospital are made of. Computed once for the page: the next floor is only other shapes, nothing new goes to the graphics card but them
import * as THREE from 'three';
import { makeSurface, rough } from 'engine';
import { createPictures } from './hospital-pictures.js';
import { photo } from '../../duel/maps/surfaces/photo.js';
import { NOISE, canvasTexture, dice, spotted } from '../../duel/maps/large/kit.js';

const { PI, sin, abs } = Math;
export const WORDS = ['RECEPTION', 'WARD', 'LABORATORY', 'SURGERY', 'STORAGE', 'CANTEEN', 'MORGUE', 'OFFICE', 'RADIOLOGY', 'PHARMACY', 'INTENSIVE CARE', 'EMERGENCY', 'CHILDREN', 'CHAPEL', 'LAUNDRY', 'BOILER ROOM', 'DENTIST', 'WASHROOM', 'THERAPY', 'ARCHIVE', 'KITCHEN', 'STAFF ROOM', 'ISOLATION', 'EXIT', 'LIFT', 'THEY HEAR YOU', 'DO NOT SLEEP', 'NO WAY OUT', 'HE IS STILL OPERATING'];
const PRINTED = WORDS.indexOf('LIFT') + 1;   // the rest is written with fingers
// One of them on a plane w x h
export function board(i, w, h) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / WORDS.length); return g; }
// Marks in their picture, from the top on the left
export const MARKS = ['run', 'run2', 'pipe', 'dirt', 'dirt2', 'hand', 'wiped', 'splash', 'pool'];
// A flat shape shows only the mark `name`
export const mark = (g, name) => { const uv = g.attributes.uv, i = MARKS.indexOf(name); for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i % 3) / 3, (uv.getY(k) + 2 - Math.floor(i / 3)) / 3); return g; };
// What years do to a place, by where in it a pixel is: `wall` = dirt creeps up from the floor and damp comes down from the ceiling, `floor` = worn paths and dust that takes the shine, `ceiling` = brown rings of water, `thing` = a little of everything.
// It never repeats, so nobody sees that the photographs under it do. power = how much of it
const AGES = {
  wall: `float low = 1.0 - smoothstep( 0.0, 0.34, at.y - 0.42 * wide * mid ), high = smoothstep( 2.05, 3.15, at.y + 0.9 * ( wide - 0.45 ) );
    dirt = 0.75 * low * ( 0.45 + 0.55 * fine ) + 0.5 * high * mid + 0.3 * smoothstep( 0.5, 0.8, wide * 0.6 + mid * 0.4 ); stain = vec3( 0.30, 0.25, 0.17 );`,
  floor: `dirt = smoothstep( 0.42, 0.78, wide * 0.55 + mid * 0.3 + fine * 0.15 ) * 0.8 + 0.12 * fine; stain = vec3( 0.30, 0.27, 0.21 );`,
  ceiling: `vec2 g = at.xz / 0.6, one = floor( g ), h = fract( g ) - 0.5; float luck = dice2( one + 7.3 ), bar = smoothstep( 0.479, 0.483, max( abs( h.x ), abs( h.y ) ) ), gap = smoothstep( 0.455, 0.479, max( abs( h.x ), abs( h.y ) ) ) * ( 1.0 - bar );
    float ring = length( h - 0.5 * vec2( dice2( one ), dice2( one + 3.1 ) ) + 0.25 ) + 0.42 * ( mid - 0.5 ) + 0.16 * ( fine - 0.5 ), wet = step( 0.88, luck + 0.5 * ( wide - 0.45 ) ), pool = 1.0 - smoothstep( 0.30, 0.325, ring );
    dirt = ( wet * pool * ( 0.18 + 0.6 * smoothstep( 0.12, 0.31, ring ) ) + 0.2 * wide * fine ) * ( 1.0 - 0.6 * bar ); stain = vec3( 0.50, 0.36, 0.20 );
    diffuseColor.rgb *= ( 0.88 + 0.16 * dice2( one + 1.9 ) ) * ( 1.0 - 0.45 * gap ) * ( 1.0 - 0.28 * bar );`,
  thing: `dirt = 0.5 * smoothstep( 0.45, 0.8, mid * 0.6 + fine * 0.4 ) + 0.3 * ( 1.0 - smoothstep( 0.0, 0.3, at.y ) ); stain = vec3( 0.33, 0.29, 0.22 );`
};
// whole = the colour of what is photographed where nothing has come off it: then it comes off only here and there, not in every repetition
function aged(material, kind, power = 1, whole = null) {
  material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
  vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, stain;
  vec2 q = ${kind === 'wall' || kind === 'thing' ? 'vec2( at.x + at.z + 0.31 * at.y, at.y * 0.8 + 0.17 * ( at.x - at.z ) )' : 'at.xz'};
  float wide = cloud2( q * 0.42 + 3.7 ), mid = cloud2( q * 1.9 ) * 0.6 + cloud2( q * 4.7 ) * 0.4, fine = cloud2( q * 13.0 ) * 0.55 + cloud2( q * 41.0 ) * 0.45, dirt;
  ${whole ? `diffuseColor.rgb = mix( vColor.rgb * vec3( ${new THREE.Color().setRGB(...whole, THREE.SRGBColorSpace).toArray().map(v => v.toFixed(4))} ) * ( 0.94 + 0.12 * fine ), diffuseColor.rgb, 0.22 + 0.78 * smoothstep( 0.50, 0.60, cloud2( q * 0.61 + 11.0 ) * 0.7 + mid * 0.3 ) );` : ''}
  ${AGES[kind]}
  dirt = clamp( dirt * ${power.toFixed(2)}, 0.0, 1.0 );
  diffuseColor.rgb *= mix( vec3( 1.0 ), stain, dirt ) * ( 0.9 + 0.2 * wide );
  roughnessFactor = clamp( mix( roughnessFactor * ( 0.8 + 0.4 * mid ), 0.86, dirt * 0.85 ), 0.05, 1.0 );
}`);
  };
  material.customProgramCacheKey = () => ['aged', kind, power, whole].join();
  return material;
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
  const night = canvasTexture(64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#16233c'); s.addColorStop(1, '#31486a'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  const screen = canvasTexture(256, 192, (g, w, h) => { g.fillStyle = '#04120e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4dffb0'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < w; x += 2) { const k = x % 86, y = k > 36 && k < 50 ? -46 * sin((k - 36) / 14 * 2 * PI) : 0; g.lineTo(x, h * 0.45 + y); } g.stroke(); g.fillStyle = '#4dffb0'; g.font = '700 30px monospace'; g.fillText('NO SIGNAL', 20, h - 18); });
  const m = {
    ...createPictures(),
    tiles, check, white, lino, plaster, panels, steel, cloth, lawn: spotted(photo('grass', { tone: [0.1, 0.11, 0.08], close: 0.3 }), { spots: 0.3 }), bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.3, 0.25, 0.21] }), wood: photo('planks', { vertexColors: true, tone: [0.8, 0.76, 0.7], close: 0.4, along: [0.12, 1] }), leather: photo('leather', { metres: 0.5, vertexColors: true, roughness: 0.95 }),
    card: photo('plaster', { vertexColors: true, tone: [0.95, 0.95, 0.95], close: 0.3 }), trim: aged(plain({ roughness: 0.55 }), 'thing'), white2: aged(plain({ roughness: 0.25 }), 'thing', 0.7), plastic: aged(plain({ roughness: 0.45 }), 'thing', 0.8), rubber: plain({ roughness: 0.85 }), dark: plain({ color: '#0b0d0d', roughness: 0.6 }), gloom: plain({ color: '#17191a', roughness: 1, envMapIntensity: 0.05 }), glow: shine(7, 8, 7.4), lampRed: shine(5, 0.35, 0.15), lampGreen: shine(0.3, 5, 1.2), hollow: shine(0.004, 0.005, 0.005), paper: plain({ roughness: 0.9 }), glass: plain({ roughness: 0.08, metalness: 0.1 }), chrome: plain({ roughness: 0.17, metalness: 0.78 }), mirror: plain({ color: '#cfd8d4', roughness: 0.06, metalness: 1 }), stripes: plain({ color: '#b08a1c', roughness: 0.6 }),
    tube: shine(9, 11, 10), tube1: shine(9, 11, 10), tube2: shine(11, 9, 6), off: plain({ color: '#7d8682', roughness: 0.3 }), exit: shine(0.05, 0.75, 0.32), screen: new THREE.MeshBasicMaterial({ map: screen, color: new THREE.Color(1.6, 1.6, 1.6) }), night: new THREE.MeshBasicMaterial({ map: night }),
    blood: left({ color: '#3d0403', normalMap: thick, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.16 }), dried: left({ color: '#380604', roughness: 0.6 }), grime: left({ color: '#33271a', opacity: 0.85, roughness: 0.9 }), wet: new THREE.MeshStandardMaterial({ color: '#2a332f', transparent: true, depthWrite: false, roughness: 0.03, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, alphaMap: canvasTexture(256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(5px)'; const rnd = dice(9); g.fillStyle = '#999'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(w / 2 + rnd.of(-60, 60), h / 2 + rnd.of(-26, 26), rnd.of(18, 44), rnd.of(12, 26), 0, 0, 7); g.fill(); } }, { srgb: false }) }),
    sign: plain({ transparent: true, depthWrite: false, roughness: 0.6, map: canvasTexture(1024, 128 * WORDS.length, (g, w, h) => { const row = h / WORDS.length; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${row * 0.72}px "Barlow Condensed", "Arial Narrow", sans-serif`; WORDS.forEach((t, i) => {
        if (i < PRINTED) { g.fillText(t, w / 2, row * (i + 0.54), w * 0.94); return; }
        const rnd = dice(70 + i), step = w * 0.9 / t.length;
        g.save(); g.beginPath(); g.rect(0, row * i, w, row); g.clip(); g.font = `900 ${row * 0.74}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        [...t].forEach((c, k) => { const x = w * 0.05 + (k + 0.5) * step, y = row * (i + 0.44) + rnd.of(-8, 8); g.save(); g.translate(x, y); g.rotate(rnd.of(-0.13, 0.13)); g.globalAlpha = rnd.of(0.75, 1); g.fillText(c, 0, 0); g.restore(); if (c !== ' ' && rnd() < 0.7) { g.globalAlpha = 0.7; g.fillRect(x + rnd.of(-14, 14), y + 20, rnd.of(3, 6), rnd.of(20, 58)); g.globalAlpha = 1; } });
        g.restore();
      }); }) })
  };
  // The number of the floor over the doors of the lift, m.number.show(n)
  const ink = canvasTexture(96, 64, () => {}), pen = ink.image.getContext('2d');
  m.number = Object.assign(new THREE.MeshBasicMaterial({ map: ink, color: new THREE.Color(2.4, 2.4, 2.4) }), { show(n) { pen.fillStyle = '#120302'; pen.fillRect(0, 0, 96, 64); pen.fillStyle = '#ff4a24'; pen.font = '700 54px monospace'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(n, 48, 35, 88); ink.needsUpdate = true; } });
  m.number.show('1');
  return m;
}
