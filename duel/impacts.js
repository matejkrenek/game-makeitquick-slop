// Show impacts: where exactly every bullet of a duel hit, whether something is seen there, and the shape or the part of a body that it met. For trying hitboxes on maps and fighters while playing.
// Players never get it, impacts.players.js is in their page instead of this file, and it works only with the editors (developer mode of the engine) and without friends.
//   The debug menu turns it on, N in a duel too. What the colours mean and how it is found: 3d/impacts.js of the engine
import { dev } from 'engine';
import { KINDS, createImpacts } from '../engine/3d/impacts.js';
import { PALE, keycap, write } from '../ui/draw.js';

const KEPT = 'show-impacts', LINES = 6, NEW = 1.5;   // in this browser, lines on the screen, s a mark on the screen has its words next to it
const PARTS = { pelvis: 'Hips', chest: 'Chest', head: 'Head', neck: 'Neck', arm: 'Upper arm', fore: 'Forearm', hand: 'Hand', thigh: 'Thigh', shin: 'Shin', foot: 'Foot' };

let on = false;
try { on = localStorage.getItem(KEPT) === '1'; } catch {}
export const showing = { get on() { return on; }, set on(yes) { on = yes; try { localStorage.setItem(KEPT, yes ? '1' : '0'); } catch {} } };

const cm = m => `${(m * 100).toFixed(1)} cm`, large = text => text[0].toUpperCase() + text.slice(1);
const partOf = name => { const [part, side] = name.split('_'); return (PARTS[part] ?? large(part)) + ({ L: ' left', R: ' right' }[side] ?? ''); };
// One mark in words
export function wordsOf({ kind, gap, surface, part, thick, through }) {
  if (kind === 'missed') return part ? `Through the body, no hitbox: ${partOf(part).toLowerCase()}, ${cm(thick)} deep` : 'Through what is seen, no hitbox';
  const what = part ? partOf(part) : large(surface), where = gap === null ? 'nothing seen there' : Math.abs(gap) < 0.001 ? 'exact' : `${cm(Math.abs(gap))} ${gap > 0 ? 'before' : 'behind'} what is seen`;
  return `${what}: ${where}${through ? `, went ${cm(thick)} through` : ''}`;
}

export function createShowing({ shooter }) {
  let impacts = null, fighters = null, body = null, place = null, alone = true, told = [], time = 0;
  const live = () => dev.on && on && alone;

  // main = shots of the player
  function hears(by, own, main) {
    by.each(gun => {
      const before = gun.onStruck;   // a grenade goes off there
      gun.onStruck = hit => {
        before?.(hit);
        if (!live() || !impacts || body.targets.includes(hit.object)) return;   // the own body is seen without its head, so there is nothing to compare
        const mine = impacts.add(hit, { main, own: own() });
        if (main) told = [...told, ...mine.map(one => ({ one, at: time }))].slice(-LINES);
      };
    });
  }
  const shown = {
    actions: { showImpacts: ['KeyN'] },
    // Once everything of the duel is there. all() = every fighter but the player, own = the body of the player, map() = the place now
    join(s, { all, own, map }) {
      fighters = all; body = own; place = map;
      impacts = createImpacts(s.scene, { place: () => ({ scene: place().scene, targets: place().old }), figures: () => fighters().map(f => f.figure) });
      hears(shooter, () => body, true);
    },
    // Bullets of one more fighter
    follow(fighter) { hears(fighter.shooter, () => fighter.figure, false); },
    moved() { told = []; impacts?.moved(); },
    clear() { told = []; impacts?.clear(); },
    // Once a picture. fights = the player is in the map now, not in a replay or a menu
    frame(dt, s, { fights, friends }) {
      if (!impacts) return;
      alone = !friends; time += dt;
      if (dev.on && alone && fights && shooter.pressed(s, 'showImpacts')) { showing.on = !on; shown.clear(); }
      if (impacts.root.visible = live() && fights) impacts.frame(s.eyes ?? s.person.camera, dt);
    },
    paint(g, w, h) {
      if (!live() || !impacts?.root.visible) return;
      const wide = 212, x = w - wide - 10, line = 10, rows = told.slice().reverse();
      let y = 60;
      g.fillStyle = 'rgba(12,15,13,.66)'; g.beginPath(); g.roundRect(x - 5, y - 8, wide + 10, 28 + rows.length * line, 3); g.fill();
      keycap(g, 'N', x, y); write(g, 'Impacts', x + 16, y, { shadow: false }); y += 11;
      let at = x;
      for (const [kind, text] of [['exact', 'exact'], ['near', 'to 8 cm'], ['off', 'nothing seen'], ['missed', 'no hitbox']]) { write(g, text, at, y, { color: KINDS[kind], shadow: false }); at += 10 + text.length * 4.5; }
      y += 11;
      for (const { one, at: when } of rows) { write(g, wordsOf(one), x, y, { color: time - when < NEW ? KINDS[one.kind] : PALE, shadow: false }); y += line; }
    }
  };
  return shown;
}
