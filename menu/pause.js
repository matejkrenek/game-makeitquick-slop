// The menu during a game, the same in every mode: the game is blurred behind it, on the left are words under each other as on the home page, on the right what the player carries and how the game goes. Settings and the loadout are pages of their own.
// What is here depends on the end of the id: 'arena-away' is the pause of the zombies. With friends the game goes on meanwhile, data.standing says so
import { MAPS as DEAD, pictureOf as pictureOfDead } from '../arena/maps/list.js';
import { MAPS, pictureOf } from '../duel/maps/list.js';
import { BARE, NAMES } from '../ui/loadout.js';
import { tr } from '../lang/index.js';
import { esc, number, pic, t } from './kit.js';
import { signs, view } from './signs.js';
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
function gun({ id, name, on, skins }, i, { held, packs, tight }) {
  const skin = skins.length > 1 ? tr('{0} skins', skins.length) : skins[0], parts = [...on, ...skin ? [['finish', skin]] : []];
  const rows = tight ? `<small>${esc(parts.filter(([, it]) => it).map(([, it]) => t(it)).join(' · '))}</small>` : parts.map(([what, it]) => `<small class="${it ? '' : 'bare'}"><i>${esc(t(NAMES[what]))}</i><em>${esc(t(it ?? BARE[what]))}</em></small>`).join('');
  const inside = `${pic(id, tight ? 12 : 11.5, tight ? 4.4 : 6)}<span><b>${esc(t(name))}</b>${rows}</span>`, now = i === held ? 'held' : '';
  return packs ? `<button class="gun ${now}" data-f="gun-${i}" data-do="gun" data-i="${i}" title="${esc(t('Loadout'))}">${inside}</button>` : `<div class="gun ${now}">${inside}</div>`;
}

// ---- How the game goes, only a few numbers: the score is on the HUD, the table of players is on its key (Tab)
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
  watch: d => JSON.stringify([d.begun, d.guest, d.calls, d.trades, d.swap, d.standing, d.shooter.shown, d.shooter.carries, d.levels?.level, d.levels?.taken?.map(one => [one.id, one.level]), copied,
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
    box.innerHTML = `<div class="guns ${tight ? 'tight' : ''}">${carries.map((one, i) => gun(one, i, { held, packs, tight })).join('')}</div>${GOES[place](d)}${ups ? `<h3>${esc(t('Upgrades'))}</h3>${ups}` : ''}`;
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
