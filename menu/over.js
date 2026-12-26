// The pages after a game. `over`: how it ended, who did what and what it brought, for a duel, 2 v 2, free for all (duel-over), zombies (arena-over), assembly and the tutorial. `films`: the replays of a match as pictures (duel-films), a click plays one and the arrow in its corner saves it.
// What they show is in the data of the stage: data.table as duel/board.js wants it, data.films as duel/finale.js makes them
import { tr } from '../lang/index.js';
import { BRASS, esc, number, t } from './kit.js';
import { taken } from './taken.js';

const CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h4v3a5 5 0 0 1-4.600 5A5.500 5.500 0 0 1 13.500 15.300V18H17v3H7v-3h3.500v-2.700A5.500 5.500 0 0 1 7.600 13 5 5 0 0 1 3 8V5h4zM5 7v1a3 3 0 0 0 2 2.800V7zm14 0h-2v3.800A3 3 0 0 0 19 8z"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500 20 12 7 19.500z"/></svg>', SAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m-5-4.500 5 5 5-5M4.500 20.500h15" fill="none" stroke="currentColor" stroke-width="2.600"/></svg>';
const said = value => esc(typeof value === 'number' ? number(value) : value);

// ---- Who did what
export const DUEL = [['Points', 'points'], ['Kills', 'kills'], ['Deaths', 'deaths']], CROWD = [['Score', 'score'], ['Kills', 'kills'], ['Headshots', 'heads'], ['Falls', 'falls']];
const row = (one, columns, first) => `<tr class="${one.me ? 'me' : ''} ${first ? 'first' : ''}"><th scope="row">${esc(one.name)}</th>${columns.map(([, what]) => `<td>${said(one[what] ?? 0)}</td>`).join('')}</tr>`;
const head = (columns, name = '') => `<tr><th scope="col">${esc(name)}</th>${columns.map(([title]) => `<th scope="col">${t(title)}</th>`).join('')}</tr>`;
export function table({ sides, teams }, columns) {
  const most = Math.max(...sides.map(s => s.points ?? 0));
  if (!teams) return `<table class="slab men"><thead>${head(columns)}</thead><tbody>${sides[0].men.map((m, i) => row(m, columns, !i)).join('')}</tbody></table>`;
  return `<table class="slab men"><thead>${head(columns)}</thead>${sides.map(s => `<tbody><tr class="side ${s.points === most ? 'first' : ''}"><th scope="rowgroup">${esc(s.name)}</th><td>${number(s.points)}</td><td></td><td></td></tr>${s.men.map(m => row(m, columns)).join('')}</tbody>`).join('')}</table>`;
}
// Two alone: only their points, large
export function pair({ score, names }) {
  const most = Math.max(...score), one = i => `<div class="${score[i] === most ? 'first' : ''}"><span>${esc(names[i])}</span><b>${number(score[i])}</b></div>`;
  return `<div class="slab pair">${one(0)}<i>:</i>${one(1)}</div>`;
}
export const stats = list => `<dl class="slab stats" style="--n:${list.length}">${list.map(([name, value]) => `<div><dd>${said(value)}</dd><dt>${t(name)}</dt></div>`).join('')}</dl>`;
const earned = ({ earned }) => `<div class="slab earned"><span>${t('Brass from this game')}</span><b class="pay"><span data-count="${earned}">+${number(earned)}</span>${BRASS}</b></div>`;

function duel(data) {
  const { table: all, score = [], names = [] } = data, two = score.length < 3 && !all?.teams;
  const about = [data.place, data.against].filter(Boolean).map(one => esc(t(one))).join(' · ');
  return `<header class="fate ${data.won ? '' : 'lost'}"><h2>${t(data.result)}</h2><p>${about}</p>${data.again ? `<p class="call">${esc(t(data.again))}</p>` : ''}</header>
    <section class="sums">${two && score.length ? pair({ score, names }) : all ? table(all, DUEL) : ''}
    ${stats([...two ? [['Kills', data.kills]] : [], ['Headshots', data.heads], ['Best combo', t(data.combo)], ['Shots', data.shots], ['Hits', t(data.accuracy)]])}${earned(data)}</section>`;
}
function arena(data) {
  const men = data.table?.sides[0].men ?? [], alone = men.length < 2, best = alone && data.fresh ? `<span class="record">${CUP}<small>${t('New record')}</small>${number(data.score)}</span>` : '';
  return `<header class="fate lost"><h2>${esc(tr('Wave {0}', data.wave))}</h2><p>${esc(t(data.result))}</p>${best}</header>
    <section class="sums">${alone ? `<div class="slab pair one"><div class="first"><span>${t('Score')}</span><b>${number(data.score)}</b></div>${data.fresh ? '' : `<div><span>${t('Best score here')}</span><b>${said(data.best)}</b></div>`}<div><span>${t('Furthest wave here')}</span><b>${number(data.furthest)}</b></div></div>` : table(data.table, CROWD)}
    ${stats([...alone ? [['Kills', data.kills], ['Headshots', data.heads]] : [], ['Bosses down', data.bosses], ['Level', data.level], ['Best protection', t(data.combo)]])}${earned(data)}${taken(data.levels)}</section>`;
}

