// The page where the weapon to take apart is chosen, data.picks = ids of those there are. A click starts at once: only the click itself can take the mouse, so the cards are no `.item`
import { carried } from '../range/weapons.js';
import { esc, pic, t } from './kit.js';

export const pick = {
  title: 'Choose a weapon', place: 'game',
  watch: d => d.picks.join(),
  draw({ box, data }) {
    box.innerHTML = data.picks.map((id, i) => `<button class="slab arm" data-f="arm-${i}" data-do="take-${i}">${pic(id, 15, 7)}<b>${esc(t(carried.find(one => one.id === id).name))}</b></button>`).join('');
  },
  does: { back: (_, page) => page.act('modes') }
};
