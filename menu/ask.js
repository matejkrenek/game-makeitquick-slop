// What is asked before the first page: whether the game may tell how far one got (game/telemetry.js), and the tutorial for who is here for the first time (tutorial/first.js)
import { LANGUAGES, language } from '../lang/index.js';
import { settings } from '../ui/settings.js';
import { esc, t } from './kit.js';

const SAYS = [
  'When the game tells me how far you got, I see where players get stuck.',
  'It sends what you play (mode, map, difficulty, players, weapon), how it ends, achievements, time played, language, version and the website you play on.',
  'A random number tells players apart, no name and no e-mail. The data is kept by PostHog in the EU.'
];
const push = (id, text, more = '') => `<button class="push ${more}" data-f="${id}" data-do="${id}">${esc(text)}</button>`;
export const consent = {
  title: '', place: 'film', layout: 'modes ask', back: 'refuse',
  draw({ box }) {
    box.innerHTML = `<h2>${esc(t('Help make the game better?'))}</h2>${SAYS.map(s => `<p>${esc(t(s))}</p>`).join('')}<footer>${push('refuse', t("Don't allow"))}${push('allow', t('Allow'))}</footer><small>${esc(t('You can change it at any time in Settings'))}</small>`;
  }
};
export const welcome = {
  title: '', place: 'film', layout: 'modes ask', back: 'untaught',
  watch: data => `${data.tutorial_loading}`,
  draw({ box, data }) {
    const other = Object.keys(LANGUAGES).map(id => `<button role="radio" data-f="to-${id}" data-do="speak" data-id="${id}" aria-checked="${language.id === id}">${esc(LANGUAGES[id].name)}</button>`).join('');
    box.innerHTML = `<h2>${esc(t('First time here?'))}</h2><p>${esc(t('Learn the moves in about five minutes'))}</p><footer>${push('tutorial', t(data.tutorial_loading ? 'Loading…' : 'Start the tutorial'), 'main')}${push('untaught', t('Skip it'), 'faint')}</footer>
      <small>${esc(t('You find it later under Play'))}</small><div class="tongues" role="radiogroup" aria-label="${esc(t('Language'))}">${other}</div>`;
  },
  does: { speak({ dataset: { id } }) { settings.set('language', id); } }
};