// Alone with nobody to beat: one number large, others beside it
const alone = (title, note, [name, value], rest) => `<header class="fate"><h2>${t(title)}</h2><p>${esc(note)}</p></header>
    <section class="sums"><div class="slab pair one"><div class="first"><span>${t(name)}</span><b>${said(value)}</b></div>${rest.map(([name, value]) => `<div><span>${t(name)}</span><b>${said(value)}</b></div>`).join('')}</div></section>`;
const assembly = data => alone('It works', data.weapon, ['Time at the table', data.took], [['Best time', t(data.best)], ['Holes in the paper', data.hits]]);
const tutorial = data => alone('You are ready', '', ['Time', data.took], [['Lessons', data.learned]]);

// How each mode draws it and what can be done next. The click on `again` takes the mouse at once
const AGAIN = ['Play again', 'again', { now: true }], crates = data => ['Crates', 'crates', { count: data.shooter?.crates }], LEAVE = ['Main menu', 'menu'];
const MODES = {
  'duel-over': [duel, data => [AGAIN, ...data.films?.length ? [['Replays', 'films']] : [], ...data.net ? [] : [crates(data)], ['Change map', 'setup'], LEAVE]],
  'arena-over': [arena, data => [AGAIN, crates(data), ['Change map', 'setup'], LEAVE]],
  'assembly-over': [assembly, () => [AGAIN, ['Choose a weapon', 'pick'], LEAVE]],
  'tutorial-over': [tutorial, () => [['Choose a mode', 'modes'], ['Play again', 'again', { now: true }], LEAVE]]
};

let counted = null, clock = 0;   // the game whose brass was already counted up
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(page) {
  const { data } = page, it = page.box.querySelector('[data-count]');
  if (!it || counted === data.table || calm()) return;
  counted = data.table;
  const from = performance.now(), whole = data.earned;
  const step = () => { const k = Math.min(1, (performance.now() - from) / 900); it.textContent = `+${number(Math.round(whole * (1 - (1 - k) ** 3)))}`; if (k < 1 && it.isConnected) requestAnimationFrame(step); };
  step();
}

export const over = {
  title: '', place: 'game', layout: 'l2', back: '',
  watch: data => [data.result, data.again, data.films?.length, data.earned, data.net, data.best, data.shooter?.crates].join('|'),
  draw(page) {
    const [draw, next] = MODES[page.id], { data } = page;
    page.box.innerHTML = draw(data);
    page.words(next(data).map(([name, ...rest]) => [t(name), ...rest]));
    countUp(page);
  }
};

export const films = {
  title: 'Replays', place: 'game',
  watch: data => `${data.filmnote}${(data.films ?? []).map(f => `${f.title}${f.note}${f.save}${f.busy}${!!f.picture}`)}`,
  draw(page) {
    const { data, box } = page, list = data.films ?? [];
    box.innerHTML = `<div class="films roll" data-roll>${list.map((film, i) => `<div class="film ${i ? '' : 'whole'} ${film.busy ? 'busy' : ''}">
      <button data-f="film-${i}" data-do="film-${i}"><span class="shot"></span><span class="go">${PLAY}</span><span class="what"><b>${esc(t(film.title))}</b><small>${esc(t(film.note))}</small></span></button>
      ${film.save ? `<button class="keep" data-f="keep-${i}" data-do="keep-${i}" ${film.busy ? 'aria-disabled="true"' : ''} aria-label="${esc(`${t('Download')}: ${t(film.title)}`)}">${film.busy ? '<span></span>' : SAVE}</button>` : ''}<i class="line"></i></div>`).join('')}</div><p class="note" role="status">${esc(t(data.filmnote ?? ''))}</p>`;
    list.forEach((film, i) => { if (film.picture) box.querySelectorAll('.shot')[i].append(film.picture); });
    // How far a video is changes all the time, so only that is written and nothing is drawn anew
    const tell = () => box.querySelectorAll('.film').forEach((el, i) => { const film = page.data.films?.[i]; if (!film?.busy) return; el.style.setProperty('--done', film.done); const said = el.querySelector('.keep span'); if (said) said.textContent = film.done ? `${Math.floor(film.done * 100)} %` : t('Waiting'); });
    clearInterval(clock); clock = 0;
    if (list.some(f => f.busy)) { tell(); clock = setInterval(tell, 200); }
  },
  leave() { clearInterval(clock); clock = 0; }
};
