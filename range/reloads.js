// Ways to reload the Glock and what makes every time a little different. Only numbers, runs in Node.
// One reload = one way out of the empty magazine, one way in for the full one and one way to close the slide, picked by chance. The format of the moves is described in moves.js.
// The three parts have their own times: `out` from the start, `into` from the moment the hand leaves the belt, `close` from the moment the magazine is in
export const LEANT = [0.3, -0.33, 1.38], TUGGED = [0.23, -0.4, 1.46];   // the weapon rolled to the left hand, and pushed against its pull
const RAISED = [0.46, -0.2, 0.92], HAULED = [0.36, -0.3, 1.02];   // the same with the muzzle up

// often = how often it comes compared to others with the Glock, 0 = never or only as said elsewhere, other pistols have their own numbers in ways.js, calm = only when nobody has been shooting for a while, next = when the left hand is at the belt and may leave with a full magazine
export const OUT = {
  // The thumb gets to the catch first, a flick helps the empty one out
  drop: { name: 'Falls out', often: 3, next: 0.6, moves: [
    [0.14, 'tilt', [0.06, -0.14, 0.3], 'had'], [0.44, 'tilt', [0, 0.04, -0.06]],
    [0, 'ease', ['latch', 1, 0.24], 'had'], [0.2, 'catch', true, 'had'], [0.36, 'catch', false, 'had'], [0.34, 'ease', ['latch', 0, 0.34], 'had'],
    [0.3, 'hand', ['pouch', 0.29]]
  ] },
  // The weapon is rolled aside and snapped back, so the magazine flies away to the left
  flick: { name: 'Thrown aside', often: 2, next: 0.62, moves: [
    [0.03, 'tilt', [0.1, -0.2, 0.62]], [0.23, 'tilt', [-0.06, 0.2, -0.6]], [0.46, 'tilt', [0, 0.04, -0.04]],
    [0, 'ease', ['latch', 1, 0.22]], [0.2, 'fling', -0.95], [0.2, 'catch', true], [0.4, 'catch', false], [0.38, 'ease', ['latch', 0, 0.32]],
    [0.26, 'hand', ['pouch', 0.32]]
  ] },
  // The left hand is on its way to the belt before the thumb presses, the muzzle goes up and the magazine falls straight down
  early: { name: 'Hand already at the belt', often: 2, next: 0.56, moves: [
    [0.06, 'tilt', [0.17, 0.02, -0.1]], [0.42, 'tilt', [0, 0.04, -0.05]],
    [0.04, 'ease', ['latch', 1, 0.24]], [0.25, 'catch', true], [0.42, 'catch', false], [0.4, 'ease', ['latch', 0, 0.3]],
    [0.05, 'hand', ['pouch', 0.42]]
  ] },
  // There is time: rounds are left in the magazine, so the hand takes it out and puts it away to the belt
  keep: { name: 'Put away to the belt', often: 0, next: 1.52, moves: [
    [0, 'hand', ['magazine-push', 0.32]], [0.1, 'tilt', [0.12, 0.1, 0.16]],
    [0.16, 'ease', ['latch', 1, 0.22]], [0.4, 'catch', true], [0.405, 'push', [38, 560]],   // onto the palm
    [0.45, 'tilt', [0.04, -0.06, 0.2]], [0.49, 'hand', ['magazine', 0.15]], [0.62, 'grip', 0.4],
    [0.65, 'push', [110, 640]], [0.68, 'catch', false], [0.66, 'ease', ['latch', 0, 0.34]],
    [0.82, 'stow', 0.44], [0.9, 'tilt', [0, 0.05, 0]], [1.27, 'hand', ['pouch', 0.2, true]], [1.27, 'gone'], [1.3, 'grip', 0.25]
  ] }
};

