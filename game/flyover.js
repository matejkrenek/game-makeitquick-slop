// What is behind the main menu: the camera slowly flies through maps of the duel (flights.js), a little darker, so that the menu can be read over it.
//   const flyover = createFlyover(stage); await flyover.sight = the first still picture is here; flyover.show(true) while such a screen is seen; flyover.paint(g, w, h, dt, dim) every picture of it, before the menu
//   flyover.leave() = a mode was opened: the maps go off the graphics card, after the next show(true) they come back in small steps
//   await flyover.first() makes the first map, flyover.rest() the others, both in small steps and only while the flight is seen. flyover.free() = somebody waits for something else, first() does not hold them up
// The menu does not wait for any map: until one is ready there is its still picture. Where 3D is too slow there are only still pictures
import { breath } from 'engine';
import { PerspectiveCamera } from 'three';
import { shownOf } from '../data/shown.js';
import { pictureOf } from '../duel/maps/list.js';
import { NEW_MENU } from '../menu/switch.js';
import { createAcrobat } from './acrobat.js';
import { makeMap } from '../duel/maps/make.js';
import { FLIGHTS, pathOf } from './flights.js';

const MOST = 2;                      // maps in one visit of the game, others the next time: each takes about half a GB of the graphics card
const HEAVY = 'christmas';            // made in the largest pieces, so it comes first, while there is only a still picture
const SINK = [-0.1, 0.13];           // how far the picture of a map goes up in one flight, of its height: the man before it falls all the time
const GRADE = { grade: 1, vignette: 0.6, bloom: 0.12 };   // a stronger look of a film than in the modes, see 3d/picture.js of the engine
const DIM = 0.36;                    // how dark it is
const [OUT, IN] = NEW_MENU ? [0.3, 0.35] : [0.8, 1], TURN = 1.4; // s: into the dark before a cut and out of it, from the still picture into the flight
const STILL = 11, GROW = 0.006;      // s a still picture stays where there is no 3D, how much larger it gets in a second
const SLOW = 0.045, LOOK = 3, COVERED = 0.4;   // s for one picture that are too many, for how many seconds it has to be like that, s after which the window was only covered
const { min, max } = Math, soft = k => k * k * (3 - 2 * k);

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function createFlyover(stage) {
  const ids = shuffled(shownOf('maps', Object.keys(FLIGHTS))).slice(0, MOST).sort((a, b) => (b === HEAVY) - (a === HEAVY)), maps = [], left = [], pictures = new Map(), camera = new PerspectiveCamera(44, 1, 0.05, 250), eye = [], look = [];
  let on = false, shot = null, time = 0, veil = 1, card = 0, age = 0, late = 0, seen = 0, then = 0, poor = false, making = false, away = false, let_ = () => {};   // veil = how much of the still picture is seen, card = which one, poor = too slow for 3D, away = the maps are off the card
  let acrobat = NEW_MENU ? createAcrobat(stage) : null;   // null = there is none, or he was too much for the card
  const picture = id => {
    if (!pictures.has(id)) { const p = new Image(); p.src = pictureOf(id); pictures.set(id, { p, ready: p.decode().then(() => true, () => false).then(ok => pictures.get(id).ok = ok) }); }
    return pictures.get(id);
  };
  const calm = async () => { do await breath(); while (!on || !stage.loop.running); };

  async function make(id) {
    if (poor) return;
    making = true;
    try {
      const { place } = await makeMap(id, { calm });
      place.look = { ...place.look, ...GRADE };
      await calm();
      const map = { id, place, paths: shuffled(FLIGHTS[id]).map(f => ({ ...pathOf(f), fov: f.fov ?? 44 })) };
      await stage.prepare(place);
      if (poor || away) stage.forget(place);   // it was not wanted any more meanwhile
      if (poor) return;
      if (acrobat && !away) { await acrobat.make(calm); await meet(map); }
      if (poor) return;
      if (away) left.push(map); else maps.push(map);
    } catch (e) { console.error(e); } finally { making = false; }
  }
  // The man in front of the camera is ready for a map before it is seen
  async function meet(map) {
    const { at } = map.paths[0];
    at(0, eye, look);
    const from = new PerspectiveCamera(map.paths[0].fov, camera.aspect, 0.05, 250);
    from.position.set(...eye); from.lookAt(...look); from.updateMatrixWorld();
    await acrobat?.join(map, from);
  }
  // Another weapon in his hands
  async function renew() {
    try { await acrobat.make(calm); for (const map of [...maps]) if (acrobat && maps.includes(map)) await meet(map); } catch (e) { console.error(e); }
  }
  // The maps come back one after another
  async function again() {
    for (;;) {
      await calm();
      if (away || !left.length) return;
      if (making) continue;
      const map = left.shift();
      making = true;
      try { await stage.prepare(map.place); if (acrobat) await meet(map); } catch (e) { console.error(e); } finally { making = false; }
      if (away) { stage.forget(map.place); left.unshift(map); return; }
      maps.push(map);
    }
  }
  // All flights of one map and then the next one, so that changing maps is rare
  function next() {
    const n = shot ? maps.indexOf(shot.map) : -1, same = shot && shot.path + 1 < shot.map.paths.length;
    shot = same ? { map: shot.map, path: shot.path + 1 } : { map: maps[(n + 1) % maps.length], path: 0 };
    time = 0;
  }
  function still(g, w, h, id, more, alpha) {
    const { p, ok } = picture(id);
    if (!ok || alpha <= 0) return;
    const s = max(h / p.naturalHeight, w / p.naturalWidth) * (1 + more * GROW), x = p.naturalWidth * s, y = p.naturalHeight * s;
    g.globalAlpha = alpha; g.drawImage(p, (w - x) / 2, (h - y) / 2, x, y); g.globalAlpha = 1;
  }
  const dark = (g, w, h, k) => { if (k <= 0) return; g.fillStyle = `rgba(8,8,7,${k})`; g.fillRect(0, 0, w, h); };
  // Is it quick enough? Not while a map is being made, and a window that nobody sees gets hardly any pictures from the browser
  function judge() {
    const now = performance.now(), dt = (now - then) / 1000;
    then = now;
    if (making || document.hidden || dt > COVERED) { late = seen = 0; return; }
    seen += dt; late += dt > SLOW ? dt : 0;
    if (seen < LOOK) return;
    if (late > seen * 0.7 && acrobat) { acrobat.leave(); acrobat = null; if (stage.elsewhere) stage.elsewhere.held = null; } else if (late > seen * 0.7) { poor = true; ids.forEach(picture); card = max(0, ids.indexOf(shot.map.id)); age = 0; shot = null; stage.elsewhere = null; stage.still = true; for (const { place } of maps.splice(0)) stage.forget(place); }
    late = seen = 0;
  }

  const flyover = {
    ids, get shot() { return shot; }, get poor() { return poor; },
    sight: picture(ids[0]).ready,
    show(yes) {
      if (yes === on) return;
      on = yes; late = seen = 0;
      if (on && away) { away = false; card = max(0, ids.indexOf(left[0]?.id)); age = 0; again(); }
      stage.still = on && !shot;   // nothing of the stage is seen then
      stage.elsewhere = on && shot ? { place: shot.map.place, camera } : null;
      if (!on) flyover.free();
    },
    free() { let_(); },
    leave() {
      if (away || poor) return;
      away = true; on = false; shot = null; acrobat?.leave(); stage.elsewhere = null; stage.still = false;
      for (const map of maps.splice(0)) { left.push(map); stage.forget(map.place); }
    },
    first: () => Promise.race([make(ids[0]), new Promise(done => { let_ = done; })]),
    async rest() { for (const id of ids.slice(1)) { await calm(); while (making) await calm(); picture(id); if (![...maps, ...left].some(m => m.id === id)) await make(id); } },
    // dim = how dark, where the menu darkens the stage by itself it is less
    paint(g, w, h, dt, dim = DIM) {
      dt = min(dt, 0.05);   // after a longer pause it goes on from where it was, it never jumps
      if (!shot && maps.length) { next(); stage.still = false; veil = 1; }
      if (!shot) {
        // Still pictures: the first one until its map is ready, or all of them in turns
        age += dt;
        const id = ids[card % ids.length], after = ids[(card + 1) % ids.length], k = poor ? max(0, (age - STILL) / TURN) : 0;
        still(g, w, h, id, age, 1);
        if (k) still(g, w, h, after, age - STILL, soft(min(1, k)));
        if (k >= 1) { card++; age -= STILL; }
        dark(g, w, h, dim);
        return;
      }
      judge();
      if (!shot) return flyover.paint(g, w, h, 0, dim);
      const path = shot.map.paths[shot.path];
      if (veil > 0) {
        still(g, w, h, shot.map.id, age, soft(veil));
        veil = max(0, veil - dt / TURN); age += dt;
      }
      const cut = min(1, max(0, (time - path.lasts + OUT) / OUT)), from = veil > 0 || !shot.cut ? 0 : max(0, 1 - time / IN);
      dark(g, w, h, 1 - (1 - dim) * (1 - soft(max(cut, from))));
      time += dt;
      if (time > path.lasts) { next(); shot.cut = true; }
      const now = shot.map.paths[shot.path];
      now.at(time, eye, look);
      camera.position.set(...eye); camera.lookAt(...look);
      camera.fov = now.fov; camera.aspect = w / h;
      const high = shot.cut ? SINK[0] : 0;   // the first one goes on from its still picture
      camera.setViewOffset(1, 1, 0, high + (SINK[1] - high) * min(1, time / now.lasts), 1, 1);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      shot.map.place.made?.update?.(dt, stage);
      if (stage.elsewhere?.place !== shot.map.place) stage.elsewhere = { place: shot.map.place, camera };
      if (acrobat?.stale) renew();
      stage.elsewhere.held = acrobat?.paint(shot.map, camera, dt) ?? null;
    }
  };
  return flyover;
}
