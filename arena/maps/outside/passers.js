// Those who walk around the hospital, seen from its windows: bodies of the zombies of the game with few triangles and their real walk, both kept in models/passers.bin, see tools/ui/passers.mjs. The shader moves them, one body is drawn at once however many wear it.
//   const { sheets: [shape, ...], poses } = await passerSheets(people);   people = [{ x, z, radius, phase, speed, size, tone }], speed 0 = it stands and sways
import * as THREE from 'three';

let file = null;
const load = () => file ??= fetch(new URL('../../../models/passers.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('models/passers.bin: ' + r.status); return r.arrayBuffer(); }).catch(e => { file = null; throw e; });

export async function passerSheets(people) {
  const buffer = await load(), long = new DataView(buffer).getUint32(0, true), { bones, frames, bodies } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long)));
  let at = 4 + long;
  const take = (Type, n) => { const a = new Type(buffer, at, n); at += Math.ceil(a.byteLength / 4) * 4; return a; };
  const rows = [], sheets = [];
  bodies.forEach((b, i) => {
    const position = take(Int16Array, b.corners * 3), index = take(Uint16Array, b.index), normal = take(Int8Array, b.corners * 3), color = take(Uint8Array, b.corners * 3), joints = take(Uint8Array, b.corners * 3);
    for (const _ of b.clips) rows.push(take(Int16Array, frames * bones * 12));
    const all = people.filter((_, k) => k % bodies.length === i);
    if (!all.length) return;
    const g = new THREE.InstancedBufferGeometry();
    for (const [name, list, whole] of [['position', Float32Array.from(position, x => x / 4000), false], ['normal', normal, true], ['tint', color, true], ['bones', joints, false]]) g.setAttribute(name, new THREE.BufferAttribute(list, 3, whole));
    g.setIndex(new THREE.BufferAttribute(index, 1)); g.instanceCount = all.length;
    g.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(o => [o.x, o.z, o.radius, o.phase])), 4));
    // The first row of its round, rounds in a second, its speed, how large it is
    g.setAttribute('gait', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(o => { const n = o.speed ? 0 : 1, { time, speed } = b.clips[n]; return [(i * b.clips.length + n) * frames, (speed ? o.speed / speed : 1) / time, o.speed, o.size]; })), 4));
    g.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(o => o.tone)), 3));
    sheets.push(g);
  });
  const data = new Float32Array(rows.length * frames * bones * 12);
  rows.forEach((r, i) => { for (let k = 0; k < r.length; k++) data[i * r.length + k] = r[k] / 8192; });
  const poses = new THREE.DataTexture(data, bones * 3, rows.length * frames, THREE.RGBAFormat, THREE.FloatType);
  poses.needsUpdate = true;
  return { sheets, poses, frames };
}