const TURNED = [-0.1, 0.16, -0.16], MET = [0.05, 0.02, 0.02], LEANS = [-0.1, 0, 0.05];   // the mouth of the grip turns to the magazine, meets it, leans against the palm
const taken = [[0, 'carry', 0.6], [0.04, 'grip', 0.5], [0.24, 'tilt', TURNED], [0.56, 'tilt', MET], [0.6, 'insert', 15]];
export const INTO = {
  // Most of the way in, then the palm drives it home. Fingers would hit the grip, so the palm goes under it
  slap: { name: 'Palm drives it in', often: 3, seat: 1, moves: [
    ...taken, [0, 'hand', ['magazine', 0.12, true]], [0.63, 'push', [9, 420]], [0.68, 'hand', ['magazine-push', 0.18]], [0.9, 'tilt', LEANS], [1, 'push', [0, 1050]]
  ] },
  // The index finger lies along the magazine and shows it the way, then all goes in by one push
  point: { name: 'Finger shows the way', often: 3, seat: 0.88, moves: [
    ...taken, [0, 'hand', ['magazine-point', 0.12, true]], [0.54, 'hand', ['magazine', 0.1]], [0.63, 'push', [20, 430]], [0.65, 'hand', ['magazine-push', 0.17]], [0.8, 'tilt', LEANS], [0.84, 'push', [0, 620]]
  ] },
  // The hand is not sure, so the palm hits it once more
  tap: { name: 'Palm hits it twice', often: 2, calm: true, seat: 1.3, moves: [
    ...taken, [0, 'hand', ['magazine-point', 0.12, true]], [0.54, 'hand', ['magazine', 0.1]], [0.63, 'push', [9, 420]], [0.68, 'hand', ['magazine-push', 0.18]], [0.9, 'tilt', LEANS], [0.98, 'push', [0, 800]],
    [1.04, 'settle', { side: 'left', at: [0, -0.034, 0], time: 0.12 }], [1.06, 'tilt', [0.03, 0, 0.02]], [1.17, 'settle', { side: 'left', at: [0, 0, 0], time: 0.08 }], [1.22, 'tilt', [-0.13, 0, 0.05]], [1.23, 'grip', 0.6]
  ] },
  // It catches on the edge of the grip, the wrist finds the way and it goes on
  edge: { name: 'Catches on the edge', often: 1, calm: true, seat: 1.2, moves: [
    ...taken, [0, 'hand', ['magazine', 0.12, true]], [0.62, 'push', [103, 300]], [0.65, 'grip', 0.3], [0.66, 'tilt', [-0.14, 0.12, -0.12]], [0.78, 'tilt', [0.03, -0.02, 0.05]],
    [0.84, 'push', [9, 440]], [0.88, 'hand', ['magazine-push', 0.18]], [1.1, 'tilt', LEANS], [1.2, 'push', [0, 1050]]
  ] }
};

// With a round in the chamber the slide is closed and the hand only comes back
const back = [[0.04, 'tilt', [0, 0, 0], 'closed'], [0.04, 'work', false, 'closed'], [0.1, 'hand', ['support', 0.36], 'closed']];
export const CLOSE = {
  // The right hand rolls the weapon over to the left one, which pulls the slide by the thumb and index finger and lets it go
  pull: { name: 'Slide pulled', often: 1, moves: [
    ...back, [0.06, 'hand', ['slide-pinch-around', 0.4], 'open'], [0.19, 'tilt', LEANT, 'open'],
    [0.45, 'grip', 0.25, 'open'], [0.47, 'grab', undefined, 'open'], [0.5, 'tilt', TUGGED, 'open'], [0.51, 'drag', 42, 'open'], [0.64, 'let', undefined, 'open'],
    [0.64, 'hand', ['support', 0.42, true], 'open'], [0.7, 'tilt', [0, 0, 0], 'open'], [0.7, 'work', false, 'open']
  ] },
  // The left hand goes straight back around the grip and its thumb presses the slide stop down, while the weapon is already on its way to the target
  press: { name: 'Slide stop pressed', often: 1, held: true, moves: [
    ...back, [0.05, 'hand', ['support-stop', 0.32], 'open'], [0.1, 'tilt', [0.03, -0.05, -0.1], 'open'],
    [0.26, 'ease', ['drop', 1, 0.1], 'open'], [0.4, 'tilt', [-0.04, 0, 0.03], 'open'], [0.43, 'thumb', -1, 'open'], [0.48, 'thumb', 0, 'open'],
    [0.46, 'work', false, 'open'], [0.5, 'tilt', [0, 0, 0], 'open'], [0.52, 'ease', ['drop', 0, 0.2], 'open'], [0.52, 'hand', ['support-near', 0.24], 'open']
  ] },
  // The magazine is driven in so hard that the slide goes home by itself, the hand only comes back
  slam: { name: 'Slammed shut', often: 0, held: true, moves: [
    ...back, [0.03, 'thumb', -1, 'open'], [0.08, 'thumb', 0, 'open'], [0.05, 'tilt', [0.05, 0, 0.03], 'open'], [0.14, 'hand', ['support', 0.32], 'open'], [0.17, 'tilt', [0, 0, 0], 'open'], [0.15, 'work', false, 'open']
  ] },
  // A heavy slide: the muzzle goes up and the whole arm hauls it back
  haul: { name: 'Slide hauled, muzzle up', often: 0, moves: [
    ...back, [0.05, 'hand', ['slide-pinch-around', 0.42], 'open'], [0.16, 'tilt', RAISED, 'open'],
    [0.47, 'grip', 0.45, 'open'], [0.49, 'grab', undefined, 'open'], [0.53, 'tilt', HAULED, 'open'], [0.54, 'drag', [42, 520], 'open'], [0.71, 'let', undefined, 'open'],
    [0.71, 'hand', ['support', 0.42, true], 'open'], [0.75, 'tilt', [-0.06, 0, 0.1], 'open'], [0.93, 'tilt', [0, 0, 0], 'open'], [0.8, 'work', false, 'open']
  ] }
};

