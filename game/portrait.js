// The fighter of the character screen (ui/wardrobe.js): he stands in the lane of the range as he is dressed now, with the pistol of the loadout, and can be turned by the mouse.
//   const portrait = createPortrait(stage); portrait.show(true); portrait.look(dt) every picture of that screen; portrait.prepare() before it
import { createDouble, createFigure } from 'engine';
import * as THREE from 'three';
import { BODY, FIGHTER } from '../duel/opponent.js';
import { hatOf } from '../duel/hats.js';
import { wear } from '../duel/wardrobe.js';
import { FITS, loadout } from '../range/loadout.js';
import { createShooter } from '../range/shooter.js';
import { settings } from '../ui/settings.js';
import { mirror } from '../ui/wardrobe.js';

const { exp, tan, PI } = Math, FOV = 26, PLACE = [0, 0, -5.4], ASIDE = 176, FACING = PI + 0.12;   // degrees, m, how far on the right he is on the screen in game pixels, how he is turned at first
// What of him is seen, by the part that is being chosen: height of the middle and how much, m, and how much more he turns, radians
const WHOLE = [0.93, 2.08, 0], VIEWS = { mask: [1.6, 0.62, 0.12], hat: [1.64, 0.62, 0.12], skin: [1.6, 0.5, 0.12], top: [1.26, 1, 0.3], trousers: [0.62, 1.3, 0.3], boots: [0.2, 0.82, 0.5], gloves: [1.42, 0.7, 0] }, TALL = [1.71, 0.86, 0.12];
// Two lamps of the lane shine on him meanwhile, as in showcase.js
const LAMPS = [{ at: [1.5, 2.5, 2.4], power: 36 }, { at: [-1.7, 2.4, -0.9], power: 40 }];
const nothing = () => {}, silent = { play: nothing, loop: () => ({ set: nothing, stop: nothing }), fade: nothing, prepare: nothing, volume: nothing, ears: nothing, calm: nothing, stop: nothing };

export function createPortrait({ scene, camera, picture }) {
  const root = new THREE.Group(), middle = new THREE.Vector3(PLACE[0], 1, PLACE[2]), now = { y: WHOLE[0], high: WHOLE[1], yaw: FACING }, v = new THREE.Vector3();
  let view = WHOLE, on = false, man = null, making = null, held = '';
  root.visible = false;
  scene.add(root);
  const lamps = scene.children.filter(o => o.isSpotLight && o.position.z < -3).slice(0, LAMPS.length).map((lamp, i) => ({ lamp, ...LAMPS[i], home: [lamp.position.clone(), lamp.target.position.clone(), lamp.intensity] }));
  function light() {
    for (const { lamp, at, power, home: [from, to, was] } of lamps) { lamp.position.copy(on ? v.copy(middle).add(new THREE.Vector3(...at)).setY(at[1]) : from); lamp.target.position.copy(on ? middle : to); lamp.intensity = on ? power : was; }
  }
  // He is made when he is first wanted
  async function make() {
    const actor = createDouble({ scene: root, person: { walls: [] }, picture, loop: { speed: 1 } }, { person: BODY }), { person } = actor, shooter = createShooter({ sfx: silent, weapons: [loadout.weapon('pistol')] });
    await shooter.arm(actor, nothing);
    const figure = await createFigure(actor, FIGHTER);
    person.position.set(...PLACE); person.yaw = FACING;
    for (let i = 0; i < 4; i++) person.update(0.25);
    figure.rise();
    // He never shoots, and one more lamp would make all materials of the range again
    shooter.each(() => root.traverse(o => { if (o.isPointLight) o.visible = false; }));
    let dressed = null;
    settings.on(now => { dressed = wear(figure, now); });
    await dressed;   // he is never seen half dressed
    return { actor, person, shooter, figure };
  }
  async function refresh() {
    man = await (making ??= make().catch(e => { making = null; throw e; }));
    const kind = loadout.weapon('pistol'), fitted = { ...Object.fromEntries(Object.keys(FITS).map(what => [what, loadout.fitted(kind.id, what)])), finish: loadout.painted(kind.id) }, wanted = JSON.stringify([kind.id, fitted]);
    if (held !== wanted) { held = wanted; await man.shooter.wear({ held: kind.id, gloves: null, weapons: [{ id: kind.id, ...fitted }] }); man.shooter.settle(kind.id); }
    if (!on || root.visible) return;
    step(0.05); step(0.05);
    await picture.upload(root);
    await picture.compile(root, camera, scene);
    if (on) root.visible = true;
  }
  function step(dt) {
    const { actor, person, shooter, figure } = man;
    person.yaw += (FACING + view[2] + mirror.turn - person.yaw) * (1 - exp(-dt * 10));
    person.update(dt); shooter.update(dt, actor);
    figure.pose(dt, shooter.gun.hands.arms);
    shooter.after(dt, actor);
    figure.draw(dt);
  }
  return {
    // He is made while the player is still elsewhere in the loadout
    prepare() { (making ??= make().catch(e => { making = null; throw e; })).catch(console.error); },
    get on() { return on; }, get man() { return man; },
    show(yes) { on = yes; if (on) { mirror.turn = 0; Object.assign(now, { y: WHOLE[0], high: WHOLE[1] }); refresh().catch(console.error); } else root.visible = false; light(); },
    look(dt) {
      view = mirror.piece === 'hat' && hatOf(settings.now.hat)?.tall ? TALL : VIEWS[mirror.piece] ?? WHOLE;
      const [y, high] = view, k = 1 - exp(-dt * 6);
      now.y += (y - now.y) * k; now.high += (high - now.high) * k;
      const far = now.high / 2 / tan(FOV * PI / 360), unit = now.high / 360;
      camera.position.set(PLACE[0] - ASIDE * unit, now.y + 0.1 * now.high, PLACE[2] + far); camera.lookAt(PLACE[0] - ASIDE * unit, now.y, PLACE[2]); camera.fov = FOV;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (root.visible) step(dt);
    }
  };
}
