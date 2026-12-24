// The weapon of the loadout screen (ui/loadout.js) in 3D, with everything that is on it: it hangs over the table of the range, turns a little by itself and can be turned by the mouse.
//   const showcase = createShowcase(stage); showcase.show(true); showcase.look(dt) every picture of that screen
import * as THREE from 'three';
import { loadModel } from 'engine';
import { FITS, loadout } from '../range/loadout.js';
import { desk } from '../ui/loadout.js';

// Two lamps of the lane shine on it meanwhile, so the lane behind it goes dark. More lamps would make all materials of the range again
const LAMPS = [{ at: [-0.75, 1.3, 1.3], power: 46 }, { at: [1.3, 1.6, -2.1], power: 80 }];   // from the weapon

const { sin, exp, min, max, tan, PI } = Math;
const EYE = [-0.12, 1.5, 1.35], TO = [-0.12, 1.42, -1], FOV = 30, FAR = 1.75;   // m, degrees, how far the weapon is from the eyes
const ROOM = { x: 88, y: -84, w: 330, h: 112 };   // where it is on the screen and how large it may be, game pixels from the middle, see ui/loadout.js
// How it is turned (around, up) and how much closer it is, by what is being chosen
const VIEWS = { weapon: [1.3, 0.1, 1], sight: [0.62, 0.3, 1.4], muzzle: [2.05, 0.16, 1.5] };

// A weapon that is only looked at. put('sight', option, object) as gun.attach() of the engine
export async function assemble(kind) {
  const { root, parts } = await loadModel(kind.data.model), on = {};
  return {
    root, on,
    put(what, option, object) {
      const old = on[what];
      if (old) { old.object.removeFromParent(); for (const n of old.option.hide ?? []) parts.get(n).visible = true; delete on[what]; }
      if (!option) return;
      for (const n of option.hide ?? []) parts.get(n).visible = false;
      object.position.set(...(option.at ?? [0, 0, 0]));
      (option.parent ? parts.get(option.parent) : root).add(object);
      on[what] = { option, object };
    }
  };
}

export function createShowcase({ scene, camera }) {
  const pivot = new THREE.Group(), inner = new THREE.Group(), box = new THREE.Box3(), size = new THREE.Vector3(), known = new Map(), built = new Map(), unit = FAR * tan(FOV * PI / 360) / 180;
  const middle = new THREE.Vector3();   // where it hangs
  const now = { yaw: VIEWS.weapon[0], pitch: VIEWS.weapon[1], scale: 0, at: new THREE.Vector3() }, goal = { scale: 1, at: new THREE.Vector3() };
  let on = false, asked = 0, one = null, view = VIEWS.weapon, time = 0;
  pivot.add(inner);
  const lamps = scene.children.filter(o => o.isSpotLight && o.position.z < -3).slice(0, LAMPS.length).map((lamp, i) => ({ lamp, ...LAMPS[i], home: [lamp.position.clone(), lamp.target.position.clone(), lamp.intensity] }));
  function light() {
    for (const { lamp, at, power, home: [from, to, was] } of lamps) {
      lamp.position.copy(on ? middle.clone().add(size.set(...at)) : from); lamp.target.position.copy(on ? middle : to); lamp.intensity = on ? power : was;
    }
  }
  const once = (map, key, make) => { if (!map.has(key)) { const made = make(); map.set(key, made); made.catch(() => map.delete(key)); } return map.get(key); };
  // Size and middle of a thing as the weapon has it, however it is turned now
  function measure(object) {
    const { parent } = one.root;
    one.root.removeFromParent();
    one.root.updateMatrixWorld(true);
    box.setFromObject(object);
    parent?.add(one.root);
    box.getSize(size);
    return box.getCenter(new THREE.Vector3());
  }
  // The weapon and what is on it, as they are chosen now. The old one stays until the new one is here
  async function refresh() {
    const mine = ++asked, kind = loadout.weapon(desk.slot);
    if (!kind) { inner.clear(); one = null; return; }
    const next = await once(known, kind.id, () => assemble(kind));
    const wanted = await Promise.all(Object.entries(FITS).map(async ([what, list]) => {
      const option = kind[list]?.find(o => o.id === loadout.fitted(kind.id, what));
      return [what, option, option && await once(built, option, option.build)];
    }));
    if (mine !== asked) return;
    for (const [what, option, object] of wanted) if (next.on[what]?.option !== option) next.put(what, option, object);
    if (next !== one) { inner.clear(); one = next; inner.add(one.root); now.scale = 0; }
    if (view !== VIEWS[desk.what]) { view = VIEWS[desk.what]; desk.turn = [0, 0]; }
    goal.at = measure(one.root);
    const fits = min(ROOM.w * unit / size.z, ROOM.h * unit / size.y), part = one.on[desk.what]?.object;
    goal.scale = fits * (part ? view[2] : 1);
    if (part) goal.at.lerp(measure(part), 0.8);
    if (!now.scale) { now.scale = goal.scale * 0.9; now.at.copy(goal.at); }
  }
  function aim() {
    camera.position.set(...EYE); camera.lookAt(...TO); camera.fov = FOV;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    middle.set(ROOM.x * unit, -ROOM.y * unit, -FAR).applyMatrix4(camera.matrixWorld);
  }
  const change = () => { if (on) refresh().catch(console.error); };
  loadout.on(change); desk.on(change);
  return {
    get shown() { return one?.root ?? null; }, get on() { return on; },
    show(yes) { on = yes; if (on) { aim(); scene.add(pivot); change(); } else pivot.removeFromParent(); light(); },
    look(dt) {
      time += dt;
      const k = 1 - exp(-dt * 7), [yaw, pitch] = view, [dx, dy] = desk.turn;
      now.yaw += (yaw + dx + sin(time * 0.5) * 0.07 - now.yaw) * k;
      now.pitch += (max(-1.3, min(1.3, pitch + dy)) - now.pitch) * k;
      now.scale += (goal.scale - now.scale) * k;
      now.at.lerp(goal.at, k);
      aim();
      pivot.position.copy(middle);
      pivot.rotation.set(now.pitch, now.yaw, 0);
      pivot.scale.setScalar(now.scale || 1e-3);
      inner.position.copy(now.at).negate();
    }
  };
}
