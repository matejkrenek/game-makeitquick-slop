// The pages after a game. `over`: how it ended, who did what and what it brought, for a duel, 2 v 2, free for all (duel-over), zombies (arena-over), assembly and the tutorial. `films`: the replays of a match or of a zombie game as pictures (duel-films, arena-films), a click plays one and the arrow in its corner saves it.
// What they show is in the data of the stage: data.table as duel/board.js wants it, data.films as duel/finale.js and arena/reels.js make them
import { tr } from '../lang/index.js';
import { avatar } from '../ui/avatars.js';
import { esc, number, t } from './kit.js';
import { gun, signs } from './pause.js';
import { taken } from './taken.js';

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500 20 12 7 19.500z"/></svg>', SAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m-5-4.500 5 5 5-5M4.500 20.500h15" fill="none" stroke="currentColor" stroke-width="2.600"/></svg>';
const said = value => esc(typeof value === 'number' ? number(value) : value);

// ---- Who did what
const DUEL = [['Points', 'points'], ['Kills', 'kills'], ['Deaths', 'deaths']], CROWD = [['Score', 'score'], ['Kills', 'kills'], ['Headshots', 'heads'], ['Falls', 'falls']];
const row = (one, columns, first) => `<tr class="${one.me ? 'me' : ''} ${first ? 'first' : ''}"><th scope="row"><canvas class="face" width="96" height="96" data-mask="${esc(one.mask ?? '')}"></canvas>${esc(one.name)}</th>${columns.map(([, what]) => `<td>${said(one[what] ?? 0)}</td>`).join('')}</tr>`;
const head = (columns, name = '') => `<tr><th scope="col">${esc(name)}</th>${columns.map(([title]) => `<th scope="col">${t(title)}</th>`).join('')}</tr>`;
function table({ sides, teams }, columns) {
  const most = Math.max(...sides.map(s => s.points ?? 0));
  if (!teams) return `<table class="men"><thead>${head(columns)}</thead><tbody>${sides[0].men.map((m, i) => row(m, columns, !i)).join('')}</tbody></table>`;
  return `<table class="men"><thead>${head(columns)}</thead>${sides.map(s => `<tbody><tr class="side ${s.points === most ? 'first' : ''}"><th scope="rowgroup">${esc(s.name)}</th><td>${number(s.points)}</td><td></td><td></td></tr>${s.men.map(m => row(m, columns)).join('')}</tbody>`).join('')}</table>`;
}
const brass = ({ earned }) => ['brass', 'Brass from this game', `+${number(earned)}`];
// With others: who begins the next game, or that they have left
const LOST = ['failed', 'left', 'page'], company = d => !d.net ? '' : d.guest && !LOST.includes(d.net) ? 'Waiting for the host to play again' : d.friend;
const page = (title, note, right, lost = false, more = '') => `<header class="fate ${lost ? 'lost' : ''} ${title.length > 18 ? 'long' : ''}"><h2>${esc(title)}</h2>${note ? `<p>${esc(t(note))}</p>` : ''}${more ? `<p class="next" role="status">${esc(t(more))}</p>` : ''}</header><section class="sums">${right}</section>`;
const none = value => value === 'none' ? '–' : t(value);

// The number of Hits is a text such as '42 %'
function duel(data) {
  const share = parseFloat(data.accuracy);
  return page(t(data.result), '', `${data.table ? table(data.table, DUEL) : ''}${signs([['heads', 'Headshots', data.heads], ['aim', 'Hits', none(data.accuracy), (share || 0) / 100], ['combo', 'Best combo', none(data.combo)], brass(data)], 2)}`, !data.won, company(data));
}
// The best score belongs to who plays alone
function arena(data) {
  const men = data.table?.sides[0].men ?? [], rest = [['boss', 'Bosses down', data.bosses], ['level', 'Level', data.level], ['round', 'Furthest wave here', data.furthest]];
  const numbers = men.length > 1 ? signs([brass(data), ...rest], 2) : signs([data.fresh ? ['best', 'New best score', data.score] : ['best', 'Best score here', data.best], brass(data)]) + signs(rest);
  return page(t(data.result), tr('Wave {0}', data.wave), `${data.table ? table(data.table, CROWD) : ''}${numbers}${taken(data.levels)}`, true, company(data));
}
// The weapon that was put together looks as in the pause
const assembly = ({ shooter, ...data }) => page(t('It works'), '', `<div class="guns">${gun(shooter.carries[shooter.shown], 0, { held: 0 })}</div>` + signs([['time', 'Time', data.took], ['best', 'Best time', none(data.best)], ['aim', 'Holes in the paper', data.hits]]));
const tutorial = data => page(t('You are ready'), '', signs([['time', 'Time', data.took], ['steps', 'Lessons', data.learned]]));

// How each mode draws it and what can be done next. The click on `again` takes the mouse at once
const AGAIN = ['Play again', 'again', { now: true }], crates = data => ['Crates', 'crates', { count: data.shooter?.crates }], LEAVE = ['Main menu', 'menu'];
// Of players in a room only the host begins again, the others come with them. When the room is gone they may look for another one
const together = (data, more) => LOST.includes(data.net) ? [['Find a game', 'search'], ...more, ['Cancel', 'menu']] : [...data.guest ? [] : [AGAIN], ...more, ...data.guest ? [] : [['Change map', 'setup']], ['Cancel', 'menu']];
const replays = data => data.films?.length ? [['Replays', 'films']] : [];
const MODES = {
  'duel-over': [duel, data => data.net ? together(data, replays(data)) : [AGAIN, ...replays(data), crates(data), ['Change map', 'setup'], LEAVE]],
  'arena-over': [arena, data => data.net ? together(data, replays(data)) : [AGAIN, ...replays(data), crates(data), ['Change map', 'setup'], LEAVE]],
  'assembly-over': [assembly, data => [AGAIN, crates(data), ['Choose a weapon', 'pick'], LEAVE]],
  'tutorial-over': [tutorial, data => [AGAIN, crates(data), ['Choose a mode', 'modes'], LEAVE]]
};

// Pictures of players, once more a moment later while their sheet is on its way
function faces(box) { const all = [...box.querySelectorAll('.face')].filter(c => !avatar(c.getContext('2d'), c.dataset.mask || undefined, 0, 0, 96)); if (all.length && box.isConnected) setTimeout(faces, 200, box); }

let counted = null, clock = 0;   // the game whose brass was already counted up
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(page) {
  const { data } = page, it = page.box.querySelector('.signs img+span');
  if (!it || counted === data.table || calm()) return;
  counted = data.table;
  const from = performance.now(), whole = data.earned;
  const step = () => { const k = Math.min(1, (performance.now() - from) / 900); it.textContent = `+${number(Math.round(whole * (1 - (1 - k) ** 3)))}`; if (k < 1 && it.isConnected) requestAnimationFrame(step); };
  step();
}

export const over = {
  title: '', place: 'game', layout: 'l2', back: '',
  watch: data => [data.result, data.guest, data.friend, data.films?.length, data.earned, data.net, data.best, data.shooter?.crates].join('|'),
  draw(page) {
    const [draw, next] = MODES[page.id], { data } = page;
    page.box.innerHTML = draw(data);
    faces(page.box);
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
