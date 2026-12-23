// Boxes and cylinders under the names of the real parts, cut open: seen from the right side, the walls are see-through
import * as THREE from 'three';
import { applyPose } from '../../engine/weapon/index.js';
import { createWeaponPanel } from '../../engine/weapon/panel.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';

const scene = new THREE.Scene(), nodes = {}, MM = 0.001;
scene.background = new THREE.Color('#1a1c20');
scene.add(new THREE.HemisphereLight('#fff', '#667', 3));
const node = (name, parent, x, y, z) => { const g = nodes[name] = new THREE.Group(); g.position.set(x * MM, y * MM, z * MM); (nodes[parent] ?? scene).add(g); return g; };
// Box between two corners in mm, in the coordinates of its node: y from, y to, z from, z to
const box = (name, y0, y1, z0, z1, color, wide = 6, clear = 1) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(wide * MM, (y1 - y0) * MM, (z1 - z0) * MM), new THREE.MeshStandardMaterial({ color, transparent: clear < 1, opacity: clear, depthWrite: clear === 1 }));
  mesh.position.set(0, (y0 + y1) / 2 * MM, (z0 + z1) / 2 * MM);
  nodes[name].add(mesh);
};
const bullet = g => {
  const add = (r, z0, z1, color, name) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * MM, r * MM, (z1 - z0) * MM, 20), new THREE.MeshStandardMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.z = (z0 + z1) / 2 * MM; m.name = name; g.add(m); };
  add(4.9, -19, 0, '#c9a14a', 'case'); add(4.4, -29, -19, '#b5623a', 'bullet');
};
node('frame', '', 0, 0, 0); box('frame', -30, -14, -100, 45, '#5a6472', 24, 0.25); box('frame', -115, -30, 0, 42, '#5a6472', 24, 0.18);
node('slide', '', 0, 0, 0); box('slide', 9, 14, -108, 62, '#8a94a3', 24, 0.4); box('slide', -12, 9, 1, 62, '#8a94a3', 20, 0.25); box('slide', -14, -8, -108, -100, '#8a94a3', 20, 0.6);
node('barrel', '', 0, -14, -14); box('barrel', 20, 22, -88, 14, '#d5dae0', 12); box('barrel', 6, 8, -88, 12, '#d5dae0', 12, 0.6); box('barrel', 0, 6, -10, 4, '#d5dae0', 8);
node('recoil_rod', '', 0, -17, -26); box('recoil_rod', -1.5, 1.5, -74, 0, '#ff9a5c', 3);
node('recoil_spring', '', 0, -17, -26); for (let i = 0; i < 14; i++) box('recoil_spring', -4, 4, -i * 5 - 2.5, -i * 5 - 0.7, '#ff9a5c', 8);
node('recoil_sleeve', '', 0, -17, -98); box('recoil_sleeve', -4, 4, -2, 2, '#ffcfa8', 8);
node('striker', 'slide', 0, 0, 1); box('striker', -1, 1, 0, 14, '#7ed957', 3); box('striker', -3, 3, 14, 50, '#7ed957', 4); box('striker', -14, -3, 32, 36, '#7ed957', 4);
node('striker_safety', 'slide', 0, -9, 20); box('striker_safety', -2, 4, -2, 2, '#ff6464', 4);
node('trigger', 'frame', 0, -22, -28); box('trigger', -24, 0, -4, 1, '#ffb84e', 7);
node('trigger_safety', 'trigger', 0, -4, 0); box('trigger_safety', -16, 0, -7, -3, '#ff6464', 3);
node('trigger_bar', 'frame', 0, -16, 5); box('trigger_bar', -1.5, 1.5, -30, 32, '#ffb84e', 3); box('trigger_bar', 0, 5, 33, 36, '#ffb84e', 4);
node('slide_stop', 'frame', 8, -16, -16); box('slide_stop', -1.5, 1.5, 0, 30, '#c58cff', 2);
node('slide_lock', 'frame', 0, -17, -34); box('slide_lock', -2, 2, -2, 2, '#ff6464', 24);
const m = node('magazine', '', 0, -9, 18); m.rotation.x = -0.35;
box('magazine', -112, 0, -19, -17, '#6ab0ff', 16, 0.5); box('magazine', -112, 0, 17, 19, '#6ab0ff', 16, 0.5); box('magazine', -116, -112, -20, 20, '#6ab0ff', 18, 0.8);
node('mag_follower', 'magazine', 0, 0, 0); box('mag_follower', -9, -5, -15, 15, '#7ed957', 12);
node('mag_spring', 'magazine', 0, -112, 0); for (let i = 0; i < 10; i++) box('mag_spring', i * 10, i * 10 + 1.5, -12, 12, '#9aa3ad', 8);
for (let i = 1; i <= 15; i++) bullet(node(mechanics.magazine.round(i), 'magazine', i % 2 ? 2 : -2, -(i - 1) * mechanics.magazine.pitch, 14));
bullet(node('round_chamber', '', 0, 0, 0)); bullet(node('round_feed', '', 0, 0, 0));

const view = document.getElementById('view'), renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
view.append(renderer.domElement);
const camera = new THREE.OrthographicCamera();
camera.position.set(0.5, -0.045, -0.02); camera.lookAt(0, -0.045, -0.02);   // muzzle to the right
let last = null;
const show = pose => {
  last = pose;
  applyPose(nodes, pose);
  for (const [part, p] of Object.entries(pose)) if ('kind' in p) nodes[part]?.traverse(o => { if (o.name === 'bullet') o.visible = p.kind === 'live'; });
  const w = view.clientWidth, h = view.clientHeight, half = 0.1;
  Object.assign(camera, { left: -half * w / h, right: half * w / h, top: half, bottom: -half }); camera.updateProjectionMatrix();
  renderer.setPixelRatio(devicePixelRatio); renderer.setSize(w, h); renderer.render(scene, camera);
};
window.panel = createWeaponPanel(document.getElementById('panel'), { spec: mechanics, show });
addEventListener('resize', () => show(last));
