// What is behind the main menu: the camera slowly flies through the maps of ORDER in flights.js, one after another and around again, a little darker, so that the menu can be read over it.
//   const flyover = createFlyover(stage); await flyover.sight = the first still picture is here; flyover.show(true) while such a screen is seen; flyover.paint(g, w, h, dt) every picture of it, before the menu
//   flyover.leave() = a mode is being opened: nothing more of the maps is made and they go off the graphics card, flyover.stay() = it did not open, after the next show(true) they come back in small steps
//   await flyover.first() makes the first map, flyover.rest() lets the others come, in small steps and only while the flight is seen. Only the map that is seen and the next one are on the graphics card, each takes about half a GB of it. flyover.free() = somebody waits for something else, first() does not hold them up
// The menu does not wait for any map: until one is ready there is its still picture. Where 3D is too slow there are only still pictures
import { breath } from 'engine';
import { PerspectiveCamera } from 'three';
import { shownOf } from '../data/shown.js';
import { MAPS as DEAD, loadMap as loadDead, pictureOf as pictureOfDead } from '../arena/maps/list.js';
import { pictureOf } from '../duel/maps/list.js';
import { createAcrobat } from './acrobat.js';
import { makeMap } from '../duel/maps/make.js';
import { FLIGHTS, FLOOR, ORDER, pathOf } from './flights.js';

const GRADE = { grade: 1, grainy: 2.8, vignette: 0.6, bloom: 0.12 };   // a stronger look of a film and more of its grain than in the modes, see 3d/picture.js of the engine
const [OUT, IN] = [0.3, 0.35], TURN = 1.4; // s: into the dark before a cut and out of it, from the still picture into the flight
const STILL = 11, GROW = 0.006;      // s a still picture stays where there is no 3D, how much larger it gets in a second
const SLOW = 0.045, LOOK = 3, COVERED = 0.4;   // s for one picture that are too many, for how many seconds it has to be like that, s after which the window was only covered
const { min, max } = Math, soft = k => k * k * (3 - 2 * k);

