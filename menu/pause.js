// The menu during a game, the same in every mode: the game is blurred behind it, on the left are words under each other as on the home page, on the right what the player carries and how the game goes. Settings and the loadout are pages of their own.
// What is here depends on the end of the id: 'arena-away' is the pause of the zombies. With friends the game goes on meanwhile, data.standing says so
import { MAPS as DEAD, pictureOf as pictureOfDead } from '../arena/maps/list.js';
import { MAPS, pictureOf } from '../duel/maps/list.js';
import { faceOf } from '../ui/avatars.js';
import { BARE, NAMES } from '../ui/loadout.js';
import { LISTS } from '../ui/settings.js';
import { tr } from '../lang/index.js';
import { esc, number, pic, t } from './kit.js';
import { taken } from './taken.js';

const alone = d => d.begun && !d.net;
// Words of a place between Controls and Main menu: [text, what it does, when]. What is about the match is a button beside the player in the corner
const OWN = {
  range: [['New paper', 'paper']],
  arena: [['Start again', 'again', d => !d.guest]],
  duel: [['Start again', 'again', alone]],
  tutorial: [['Skip this lesson', 'next'], ['Start again', 'again']],
  assembly: [['Start again', 'again']]
};
const SMALL = {
  arena: [['Change map', 'setup', () => Object.keys(LISTS.undead).length > 1]],   // one map is no choice
  duel: [['New match', 'setup', alone], ['Team names', 'names', d => d.teams]]
};
const PACKS = ['range', 'duel', 'assembly'];   // where the loadout may be changed
export const placeOf = id => id.split('-')[0];
export const wordsOf = (id, data) => {
  const place = placeOf(id);
  return [['Continue', 'continue'], ...PACKS.includes(place) ? [['Loadout', 'loadout']] : [], ['Settings', 'settings'], ['Controls', 'controls'], ...(OWN[place] ?? []).filter(([, , when]) => !when || when(data)), ['Main menu', 'menu']].map(([text, act]) => [text, act]);
};

const WAITS = ['loadout', 'settings', 'controls', 'menu'];   // these do not go back to the game
// tight = two beside each other with only what is on them, when the rest needs the place
function gun({ id, name, on, skins }, i, { held, packs, tight }) {
  const skin = skins.length > 1 ? tr('{0} skins', skins.length) : skins[0], parts = [...on, ...skin ? [['finish', skin]] : []];
  const rows = tight ? `<small>${esc(parts.filter(([, it]) => it).map(([, it]) => t(it)).join(' · '))}</small>` : parts.map(([what, it]) => `<small class="${it ? '' : 'bare'}"><i>${esc(t(NAMES[what]))}</i><em>${esc(t(it ?? BARE[what]))}</em></small>`).join('');
  const inside = `${pic(id, tight ? 12 : 11.5, tight ? 4.4 : 6)}<span><b>${esc(t(name))}</b>${rows}</span>`, now = i === held ? 'held' : '';
  return packs ? `<button class="gun ${now}" data-f="gun-${i}" data-do="gun" data-i="${i}" title="${esc(t('Loadout'))}">${inside}</button>` : `<div class="gun ${now}">${inside}</div>`;
}

