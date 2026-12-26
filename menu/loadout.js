// The loadout of the new menu: on the left parts of the weapon or of the man, beside them what there is to choose from. The weapon (game/showcase.js) or the fighter (game/portrait.js) stands behind it on the right in 3D.
// What is being chosen is `desk` of ui/loadout.js for weapons and `mirror` of ui/wardrobe.js for the man, both also move the camera. The tile has the colour of how rare the thing is
import { collection } from '../collection/own.js';
import { TIERS } from '../collection/tiers.js';
import { closet } from '../duel/closet.js';
import { coloursOf, shows } from '../duel/wardrobe.js';
import { SLOTS, loadout as kept } from '../range/loadout.js';
import { BARE, NAMES, areaName, areaNow, areasOf, desk, kindOf, partsOf, skinNow } from '../ui/loadout.js';
import { settings } from '../ui/settings.js';
import { PARTS, choose, listOf, mirror, wornNow } from '../ui/wardrobe.js';
import { sayEffect } from '../weapons/stats.js';
import { LOCK, esc, pic, t } from './kit.js';

const NOTHING = '<i class="dash"></i>';
let cloth = 'top';   // the part of the man whose things are listed, also while the camera sees all of him

const itemOf = (kind, id) => collection.item(kind, id), tierOf = (kind, id) => itemOf(kind, id)?.tier ?? 0;
// What the player has comes first, then from the most common
const sorted = (kind, list) => list.map((one, i) => [one, i]).sort(([a, i], [b, j]) => collection.owns(kind, b.id) - collection.owns(kind, a.id) || tierOf(kind, a.id) - tierOf(kind, b.id) || i - j).map(([one]) => one);
const count = (kind, list) => `${list.filter(o => collection.owns(kind, o.id)).length} / ${list.length}`;

// What is on now, over the whole card of its part. No picture = an empty card
const BIG = { weapon: [12.8, 6.4], finish: [14, 10.5], hat: [10, 6.6], mask: [11, 7], legs: [11, 7.4], shoes: [10, 6.4], gloves: [12, 8], top: [13, 8.8] };   // of the picture, in cqw
const worn = (kind, id, picture) => id && id !== 'none' ? `<i class="worn" style="--tier:${TIERS[tierOf(kind, id)].tint}">${pic(picture, ...BIG[kind] ?? [9.6, 6.2])}</i>` : '';
const slot = (id, thing, name, value, on) => `<button class="slot ${on ? 'on' : ''} ${thing ? '' : 'empty'}" data-f="slot-${id}" data-do="part" data-id="${id}" aria-pressed="${!!on}">${thing}<b>${esc(t(name))}</b><small>${esc(t(value))}</small></button>`;
// One thing to choose. id = null: nothing of it, mine = false: the player does not have it yet
function tile({ kind, id, name, note = '', on, picture }) {
  const mine = id === null || collection.owns(kind, id), tier = TIERS[tierOf(kind, id)], label = t(name);
  return `<button class="tile ${on ? 'on' : ''} ${mine ? '' : 'no'}" data-f="tile-${kind}-${id}" data-do="${mine ? 'take' : 'not'}" data-press="${mine ? 'press' : 'deny'}" data-kind="${kind}" data-id="${id ?? ''}" ${mine ? `aria-pressed="${!!on}"` : 'aria-disabled="true"'} title="${esc(label)}" style="--tier:${id === null ? 'var(--base)' : tier.tint}">${picture}${mine ? '' : LOCK}<b>${esc(label)}</b>${!mine ? `<small>${esc(t(tier.name))}</small>` : note ? `<small>${esc(note)}</small>` : ''}</button>`;
}
// A colour or a camouflage
const SPOTS = [[15, 30, 30, 27], [85, 75, 34, 31], [60, 15, 20, 18]];
function paint(id) {
  const [base, ...more] = [coloursOf(id)].flat();
  return `background:${[...more.slice(0, SPOTS.length).map((c, i) => { const [x, y, w, h] = SPOTS[i]; return `radial-gradient(ellipse ${w}% ${h}% at ${x}% ${y}%,${c} 96%,transparent)`; }).reverse(), base].join(',')}`;
}
function swatches(kind) {
  const list = listOf(kind).map(([id, name]) => ({ id, name }));
  return `<div class="dyes"><header><b>${esc(t('Colour'))}</b><span>${count(kind, list)}</span></header><div>${sorted(kind, list).map(({ id, name }) => {
    const mine = collection.owns(kind, id), on = wornNow(kind) === id;
    return `<button class="dye ${on ? 'on' : ''} ${mine ? '' : 'no'}" data-f="dye-${id}" data-do="${mine ? 'take' : 'not'}" data-press="${mine ? 'press' : 'deny'}" data-kind="${kind}" data-id="${id}" ${mine ? `aria-pressed="${on}"` : 'aria-disabled="true"'} title="${esc(t(name) + (mine ? '' : `, ${t(TIERS[tierOf(kind, id)].name)}`))}" style="${paint(id)}">${mine ? '' : LOCK}</button>`;
  }).join('')}</div></div>`;
}