export function createFlyover(stage) {
  // maps = all that were made, card = those on the graphics card, both by id
  const ids = [...shownOf('maps', ORDER)], maps = new Map(), card = new Map(), pictures = new Map(), camera = new PerspectiveCamera(44, 1, 0.05, 250), eye = [], look = [];
  let on = false, shot = null, time = 0, veil = 1, turn = 0, age = 0, late = 0, seen = 0, then = 0, poor = false, making = null, away = false, more = false, let_ = () => {};   // veil = how much of the still picture is seen, turn = which map or still picture it is, more = the next map is wanted too, poor = too slow for 3D, away = the maps are off the card
  let coming = null, back = false;   // coming = the map that is just being put on the card, back = the flight was seen when it was left
  let acrobat = createAcrobat(stage);   // null = there is none, or he was too much for the card
  const picture = id => {
    if (!pictures.has(id)) { const p = new Image(); p.src = (DEAD[id] ? pictureOfDead : pictureOf)(id); pictures.set(id, { p, ready: p.decode().then(() => true, () => false).then(ok => pictures.get(id).ok = ok) }); }
    return pictures.get(id);
  };
  const calm = async () => { do await breath(); while (!on || !stage.loop.running); };

  const nextOf = n => (n + 1) % ids.length, wanted = () => away || poor ? [] : [ids[turn], ...more ? [ids[nextOf(turn)]] : []];
  async function make(id) {
    const { place } = await makeMap(id, { calm, ...DEAD[id] && { load: id => loadDead(id, FLOOR) } });
    place.look = { ...place.look, ...GRADE };
    return { id, place, paths: FLIGHTS[id].map(f => ({ ...pathOf(f), fov: f.fov ?? 44 })) };
  }
  // Brings what is wanted to the graphics card and takes the rest off it, one map after another
  async function bring() {
    for (;;) {
      await calm();   // meanwhile the map that is seen now was drawn, so nothing of the man in it goes with the one before
      const ask = wanted(), id = ask.find(id => !card.has(id));
      for (const map of [...card.values()]) if (!ask.includes(map.id)) { card.delete(map.id); stage.forget(map.place); }
      if (!id) return;
      try {
        if (!maps.has(id)) maps.set(id, await make(id));
        await calm();
        if (poor) { maps.clear(); return; }
        const map = maps.get(id);
        const needed = () => wanted().includes(id);
        coming = map;
        await stage.prepare(map.place, { wanted: needed });
        if (needed() && acrobat) { await acrobat.make(calm); await meet(map); }
        if (needed() && coming !== map) await stage.prepare(map.place, { wanted: needed });   // the player was away meanwhile
        coming = null;
        if (needed()) card.set(id, map); else stage.forget(map.place);
        if (poor) { maps.clear(); return; }
      } catch (e) { console.error(e); if (ids.length < 2) return; const n = ids.indexOf(id); ids.splice(n, 1); maps.delete(id); if (n < turn) turn--; turn %= ids.length; }   // the flight goes on without it
    }
  }
  const tend = () => making ??= bring().finally(() => { making = null; });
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
    try { await acrobat.make(calm); for (const map of [...card.values()]) if (acrobat && card.has(map.id)) await meet(map); } catch (e) { console.error(e); }
  }
  // All flights of one map and then the next one. When that is not ready yet, the same ones again
  function next() {
    if (shot && shot.path + 1 < shot.map.paths.length) shot = { map: shot.map, path: shot.path + 1 };
    else {
      if (shot && card.has(ids[nextOf(turn)])) turn = nextOf(turn);
      shot = { map: card.get(ids[turn]), path: 0 };
      tend();
    }
    time = 0;
  }
  function still(g, w, h, id, more, alpha) {
    const { p, ok } = picture(id);
    if (!ok || alpha <= 0) return;
    const s = max(h / p.naturalHeight, w / p.naturalWidth) * (1 + more * GROW), x = p.naturalWidth * s, y = p.naturalHeight * s;
    g.globalAlpha = alpha; g.drawImage(p, (w - x) / 2, (h - y) / 2, x, y); g.globalAlpha = 1;
  }
  const dark = (g, w, h, k) => { if (k <= 0) return; g.fillStyle = `rgba(8,8,7,${k})`; g.fillRect(0, 0, w, h); };
  function clear() { for (const { place } of card.values()) stage.forget(place); card.clear(); if (coming) { stage.forget(coming.place); coming = null; } }
  // Is it quick enough? Not while a map is being made, and a window that nobody sees gets hardly any pictures from the browser
  function judge() {
    const now = performance.now(), dt = (now - then) / 1000;
    then = now;
    if (making || document.hidden || dt > COVERED) { late = seen = 0; return; }
    seen += dt; late += dt > SLOW ? dt : 0;
    if (seen < LOOK) return;
    if (late > seen * 0.7 && acrobat) { acrobat.leave(); acrobat = null; if (stage.elsewhere) stage.elsewhere.held = null; } else if (late > seen * 0.7) { poor = true; ids.forEach(picture); age = 0; shot = null; stage.elsewhere = null; stage.still = true; clear(); maps.clear(); }
    late = seen = 0;
  }

  const flyover = {
    ids, get ready() { return [...card.keys()]; }, get shot() { return shot; }, get poor() { return poor; },
    sight: picture(ids[0]).ready,
    show(yes) {
      back = false;
      if (!yes) stage.still = false;
      if (yes === on) return;
      on = yes; late = seen = 0;
      if (on && away) { away = false; age = 0; tend(); }
      stage.still = on && !shot;   // nothing of the stage is seen then
      stage.elsewhere = on && shot ? { place: shot.map.place, camera } : null;
      if (!on) flyover.free();
    },
    free() { let_(); },
    leave() {
      if (away || poor) return;
      back = on;
      away = true; on = false; shot = null; acrobat?.leave(); stage.elsewhere = null; stage.still = back;   // its still picture is seen until the mode opens
      clear();
      flyover.free();
    },
    // The mode did not open after all
    stay() { if (away && back) flyover.show(true); },
    first: () => Promise.race([tend(), new Promise(done => { let_ = done; })]),
    async rest() { more = true; await making; if (!poor) await tend(); },
    paint(g, w, h, dt) {
      dt = min(dt, 0.05);   // after a longer pause it goes on from where it was, it never jumps
      if (!shot && card.has(ids[turn])) { next(); stage.still = false; veil = 1; }
      if (!shot) {
        // Still pictures: the first one until its map is ready, or all of them in turns
        age += dt;
        const id = ids[turn], after = ids[nextOf(turn)], k = poor ? max(0, (age - STILL) / TURN) : 0;
        still(g, w, h, id, age, 1);
        if (k) still(g, w, h, after, age - STILL, soft(min(1, k)));
        if (k >= 1) { turn = nextOf(turn); age -= STILL; }
        return;
      }
      judge();
      if (!shot) return flyover.paint(g, w, h, 0);
      const path = shot.map.paths[shot.path];
      if (veil > 0) {
        still(g, w, h, shot.map.id, age, soft(veil));
        veil = max(0, veil - dt / TURN); age += dt;
      }
      const cut = min(1, max(0, (time - path.lasts + OUT) / OUT)), from = veil > 0 || !shot.cut ? 0 : max(0, 1 - time / IN);
      dark(g, w, h, soft(max(cut, from)));
      time += dt;
      if (time > path.lasts) { next(); shot.cut = true; }
      const now = shot.map.paths[shot.path];
      now.at(time, eye, look);
      camera.position.set(...eye); camera.lookAt(...look);
      camera.fov = now.fov; camera.aspect = w / h;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      shot.map.place.made?.update?.(dt, stage);
      if (stage.elsewhere?.place !== shot.map.place) stage.elsewhere = { place: shot.map.place, camera };
      if (acrobat?.stale) renew();
      stage.elsewhere.held = acrobat?.paint(shot.map, camera, dt) ?? null;
    }
  };
  return flyover;
}
