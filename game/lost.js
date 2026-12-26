// What is wrong with the graphics card and what the player can do about it. The card can take the picture away from the page at any time, `lost` in 3d/picture.js of the engine. Mostly it comes back by itself in a moment. When it does not, the player would only see an empty page behind the HUD, so this says what happened and what helps.
// The browser may also draw without the card, after it failed several times or when it is not allowed to use it. The game is hardly playable then, so it says that once, in the menu.
//   createLost(root, () => stage)   the stage that is seen now, or nothing
import { tr } from '../lang/index.js';
import { VERSION } from '../ui/changes.js';

const PATIENCE = 4000, EVERY = 500;   // ms without a picture before it says something, ms between two looks
const CSS = `
.ds-lost{position:absolute;inset:0;z-index:6;display:grid;place-content:center;justify-items:center;gap:1em;padding:2em;box-sizing:border-box;background:#0d0f0e;color:#e6e4d8;font:500 max(16px,1.1vw)/1.45 Jost,sans-serif;text-align:center}
.ds-lost h2{margin:0;font:italic 800 2.4em/1.1 Jost,sans-serif;text-transform:uppercase}
.ds-lost p{margin:0;max-width:38em}
.ds-lost button{padding:.5em 1.4em;border:0;background:#e6e4d8;color:#10120f;font:italic 800 1.3em/1.2 Jost,sans-serif;cursor:pointer}
.ds-lost button:hover,.ds-lost button:focus-visible{background:#e5523f;color:#fff;outline:0}
.ds-lost small{opacity:.6}`;

export function createLost(root, stageOf) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  let el = null, since = 0, warned = false;
  const line = (tag, text) => { const one = document.createElement(tag); one.textContent = text; return one; };
  // Only for whoever repairs the game: shaders made + those still being made, pictures sent, pictures drawn before it fell
  const did = fell => fell ? [`${fell.programs - fell.undone}+${fell.undone} P`, `${fell.megabytes} MB`, `${fell.frames} F`] : [];
  const about = stage => { const { w, h } = stage.picture.size; return line('small', [stage.picture.card, `${w} × ${h}`, stage.quality, stage.data.sofar?.()?.map, VERSION, ...did(stage.picture.fell)].filter(Boolean).join(' · ')); };
  function push(text, does) { const button = line('button', tr(text)); button.onclick = does; return button; }
  function open(stage, title, text, button) {
    el = document.createElement('div');
    el.className = 'ds-lost';
    el.setAttribute('role', 'alertdialog');
    el.append(line('h2', tr(title)), ...[text].flat().map(one => line('p', tr(one))), button, about(stage));
    root.append(el);
    if (document.pointerLockElement) document.exitPointerLock();
    button.focus();
  }
  // A stage that runs asks before the page closes
  const gone = stage => open(stage, 'The picture is gone', ['The graphics of the browser failed. Close other games, videos and tabs and press F5.', 'If it comes again, close the whole browser and open it again.'], push('Reload the game', () => { stage.stop(); location.reload(); }));
  function slow(stage) {
    open(stage, 'The game runs without your graphics card', ['The browser stopped using it, so the game will be very slow. Close the whole browser, all of its windows, and open it again.', 'If that does not help, turn on graphics acceleration in the settings of the browser, under System.'], push('Play anyway', () => { el?.remove(); el = null; }));
    el.dataset.slow = '';
  }
  setInterval(() => {
    const stage = stageOf(), lost = !!stage?.picture.lost && !document.hidden;
    if (!lost) {
      since = 0;
      if (el && !('slow' in el.dataset)) { el.remove(); el = null; }
      if (!el && !warned && stage?.loop.running && stage.ui.screen.startsWith('menu')) { warned = true; if (stage.picture.software) slow(stage); }
      return;
    }
    if (el && 'slow' in el.dataset) { el.remove(); el = null; }
    since ||= performance.now();
    if (!el && performance.now() - since > PATIENCE) gone(stage);
  }, EVERY);
}
