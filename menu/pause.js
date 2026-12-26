// The menu during a game, the same in every mode: the game is blurred behind it, on the left are words under each other as on the home page, on the right what the player carries and how the game goes. Settings and the loadout are pages of their own.
// What is here depends on the end of the id: 'arena-away' is the pause of the zombies. With friends the game goes on meanwhile, data.standing says so
import { BARE, NAMES } from '../ui/loadout.js';
import { LISTS } from '../ui/settings.js';
import { tr } from '../lang/index.js';
import { esc, pic, t } from './kit.js';
import { CROWD, DUEL, pair, stats, table } from './over.js';
import { taken } from './taken.js';

const alone = d => d.begun && !d.net;
// Words of a place between Controls and Main menu: [text, what it does, when]. What is wanted less is a small button on the right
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
  return packs ? `<button class="slab gun ${now}" data-f="gun-${i}" data-do="gun" data-i="${i}" title="${esc(t('Loadout'))}">${inside}</button>` : `<div class="slab gun ${now}">${inside}</div>`;
}

// How the game goes, by places: [heading, HTML]
const GOES = {
  duel(d) {
    const all = d.sofar(), sides = all.teams ? all.sides : all.sides[0].men, two = sides.length === 2 && !all.teams && [...sides].sort((a, b) => b.me - a.me);
    return [d.place, (two ? pair({ score: two.map(m => m.points), names: two.map(m => m.name) }) : table(all, DUEL)) + stats([['Round', d.round], ['Points to win', d.goal], ['Headshots', d.heads], ['Shots', d.shots]])];
  },
  arena(d) {
    const { sides: [{ men }] } = d.sofar();
    return [d.round, (men.length > 1 ? table({ sides: [{ men }] }, CROWD) : '') + stats([['Wave', d.wave], ...men.length > 1 ? [] : [['Score', d.score], ['Kills', d.kills], ['Headshots', d.heads]], ['Bosses down', d.bosses]])];
  },
  range: d => ['', stats([['Holes in the paper', d.holes]])],
  assembly: d => [d.chapter, stats([['Step', `${Math.max(1, d.steps.filter(at => at <= d.at).length)} / ${d.steps.length}`]])],
  tutorial: ({ lesson: { now, at, count } }) => [now?.name ?? '', stats([['Lessons', `${at} / ${count}`]])]
};

let copied = false, clock = 0;
export const pause = {
  title: d => t(d.standing || 'Paused'), place: 'game', layout: 'l2', back: 'continue',
  watch: d => JSON.stringify([d.begun, d.guest, d.calls, d.trades, d.swap, d.standing, d.shooter.shown, d.shooter.carries, d.levels?.level, d.levels?.taken?.map(one => [one.id, one.level]), copied,
    d.round, d.wave, d.place, d.goal, d.sofar?.().sides.map(s => [s.points, s.men.map(m => [m.name, m.points, m.score, m.kills, m.deaths, m.heads, m.falls])])]),
  draw(page) {
    // The mouse can be taken only by the click itself
    page.words(wordsOf(page.id, page.data).map(([text, act]) => [t(text), act, { now: !WAITS.includes(act) }]));
    const { box, id, data: d } = page, place = placeOf(id), packs = PACKS.includes(place), ups = place === 'arena' ? taken(d.levels) : '', { carries, shown: held } = d.shooter, [title, goes] = GOES[place](d);
    const tight = d.sofar?.().sides.flatMap(s => s.men).length > 2 || carries.length > 2 || d.levels?.taken?.length > 20;
    const small = [
      d.calls && `<button class="code" data-f="code" data-do="code" aria-label="${esc(`${t('Code for a friend')} ${d.calls}`)}"><span>${esc(copied ? t('Copied') : t('Code for a friend'))}</span><b>${esc(d.calls)}</b></button>`,
      place === 'duel' && d.trades && `<button data-f="trade" data-do="trade">${esc(t(d.swap))}</button>`,
      ...(SMALL[place] ?? []).filter(([, , when]) => !when || when(d)).map(([text, act]) => `<button data-f="${act}" data-do="${act}">${esc(t(text))}</button>`)
    ].filter(Boolean).join('');
    box.innerHTML = `${small ? `<div class="calls">${small}</div>` : ''}${place === 'tutorial' ? '' : `<div class="guns ${tight ? 'tight' : ''}">${carries.map((one, i) => gun(one, i, { held, packs, tight })).join('')}</div>`}${title ? `<h3>${esc(t(title))}</h3>` : ''}${goes}${ups ? `<h3>${esc(t('Upgrades, level {0}', d.levels.level))}</h3>${ups}` : ''}`;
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
