// Something metal to hold until the pistol is ready: three metals, sights and a knurled handle. Points to -Z, 0 is the hand
import * as THREE from 'three';
import { box, turned } from 'engine';

// m = surfaces from surfaces.js
export function createTestPiece(m) {
  const g = new THREE.Group(), add = (geo, mat, x, y, z, turn) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); if (turn) o.rotation.x = turn; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(box(0.026, 0.028, 0.18, 0.0022, 3), m.black, 0, 0.04, -0.055);
  for (let i = 0; i < 7; i++) add(box(0.0275, 0.021, 0.0022, 0.0006), m.black, 0, 0.041, 0.004 + i * 0.0045);
  add(turned([[-0.004, 0], [-0.004, 0.0045], [-0.004, 0.0085], [0, 0.0098], [0.03, 0.0098]]), m.brushed, 0, 0.041, -0.149);
  add(turned([[0, 0.0101], [0, 0.0122], [0.005, 0.0122], [0.005, 0.0101]]), m.brass, 0, 0.041, -0.1495);
  add(turned([[0, 0], [0, 0.0128], [0.004, 0.0145], [0.082, 0.0145], [0.086, 0.0128], [0.086, 0]]), m.knurl, 0, 0.026, 0.0, Math.PI / 2 - 0.28);
  add(turned([[0, 0], [0, 0.0155], [0.007, 0.0155], [0.009, 0.0135], [0.009, 0]], { bevel: 0.001 }), m.brushed, 0, -0.057, 0.0238, Math.PI / 2 - 0.28);
  add(turned([[0, 0], [0, 0.005], [0.002, 0.005], [0.0024, 0.0045], [0.0024, 0]], { bevel: 0.0004 }), m.brass, 0.0128, 0.036, -0.03).rotation.y = Math.PI / 2;
  // Sights: a notch behind, a post in front
  for (const s of [-1, 1]) add(box(0.0062, 0.0062, 0.006, 0.0005), m.black, s * 0.0052, 0.057, 0.024);
  add(box(0.0166, 0.0025, 0.006, 0.0004), m.black, 0, 0.0552, 0.024);
  add(box(0.0036, 0.0065, 0.005, 0.0004), m.black, 0, 0.05695, -0.136);
  add(new THREE.CircleGeometry(0.0011, 24), new THREE.MeshStandardMaterial({ color: '#f2efe4', roughness: 0.6 }), 0, 0.0582, -0.1334);
  return g;
}
export const POSE = { sight: [0, 0.0597, 0.027], relief: 0.38, length: 0.17, hip: [0.115, -0.165, -0.36], turn: [0.05, 0.1, 0] };
