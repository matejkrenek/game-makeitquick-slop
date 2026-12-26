// The new menu (Deadstunt) is written in parts, so until all of it is here only ?menu=new in the address shows it
export const NEW_MENU = new URLSearchParams(globalThis.location?.search ?? '').get('menu') === 'new';
