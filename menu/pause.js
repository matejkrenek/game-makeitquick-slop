// The menu during a game, the same in every mode: the game is blurred behind it, on the left are words under each other as on the home page, on the right what the player carries and how the game goes. Settings and the loadout are pages of their own.
// What is here depends on the end of the id: 'arena-away' is the pause of the zombies. With friends the game goes on meanwhile, data.standing says so
import { MAPS as DEAD, pictureOf as pictureOfDead } from '../arena/maps/list.js';
import { MAPS, pictureOf } from '../duel/maps/list.js';
import { BARE, NAMES } from '../ui/loadout.js';
import { tr } from '../lang/index.js';
import { BRASS, esc, number, pic, t } from './kit.js';
import { settings } from '../ui/settings.js';
import { accessOf } from './access.js';
import { taken } from './taken.js';

const alone = d => d.begun && !d.net;
// The words are the same in every mode, only how a mode begins again differs: [what it does, when]. A game with others cannot be begun again by one of them
const AGAIN = { range: ['paper'], arena: ['again', d => !d.guest], duel: ['again', alone], tutorial: ['again'], assembly: ['again'] };
// Everything else is a button beside the player in the corner: [text, what it does, when]. Controls are there in every mode
const SMALL = {
  arena: [['New match', 'setup', alone]],
  duel: [['New match', 'setup', alone], ['Team names', 'names', d => d.teams]],
  tutorial: [['Skip this lesson', 'next']]
};
export const placeOf = id => id.split('-')[0];
export const wordsOf = (id, data) => {
  const [again, when] = AGAIN[placeOf(id)];
  return [['Continue', 'continue'], ['Loadout', 'loadout'], ['Settings', 'settings'], ...!when || when(data) ? [['Start again', again]] : [], ['Main menu', 'menu']];
};

const WAITS = ['loadout', 'settings', 'menu'];   // these do not go back to the game
// tight = two beside each other with only what is on them, when the rest needs the place
export function gun({ id, name, on, skins }, i, { held, packs, tight }) {
  const skin = skins.length > 1 ? tr('{0} skins', skins.length) : skins[0], parts = [...on, ...skin ? [['finish', skin]] : []];
  const rows = tight ? `<small>${esc(parts.filter(([, it]) => it).map(([, it]) => t(it)).join(' · '))}</small>` : parts.map(([what, it]) => `<small class="${it ? '' : 'bare'}"><i>${esc(t(NAMES[what]))}</i><em>${esc(t(it ?? BARE[what]))}</em></small>`).join('');
  const inside = `${pic(id, tight ? 12 : 11.5, tight ? 4.4 : 6)}<span><b>${esc(t(name))}</b>${rows}</span>`, now = i === held ? 'held' : '';
  return packs ? `<button class="gun ${now}" data-f="gun-${i}" data-do="gun" data-i="${i}" title="${esc(t('Loadout'))}">${inside}</button>` : `<div class="gun ${now}">${inside}</div>`;
}

