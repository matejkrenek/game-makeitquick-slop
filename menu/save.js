// Saved game, a part of the page Settings: the progress as a file to download and to upload, see game/carry.js. Only in a browser and from the main menu, because an upload loads the game anew
import { desktop, saveFile } from 'engine';
import { createCarry } from '../game/carry.js';
import { language } from '../lang/index.js';
import { VERSION } from '../ui/changes.js';
import { esc, number, t } from './kit.js';

const LARGEST = 5e6;   // bytes of a file, a browser keeps no more than that
const carry = createCarry({ version: VERSION });
let said = '', got = null, field = null, turn = 0;   // got = the file that waits for an answer, turn = which visit of the page it is
const button = (id, text, more = '') => `<button class="push ${more}" data-f="${id}" data-do="${id}">${esc(text)}</button>`;

function question() {
  const here = carry.sum(), there = carry.sum(got.data), row = (name, a, b) => `<tr><th scope="row">${esc(name)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`;
  return `<h3>${esc(t('Replace your progress?'))}</h3><table><thead><tr><td></td><th scope="col">${esc(t('Here now'))}</th><th scope="col">${esc(t('In the file'))}</th></tr></thead><tbody>
    ${[['brass', t('Brass')], ['things', t('Things from crates')], ['achievements', t('Achievements')]].map(([id, name]) => row(name, number(here[id]), number(there[id]))).join('')}
    ${got.saved ? row(t('Saved on'), '', got.saved.toLocaleString(language.id, { dateStyle: 'medium', timeStyle: 'short' })) : ''}</tbody></table>
    <p>${esc(t('What you have here now will be lost for good. The game then loads again.'))}</p><footer>${button('save-replace', t('Replace'), 'main')}${button('save-not', t('Not now'))}</footer>`;
}
async function read(file, page, mine) {
  let text = '';
  try { if (file.size <= LARGEST) text = await file.text(); } catch (e) { console.error(e); }
  if (mine !== turn) return;   // the player has left meanwhile
  got = carry.open(text);
  said = got ? '' : 'wrong';
  page.redraw(true);
  if (got) page.focus('save-not');
}
const day = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const says = () => ({ '': '', done: t('The save is downloaded'), failed: t('It was not downloaded'), wrong: t('This is not a saved game of Deadstunt, or the file is damaged'), full: t('The save did not fit in this browser, nothing has changed') })[said];

export const save = {
  offered: page => !desktop && page.id.startsWith('menu-'),
  watch: () => `${said} ${!!got}`,
  draw({ box }) {
    box.innerHTML = `<div class="slab p-save">${got ? question() : `<h3>${esc(t('Take your progress with you'))}</h3><p>${esc(t('Your progress is saved only in this browser. Download it as a file and upload it in another browser or on another address of the game.'))}</p>
      <p>${esc(t('Your own songs and the settings of graphics are not in the file.'))}</p><footer>${button('save-download', t('Download the save'), 'main')}${button('save-upload', t('Upload a save'))}</footer><p role="status">${esc(says())}</p>`}</div>`;
  },
  does: {
    async 'save-download'() {
      const mine = turn;
      let how = 'failed';
      try { how = { saved: 'done', declined: '' }[await saveFile(`deadstunt-save-${day()}.json`, new Blob([carry.text()], { type: 'application/json' }))]; } catch (e) { console.error(e); }
      if (mine === turn) said = how;
    },
    'save-upload'(from, page) {
      if (!field) { field = document.body.appendChild(document.createElement('input')); field.type = 'file'; field.accept = '.json,application/json'; field.hidden = true; }
      const mine = turn;
      field.onchange = () => { const [file] = field.files; if (file) read(file, page, mine); field.value = ''; };
      field.click();
    },
    'save-replace'(from, page) {
      if (carry.put(got)) { location.reload(); return; }
      got = null; said = 'full'; page.redraw(true);
    },
    'save-not'(from, page) { got = null; said = ''; page.redraw(true); page.focus('save-upload'); }
  },
  leave() { said = ''; got = null; turn++; }
};
