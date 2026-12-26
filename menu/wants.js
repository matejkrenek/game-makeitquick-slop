// The window Edit over the modes: which modes and how many players the search looks for, see game/find.js. A search that goes on takes the choice over when the window closes
import { MEN, MODES, fits, gamesOf } from '../game/find.js';
import { find } from '../game/finding.js';
import { MODES as CARDS } from '../ui/modes.js';
import { esc, picture, t } from './kit.js';

const nameOf = id => t(CARDS.find(m => m.id === id).name);
const many = ([from, to]) => from === to ? t('Always {0} players', from) : t('{0} to {1} players', from, to);
let shown = false;

function draw(page) {
  const { over } = page, had = document.activeElement, name = over.contains(had) ? had.dataset.f : 'mode-arena', keys = over.contains(had) && had.matches(':focus-visible');
  if (!over.firstElementChild) {
    over.innerHTML = `<div class="wants" role="dialog" aria-modal="true" aria-labelledby="what"><section class="slab"></section></div>`;
    over.firstElementChild.onclick = e => { if (e.target === e.currentTarget) wants.close(page); };
  }
  const { modes, men } = find.wants, some = modes.filter(id => fits(id, men));
  over.querySelector('section').innerHTML = `<header><h2 id="what">${esc(t('What to find'))}</h2><button class="shut" data-press="close" data-f="shut" data-do="done" aria-label="${esc(t('Close'))}">×</button></header>
    <h3>${esc(t('Modes'))}</h3><div class="picks">${Object.entries(MODES).map(([id, range]) => `<button class="kind ${fits(id, men) ? '' : 'unfit'}" data-f="mode-${id}" data-do="wants" data-kind="modes" data-id="${id}" aria-pressed="${modes.includes(id)}"><img src="${picture('m-' + id)}" alt="" draggable="false"><b>${esc(nameOf(id))}</b><small>${esc(many(range))}</small></button>`).join('')}</div>
    <h3>${esc(t('How many players'))}</h3><div class="picks">${MEN.map(n => `<button class="many" data-f="men-${n}" data-do="wants" data-kind="men" data-id="${n}" aria-pressed="${men.includes(n)}">${n}</button>`).join('')}</div>
    <footer><p role="status">${esc(some.length ? some.map(nameOf).join(', ') : t('No chosen mode works with that many players.'))}</p>${find.on ? '' : `<button class="push faint" data-f="done" data-do="done">${esc(t('Done'))}</button>`}<button class="push main" data-f="seek" data-do="seek" ${some.length ? '' : 'disabled'}>${esc(t(find.on ? 'Done' : 'Find a game'))}</button></footer>`;
  over.querySelector(`[data-f="${name}"]`)?.focus({ preventScroll: true, focusVisible: keys });
}
export const wants = {
  open(page) { shown = true; draw(page); },
  // look = the search goes on with what was chosen
  close(page, look = true) {
    if (!shown) return;
    shown = false; page.over.innerHTML = '';
    if (!look) return;
    if (gamesOf(find.wants).length) find.follow(); else find.stop();
    page.focus('edit');
  },
  does: {
    wants(button, page) {
      const { kind, id } = button.dataset;
      // The last one stays, a search for nothing makes no sense
      if (!find.turn(kind, kind === 'men' ? +id : id)) { button.classList.remove('no'); void button.offsetWidth; button.classList.add('no'); return; }
      draw(page);
    },
    done(button, page) { wants.close(page); },
    seek(button, page) { const on = find.on; wants.close(page); if (!on) find.start(); }
  },
  key(e, page) {
    const ends = shown && e.key === 'Escape';
    if (ends) { page.sound('close'); wants.close(page); }
    return ends;
  }
};