// ---- How the game goes, only a few numbers: the score is on the HUD, the table of players is on its key (Tab)
// Each number has its sign and colour, and a bar where it goes to some end
const SIGNS = {
  round: ['#5fa8d3', 'M5 2h2v20H5zM8 3h12l-3 4.500 3 4.500H8z'],
  heads: ['#e5523f', 'M12 2a9 8.500 0 0 0-5 15.500V21h2.500v-2h1.500v2h2v-2h1.500v2H17v-3.500A9 8.500 0 0 0 12 2ZM8.500 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z'],
  aim: ['#8fd36f', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm0 3.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z'],
  kills: ['#e5523f', 'M4 2.500 12 10.500l8-8 1.500 1.500-8 8 8 8-1.500 1.500-8-8-8 8L2.500 20l8-8-8-8z'],
  level: ['#8fd36f', 'm12 2 9 9h-5v5H8v-5H3zM8 18h8v3H8z'],
  steps: ['#8fd36f', 'M3 11.500 5.500 9l4.500 4.500L18.500 5 21 7.500l-11 11z'],
  combo: ['#5fa8d3', 'M13.500 1.500 4 13.500h6L8.500 22.500 19 9.500h-6.500z'],
  boss: ['#e5523f', 'M2.500 6 7 10l5-7 5 7 4.500-4-1.500 11H4zM4 19h16v2.500H4z'],
  best: ['#5fa8d3', 'M7 3h10v2h4v3a5 5 0 0 1-4.600 5 5.500 5.500 0 0 1-2.900 2.300V18H17v3H7v-3h3.500v-2.700A5.500 5.500 0 0 1 7.600 13 5 5 0 0 1 3 8V5h4zM5 7v1a3 3 0 0 0 2 2.800V7zm14 0h-2v3.800A3 3 0 0 0 19 8z'],
  time: ['#5fa8d3', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.300 4.500h2.600v5l3.700 3.700-1.800 1.800-4.500-4.500z']
};
const sign = id => id === 'brass' ? BRASS : `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SIGNS[id][1]}"/></svg>`;
// list = [[sign, name, value, how full the bar is from 0 to 1]]. The sign 'brass' is the round that is the money
export const signs = (list, across = list.length) => `<dl class="signs" style="--n:${across}">${list.map(([id, name, value, share]) => `<div style="--tint:${SIGNS[id]?.[0]}"><dd>${sign(id)}<span>${esc(typeof value === 'number' ? number(value) : value)}</span></dd><dt>${esc(t(name))}</dt>${share === undefined ? '' : `<i class="done"><i style="width:${Math.max(0, Math.min(1, share)) * 100}%"></i></i>`}</div>`).join('')}</dl>`;
export const view = (url, name, note = '') => `<figure style="background-image:url('${url}')"><figcaption><b>${esc(t(name))}</b><span>${esc(note)}</span></figcaption></figure>`;
const modeOf = id => new URL(`../ui/modes/${id}.webp`, import.meta.url).href;
const GOES = {
  duel(d) {
    const { map, hits } = d.sofar(), { shots } = d;
    return (map ? view(pictureOf(map), MAPS[map].name, t('first to {0}', number(+d.goal))) : '')
      + signs([['round', 'Round', d.round], ['heads', 'Headshots', d.heads], ['aim', 'Hits', shots ? `${Math.round(hits / shots * 100)} %` : '–', shots ? hits / shots : 0]]);
  },
  arena(d) {
    const { map } = d.sofar();
    return (map ? view(pictureOfDead(map), DEAD[map].name, t('Floor {0}', d.floor)) : '') + signs([['round', 'Wave', d.wave], ['kills', 'Kills', d.kills], ['level', 'Level', d.levels.level, d.levels.share]]);
  },
  range: d => view(modeOf('range'), 'Range') + signs([['aim', 'Holes in the paper', d.holes]]),
  assembly(d) { const at = Math.max(1, d.steps.filter(from => from <= d.at).length), all = d.steps.length; return view(modeOf('assembly'), d.chapter || 'Assembly') + signs([['steps', 'Step', `${at} / ${all}`, at / all]]); },
  tutorial: ({ lesson: { now, at, count } }) => view(modeOf('tutorial'), now?.name ?? 'Tutorial') + signs([['steps', 'Lessons', `${at} / ${count}`, at / count]])
};

let copied = false, clock = 0, calls = null;
export const pause = {
  title: d => d.net && d.standing ? t(d.standing) : '', place: 'game', layout: 'l2', back: 'continue',
  watch: d => JSON.stringify([d.begun, d.guest, d.calls, d.trades, d.swap, d.standing, d.shooter.shown, d.shooter.carries, d.levels?.level, d.levels?.taken?.map(one => [one.id, one.level]), copied, d.net, settings.now.access,
    d.round, d.wave, d.place, d.goal, d.kills, d.heads, d.shots, d.sofar?.()]),
  draw(page) {
    // The mouse can be taken only by the click itself
    page.words(wordsOf(page.id, page.data).map(([text, act]) => [t(text), act, { now: !WAITS.includes(act) }]));
    const { box, id, data: d } = page, place = placeOf(id), packs = place !== 'arena' /* weapons are found there, not chosen */, ups = place === 'arena' ? taken(d.levels) : '', { carries, shown: held } = d.shooter;
    const tight = carries.length > 2 || d.levels?.taken?.length > 20;
    const small = [
      d.calls && `<button class="code" data-f="code" data-do="code" aria-label="${esc(`${t('Code for a friend')} ${d.calls}`)}"><span>${esc(copied ? t('Copied') : t('Code for a friend'))}</span><b>${esc(d.calls)}</b></button>`,
      place === 'duel' && d.trades && `<button data-f="trade" data-do="trade">${esc(t(d.swap))}</button>`,
      ...[...SMALL[place] ?? [], ['Controls', 'controls']].filter(([, , when]) => !when || when(d)).map(([text, act]) => `<button data-f="${act}" data-do="${act}">${esc(t(text))}</button>`)
    ].filter(Boolean).join('');
    box.innerHTML = `<div class="guns ${tight ? 'tight' : ''}">${carries.map((one, i) => gun(one, i, { held, packs, tight })).join('')}</div>${GOES[place](d)}${d.begun && accessOf(d) ? `<div class="rules lets">${accessOf(d)}</div>` : ''}${ups ? `<h3>${esc(t('Upgrades'))}</h3>${ups}` : ''}`;
    // Beside the player in the corner, which is not a part of the page
    calls?.remove();
    calls = document.createElement('div'); calls.className = 'calls'; calls.innerHTML = small;
    box.parentElement.querySelector('#corner').prepend(calls);
  },
  does: {
    set({ dataset: { of, id } }) { settings.set(of, id); },
    // Straight to the weapon in the loadout
    gun({ dataset: { i } }, page) { page.act('weapon-' + i); page.act('loadout'); },
    code(button, page) {
      navigator.clipboard.writeText(page.data.calls).then(() => { copied = true; clearTimeout(clock); clock = setTimeout(() => { copied = false; }, 2500); page.redraw(); }, () => {});   // where it cannot be copied it can be read
    }
  },
  leave() { calls?.remove(); calls = null; copied = false; clearTimeout(clock); }
};
