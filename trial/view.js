// Trial view: checks in the published page what the game stands on (model with textures, locked mouse, recorded sound).
// The results are on the screen and in the collection `trial` of the database.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadModel, sharedAudio } from 'engine';

const MODEL = new URL('../models/trial-block.gltf.json', import.meta.url), SOUND = new URL('../sound/trial-lock.mp3', import.meta.url);
const CHECKS = { model: 'Model', textures: 'Textures', mouse: 'Mouse lock', sound: 'Sound', fps: 'Frames per second' };
const bytes = async url => { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); };

export function createTrialView(root) {
  root.innerHTML = `<canvas></canvas><aside><ul>${Object.entries(CHECKS).map(([id, name]) => `<li data-id="${id}"><span>${name}</span><b>…</b></li>`).join('')}</ul></aside>`;
  const canvas = root.querySelector('canvas'), results = {};
  let db = null, timer = null;
  const save = () => db?.doc('trial/last').set({ ...results, at: new Date().toISOString() }).catch(console.error);
  const report = (id, ok, text) => {
    const li = root.querySelector(`[data-id=${id}]`);
    li.className = ok ? 'ok' : 'bad';
    li.lastChild.textContent = text;
    const news = results[id]?.ok !== ok;
    results[id] = { ok, text };
    if (!news) return;   // only a change is saved, frames are counted all the time
    clearTimeout(timer);
    timer = setTimeout(save, 1500);
  };
  window.claude?.use?.('db').then(d => { db = d; save(); }).catch(console.error);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.01, 20);
  scene.background = new THREE.Color('#1b1d20');
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  (async () => {
    try {
      const model = await loadModel(MODEL), sizes = [];
      model.root.traverse(o => { if (o.isMesh) for (const key of ['map', 'normalMap', 'roughnessMap']) sizes.push(o.material[key]?.image?.width ?? 0); });
      scene.add(model.root);
      report('model', true, 'loaded');
      report('textures', sizes.length > 0 && sizes.every(Boolean), sizes.join(', ') + ' px');
    } catch (e) { console.error(e); report('model', false, e.message); }
  })();

  // The first click locks the mouse, every click plays the sound
  let audio = null, wave = null, yaw = 0.7, pitch = 0.45, drag = false;
  const locked = () => document.pointerLockElement === canvas;
  async function lock() {
    try { await canvas.requestPointerLock(); } catch (e) { report('mouse', false, e.message); }
  }
  async function play() {
    try {
      audio ??= sharedAudio();
      await audio.resume();
      wave ??= await audio.decodeAudioData(await bytes(SOUND));
      const source = audio.createBufferSource();
      source.buffer = wave;
      source.connect(audio.destination);
      source.start();
      report('sound', true, `${wave.duration.toFixed(2)} s`);
    } catch (e) { console.error(e); report('sound', false, e.message); }
  }
  canvas.addEventListener('pointerdown', () => { drag = true; if (!locked()) lock(); play(); });
  addEventListener('pointerup', () => { drag = false; });
  document.addEventListener('pointerlockchange', () => { if (locked()) report('mouse', true, 'locked, Esc frees it'); });
  document.addEventListener('pointerlockerror', () => report('mouse', false, 'refused, hold and drag instead'));
  addEventListener('mousemove', e => {
    if (!locked() && !drag) return;
    yaw -= e.movementX * 0.005;
    pitch = Math.max(-1.4, Math.min(1.4, pitch + e.movementY * 0.005));
  });

  let since = 0, frames = 0;
  function frame(now) {
    const { clientWidth: w, clientHeight: h } = root, size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    camera.position.setFromSphericalCoords(0.65, Math.PI / 2 - pitch, yaw);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    frames++;
    if (now - since > 2000) { if (since) { const fps = Math.round(frames * 1000 / (now - since)); report('fps', fps >= 50, String(fps)); } since = now; frames = 0; }
  }
  return {
    show() { since = 0; renderer.setAnimationLoop(frame); },
    hide() { renderer.setAnimationLoop(null); if (locked()) document.exitPointerLock(); }
  };
}
