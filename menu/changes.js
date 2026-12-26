// The page Changes of the menu: every version of data/changelog.js, the newest first
import CHANGES from '../data/changelog.js';
import { language } from '../lang/index.js';
import { esc, t } from './kit.js';

export const page = {
  title: 'Changes', place: 'film',
  draw({ box }) {
    const fresh = t('New');
    const day = new Intl.DateTimeFormat(language.id === 'en' ? 'en-GB' : language.id, { dateStyle: 'long' }), said = ([english, czech]) => language.id === 'cs' ? czech : english;
    box.innerHTML = `<div class="slab"><div class="log roll" data-roll tabindex="0" data-f="log">${CHANGES.map(({ version, date, changes }, i) => `<section><div><h3>${version}${i ? '' : `<em>${fresh}</em>`}</h3><time datetime="${date}">${day.format(new Date(date + 'T12:00'))}</time></div><ul>${changes.map(c => `<li>${esc(said(c))}</li>`).join('')}</ul></section>`).join('')}</div></div>`;
  }
};
