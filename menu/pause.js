// The menu during a game, the same in every mode: the game is blurred behind it, along the bottom are the same growing words as on the home page, above them only what the player carries. Settings and the loadout are pages of their own.
// What is here depends on the end of the id: 'arena-away' is the pause of the zombies. With friends the game goes on meanwhile, data.standing says so
import { LISTS } from '../ui/settings.js';
import { CELLS, SIZE } from '../ui/pictures/upgrades.js';
import { esc, pic, t } from './kit.js';

const SHEET = new URL('../ui/pictures/upgrades.webp', import.meta.url).href, WIDE = Math.max(...Object.values(CELLS).map(([x]) => x)) + SIZE, HIGH = Math.max(...Object.values(CELLS).map(([, y]) => y)) + SIZE;
const alone = d => d.begun && !d.net;
// Words of a place between Settings and Main menu: [text, what it does, when]. Five of them is what the row holds in Czech, so what is wanted less is a small button in the corner
const OWN = {
  range: [['New paper', 'paper']],
  arena: [['Start again', 'again', d => !d.guest]],
  duel: [['Start again', 'again', alone]],
  tutorial: [['Skip this lesson', 'next']],
  assembly: [['Start again', 'again']]
};
const SMALL = {
  arena: [['Change map', 'setup', () => Object.keys(LISTS.undead).length > 1]],   // one map is no choice
  duel: [['New match', 'setup', alone], ['Names', 'names']],
  tutorial: [['Start again', 'again']]
};
const PACKS = ['range', 'duel', 'assembly'];   // where the loadout may be changed
export const placeOf = id => id.split('-')[0];
export const wordsOf = (id, data) => {
  const place = placeOf(id);
  return [['Continue', 'continue'], ...PACKS.includes(place) ? [['Loadout', 'loadout']] : [], ['Settings', 'settings'], ...(OWN[place] ?? []).filter(([, , when]) => !when || when(data)), ['Main menu', 'menu']].map(([text, act]) => [text, act]);
};

const WAITS = ['loadout', 'settings', 'menu'];   // these do not go back to the game
const RARE = { rare: '#6fc3ff', epic: '#d48bff' };
function gun({ id, name, on }, i, held, packs) {
  const more = on.map(one => esc(t(one))).join(' · '), inside = `${pic(id, 13, 4.6)}<b>${esc(t(name))}</b><small>${more || '&nbsp;'}</small>`;
  return packs ? `<button class="slab gun" data-f="gun-${i}" data-do="gun" data-i="${i}" title="${esc(t('Loadout'))}">${inside}</button>` : `<div class="slab gun ${i === held ? 'held' : ''}">${inside}</div>`;
}
function upgrade(one) {
  const [x, y] = CELLS[one.id] ?? [0, 0], share = (at, all) => all > SIZE ? at / (all - SIZE) * 100 : 0;
  return `<li tabindex="0" style="--rare:${RARE[one.rarity] ?? '#e6e4d8'}" aria-label="${esc(`${t(one.name)}. ${t(one.text)}`)}"><i style="background:url(${SHEET}) ${share(x, WIDE)}% ${share(y, HIGH)}%/${WIDE / SIZE * 100}% ${HIGH / SIZE * 100}%"></i>${one.level > 1 ? `<sup>${one.level}</sup>` : ''}<span class="slab"><b>${esc(t(one.name))}</b>${esc(t(one.text))}</span></li>`;
}

let copied = false, clock = 0;
export const pause = {
  title: d => t(d.standing || 'Paused'), place: 'game', layout: 'l2', back: 'continue',
  watch: d => JSON.stringify([d.begun, d.net, d.guest, d.calls, d.trades, d.swap, d.standing, d.shooter.shown, d.shooter.carries, d.levels?.level, d.levels?.taken?.map(one => [one.id, one.level]), copied]),
  draw(page) {
    // The mouse can be taken only by the click itself
    page.words(wordsOf(page.id, page.data).map(([text, act]) => [t(text), act, { now: !WAITS.includes(act) }]));
    const { box, id, data: d } = page, place = placeOf(id), packs = PACKS.includes(place), taken = place === 'arena' ? d.levels.taken : [];
    const small = [
      d.calls && `<button class="code" data-f="code" data-do="code" aria-label="${esc(`${t('Code for a friend')} ${d.calls}`)}"><span>${esc(copied ? t('Copied') : t('Code for a friend'))}</span><b>${esc(d.calls)}</b></button>`,
      place === 'duel' && d.trades && `<button data-f="trade" data-do="trade">${esc(t(d.swap))}</button>`,
      ...[...SMALL[place] ?? [], ['Controls', 'controls']].filter(([, , when]) => !when || when(d)).map(([text, act]) => `<button data-f="${act}" data-do="${act}">${esc(t(text))}</button>`)
    ].filter(Boolean).join('');
    box.innerHTML = `<div class="side">${small}</div><div class="guns">${place === 'tutorial' ? '' : d.shooter.carries.map((one, i) => gun(one, i, d.shooter.shown, packs)).join('')}</div>${taken.length ? `<section class="taken"><h3>${esc(t('Upgrades, level {0}', d.levels.level))}</h3><ul>${taken.map(upgrade).join('')}</ul></section>` : ''}`;
  },
  does: {
    // Straight to the weapon in the loadout
    gun({ dataset: { i } }, page) { page.act('weapon-' + i); page.act('loadout'); },
    code(button, page) {
      navigator.clipboard.writeText(page.data.calls).then(() => { copied = true; clearTimeout(clock); clock = setTimeout(() => { copied = false; }, 2500); page.redraw(); }, () => {});   // where it cannot be copied it can be read
    }
  },
  leave() { copied = false; clearTimeout(clock); }
};