const nameOf = kind => listOf(kind).find(([id]) => id === wornNow(kind))?.[1] ?? '';
function wornOf(p) {
  const kind = p.style ?? p.colour, id = wornNow(kind);
  return p.style ? worn(kind, id, p.picture + id) : `<i class="worn"><i class="paint" style="${paint(id)}"></i></i>`;
}
function man() {
  const p = PARTS.find(one => one.id === cloth), kind = p.style ?? p.colour, list = listOf(kind).map(([id, name]) => ({ id, name })), dyes = p.style && p.colour && shows(settings.now, p.colour);
  const card = ({ id, name }) => tile({ kind, id, name, on: wornNow(kind) === id, picture: !p.style ? `<i class="paint" style="${paint(id)}"></i>` : id === 'none' ? NOTHING : pic(p.picture + id, 6, 3.5), press: p.style ? 'equip' : 'paint' });
  return {
    slots: PARTS.map(one => slot(one.id, wornOf(one), one.name, nameOf(one.style ?? one.colour), one.id === cloth)).join(''),
    head: p.name, count: count(kind, list), list: sorted(kind, list).map(card).join(''), under: dyes ? swatches(p.colour) : ''
  };
}
function gun() {
  const weapon = kindOf(), what = desk.what, { slot: where } = desk;
  const optionOf = part => part === 'finish' ? weapon.finishes.find(o => o.id === skinNow()) : kept.options(weapon.id, part).find(o => o.id === kept.fitted(weapon.id, part));
  const several = part => part === 'finish' && skinNow() === undefined;
  const slots = [slot('weapon', worn('weapon', weapon?.id, weapon?.id), 'Weapon', weapon?.name ?? 'None yet', what === 'weapon'), ...partsOf(weapon).map(part => slot(part, worn(part, optionOf(part)?.id, `${part}-${optionOf(part)?.id}`), NAMES[part], several(part) ? 'Several' : short(optionOf(part)?.name) ?? BARE[part], what === part))].join('');
  if (what === 'weapon' || !weapon) {
    const list = kept.list(where), high = list.length > 4 ? 5.6 : 8.5;   // rows fill the whole height, so fewer of them are higher
    return { slots, head: SLOTS[where], count: count('weapon', list), wide: true, list: sorted('weapon', list).map(({ id, name }) => tile({ kind: 'weapon', id, name, on: weapon?.id === id, picture: pic(id, 14, high) })).join('') };
  }
  const list = kept.options(weapon.id, what), now = what === 'finish' ? skinNow() : kept.fitted(weapon.id, what), option = now && list.find(o => o.id === now), areas = what === 'finish' ? areasOf(weapon) : [];
  return {
    slots, head: NAMES[what], count: count(what, list), note: option && what !== 'finish' ? sayEffect(option, weapon.data) : '',
    over: areas.length > 1 ? `<div class="areas">${['', ...areas].map(area => `<button data-f="area-${area}" data-do="area" data-id="${area}" aria-pressed="${area === areaNow()}">${esc(t(area ? areaName(area) : 'Whole weapon'))}</button>`).join('')}</div>` : '',
    list: tile({ kind: what, id: null, name: BARE[what], on: now === null, picture: NOTHING }) + sorted(what, list).map(o => tile({ kind: what, id: o.id, name: short(o.name), note: what === 'finish' ? '' : sayEffect(o, weapon.data), on: now === o.id, picture: pic(`${what}-${o.id}`, 6, 3.3) })).join('')
  };
}
const short = name => name && t(name).replace(/ (sights?|grip)$/, '');

