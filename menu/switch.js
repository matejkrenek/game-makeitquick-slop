// The new menu (Deadstunt) is written in parts, so until all of it is here only ?menu=new in the address shows it
export const NEW_MENU = new URLSearchParams(globalThis.location?.search ?? '').get('menu') === 'new';
// The HUD in the same look (ui/play.js) was not liked, so the old one stays also with the new menu. It is put aside until another one is wanted
export const NEW_HUD = false;
