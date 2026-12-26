// Whether the new look is on. Players see the old one until all of its parts are here, ?menu=new in the address shows it. Runs in Node too
export const NEW_MENU = /[?&]menu=new\b/.test(globalThis.location?.search ?? '');