// All moves of one reload in one list, `style` = { out, into, close }
export function compose({ out, into, close }) {
  const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]), from = OUT[out].next, seat = from + INTO[into].seat;
  return [[0, 'work', true], ...OUT[out].moves, ...later(INTO[into].moves, from), ...later(CLOSE[close].moves, seat)];
}

// The same moves when they are needed. now = { had: a magazine is in the weapon, open: the slide is held open or the chamber is empty }. The pauses are never quite the same
export function timed(moves, { had, open }, random = Math.random, tempo = 1) {
  const has = { had, none: !had, open, closed: !open }, list = moves.filter(([, , , needs]) => !needs || has[needs]).sort((a, b) => a[0] - b[0]);
  let t = 0, before = list[0][0];
  return list.map(([at, what, value]) => { t += (at - before) * tempo * (0.92 + 0.16 * random()); before = at; return [t, what, value]; });
}

// The same moves with a pistol of another size: how many rounds, how long its magazine is, how far its slide goes, where the slide stop catches it. A heavy slide goes back with a jerk of the whole hand, so the pulls are a little longer
export function bigger(moves, { rounds, length, travel, open } = {}) {
  if (!rounds) return moves;
  let late = 0;
  return moves.map(([at, what, value, needs]) => {
    const t = at + late;
    if (what === 'insert' && value) value = rounds;
    if (what === 'push' && value[0] === 110) value = [length, value[1]];
    if (what === 'drag') {
      const [to, ...speed] = [value].flat();
      if (to === 42) { late += 0.05; value = speed.length ? [travel, ...speed] : travel; } else if (to === 39.5) value = [open, ...speed];
    }
    return [t, what, value, needs];
  });
}

// By chance, the last one comes again only rarely. often = { id: how often } instead of the numbers of the Glock
export function pick(from, last, random, fits = () => true, often = {}) {
  const of = id => often[id] ?? from[id].often, list = Object.keys(from).filter(id => of(id) && fits(from[id])).map(id => [id, of(id) * (id === last ? 0.25 : 1)]);
  let left = random() * list.reduce((n, [, often]) => n + often, 0);
  return (list.find(([, often]) => (left -= often) < 0) ?? list.at(-1))[0];
}
// now = { had, open, held: the slide is held open by its stop, calm: nobody has been shooting for a while, rounds: left in the magazine }, last = the style before, often = { out, into, close } as for pick()
export function styleOf({ had, open, held = false, calm = false, rounds = 0 }, last = {}, random = Math.random, often = {}) {
  return {
    out: !had ? 'drop' : calm && !open && rounds > 0 && random() < 0.6 ? 'keep' : pick(OUT, last.out, random, undefined, often.out),
    into: pick(INTO, last.into, random, w => calm || !w.calm, often.into),
    close: pick(CLOSE, last.close, random, w => held || !w.held, often.close)
  };
}

// How far a hand may be from its usual place on what it holds: metres along the part, degrees around the palm, degrees of fingers that touch nothing. Other grips stay exact
const LOOSE = {
  pouch: { at: [0.03, 0.03, 0.04], turn: [10, 10, 10], curl: 8 },
  magazine: { at: [0.001, 0.006, 0.001], turn: [2, 3, 2] }, 'magazine-point': { at: [0.001, 0.006, 0.001], turn: [2, 3, 2] },
  'magazine-push': { at: [0.004, 0, 0.004], turn: [0, 9, 0], curl: 6 },
  'slide-under': { at: [0, 0, 0.003], turn: [1, 2, 1] },
  'slide-pinch': { at: [0, 0.001, 0.004], turn: [2, 1, 2] }, 'slide-pinch-around': { at: [0, 0.001, 0.004], turn: [2, 1, 2] }
};
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'], NONE = [0, 0, 0];
// Where the weapon is while hands work on it, around its usual place: right, up, back in metres and up, left, roll in radians
const PLACE = { at: [0.02, 0.032, 0.022], turn: [0.07, 0.09, 0.1] };

