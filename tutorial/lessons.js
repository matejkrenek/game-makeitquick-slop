// What the tutorial teaches, one thing after another, and how it knows that the player did it. No three.js or DOM here, runs in Node too.
//   const course = createCourse({ onDone(lesson, last) {} }); course.tell('slide'); course.tell('walk', 0.04); course.now.id
// A lesson: name and text = what the player reads, keys = what to press, @action is its key by ui/keys.js, by = what counts, need = how much of it,
//   times: true = it is counted one by one and shown as dots, at = [x, z, yaw] where somebody who skipped the last one goes on. The gates that open after them are in plan.js
// What counts: `turn` rad the eyes went, `walk`, `run` and `crouch` m, `hit` a paper, `load`, and moves by their ids in arena/style.js, see view.js
export const LESSONS = [
  { id: 'look', name: 'Look around', text: 'Move the mouse', keys: ['Mouse'], by: ['turn'], need: 2.2, at: [-6.4, 14.6, 0] },
  { id: 'walk', name: 'Walk', text: 'Come closer to the gate', keys: ['@up', '@left', '@down', '@right'], by: ['walk'], need: 3.5, at: [-6.4, 14.6, 0] },
  { id: 'run', name: 'Sprint', text: 'Most of the moves need speed', keys: ['@run', '@up'], by: ['run'], need: 6, at: [-6.4, 7, 0] },
  { id: 'jump', name: 'Jump', text: 'In a run you fly further', keys: ['@jump'], by: ['jump'], need: 2, times: true, at: [-6.4, 3, 0] },
  { id: 'vault', name: 'Vault', text: 'Run at the low wall and jump just before it', keys: ['@run', '@jump'], by: ['vault'], need: 1, at: [-6.4, -2.5, 0] },
  { id: 'climb', name: 'Climb', text: 'Jump at the high block, the hands do the rest', keys: ['@up', '@jump'], by: ['climb'], need: 1, at: [0, -13.6, Math.PI] },
  { id: 'crouch', name: 'Crouch', text: 'Go under the low roof', keys: ['@crouch', '@up'], by: ['crouch'], need: 1.6, at: [0, -3.6, Math.PI] },
  { id: 'slide', name: 'Slide', text: 'Crouch in a sprint and slide under the bar', keys: ['@run', '@crouch'], by: ['slide'], need: 1, at: [0, 3.2, Math.PI] },
  { id: 'dodge', name: 'Dodge', text: 'A quick step the way you go', keys: ['@left', '@dodge'], by: ['dodge'], need: 2, times: true, at: [6.4, 13.6, 0] },
  { id: 'roll', name: 'Roll', text: 'Dodge twice, quickly', keys: ['@dodge', '@dodge'], by: ['roll-forward', 'roll-back'], need: 1, at: [6.4, 13.6, 0] },
  { id: 'flip', name: 'Flip', text: 'Jump twice, quickly. It goes the way you go', keys: ['@jump', '@jump'], by: ['frontflip', 'sideflip', 'backflip'], need: 1, at: [6.4, 13.6, 0] },
  { id: 'wallrun', name: 'Wall run', text: 'Sprint along the yellow wall and jump', keys: ['@run', '@jump'], by: ['wallrun'], need: 1, at: [6.4, 3, 0] },
  { id: 'shoot', name: 'Shoot', text: 'Aim and hit the papers', keys: ['@aim', '@fire'], by: ['hit'], need: 3, times: true, at: [6.4, -7.6, 0] },
  { id: 'load', name: 'Load', text: 'A new magazine, before you need it', keys: ['@load'], by: ['load'], need: 1, at: [6.4, -7.6, 0] }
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
