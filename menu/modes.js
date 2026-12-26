// The page of modes: two cards over the others, the chosen one grows and pushes them away. Names and lengths are in MODES of ui/modes.js, a new mode needs a line in CARDS and its cut out picture pictures/m-<id>.webp too
import { bestScore } from '../arena/best.js';
import { bestTime } from '../assembly/best.js';
import { language } from '../lang/index.js';
import { MODES } from '../ui/modes.js';
import { esc, number, picture, t, word } from './kit.js';
import { ask } from './quick.js';

// note = what one does there. man = its picture: how high by the card, how far from the right, width by height, most of the width of the card. record() = the best the player has done there
const CARDS = {
  arena: { note: 'A bare Glock against waves without end.', man: [1.75, '9%', 0.562, 0.42], record: () => { const best = bestScore(); return best && [t('Top score'), number(best)]; } },
  free: { note: '2 to 5 players. A round ends when one is left.', man: [1.5, '5%', 0.761, 0.46] },
  teams: { note: 'Two against two.', man: [1.65, '4%', 0.69, 0.42] },
  range: { note: 'Paper that does not shoot back.', man: [1.12, '3%', 0.876, 0.44] },
  assembly: { note: 'Take a pistol apart, put it together.', man: [0.62, '5%', 1.398, 0.48], record: () => { const best = bestTime(); return best && [t('Best time'), `${best.toLocaleString(language.id, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`]; } },
  tutorial: { note: 'Every move on its own.', man: [1.12, '3%', 0.75, 0.42] }
};
const ROWS = [2, 4], GAP = 0.7, WIDE = 70, HIGH = 27;   // cards in a row, cqw
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.500"/><path class="hand" d="M12 5V12"/><path class="hour" d="M12 12 16.200 14.600"/></svg>';
const CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M6 2H18V4H23Q23 11 17 12 16 15 13.500 15.500V19H18V22H6V19H10.500V15.500Q8 15 7 12 1 11 1 4H6ZM3.500 6.500Q4 9 6.200 9.600V6.500ZM20.500 6.500H17.800V9.600Q20 9 20.500 6.500Z"/></svg>';

function card({ id, name, length, loads }, data) {
  const { note, man, record } = CARDS[id], best = record?.();
  return `<button class="item card" data-f="${id}" data-do="${id}" ${data[loads] ? 'aria-busy="true"' : ''} style="--mr:${man[1]}"><b class="badge time">${CLOCK}${esc(t(data[loads] ? 'Loading…' : length))}</b>${best ? `<b class="badge record">${CUP}<small>${esc(best[0])}</small>${esc(best[1])}</b>` : ''}
    ${word(t(name))}<small>${esc(t(note))}</small><div class="man"><img src="${picture('m-' + id)}" alt="" draggable="false"></div></button>`;
}
// Both rows are over the whole area, the row and the card that is chosen take more of it
function lay(cards, on) {
  let from = 0, y = 0;
  const rows = ROWS.map(n => { const row = Array.from({ length: n }, (_, i) => from + i); from += n; return row; }), chosen = rows.findIndex(row => row.includes(on));
  const high = rows.map((_, r) => chosen < 0 ? [1.05, 0.95][r] : r === chosen ? 1.15 : 0.95), sum = high.reduce((a, b) => a + b);
  rows.forEach((row, r) => {
    const h = (HIGH - GAP) * high[r] / sum, wide = row.map(i => i === on ? 1.3 : 1), all = wide.reduce((a, b) => a + b);
    let x = 0;
    row.forEach((i, n) => {
      const [tall, , shape, most] = CARDS[MODES[i].id].man, w = (WIDE - GAP * (row.length - 1)) * wide[n] / all, man = Math.min(h * tall, w * most / shape), letters = cards[i].querySelector('span').ariaLabel.length;
      const put = { mh: man, mt: tall < 1 ? h * 0.09 : Math.max(h * 0.07, h + 0.2 - man), l: x, t: y, w, h, word: Math.min(i === on ? 3.4 : 2.1, w * (i === on ? 0.8 : w < 20 ? 0.52 : 0.62) / letters / 0.56) };
      for (const key in put) cards[i].style.setProperty('--' + key, put[key] + 'cqw');
      x += w + GAP;
    });
    y += h + GAP;
  });
}

export const modes = {
  title: 'Play', place: 'film', layout: 'modes', back: 'back',
  watch: data => `${MODES.map(m => +!!data[m.loads]).join('')} ${ask.state(data)}`,
  draw({ menu, quick, data }) {
    menu.innerHTML = MODES.map(mode => card(mode, data)).join('');
    ask.draw(quick, data);
  },
  pick(cards, on) { lay(cards.filter(c => c.classList.contains('card')), on); },
  does: ask.does,
  key: ask.key,
  leave: ask.leave
};
