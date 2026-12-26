// The first page of the menu: words under each other, the chosen one grows. After some games the window with questions is over it (after.js)
import { desktop } from 'engine';
import { collection } from '../collection/own.js';
import { after } from './after.js';
import { t } from './kit.js';

const WORDS = [['Play', 'modes'], ['Loadout', 'loadout'], ['Crates', 'crates'], ['Achievements', 'achievements'], ['Settings', 'settings']];
if (desktop?.quit) WORDS.push(['Quit', 'quit']);   // a page in a browser may not close itself

export const home = {
  title: '', place: 'film', layout: 'l2', back: '',
  watch: ({ shooter }) => `${shooter.crates} ${shooter.prizes} ${collection.brass}`,
  draw(page) {
    const { shooter } = page.data;
    const counts = { crates: shooter.crates, achievements: shooter.prizes };
    page.words(WORDS.map(([name, id]) => [t(name), id, { count: counts[id] }]));
    after.open(page);
  },
  does: { ...after.does, quit(button) { button.classList.add('go'); desktop.quit(); } },
  key: after.key,
  leave: after.leave
};
