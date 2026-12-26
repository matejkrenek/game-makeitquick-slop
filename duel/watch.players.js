// Instead of watch.js on the page for players: nobody sees themselves from the outside and there is no dummy (Developer mode in engine/README.md)
const nothing = () => {};
export const training = { dummy: false, view: 'own', chain: false, combos: false };
export const VIEWS = {};
export const createWatch = () => ({ actions: {}, training: false, combos: false, paid: nothing, on: false, tunes: false, join: nothing, move: nothing, dummy: nothing, did: nothing, hit: nothing, felt: nothing, before: nothing, frame: nothing, rest: nothing, paint: () => false });
