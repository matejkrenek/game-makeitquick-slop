// Pistols made on the inside of the Glock 19: models by the same script (tools/blender/glock19.py <name>), with the same names, places and axes of parts and the same shape under the hands.
// So grips fit them as they are, and a change of those changes all of them. How they shoot and sound is their own, see feel.js, and how hands move with them is in range/ways.js.
//   const { pistol, magazine } = likeGlock({ id, name, notes: { part: text }, mechanics, shooting })
import { glock19, magazine as glockMagazine } from './parts.js';
import { hands } from './grips.js';

export function likeGlock({ id, name, notes = {}, mechanics, shooting }) {
  const model = new URL(`../../models/${id}.gltf.json`, import.meta.url).href, noted = p => notes[p.id] ? { ...p, note: notes[p.id] } : p;
  return {
    pistol: { ...glock19, id, name, model, parts: glock19.parts.map(noted), hands, mechanics, shooting },
    magazine: { ...glockMagazine, id: id + '-magazine', name: name + ' magazine', model, parts: glockMagazine.parts.map(noted) }
  };
}
