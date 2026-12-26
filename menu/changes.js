// The page Changes of the menu: every version of data/changelog.js, the newest first
import CHANGES from '../data/changelog.js';
import { language } from '../lang/index.js';
import { esc, t } from './kit.js';

export const changes = {
  title: 'Changes', place: 'film',
  draw({ box }) {
    const fresh = t('New');
    const day = new Intl.DateTimeFormat(language.id === 'en' ? 'en-GB' : language.id, { dateStyle: 'long' }), said = ([english, czech]) => language.id === 'cs' ? czech : english;
    box.innerHTML = `<div class="slab"><div class="log roll" data-roll tabindex="0" data-f="log">${CHANGES.map(({ version, date, changes: lines }, i) => `<section><div><h3>${version}${i ? '' : `<em>${fresh}</em>`}</h3><time datetime="${date}">${day.format(new Date(date + 'T12:00'))}</time></div><ul>${lines.map(c => `<li>${esc(said(c))}</li>`).join('')}</ul></section>`).join('')}</div></div>`;
  },
  // Arrows roll it as far as it goes, then they go on to Back
  key(e, { box }) {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key], log = box.querySelector('.log');
    if (!by || (by < 0 ? log.scrollTop < 1 : log.scrollTop > log.scrollHeight - log.clientHeight - 2)) return false;
    log.scrollBy({ top: by * log.clientHeight * 0.4, behavior: 'smooth' });
    return true;
  }
};
