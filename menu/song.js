// The song in the corner of the menu: its picture, name and author. What it can do comes over it with the mouse or a focus. The player of the pauses (ui/player.js) does the same
import { music } from '../game/music.js';
import { coverOf } from '../ui/cover.js';
import { DOES } from '../ui/player.js';
import { settings } from '../ui/settings.js';
import { language } from '../lang/index.js';
import { esc, t } from './kit.js';

const SHAPES = {
  play: 'M14 7 41 24 14 41Z', stop: 'M9 9H39V39H9Z', back: 'M7 8H15V21L40 8V40L15 27V40H7Z', next: 'M41 8H33V21L8 8V40L33 27V40H41Z', add: 'M19 6H29V19H42V29H29V42H19V29H6V19H19Z', drop: 'M6 19H42V29H6Z',
  shuffle: 'M5 12H15L27 31H33V25L44 34.500 33 44V38H23L11.500 19H5ZM5 31H11L14 26 18 32.500 15 38H5ZM33 4 44 13.500 33 23V18H28L25.500 22 21.500 15.500 24 11H33Z'
};
const icon = name => `<svg viewBox="-2 -2 52 52" aria-hidden="true"><path d="${SHAPES[name]}"/></svg>`;
const button = (id, text, does, shape = id) => `<button data-song="${does}" id="song-${id}" title="${esc(text)}" aria-label="${esc(text)}">${icon(shape)}</button>`;

export function createSong(box) {
  let now = '', drawn = null, held = false;
  function draw() {
    const { song, playing, note } = music, link = song.own ? '' : t(song.about) ?? t('{0}, song page', song.licence);
    box.innerHTML = `<button id="cover" data-song="play" aria-label="${esc(playing ? t('Stop music') : t('Play music'))}"><canvas id="art" width="192" height="192"></canvas><b>${icon(playing ? 'stop' : 'play')}</b></button>
      <div id="tune"><div id="song"><b>${esc(song.title)}</b>${song.page && !note ? `<button data-song="page" title="${esc(link)}">${esc(song.by)}</button>` : `<small>${esc(note ? t(note) : song.by || t('Unknown author'))}</small>`}</div>
      <div id="more">${button('back', t('Previous song'), 'back')}${button('next', t('Next song'), 'next')}${button('shuffle', t('Songs change by themselves'), 'shuffle')}<button id="loud" role="slider" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(t('Music'))}" title="${esc(t('Music'))}"></button>${button('add', t('Add your own song'), 'add')}${song.own ? button('drop', t('Remove'), 'page') : ''}</div></div>`;
    box.classList.toggle('quiet', !playing);
    box.querySelector('#song-shuffle').setAttribute('aria-pressed', !!music.shuffle);
    drawn = null;
  }
  const loud = e => { const r = box.querySelector('#loud').getBoundingClientRect(); settings.set('music', Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); };
  box.addEventListener('pointerdown', e => { if (e.target.id === 'loud') { held = true; box.setPointerCapture(e.pointerId); loud(e); } });
  box.addEventListener('pointermove', e => { if (held) loud(e); });
  for (const end of ['pointerup', 'pointercancel']) box.addEventListener(end, () => { held = false; });
  return {
    does: name => DOES[name](),
    // Only the slider wants arrows
    key(e) {
      const by = e.target.id === 'loud' && { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key];
      if (by) settings.set('music', Math.max(0, Math.min(1, settings.now.music + by)));
      return !!by;
    },
    frame() {
      const { song, playing, note, shuffle } = music, state = [language.id, song.id, song.title, playing, note, shuffle].join('|');
      if (state !== now && !held) {
        const focus = box.contains(document.activeElement) && document.activeElement.id;
        now = state; draw();
        if (focus) box.querySelector('#' + focus)?.focus({ preventScroll: true });
      }
      const p = coverOf(song), bar = box.querySelector('#loud'), v = Math.round(settings.now.music * 100);
      if (p !== drawn) { const g = box.querySelector('#art').getContext('2d'), w = p.naturalWidth || p.width, h = p.naturalHeight || p.height, cut = Math.min(w, h); drawn = p; g.drawImage(p, (w - cut) / 2, (h - cut) / 2, cut, cut, 0, 0, 192, 192); }
      if (bar.ariaValueNow !== String(v)) { bar.ariaValueNow = v; bar.style.setProperty('--v', v + '%'); }
    }
  };
}
