// Pistols made on the inside of the Glock 19: models by the same script (tools/blender/glock19.py <name>), with the same names, places and axes of parts and the same shape under the hands.
// So they take the mechanics, grips, reloading, unloading and inspecting of the Glock as they are, and whatever is changed on those is changed on them too. Only the looks, the shot and the texts are their own.
//   const { pistol, magazine } = likeGlock({ id, name, fire: id of the sound of its shot, notes: { part: text }, recoil: how much stronger than the Glock })
import { glock19, magazine as glockMagazine } from './parts.js';
import { hands } from './grips.js';
import { mechanics } from './mechanics.js';
import { shooting } from './shooting.js';

export function likeGlock({ id, name, fire, notes = {}, recoil = 1 }) {
  const model = new URL(`../../models/${id}.gltf.json`, import.meta.url).href, noted = p => notes[p.id] ? { ...p, note: notes[p.id] } : p, { fire: kick, ...kicks } = shooting.recoil.kicks;
  return {
    pistol: {
      ...glock19, id, name, model, parts: glock19.parts.map(noted), hands,
      mechanics: { ...mechanics, sounds: { fire } },
      shooting: { ...shooting, recoil: { ...shooting.recoil, kicks: { ...kicks, fire: { ...kick, wrist: kick.wrist.map(v => v * recoil), arms: kick.arms.map(v => v * recoil) } } } }
    },
    magazine: { ...glockMagazine, id: id + '-magazine', name: name + ' magazine', model, parts: glockMagazine.parts.map(noted) }
  };
}
