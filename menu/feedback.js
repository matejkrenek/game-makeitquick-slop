// The page Feedback of the menu: ratings, a few questions, a message and an e-mail, sent only by its button. Everybody can send it, also those who do not share their progress, because here they do it themselves. What is written stays until it is sent or the game is closed
import { BEST, FRIEND, LONGEST, RATED, TOPICS } from '../data/feedback.js';
import { telemetry } from '../game/telemetry.js';
import { MODES } from '../ui/modes.js';
import { esc, t } from './kit.js';

const MAIL = /^\S+@\S+\.\S+$/;
const fresh = () => ({ rates: {}, mode: '', friend: '', topic: 'opinion', text: '', mail: '', note: '', busy: false, sent: '' });   // sent = how it went, see answers() of game/reports.js
let form = fresh();

const rate = ([id, name]) => `<div class="rate" role="group" aria-label="${esc(t(name))}"><span>${esc(t(name))}</span>${Array.from({ length: BEST }, (_, i) => `<button data-f="${id}-${i + 1}" data-do="rate" data-of="${id}" data-id="${i + 1}" aria-label="${i + 1}" aria-pressed="${form.rates[id] === i + 1}">${i + 1}</button>`).join('')}</div>`;
const chips = (of, list) => `<div class="marks" role="group">${list.map(([id, name]) => `<button data-f="${of}-${id}" data-do="mark" data-of="${of}" data-id="${id}" aria-pressed="${form[of] === id}">${esc(t(name))}</button>`).join('')}</div>`;

export const feedback = {
  title: 'Feedback', place: 'film',
  watch: () => `${form.note} ${form.busy} ${form.sent}`,
  draw({ box }) {
    if (form.sent) {
      box.innerHTML = `<div class="slab"><div class="thanks" role="status"><h2>${esc(t('Thank you!'))}</h2><p>${esc(form.sent === 'off' ? t('The developer mode sends nothing') : t('I read every message.'))}</p><button class="push main" data-f="more" data-do="more">${esc(t('Write another one'))}</button></div></div>`;
      return;
    }
    const field = (tag, of, label, more = '') => `<${tag} class="writes" data-f="${of}" data-of="${of}" maxlength="${LONGEST[of]}" aria-label="${esc(label)}" spellcheck="false" ${more} ${form.busy ? 'readonly' : ''}>${tag === 'textarea' ? `${esc(form.text)}</textarea>` : ''}`;
    const asks = t(TOPICS[form.topic][1]), mail = t('E-mail, only if you want a reply');
    box.innerHTML = `<div class="slab form"><section><h3>${esc(t('Rate what you like, 5 is the best'))}</h3>${Object.entries(RATED).map(rate).join('')}</section>
      <section><h3>${esc(t('Your favourite mode'))}</h3>${chips('mode', MODES.map(m => [m.id, m.name]))}
      <div class="asked"><h3>${esc(t('Would you tell a friend about it?'))}</h3>${chips('friend', Object.entries(FRIEND))}</div>
      <div class="asked"><h3>${esc(t('Message'))}</h3>${chips('topic', Object.entries(TOPICS).map(([id, [name]]) => [id, name]))}</div>
      ${field('textarea', 'text', asks, `placeholder="${esc(asks)}"`)}${field('input', 'mail', mail, `type="email" autocomplete="email" value="${esc(form.mail)}" placeholder="${esc(mail)}"`)}
      <footer><p role="status">${esc(form.note ? t(form.note) : t('The version, your browser and the size of its window are sent with it.'))}</p><button class="push main" data-f="send" data-do="send" ${form.busy ? 'disabled' : ''}>${esc(t('Send'))}</button></footer></section></div>`;
    for (const el of box.querySelectorAll('.writes')) el.oninput = () => { form[el.dataset.of] = el.value; };
  },
  does: {
    // The same number once more takes the rating back
    rate({ dataset: { of, id } }, page) { if (form.busy) return; if (form.rates[of] === +id) delete form.rates[of]; else form.rates[of] = +id; form.note = ''; page.redraw(); },
    mark({ dataset: { of, id } }, page) { if (form.busy) return; form[of] = form[of] === id && of !== 'topic' ? '' : id; form.note = ''; page.redraw(); },
    more(button, page) { form = fresh(); page.redraw(); },
    async send(button, page) {
      const { rates, mode, friend, topic } = form, text = form.text.trim(), mail = form.mail.trim(), say = note => { form.note = note; page.redraw(); };
      if (form.busy) return;
      if (!text && !mode && !friend && !Object.keys(rates).length) return say('Rate at least one thing or write something.');
      if (mail && !MAIL.test(mail)) return say('The e-mail is not complete.');
      form.busy = true;
      say('Sending…');
      const how = await telemetry.answers('feedback_given', { ...rates, ...mode && { favourite: mode }, ...friend && { friend }, ...text && { topic, text }, ...mail && { mail } });
      // The page may be closed by now, the next writing of it shows how it went
      if (how === 'lost') Object.assign(form, { busy: false, note: 'It was not sent. Try again, or turn off what blocks ads.' });
      else form = { ...fresh(), sent: how };
    }
  },
  leave() { if (form.sent) form = fresh(); else if (!form.busy) form.note = ''; }
};
