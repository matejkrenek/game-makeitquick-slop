// The window over the first page after some games: three quick questions and a line of text, game/asking.js says when. Not now, the cross and Esc close it, nothing is sent then
import { LONGEST, QUESTIONS } from '../data/feedback.js';
import { asking, telemetry } from '../game/telemetry.js';
import { esc, t } from './kit.js';

const THANKS = 2200;   // ms the thanks stay
let mode = '', given = {}, busy = false, done = false, timer = 0;   // the mode that was played, '' = closed

const picks = ([id, question, answers]) => `<h3>${esc(t(question))}</h3><div class="picks" role="group" aria-label="${esc(t(question))}">${Object.entries(answers).map(([value, name]) => `<button class="reply" data-f="${id}-${value}" data-do="reply" data-of="${id}" data-id="${value}" aria-pressed="false">${esc(t(name))}</button>`).join('')}</div>`;
function draw({ over }) {
  over.innerHTML = `<div class="wants after" role="dialog" aria-modal="true" aria-labelledby="how"><section class="slab"><header><h2 id="how">${esc(t('How was that game?'))}</h2><button class="shut" data-press="close" data-f="shut" data-do="shut" aria-label="${esc(t('Close'))}">×</button></header>
    ${QUESTIONS.map(picks).join('')}
    <h3>${esc(t('What should be different?'))}</h3><textarea class="writes" data-f="short" maxlength="${LONGEST.short}" aria-label="${esc(t('What should be different?'))}" placeholder="${esc(t('You do not have to write anything'))}"></textarea>
    <footer><p role="status"></p><button class="push faint" data-press="close" data-f="later" data-do="shut">${esc(t('Not now'))}</button><button class="push main" data-f="send" data-do="send" disabled>${esc(t('Send'))}</button></footer></section></div>`;
  over.querySelector('textarea').oninput = () => ready(over);
}
const written = over => over.querySelector('textarea').value.trim();
function ready(over) { over.querySelector('[data-do=send]').disabled = busy || !Object.keys(given).length && !written(over); }
const say = (over, text) => { over.querySelector('[role=status]').textContent = text; };
function close(page) { mode = ''; clearTimeout(timer); page.over.innerHTML = ''; page.focus('modes'); }

export const after = {
  // With every writing of the first page, it opens only when it is time for it
  open(page) {
    if (mode || !asking.due) return;
    mode = asking.due; given = {}; busy = done = false;
    draw(page);
    page.focus('fun-5');
  },
  does: {
    reply({ dataset: { of, id } }, { over }) {
      if (busy) return;
      if (given[of] === id) delete given[of]; else given[of] = id;
      for (const b of over.querySelectorAll(`[data-of="${of}"]`)) b.setAttribute('aria-pressed', given[of] === b.dataset.id);
      ready(over);
    },
    shut(button, page) { if (!done) asking.ends(false); close(page); },
    async send(button, page) {
      const { over } = page, text = written(over), { fun, ...rest } = given, window = over.firstElementChild;
      if (busy) return;
      busy = true; ready(over);
      say(over, t('Sending…'));
      const how = await telemetry.answers('game_rated', { mode, ...rest, ...fun && { fun: +fun }, ...text && { text } });
      busy = false;
      if (how !== 'lost') { done = true; asking.ends(true); }
      if (!window.isConnected) return;   // the player has gone on meanwhile
      if (!done) { say(over, t('It was not sent. Try again, or turn off what blocks ads.')); ready(over); return; }
      over.querySelector('section').innerHTML = `<div class="thanks" role="status"><h2>${esc(t('Thank you!'))}</h2><p>${esc(how === 'off' ? t('The developer mode sends nothing') : t('You can write more under Feedback in the menu'))}</p></div>`;
      timer = setTimeout(close, THANKS, page);
    }
  },
  key(e, page) {
    if (!mode || !/^Escape$/.test(e.key) || e.target.matches?.('textarea')) return false;
    page.sound('close');
    after.does.shut(null, page);
    return true;
  },
  // Something else opened over it, it comes back with the first page
  leave() { mode = ''; clearTimeout(timer); }
};
