// Loads a model saved by tools/blender/save.py: glTF as JSON with geometry in base64 and pictures beside it.
// GLTFLoader cannot take it directly: it fetches data: addresses and the page refuses that. So the geometry is decoded here and handed over as a GLB in memory.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadModel(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} HTTP ${r.status}`);
  const gltf = await r.json(), pad = n => (n + 3) & ~3;
  const bin = Uint8Array.from(atob(gltf.buffers[0].uri.split(',')[1]), c => c.charCodeAt(0));
  delete gltf.buffers[0].uri;
  const text = new TextEncoder().encode(JSON.stringify(gltf)), start = 20 + pad(text.length);
  const glb = new Uint8Array(start + 8 + pad(bin.length)), view = new DataView(glb.buffer);
  glb.fill(32, 20, start);   // JSON is padded by spaces
  glb.set(text, 20);
  glb.set(bin, start + 8);
  [0x46546c67, 2, glb.length, pad(text.length), 0x4e4f534a].forEach((v, i) => view.setUint32(i * 4, v, true));   // glTF, version, length, JSON chunk
  view.setUint32(start, pad(bin.length), true);
  view.setUint32(start + 4, 0x004e4942, true);   // BIN chunk
  return new GLTFLoader().parseAsync(glb.buffer, new URL('.', url).href);
}