// ---- How the game goes
// Each number has its sign and colour, and a bar where it goes to some end
const SIGNS = {
  round: ['#5fa8d3', 'M5 2h2v20H5zM8 3h12l-3 4.500 3 4.500H8z'],
  heads: ['#e5523f', 'M12 2a9 8.500 0 0 0-5 15.500V21h2.500v-2h1.500v2h2v-2h1.500v2H17v-3.500A9 8.500 0 0 0 12 2ZM8.500 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z'],
  shots: ['#ffc83d', 'M12 1.500c2.500 2.500 3.500 5 3.500 8.500h-7c0-3.500 1-6 3.500-8.500ZM8.500 11.500h7V19h-7zM7.500 20.500h9v2h-9z'],
  aim: ['#8fd36f', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm0 3.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z'],
  score: ['#ffc83d', 'm12 2 3 6.800 7.300.700-5.500 4.900 1.600 7.200L12 17.800l-6.400 3.800 1.600-7.200-5.500-4.900 7.300-.700z'],
  kills: ['#e5523f', 'M4 2.500 12 10.500l8-8 1.500 1.500-8 8 8 8-1.500 1.500-8-8-8 8L2.500 20l8-8-8-8z'],
  boss: ['#c98bff', 'M2.500 6 7.500 11 12 4l4.500 7 5-5-2 12h-15zM4.500 19.500h15v2h-15z'],
  level: ['#8fd36f', 'm12 2 9 9h-5v5H8v-5H3zM8 18h8v3H8z'],
  steps: ['#8fd36f', 'M3 11.500 5.500 9l4.500 4.500L18.500 5 21 7.500l-11 11z']
};
const sign = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SIGNS[id][1]}"/></svg>`;
// list = [[sign, name, value, how full the bar is from 0 to 1]]
const signs = list => `<dl class="signs" style="--n:${list.length > 4 ? 3 : list.length}">${list.map(([id, name, value, share]) => `<div style="--tint:${SIGNS[id][0]}"><dd>${sign(id)}${esc(typeof value === 'number' ? number(value) : value)}</dd><dt>${esc(t(name))}</dt>${share === undefined ? '' : `<i class="done"><i style="width:${Math.max(0, Math.min(1, share)) * 100}%"></i></i>`}</div>`).join('')}</dl>`;
const view = (url, name, note = '') => `<figure style="background-image:url('${url}')"><figcaption><b>${esc(t(name))}</b><span>${esc(note)}</span></figcaption></figure>`;
// Everybody with a picture. goal = the line of each side is filled as it comes near the win
function board({ sides, teams }, columns, goal = 0) {
  const line = points => goal ? ` style="--near:${Math.max(0, Math.min(1, points / goal)) * 100}%"` : '', cells = m => columns.map(([, what]) => `<td>${number(m[what] ?? 0)}</td>`).join('');
  const man = m => `<tr class="${m.me ? 'me' : ''} ${m.down ? 'down' : ''}"${teams ? '' : line(m.points)}><th scope="row"><i class="head" style="background-position:${faceOf(m.name, m.me) / 3 * 100}% 0"></i>${esc(m.name)}</th>${cells(m)}</tr>`;
  return `<table class="board ${teams ? 'sides' : ''}"><thead><tr><th></th>${columns.map(([name]) => `<th scope="col">${esc(t(name))}</th>`).join('')}</tr></thead>${sides.map(s => `<tbody class="${s.own ? 'own' : ''}">${teams ? `<tr class="team"${line(s.points)}><th scope="rowgroup">${esc(s.name)}</th><td>${number(s.points)}</td><td colspan="${columns.length - 1}"></td></tr>` : ''}${s.men.map(man).join('')}</tbody>`).join('')}</table>`;
}
const DUEL = [['Points', 'points'], ['Kills', 'kills'], ['Deaths', 'deaths']], CROWD = [['Score', 'score'], ['Kills', 'kills'], ['Headshots', 'heads'], ['Falls', 'falls']];
const modeOf = id => new URL(`../ui/modes/${id}.webp`, import.meta.url).href;
const GOES = {
  duel(d) {
    const all = d.sofar();
    return (all.map ? view(pictureOf(all.map), MAPS[all.map].name, t('first to {0}', number(+d.goal))) : '') + board(all, DUEL, +d.goal)
      + signs([['round', 'Round', d.round], ['heads', 'Headshots', d.heads], ['shots', 'Shots', d.shots], ['aim', 'Hits', d.shots ? `${Math.round(all.hits / d.shots * 100)} %` : '–', d.shots ? all.hits / d.shots : 0]]);
  },
  arena(d) {
    const all = d.sofar(), { men } = all.sides[0], many = men.length > 1;
    return (all.map ? view(pictureOfDead(all.map), DEAD[all.map].name, t('Floor {0}', d.floor)) : '') + (many ? board(all, CROWD) : '')
      + signs([['round', 'Wave', d.wave], ...many ? [] : [['score', 'Score', d.score], ['kills', 'Kills', d.kills], ['heads', 'Headshots', d.heads]], ['boss', 'Bosses', d.bosses], ['level', 'Level', d.levels.level, d.levels.share]]);
  },
  range: d => view(modeOf('range'), 'Range') + signs([['aim', 'Holes in the paper', d.holes]]),
  assembly(d) { const at = Math.max(1, d.steps.filter(from => from <= d.at).length), all = d.steps.length; return view(modeOf('assembly'), d.chapter || 'Assembly') + signs([['steps', 'Step', `${at} / ${all}`, at / all]]); },
  tutorial: ({ lesson: { now, at, count } }) => view(modeOf('tutorial'), now?.name ?? 'Tutorial') + signs([['steps', 'Lessons', `${at} / ${count}`, at / count]])
};

