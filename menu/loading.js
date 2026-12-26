// What covers the game while a mode is made: a picture of its map, its name whose letters go over one after another, as the U of the logo, and a word that it loads. It shows only when the wait is longer than a moment.
//   const cover = createLoading(root); cover.open('arena'); … cover.close();   id of ui/modes.js, a map it is played on may be the second one
//   waiting(text) = HTML of a text that waits, for a button or a line anywhere in the menu. It needs createLoading() for its style
// How long a mode takes nobody knows, so there is no bar that would only pretend. Everything that moves is a transform, so it goes on smoothly while the code is busy with the map
import { hurry } from 'engine';
import { tr } from '../lang/index.js';
import { MAPS, pictureOf } from '../duel/maps/list.js';
import { MAPS as DEAD, pictureOf as deadOf } from '../arena/maps/list.js';
import { MODES } from '../ui/modes.js';
import { settings } from '../ui/settings.js';

const PATIENCE = 180, LEAVE = 260;   // ms before it comes, and of its end
const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 2 -.6'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E\")";
const CSS = `
.ds-load{position:absolute;inset:0;z-index:4;overflow:hidden;container-type:size;background:#0d0f0e;color:#e6e4d8;font:italic 800 1em/1 Jost,sans-serif;user-select:none;cursor:default;--w:min(100cqw,177.778cqh);animation:load-come .16s both}
.ds-load.gone{pointer-events:none;opacity:0;transition:opacity ${LEAVE}ms ease-in}
.ds-load>*{position:absolute}
.ds-load .shot{inset:0;filter:saturate(.7) contrast(1.06);animation:load-near 14s ease-out both}
.ds-load .shot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s}
.ds-load .shot img.here{opacity:1}
.ds-load .shade{inset:0;background:linear-gradient(0deg,#0a120bf0,#0a120b00 46%),radial-gradient(120% 110% at 60% 40%,#0a100a00 45%,#0a100ab8)}
.ds-load .grain{inset:0;background:${GRAIN};mix-blend-mode:overlay;opacity:.15}
.ds-load .what{left:calc(.0375*var(--w));bottom:calc(.05*var(--w))}
.ds-load .map{display:table;position:relative;isolation:isolate;margin:0 0 calc(.012*var(--w)) .5em;padding:.36em .75em;font-size:max(11px,calc(.0105*var(--w)));color:#e6e4d8}
.ds-load .map::before{content:"";position:absolute;inset:0;z-index:-1;background:#10120fe6;transform:skewX(-9deg)}
.ds-load .mode{font-size:max(44px,calc(.1*var(--w)));text-transform:uppercase;letter-spacing:.005em;white-space:nowrap;text-shadow:.006em .004em #1f241c,.012em .007em #474d40,.02em .011em #474d40,.028em .015em #474d40,.036em .019em #474d40,.044em .023em #474d40,.052em .027em #474d40,.06em .031em #474d40,.066em .034em #1f241c,.08em .07em .09em #060a06a0}
.ds-load .state{right:calc(.0375*var(--w));bottom:calc(.062*var(--w));font-size:max(15px,calc(.0235*var(--w)));color:#e5523f;text-shadow:.03em .05em .1em #060a06cc}
@container(max-aspect-ratio:1/1){.ds-load .mode{font-size:13cqw}.ds-load .what{bottom:14cqh}.ds-load .state{right:auto;left:3.75cqw;bottom:6cqh;font-size:5cqw}}
.ds-wait i{display:inline-block;font-style:inherit;white-space:pre;transform-origin:50% 56%;animation:load-over 3.2s cubic-bezier(.3,.6,.25,1) infinite;animation-delay:calc(.3s + .1s*var(--i))}
@keyframes load-over{0%{transform:none}7%{transform:translateY(-.07em) rotate(-190deg)}15%,100%{transform:rotate(-360deg)}}
@keyframes load-come{from{opacity:0}}
@keyframes load-near{to{transform:scale(1.07)}}
@media(prefers-reduced-motion:reduce){.ds-wait i,.ds-load .shot{animation:none}}`;

const esc = text => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const waiting = text => `<span class="ds-wait" role="img" aria-label="${esc(text)}">${[...String(text)].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${esc(c)}</i>`).join('')}</span>`;

// Two pictures of the same: a small one that is here at once and a sharp one for the whole screen, which goes over it once it is here. Maps have both in the folder big beside those of the menu, taken from where the map looks best (tools/ui/covers.mjs)
const pairOf = (mode, place) => {
  const url = place?.picture ?? new URL(`../ui/modes/${mode}.webp`, import.meta.url).href, big = url.replace(/([^/]+)\.\w+$/, 'big/$1');
  return { small: place ? big + '-soft.webp' : url, sharp: big + '.webp' };
};
const fetchBoth = (mode, map) => { const { small, sharp } = pairOf(mode, placeOf(mode, map)); new Image().src = small; new Image().src = sharp; };

// The map a mode begins on: { name, picture }, null = it has none or nobody knows it yet, such as Random
function placeOf(mode, map) {
  if (mode === 'arena') { map ??= settings.now.undead; return DEAD[map] ? { name: DEAD[map].name, picture: deadOf(map) } : null; }
  if (mode !== 'free' && mode !== 'teams') return null;
  map ??= settings.now.map;
  return MAPS[map] ? { name: MAPS[map].name, picture: pictureOf(map) } : null;
}

export function createLoading(root) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  let el = null, timer = 0, on = false;
  function show(mode, map) {
    const place = placeOf(mode, map), own = el = document.createElement('div'), { small, sharp } = pairOf(mode, place);
    el.className = 'ds-load';
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="shot"></div><div class="shade"></div><div class="grain"></div><div class="what">${place ? `<div class="map">${esc(tr(place.name))}</div>` : ''}<div class="mode">${waiting(tr(MODES.find(m => m.id === mode)?.name ?? ''))}</div></div><div class="state">${esc(tr('Loading…'))}</div>`;
    let over = false;
    for (const src of [sharp, small]) {
      const picture = new Image(), best = src !== small;
      picture.alt = ''; picture.src = src;
      picture.decode().then(() => {
        if (over && !best) return;   // the sharp one was faster
        over ||= best;
        own.firstChild.append(picture); picture.offsetWidth; picture.classList.add('here');
      }, () => {});   // without a picture it stays dark
    }
    root.append(el);
  }
  return {
    open(mode, map) { this.close(); hurry(on = true); fetchBoth(mode, map); timer = setTimeout(show, PATIENCE, mode, map); },
    close() {
      clearTimeout(timer);
      if (on) hurry(on = false);   // nothing moves under the cover, so the map may take all of the time
      const old = el;
      el = null;
      if (!old) return;
      old.classList.add('gone');
      setTimeout(() => old.remove(), LEAVE);
    },
    // Pictures of the maps that are chosen, so that they are here when a mode opens. Once the menu is there, never before
    warm() { for (const mode of ['arena', 'free']) fetchBoth(mode); }
  };
}
