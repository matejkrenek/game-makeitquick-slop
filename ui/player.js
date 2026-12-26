// What the buttons of the player of music do (menu/song.js draws it), and own songs from the disk. The music itself is game/music.js
import { music } from '../game/music.js';

// One field for good, a new one could be thrown away while its window is open
let field = null;
function pick() {
  if (!field) {
    field = document.body.appendChild(document.createElement('input'));
    field.type = 'file'; field.multiple = true; field.accept = 'audio/*,.mp3,.m4a,.ogg,.wav,.flac'; field.hidden = true;
    field.onchange = () => { if (field.files.length) music.add([...field.files]); field.value = ''; };
  }
  field.click();
}
export const DOES = { page: () => { const { song } = music; if (song.own) music.remove(); else if (song.page) open(song.page, '_blank', 'noopener'); }, back: () => music.back(), play: () => music.toggle(), next: () => music.next(), shuffle: () => { music.shuffle = !music.shuffle; }, add: pick };
// Files dropped anywhere on the page
const files = e => [...e.dataTransfer?.types ?? []].includes('Files');
globalThis.document?.addEventListener('dragover', e => { if (files(e)) e.preventDefault(); });
globalThis.document?.addEventListener('drop', e => { if (files(e)) { e.preventDefault(); music.add(e.dataTransfer.files); } });
