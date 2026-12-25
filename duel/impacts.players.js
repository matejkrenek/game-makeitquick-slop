// Instead of impacts.js on the page for players: nobody sees shapes for bullets (Developer mode in engine/README.md)
const nothing = () => {};
export const showing = { on: false };
export const createShowing = () => ({ actions: {}, join: nothing, follow: nothing, moved: nothing, clear: nothing, frame: nothing, paint: nothing });
