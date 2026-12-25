// What a score does with the weapon itself, without hands and pictures, so that it runs in Node too.
//   const deeds = createDeeds(weapon); deeds.cue('take', 'slide') = false: not its business; deeds.follow(lines, dt, speed) moves what the lines hold, speed = how fast the score goes; deeds.magazine = the one that is out, deeds.pulling = the finger pulls
const { abs, max } = Math, LEAST = 60;   // mm/s

export function createDeeds(weapon) {
  const deeds = {
    magazine: null, pulling: false,
    reset() { deeds.magazine = null; deeds.pulling = false; },
    cue(what, value) { if (!does[what]) return false; does[what](value); return true; },
    follow({ slide, lock, depth, press, tuck }, dt, speed = 1) {
      const { magazine } = deeds, quick = v => abs(v) * max(1, speed);
      if (slide && weapon.state.slide.hand) weapon.drag(slide.x, max(LEAST, quick(slide.v) * 1.15));
      if (lock) weapon.turn(lock.x || null);
      if (depth && weapon.state.magazine?.hand) weapon.push(depth.x, max(LEAST, quick(depth.v) * 1.15));
      if (!magazine) return;
      if (magazine.state.hand && press) {
        magazine.press(press.x, quick(press.v) * magazine.spec.pitch);
        if (tuck?.x > 0) magazine.tuck(tuck.x > 0.995 ? 1 : tuck.x, quick(tuck.v) * 17);
      }
      magazine.state.rise = max(0, magazine.state.rise - dt / weapon.spec.magazine.rise);
    }
  };
  const does = {
    pull: on => { deeds.pulling = on; },
    grab: () => weapon.grab(), let: () => weapon.let(), thumb: way => weapon.thumb(way), catch: on => weapon.catch(on), unlock: on => weapon.unlock(on),
    take: unit => weapon.take(unit), put: unit => weapon.put(unit),
    grasp: () => weapon.push(weapon.state.magazine.depth), insert: () => weapon.insert(deeds.magazine),
    offer: () => deeds.magazine.offer()
  };
  weapon.on(e => { if (e.name === 'magazine-out') deeds.magazine = e.magazine; });
  return deeds;
}
