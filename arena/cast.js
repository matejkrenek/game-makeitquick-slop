// The plaster patient: a crust from head to feet that takes bullets instead of the body and breaks off plate by plate. In it he can hardly walk. When enough of it is gone he tears out the rest that holds his joints and runs.
// Whoever hits him counts what it does to the crust (`meets`), the others only do the same (`wears`), so he looks alike in every game. All numbers are CAST in waves.js, plates come with the model, see tools/blender/zombies.py and 3d/crowd.js of the engine
//   d.crust = { left: health of each plate, whole: of a new one, loose: he runs }, h = as in take() of enemies.js and with it plate: the one that was hit, chips: how much it lost, breaks: bits of those that came off, frees: from now on he runs
import { Vector3 } from 'three';
import { STRIKES } from './strikes.js';
import { CAST, WEAPONS } from './waves.js';

const { min, max, random, cos, sin } = Math, some = (a, b) => a + random() * (b - a);
const count = bits => { let n = 0; for (; bits; bits &= bits - 1) n++; return n; };
export const FREE = { gait: 'run', hunch: 0.42, wild: 1, reach: 0.55 };   // how he runs

// frees(one) = it has just happened
export function createCasts({ say, particles, frees }) {
  const at = new Vector3();
  const jointsOf = plates => plates.reduce((bits, { name }, i) => /^(elbow|knee)/.test(name) ? bits | 1 << i : bits, 0);
  // Crumbs and dust. much = 1 for a plate that comes off
  function dust(place, way, much) {
    const floor = 0.01, out = () => new Vector3(some(-1, 1), some(-0.4, 1), some(-1, 1));
    for (let i = Math.round(4 + 12 * much); i > 0; i--) { const a = some(0, 6.3), k = some(0.4, 1.4 + 1.4 * much); particles.emit({ at: place.clone().addScaledVector(out(), 0.03 + 0.07 * much), speed: new Vector3(cos(a) * k, some(0.3, 1.8), sin(a) * k).addScaledVector(way, -0.8), life: some(0.5, 1.2), size: [some(0.004, 0.008 + 0.014 * much), 0.004], color: i % 3 ? [0.52, 0.49, 0.42] : [0.33, 0.29, 0.22], opacity: 1, shape: 'scrap', spin: some(-9, 9), fade: 0.2, fall: 9.8, drag: 0.5, lit: true, floor }); }
    for (let i = much > 0.5 ? 2 : random() < 0.4 ? 1 : 0; i > 0; i--) particles.emit({ at: place.clone(), speed: out().multiplyScalar(0.5).addScaledVector(way, -0.5), life: some(0.5, 0.9 + 0.5 * much), size: [0.04 + 0.04 * much, some(0.14, 0.2 + 0.2 * much)], color: [0.5, 0.47, 0.41], opacity: 0.17, fade: 1.2, drag: 3, lit: true });
  }
  const landed = (speed, place) => say('plaster-land', { force: min(1, speed / 5) }, place);
  function shed(one, bits, way, power, flies = true) {
    const { body } = one.data;
    body.plates.forEach((_, i) => { if (!(bits >> i & 1) || body.broken >> i & 1) return; const place = body.plateAt(i); if (body.shed(i, way, power, { flies, onLand: landed }) && flies) dust(place, way ?? at.set(0, 0, 0), 1); });
  }

  return {
    // It has just come. broken = plates that are gone already
    dress(one, tough, broken = 0) {
      const { body } = one.data;
      if (!body.plates) return;
      const whole = CAST.holds * tough;
      one.data.crust = { left: body.plates.map(() => whole), whole, loose: one.manner.gait === 'run' };
      shed(one, broken, null, 1, false);
    },
    // Before it takes that harm: what the crust keeps of it. face = the triangle that was hit
    meets(one, h, face = null) {
      const d = one.data, { crust, body } = d, { plates } = body, shot = !!WEAPONS[h.with], near = !!STRIKES[h.with];
      if (h.crushed) return h;
      let breaks = 0;
      const gone = i => (body.broken | breaks) >> i & 1, wear = (i, much) => { if (gone(i)) return 0; if (much < crust.left[i]) return 0; breaks |= 1 << i; return much - crust.left[i]; };
      if (shot || near) {
        const plate = shot && face !== null ? body.plateOf(h.part, face) : h.at ? body.plateNear(h.part, h.at) : -1;
        if (plate >= 0 && !gone(plate)) {
          const much = (shot ? h.raw : h.harm * CAST.near), rest = wear(plate, much);
          // What is too much for one goes on to those beside it, the weakest first
          let over = rest * CAST.passes;
          if (over > 0) for (const i of plates[plate].near.filter(i => !gone(i)).sort((a, b) => crust.left[a] - crust.left[b])) { const left = crust.left[i]; if (left > over) break; wear(i, over); over -= left; }
          Object.assign(h, { plate, chips: much, harm: 0, tears: null, push: h.push * 0.5 });
        }
      } else {   // fire and air get to it where it is bare
        const bare = count(body.broken) / plates.length;
        if (h.power > 0.3) plates.forEach((_, i) => wear(i, h.harm * CAST.blast * some(0.5, 1.5)));
        h.harm *= CAST.leaks + (1 - CAST.leaks) * bare; h.tears = null;
      }
      // A limb only comes off where there is no crust around it
      if (h.tears && plates.some(({ parts }, i) => !gone(i) && parts[0] === h.tears)) h.tears = null;
      const left = d.health - h.harm;
      if (!one.limp && !crust.loose && !d.crawls && left > 0 && (count(body.broken | breaks) >= plates.length * CAST.half || left < d.kind.health * d.grown.health * CAST.hurt)) { h.frees = true; breaks |= jointsOf(plates) & ~body.broken; }
      if (breaks) h.breaks = breaks;
      return h;
    },
    // The same in every game. true = the crust took it
    wears(one, h) {
      const d = one.data, { crust, body } = d, { plate, at: place, way } = h, whole = plate >= 0 && !(body.broken >> plate & 1);
      if (whole) {
        crust.left[plate] -= h.chips;
        if (place) { body.chip(plate, h.part, place, 0.03 + 0.012 * min(2, h.power)); dust(place, way, 0.15); }
        say('plaster-hit', { force: min(1, 0.45 + 0.35 * h.power) }, place ?? one);
      }
      if (h.breaks) { shed(one, h.breaks, way, h.power); say('plaster-break', { force: min(1, 0.6 + 0.12 * count(h.breaks)) }, place ?? one); }
      // Cracks around what broke
      if (h.breaks) body.plates.forEach(({ near }, i) => { if (!(body.broken >> i & 1) && near.some(k => h.breaks >> k & 1)) crust.left[i] = max(1, crust.left[i] - crust.whole * CAST.cracks); });
      if (h.frees && !crust.loose) { crust.loose = true; frees(one); }
      return whole;
    },
    // For the Objects view: he runs from now on. seen = with everything that belongs to it
    loosen(one, seen = true) {
      const { crust, body: { plates, broken } } = one.data, some_ = plates.reduce((bits, _, i) => i % 2 ? bits | 1 << i : bits, 0) | jointsOf(plates);
      if (seen) this.wears(one, { part: 'chest', power: 1, way: new Vector3(0, 0, 1), breaks: some_ & ~broken, frees: true }); else { shed(one, some_, null, 1, false); crust.loose = true; one.manner = { ...FREE }; }
    },
    // Whatever is around these parts comes off with them
    bare(one, parts, way, flies = true) { const { body } = one.data; shed(one, body.plates.reduce((bits, { parts: [part] }, i) => parts.includes(part) ? bits | 1 << i : bits, 0), way, 1, flies); }
  };
}
