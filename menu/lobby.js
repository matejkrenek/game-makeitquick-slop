// The page before a match or a game of zombies: who is here, how friends or somebody unknown come, and what is played. Behind it both sides stand on the map (duel/lobby.js).
// '…-ready' = nobody is connected, '…-friend' = there is a room, or it is being made. Who and what is in the data of the stage: `people`, `net`, `code`, `guest`
import { shownOf } from '../data/shown.js';
import { MAPS as DEAD } from '../arena/maps/list.js';
import { MAPS, pictureOf } from '../duel/maps/list.js';
import { PAGE } from '../duel/friend.js';
import { find } from '../game/finding.js';
import { LONG } from '../ui/names.js';
import { LISTS, settings } from '../ui/settings.js';
import { KINDS } from '../duel/arms.js';
import { loadout } from '../range/loadout.js';
import { esc, pic, t } from './kit.js';
import { clockOf, failedText, ticks } from './quick.js';

const DICE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M4 4H20V20H4ZM8.500 7A1.500 1.500 0 1 0 8.500 10 1.500 1.500 0 1 0 8.500 7ZM12 10.500A1.500 1.500 0 1 0 12 13.500 1.500 1.500 0 1 0 12 10.500ZM15.500 14A1.500 1.500 0 1 0 15.500 17 1.500 1.500 0 1 0 15.500 14Z"/></svg>';
const HORDE = 4;   // as many can be against the zombies
const placeOf = id => id.split('-')[0], alone = id => id.endsWith('-ready');
let copied = '', clock = 0, timer = null;

// ---- Who is here
const field = (which, value, label, empty = '') => `<input data-f="name-${which}" data-name="${which}" value="${esc(value)}" placeholder="${esc(empty)}" maxlength="${LONG}" autocomplete="off" spellcheck="false" aria-label="${esc(label)}" title="${esc(t('Click a name to change it'))}">`;
function man(p) {
  if (p.free) return `<li class="vacant"><span>${esc(t('Free place'))}</span></li>`;
  const sign = p.host ? t('host') : p.bot ? t('bot') : '', state = p.ready ? t('Ready') : p.playing ? t('Playing') : '';
  return `<li class="${p.me ? 'own' : ''} ${p.bot ? 'bot' : ''}">${p.me ? field('me', p.name, t('Your name'), t('You')) : `<span>${esc(p.name)}</span>`}${sign ? `<small>${esc(sign)}</small>` : ''}${state ? `<em>${esc(state)}</em>` : ''}${p.ping ? `<small class="ping" data-ping="${esc(p.id)}">${p.ping} ms</small>` : ''}</li>`;
}
function crew(d, place) {
  if (d.teams) {
    const side = (own, name) => `<section class="slab ${own ? 'ours' : 'others'}"><h3>${own || d.titles ? field(own ? 'mine' : 'theirs', name, t(own ? 'Your team' : 'Other team')) : esc(name)}</h3><ul>${d.people.filter(p => (p.side === 'me') === own).map(man).join('')}</ul></section>`;
    return `<div class="crew sides">${side(true, d.name_mine)}${side(false, d.name_theirs)}</div>`;
  }
  const more = place === 'arena' && !d.unknown && ['waiting', 'here'].includes(d.net) ? Array.from({ length: Math.max(0, HORDE - d.people.length) }, () => ({ free: true })) : [];
  return `<div class="crew"><section class="slab"><ul>${[...d.people, ...more].map(man).join('')}</ul></section></div>`;
}

// ---- What is played. The host chooses, the others see it
const chips = (text, of, list, now, frozen) => `<div class="rule"><b>${esc(t(text))}</b>${frozen ? `<span>${esc(t(list[now] ?? now))}</span>` : `<div class="chips" role="radiogroup" aria-label="${esc(t(text))}">${Object.entries(list).map(([id, name]) => `<button role="radio" data-f="${of}-${id}" data-do="set" data-of="${of}" data-id="${id}" aria-checked="${id === now}">${esc(t(name))}</button>`).join('')}</div>`}</div>`;
// One weapon has its picture, a choice by chance several of its kind, the own loadout the two the player carries
function arsenal() {
  const picture = id => {
    const some = KINDS[id] ? shownOf('weapons', Object.keys(KINDS[id])).slice(0, 3) : id === 'own' ? loadout.weapons().map(w => w.id) : null;
    return some ? `<i class="heap ${id}">${some.map(w => pic(w, 4, 1.65)).join('')}</i>` : pic(id, 5.8, 2.3);
  };
  return `<div class="arsenal" role="radiogroup" aria-label="${esc(t('Weapons'))}">${Object.entries(LISTS.arms).map(([id, name]) => `<button role="radio" data-f="arms-${id}" data-do="set" data-of="arms" data-id="${id}" aria-checked="${settings.now.arms === id}">${picture(id)}<b>${esc(t(name))}</b></button>`).join('')}</div>`;
}
const same = (text, value) => `<div class="rule"><b>${esc(t(text))}</b><span>${esc(t(value))}</span></div>`;
function maps(place, d) {
  if (place === 'arena' || d.guest) return d.guest && place !== 'arena' ? same('Map', d.place) : Object.keys(LISTS.undead).length > 1 && !d.guest ? chips('Map', 'undead', Object.fromEntries(shownOf('maps', Object.keys(DEAD)).map(id => [id, DEAD[id].name])), settings.now.undead) : '';
  return `<div class="maps" role="radiogroup" aria-label="${esc(t('Map'))}">${['random', ...shownOf('maps', Object.keys(MAPS))].map(id => `<button role="radio" data-f="map-${id}" data-do="set" data-of="map" data-id="${id}" aria-checked="${settings.now.map === id}" ${id === 'random' ? '' : `style="background-image:url('${pictureOf(id)}')"`}>${id === 'random' ? DICE : ''}<b>${esc(t(LISTS.map[id]))}</b></button>`).join('')}</div>`;
}
function rules(place, d, ready) {
  if (place === 'arena') return maps(place, d);
  const sizes = !d.teams && !d.unknown ? chips('Players', 'players', LISTS.players, d.guest ? d.size : settings.now.players, d.guest) : '';
  const bots = ready || d.people.some(p => p.bot && !p.free);
  return maps(place, d) + (d.guest ? same('Weapons', d.arms) : arsenal()) + sizes + chips('Points to win', 'points', LISTS.points, String(d.guest ? d.goal : settings.now.points), d.guest) + (bots && !d.net ? chips('Opponent difficulty', 'level', LISTS.level, settings.now.level) : '');
}