const isMan = page => page.id.endsWith('character');
// What the mouse is over is made ready before the click
function near(page, b) {
  const { kind, id } = b?.dataset ?? {}, mine = b && !b.classList.contains('no') && id;
  if (!isMan(page)) desk.onNear?.(desk.what, mine ? id : null); else if (PARTS.some(p => p.style === kind)) closet.want(mine ? kind : '', mine ? id : null);
}
const listening = new WeakSet();
let shown = null;
function listen(page) {
  shown = page;
  if (listening.has(page.box)) return;
  listening.add(page.box);
  const over = e => { if (shown) near(shown, e.target.closest('.tile')); };
  page.box.addEventListener('pointerover', over); page.box.addEventListener('focusin', over);
}

export const loadout = {
  title: 'Loadout', place: 'range',
  watch: () => JSON.stringify([desk.slot, desk.what, desk.area, mirror.piece, wornNow('gloves'), Object.keys(SLOTS).map(where => { const w = kept.weapon(where); return w && [w.id, ...Object.keys(NAMES).map(what => what === 'finish' ? kept.painted(w.id) : kept.fitted(w.id, what))]; })]),
  draw(page) {
    listen(page);
    const you = isMan(page);
    if (you && mirror.piece) cloth = mirror.piece;
    page.tabs([['long', t('Long')], ['pistol', t('Pistol')], ['character', t('Character')]], you ? 'character' : desk.slot, id => { page.act('slot-' + id); });
    const looks = page.data.looks || page.id.startsWith('arena');   // the zombies
    const { slots, head, count: has, note = looks && !you && desk.what === 'weapon' ? t('Only skins count in this game') : '', over = '', list, under = '', wide } = you ? man() : gun();
    page.box.innerHTML = `<div class="slots">${slots}</div><div class="choice ${under ? 'dyed' : ''} ${over ? 'parted' : ''}"><header><b>${esc(t(head))}</b>${note ? `<em>${esc(note)}</em>` : ''}<span>${has}</span></header>${over}<div class="tiles roll ${wide ? 'wide' : ''}" data-roll="${esc(you ? cloth : desk.slot + desk.what)}">${list}</div>${under}</div>`;
  },
  // From any part right to what is chosen of it, also when no tile is beside that part
  key(e, page) {
    if (!['ArrowRight', 'KeyD'].includes(e.code) || !document.activeElement?.matches('.slot')) return false;
    (page.box.querySelector('.tile.on') ?? page.box.querySelector('.tile'))?.focus({ focusVisible: true });
    return true;
  },
  does: {
    // The same part again: the camera goes back to all of it
    part({ dataset: { id } }, page) {
      if (!isMan(page)) { desk.open(desk.slot, id); return; }
      const same = cloth === id && mirror.piece; cloth = id; mirror.open(same ? '' : id); page.redraw();
    },
    area({ dataset: { id } }, page) { desk.area = id; page.redraw(); },
    take({ dataset: { kind, id } }, page) {
      const value = id || null, weapon = kindOf();
      if (isMan(page)) { choose(kind, id); if (mirror.piece !== cloth) mirror.open(cloth); }
      else if (kind === 'weapon') kept.pick(desk.slot, id);
      else if (kind === 'finish') kept.paint(weapon.id, value, areaNow() || null);
      else kept.fit(weapon.id, kind, value);
      page.redraw();
    },
    not() {},
    // All parts are seen at once here, so Back does not go through them
    back(b, page) { mirror.open(''); desk.open(desk.slot); page.act('back'); }
  },
  leave() { shown = null; mirror.open(''); desk.onNear?.(desk.what, null); }
};