// The same moves by a living hand: the weapon is higher or lower every time and drifts meanwhile, the left hand takes things a little elsewhere, comes from another side and pushes harder or softer.
// Moves go in and out as [time, what, value]. strength = how much, 0 = as they are. held = { at, turn } where this weapon is held meanwhile compared to the Glock
export function loosely(moves, random = Math.random, strength = 1, { at: heldAt = NONE, turn: heldTurn = NONE } = {}) {
  const off = k => (random() * 2 - 1) * k * strength, some = list => list.map(off), out = [];
  // Never in the middle: at least a third of the way to one side, so that one time can be told from another
  const aside = k => { const x = off(k); return x + Math.sign(x) * k * strength / 3; };
  const place = { at: PLACE.at.map((k, i) => heldAt[i] + (i === 1 ? aside(k) * 0.75 : off(k))), turn: PLACE.turn.map((k, i) => heldTurn[i] + off(k)) };
  const add = (t, what, value) => out.push([t, what, value]);
  let drifted = false;
  const posed = moves.some(m => m[1] === 'pose');   // these moves say themselves where the weapon goes
  const start = moves[0]?.[0] ?? 0;
  if (!posed) add(start + 0.05, 'shift', { ...place, time: 0.5 });   // a moment later, what the hands did while standing ends first
  for (const [t, what, value] of moves) {
    if (what === 'pose') {
      const [turn, at, time] = value, home = [...turn, ...at].every(x => !x);
      add(t, 'shift', home ? { at, turn, time } : { at: at.map((x, i) => x + place.at[i] + off(0.006)), turn: turn.map((x, i) => x * (1 + off(0.12)) + place.turn[i]), time });
    } else if (what === 'tilt') add(t, what, value.map(x => x && x * (1 + off(0.2)) + off(0.02)));
    else if (what === 'hand') {
      const [grip, time, free, side = 'left'] = value, loose = LOOSE[grip];
      add(t, what, [grip, time * (1 - 0.1 * strength * random()), free, side]);   // never later, the next move counts on it
      if (side === 'left') add(t, 'settle', { side, at: loose ? some(loose.at) : NONE, turn: loose ? some(loose.turn) : NONE, fingers: Object.fromEntries(FINGERS.map(f => [f, loose?.curl ? [off(loose.curl), off(loose.curl), off(loose.curl / 2)] : NONE])), time: time * 0.9 });
    } else if (what === 'carry') {
      add(t, what, [value, [off(0.04), off(0.035), off(0.04)], 1 + off(0.25)]);
      if (!drifted) add(t, 'shift', { at: place.at.map((x, i) => x * 0.7 + off(PLACE.at[i] * 0.4)), turn: place.turn.map((x, i) => x * 0.6 + off(PLACE.turn[i] * 0.5)), time: 0.9 });
      drifted = true;
    } else if (what === 'push' && value[0] === 0) add(t, what, [0, value[1] * (1 + off(0.18))]);
    else if (what === 'fling') add(t, what, value * (1 + off(0.35)));
    else add(t, what, value);
    if (what === 'work' && !value && !posed) add(t, 'shift', null);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

// Reloading in the way of one pistol. often = { out, into, close } how often its ways come, tempo = how long it takes compared to the Glock, held = see loosely(), size = see bigger().
// `style` in now chooses the whole of it or some of its parts instead of chance. `ways` = what may come, for the Objects view
export function reloadingBy({ often = {}, tempo = 1, held, size } = {}) {
  let last = {};
  const some = (from, of = {}) => Object.fromEntries(Object.entries(from).filter(([id, w]) => (of[id] ?? w.often) || id === 'keep'));
  const reload = (now, random = Math.random) => {
    last = { ...styleOf(now, last, random, often), ...now.style };
    return loosely(timed(bigger(compose(last), size), now, random, tempo), random, 1, held);
  };
  return Object.assign(reload, { ways: { out: some(OUT, often.out), into: some(INTO, often.into), close: some(CLOSE, often.close) } });
}
export const reloading = reloadingBy();
