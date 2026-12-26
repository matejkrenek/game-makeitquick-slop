// Instead of testing.js on the page for players: nothing can be called or given away there (Developer mode in engine/README.md)
const nothing = () => {};
export const tests = {};
export const createTesting = () => ({ actions: {}, on: false, holds: false, peace: false, stands: false, immortal: false, counts: true, join: nothing, reset: nothing, screen: nothing, frame: nothing, lost: nothing, helped: nothing, paint: nothing });
