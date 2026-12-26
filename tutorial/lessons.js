// What the tutorial teaches, one thing after another, and how it knows that the player did it. No three.js or DOM here, runs in Node too.
//   const course = createCourse({ onDone(lesson, last) {} }); course.tell('slide'); course.tell('walk', 0.04); course.now.id
// A lesson: name and text = what the player reads, keys = what to press, @action is its key by ui/keys.js, by = what counts, need = how much of it,
//   tip = what it is good for, in the second line, times: true = it is counted one by one and shown as dots, at = [x, z, yaw] where somebody who skipped the last one goes on. The gates that open after them are in plan.js
// What counts: `turn` rad the eyes went, `walk`, `run`, `crouch` and `crawl` m, `hit` a paper, `load`, `wall-vault` = up over an edge straight from a run along a wall, `fly-kick` = a kick in the air that hits, and moves by their ids in arena/style.js, see view.js
export const LESSONS = [
  { id: 'look', name: 'Look around', text: 'Move the mouse', tip: 'Every move goes the way you look', keys: ['Mouse'], by: ['turn'], need: 2.2, at: [-12.8, 18.4, 0] },
  { id: 'walk', name: 'Walk', text: 'Come closer to the gate', tip: 'A gate opens when you know its move', keys: ['@up', '@left', '@down', '@right'], by: ['walk'], need: 3.5, at: [-12.8, 18.4, 0] },
  { id: 'run', name: 'Sprint', text: 'Hold it and run ahead', tip: 'Most of the moves need speed', keys: ['@run', '@up'], by: ['run'], need: 5, at: [-12.8, 10.6, 0] },
  { id: 'jump', name: 'Jump', text: 'Try two jumps', tip: 'In a run you fly further', keys: ['@jump'], by: ['jump'], need: 2, times: true, at: [-12.8, 2.8, 0] },
  { id: 'vault', name: 'Vault', text: 'Run at the low wall and jump just before it', tip: 'You go over without losing speed', keys: ['@run', '@jump'], by: ['vault'], need: 1, at: [-12.8, -3.4, 0] },
  { id: 'climb', name: 'Climb', text: 'Jump at the high block, the hands do the rest', tip: 'Whatever your hands reach', keys: ['@up', '@jump'], by: ['climb'], need: 1, at: [-6.4, -17.6, Math.PI] },
  { id: 'crouch', name: 'Crouch', text: 'Go under the low roof', tip: 'Smaller target, quieter steps', keys: ['@crouch', '@up'], by: ['crouch'], need: 1.6, at: [-6.4, -5.4, Math.PI] },
  { id: 'lie', name: 'Lie down', text: 'Crawl under the lowest roof, the same key gets you up', tip: 'In a run it is a dive', keys: ['@lie', '@up'], by: ['crawl'], need: 1.6, at: [-6.4, 1.4, Math.PI] },
  { id: 'slide', name: 'Slide', text: 'Crouch in a sprint and slide under the bar', tip: 'You can shoot all the way', keys: ['@run', '@crouch'], by: ['slide'], need: 1, at: [-6.4, 8, Math.PI] },
  { id: 'dodge', name: 'Dodge', text: 'A quick step to any side, try two', tip: 'It gets you out of a line of fire', keys: ['@left', '@dodge'], by: ['dodge'], need: 2, times: true, at: [0, 18, 0] },
  { id: 'roll', name: 'Roll', text: 'Dodge twice, quickly', tip: 'It goes the way you go', keys: ['@dodge', '@dodge'], by: ['roll-forward', 'roll-back'], need: 1, at: [0, 9.8, 0] },
  { id: 'flip', name: 'Flip', text: 'Jump twice, quickly', tip: 'Ahead, aside or back, the way you go', keys: ['@jump', '@jump'], by: ['frontflip', 'sideflip', 'backflip'], need: 1, at: [0, 2.8, 0] },
  { id: 'walljump', name: 'Wall jump', text: 'Run at the yellow wall, jump, and jump again at it', tip: 'The second jump pushes you off the wall', keys: ['@jump', '@jump'], by: ['wall-jump', 'wall-flip'], need: 1, at: [0, -4.2, 0] },
  { id: 'wallrun', name: 'Wall run', text: 'Sprint along the yellow wall and jump', tip: 'Keep going along it, you run by yourself', keys: ['@run', '@jump'], by: ['wallrun'], need: 1, at: [6.4, -17.4, Math.PI] },
  { id: 'wallvault', name: 'Wall run into a vault', text: 'Run along the wall, at the block jump again', tip: 'From the wall you get straight over the edge', keys: ['@run', '@jump', '@jump'], by: ['wall-vault'], need: 1, at: [6.4, -3, Math.PI] },
  { id: 'kick', name: 'Kick', text: 'Hit the bag', tip: 'Look up or down for another kick', keys: ['@kick'], by: ['kick'], need: 3, times: true, at: [12.8, 14, 0] },
  { id: 'flykick', name: 'Flying kick', text: 'Sprint at the bag, jump and kick', tip: 'At full speed maybe with both feet', keys: ['@run', '@jump', '@kick'], by: ['fly-kick'], need: 1, at: [12.8, 14, 0] },
  { id: 'push', name: 'Push and strike', text: 'Hit the bag from near', tip: 'Palm, elbow or the pistol, each time another one', keys: ['@shove'], by: ['push'], need: 3, times: true, at: [12.8, 3.8, 0] },
  { id: 'shoot', name: 'Shoot', text: 'Aim and hit the papers', tip: 'Aimed shots are more accurate', keys: ['@aim', '@fire'], by: ['hit'], need: 3, times: true, at: [12.8, -8, 0] },
  { id: 'load', name: 'Load', text: 'Put in a new magazine', tip: 'Load before you need it', keys: ['@load'], by: ['load'], need: 1, at: [12.8, -8, 0] }
];

export function createCourse({ lessons = LESSONS, onDone = () => {} } = {}) {
  let i = 0, got = 0;
  const next = () => { const done = lessons[i++]; got = 0; onDone(done, i === lessons.length); };
  return {
    get now() { return lessons[i] ?? null; },
    get at() { return i; }, get count() { return lessons.length; },
    get got() { return got; },
    get share() { return lessons[i] ? Math.min(1, got / lessons[i].need) : 1; },   // of the lesson that goes on
    // Something happened, `much` of it. Only what this lesson is about counts, so nothing is done ahead
    tell(what, much = 1) {
      const lesson = lessons[i];
      if (!lesson?.by.includes(what)) return;
      got += much;
      if (got >= lesson.need) next();
    },
    skip() { if (lessons[i]) next(); },
    again() { i = got = 0; }
  };
}
