// Upgrades the player has in this run, for any page of the menu (a pause, the end of a game): icons in the colour of how rare they are, and what each one does under the mouse or a focus.
//   box.innerHTML = taken(data.levels)   // '' = none yet
import { TIERS } from '../collection/tiers.js';
import { CELLS, SIZE } from '../ui/pictures/upgrades.js';
import { esc, t } from './kit.js';

const most = i => Math.max(...Object.values(CELLS).map(at => at[i])) / SIZE, [COLUMNS, ROWS] = [most(0), most(1)], tintOf = id => (TIERS.find(tier => tier.id === id) ?? TIERS[0]).tint;
// The picture fills its box, which has to be a square
export const upgradePic = id => { const [x, y] = CELLS[id] ?? [0, 0]; return `<i class="up-pic" style="background-size:${COLUMNS * 100 + 100}% auto;background-position:${x / SIZE / COLUMNS * 100}% ${y / SIZE / ROWS * 100}%"></i>`; };

export function taken(levels) {
  const list = levels?.taken ?? [];
  return !list.length ? '' : `<ul class="ups">${list.map(one => {
    const name = t(one.name), text = t(one.text);
    return `<li tabindex="0" style="--tier:${tintOf(one.rarity)}" aria-label="${esc(`${name}. ${text}`)}">${upgradePic(one.id)}${one.level > 1 ? `<b>${one.level}</b>` : ''}<span class="about"><strong>${esc(name)}</strong>${esc(text)}</span></li>`;
  }).join('')}</ul>`;
}