// ---- How others come
const push = (text, act, more = '', name = '') => `<button class="push ${name}" data-f="${act}" data-do="${act}" ${more}>${esc(t(text))}</button>`;
const seeking = () => find.on ? `<button class="push busy" data-f="search" data-do="search" title="${esc(t('Stop searching'))}">${esc(t('Finding players'))}<time data-since="${find.since}">${clockOf(find.since)}</time></button>` : push('Find players', 'search');
function doors(d, ready) {
  if (ready) return `<div class="doors">${push('Play with friends', 'friend')}${seeking()}</div>${find.failed ? `<p class="tells" role="status">${failedText()}</p>` : ''}`;
  const link = d.net === 'page' ? ` <a href="${PAGE}${d.unknown ? '' : '?friend'}" target="_blank" rel="noopener">${esc(PAGE.replace(/^https:\/\/|\/$/g, ''))}</a>` : '';
  const code = d.code ? `<button class="code" data-f="copy" data-do="copy" title="${esc(t('Copy the code'))}"><small>${esc(t(copied === d.code ? 'Copied' : 'Code for a friend'))}</small><b>${esc(d.code)}</b></button>` : '';
  const again = d.net === 'failed' && !d.guest ? push('Get a new code', 'friend') : d.net === 'left' ? push('Search again', 'search') : '';
  return `<div class="doors">${code}${again}${d.trades ? push(d.swap, 'trade') : ''}<p class="tells" role="status">${esc(t(d.friend))}${link}</p></div>`;
}
// Whether Play makes sense: against bots always, in a room of two only once the other one is there
const goes = (d, ready, place) => ready || (place === 'arena' || d.many ? ['waiting', 'here'].includes(d.net) : d.net === 'here');

export const lobby = {
  title: d => t(d.title ?? 'Zombies'), place: 'game', back: 'back',
  watch: d => JSON.stringify([d.title, d.net, d.friend, d.code, d.guest, d.unknown, d.trades, d.swap, d.size, d.goal, d.arms, d.place, d.loading, d.record, d.name_mine, d.name_theirs, d.titles, find.on, find.failed, copied, d.people.map(p => [p.id, p.name, p.bot, p.free, p.host, p.ready, p.playing])]),
  draw(page) {
    const { box, id, data: d } = page, place = placeOf(id), ready = alone(id), may = goes(d, ready, place);
    box.innerHTML = `${ready && place === 'arena' && d.record && !find.on ? `<p class="tells">${esc(t(d.record))}</p>` : ''}${crew(d, place)}${doors(d, ready)}<div class="rules">${rules(place, d, ready)}</div>
      <button class="push main play" data-f="play" data-do="play" ${may && !d.loading ? '' : 'disabled'}>${esc(t(d.loading ? 'Loading…' : may || !['making', 'joining', 'waiting'].includes(d.net) ? 'Play' : 'Waiting for players'))}</button>`;
    for (const el of box.querySelectorAll('input')) {
      // The page is not written again under the hand
      el.onfocus = () => { page.hold = true; el.select(); };
      el.onblur = () => { page.hold = false; if (el.value !== el.defaultValue) page.stage.named(el.dataset.name, el.value); page.redraw(); };
    }
    timer ??= ticks(box, () => { for (const p of page.data.people) if (p.ping) { const el = box.querySelector(`[data-ping="${p.id}"]`); if (el) el.textContent = `${p.ping} ms`; } });
  },
  does: {
    // Only a click may take the mouse, so it goes straight on
    play(button, page) { page.act(placeOf(page.id) === 'arena' ? 'play' : 'continue'); },
    set({ dataset: { of, id } }) { settings.set(of, id); },
    copy(button, page) {
      const { code } = page.data;
      navigator.clipboard.writeText(code).then(() => { copied = code; clearTimeout(clock); clock = setTimeout(() => { copied = ''; }, 2500); }, () => {});   // where it cannot be copied it can be read
    },
    back(button, page) { page.act(alone(page.id) ? 'modes' : 'alone'); }
  },
  key(e, page) {
    const el = e.target;
    if (!(el.dataset?.name && /^(Enter|Escape)$/.test(e.key))) return false;
    if (e.key === 'Escape') el.value = el.defaultValue;
    el.blur();
    page.focus(el.dataset.f);   // the keys go on from here, but nothing is written any more
    page.box.querySelector(`[data-f="${el.dataset.f}"]`)?.blur();
    return true;
  },
  leave() { copied = ''; clearTimeout(clock); timer?.(); timer = null; }
};