let copied = false, clock = 0, calls = null;
export const pause = {
  title: d => d.net && d.standing ? t(d.standing) : '', place: 'game', layout: 'l2', back: 'continue',
  watch: d => JSON.stringify([d.begun, d.guest, d.calls, d.trades, d.swap, d.standing, d.shooter.shown, d.shooter.carries, d.levels?.level, d.levels?.taken?.map(one => [one.id, one.level]), copied,
    d.round, d.wave, d.place, d.goal, d.sofar?.().sides.map(s => [s.points, s.men.map(m => [m.name, m.down, m.points, m.score, m.kills, m.deaths, m.heads, m.falls])])]),
  draw(page) {
    // The mouse can be taken only by the click itself
    page.words(wordsOf(page.id, page.data).map(([text, act]) => [t(text), act, { now: !WAITS.includes(act) }]));
    const { box, id, data: d } = page, place = placeOf(id), packs = PACKS.includes(place), ups = place === 'arena' ? taken(d.levels) : '', { carries, shown: held } = d.shooter;
    const tight = d.sofar?.().sides.flatMap(s => s.men).length > 2 || carries.length > 2 || d.levels?.taken?.length > 20;
    const small = [
      d.calls && `<button class="code" data-f="code" data-do="code" aria-label="${esc(`${t('Code for a friend')} ${d.calls}`)}"><span>${esc(copied ? t('Copied') : t('Code for a friend'))}</span><b>${esc(d.calls)}</b></button>`,
      place === 'duel' && d.trades && `<button data-f="trade" data-do="trade">${esc(t(d.swap))}</button>`,
      ...(SMALL[place] ?? []).filter(([, , when]) => !when || when(d)).map(([text, act]) => `<button data-f="${act}" data-do="${act}">${esc(t(text))}</button>`)
    ].filter(Boolean).join('');
    box.innerHTML = `${place === 'tutorial' ? '' : `<div class="guns ${tight ? 'tight' : ''}">${carries.map((one, i) => gun(one, i, { held, packs, tight })).join('')}</div>`}${GOES[place](d)}${ups ? `<h3>${esc(t('Upgrades'))}</h3>${ups}` : ''}`;
    // Beside the player in the corner, which is not a part of the page
    calls?.remove();
    calls = document.createElement('div'); calls.className = 'calls'; calls.innerHTML = small;
    box.parentElement.querySelector('#corner').prepend(calls);
  },
  does: {
    // Straight to the weapon in the loadout
    gun({ dataset: { i } }, page) { page.act('weapon-' + i); page.act('loadout'); },
    code(button, page) {
      navigator.clipboard.writeText(page.data.calls).then(() => { copied = true; clearTimeout(clock); clock = setTimeout(() => { copied = false; }, 2500); page.redraw(); }, () => {});   // where it cannot be copied it can be read
    }
  },
  leave() { calls?.remove(); calls = null; copied = false; clearTimeout(clock); }
};
