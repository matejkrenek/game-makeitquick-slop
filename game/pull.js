// Into a game that somebody else has begun. The browser gives the mouse only to a click, and nobody has clicked here just now: the game goes on at once and a line asks for the click until the mouse is caught
//   pull(stage, 'duel')   // id = the live screen
import { tr } from '../lang/index.js';

export function pull(stage, id) {
  if (navigator.userActivation?.isActive) { stage.enter(id); if (stage.ui.screen === id) return; }
  stage.show(id);
  const { paper } = stage, free = () => !paper.requestPointerLock || document.pointerLockElement === paper;
  // Some browsers give it back without a click when it was the game that let it go
  try { Promise.resolve(paper.requestPointerLock?.()).catch(() => {}); } catch {}
  if (free() || ['touch', 'pad'].includes(stage.input.way)) return;
  const line = document.createElement('p'), off = new AbortController();
  line.textContent = tr('Click to play');
  line.setAttribute('role', 'status');
  line.style.cssText = 'position:absolute;left:50%;top:62%;translate:-50% 0;margin:0;padding:.35em 1em .45em;background:#0a100ad9;color:#e6e4d8;font:italic 800 clamp(16px,2.2vw,34px)/1.1 Jost,sans-serif;text-transform:uppercase;pointer-events:none;z-index:2';
  paper.parentElement.append(line);
  const over = () => { line.remove(); off.abort(); clearInterval(clock); };
  const clock = setInterval(() => { if (free() || stage.ui.screen !== id || !stage.loop.running) over(); }, 200);
  paper.addEventListener('pointerdown', over, { signal: off.signal });
}
