// Kinds of elements over the running game: health and rounds at the bottom, the wave at the top, weapons.
// They read data.shooter (range/shooter.js) and plain values of the place: hp, max_hp, wave, left, score, plate
import { FINISH, trickOf } from '../arena/combo.js';
import { GUARD, guardOf } from '../arena/guard.js';
import { paintBoard } from '../duel/board.js';
import { tr } from '../lang/index.js';
import { LIME, PALE, RED, WARM, capWidth, fitText, keycap, lift, flat, measure, silhouette, write } from './draw.js';
import { keys } from './keys.js';
import { smallIcons } from './levels.js';

const DARK = 'rgba(0,0,0,.45)', PLATE = 'rgba(12,15,13,.8)', { max, min, round } = Math;
const grouped = n => String(round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');   // toLocaleString() would stop the picture when it is first asked

// The combo looks the same in the new HUD, so it has fonts and colours of its own
const GREEN = '#c9ff5e', ORANGE = '#ffb26b', CRIMSON = '#ff5a3d', LIGHT = '#e9efe6';
// Numbers `k` times as large, from the left
function large(g, text, x, y, k, color) { g.save(); g.translate(x, y); g.scale(k, k); write(g, text, 0, 0, { font: 'combo-num', color }); g.restore(); }

// Somebody's health in one line with the name, y = its middle. lost = what they had a moment ago
export function life(g, { name, hp, whole, lost = hp }, x, y, w) {
  const now = max(0, hp / whole), color = now <= 0.3 ? RED : PALE;
  g.save(); if (!now) g.globalAlpha *= 0.5;
  write(g, fitText(name, 'small', w - 20), x, y - 3, { shadow: false, raw: true });
  if (hp > 0) write(g, Math.ceil(hp), x + w, y - 3, { font: 'digits', align: 1, color, shadow: false });
  g.fillStyle = 'rgba(233,239,230,.2)'; g.fillRect(x, y + 5, w, 1.8);
  g.fillStyle = RED; g.fillRect(x, y + 5, w * min(1, max(now, lost / whole)), 1.8);
  g.fillStyle = color; g.fillRect(x, y + 5, w * now, 1.8);
  g.restore();
}

export const elements = {
  'hud-health': {
    name: 'Health', size: [92, 30], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const now = data.hp / data.max_hp, right = b.x + b.w, low = now <= 0.3;
      // What was just lost stays for a moment and runs out
      m.wait = now < (m.last ?? now) - 0.004 ? 0.4 : max(0, (m.wait ?? 0) - dt); m.last = now;
      m.lost = m.wait > 0 ? max(m.lost ?? now, now) : max(now, (m.lost ?? now) - dt * 0.7);
      write(g, Math.ceil(data.hp), right, b.y + 11, { font: 'num', align: 1, color: low ? RED : PALE });
      g.fillStyle = DARK; g.fillRect(b.x, b.y + 25, b.w, 1.8);
      g.fillStyle = RED; g.fillRect(right - b.w * m.lost, b.y + 25, b.w * m.lost, 1.8);
      g.fillStyle = low ? RED : PALE; g.fillRect(right - b.w * now, b.y + 25, b.w * now, 1.8);
      for (let i = 0; i < (data.shields ?? 0); i++) { g.fillStyle = LIME; g.fillRect(right - 40 - i * 9, b.y + 7, 6, 5); g.beginPath(); g.moveTo(right - 40 - i * 9, b.y + 12); g.lineTo(right - 34 - i * 9, b.y + 12); g.lineTo(right - 37 - i * 9, b.y + 15.5); g.fill(); }   // hits the vest still stops
    }
  },
  // The boss of a floor, data.boss = { name, hp, whole }
  'hud-boss': {
    name: 'Boss', size: [220, 14], make: {}, props: [],
    draw(g, b, el, { data: { boss }, memory: m, dt }) {
      if (!boss) return;
      const now = max(0, boss.hp / boss.whole);
      if (m.name !== boss.name) Object.assign(m, { name: boss.name, lost: now, wait: 0 });
      m.wait = now < (m.last ?? now) - 0.001 ? 0.35 : max(0, m.wait - dt); m.last = now;
      if (!m.wait) m.lost = max(now, m.lost - dt * 0.4);
      write(g, boss.name, b.x + b.w / 2, b.y + 3, { align: 0.5, font: 'small', color: PALE });
      g.fillStyle = PLATE; g.fillRect(b.x, b.y + 9, b.w, 4);
      g.fillStyle = PALE; g.fillRect(b.x, b.y + 9, b.w * m.lost, 4);
      g.fillStyle = RED; g.fillRect(b.x, b.y + 9, b.w * now, 4);
    }
  },
  // Whom a player who fell watches, data.watched = { name, hp, max_hp }: their name and their health
  'hud-watched': {
    name: 'Whom one watches', size: [130, 30], make: {}, props: [],
    draw(g, b, el, { data, memory, dt }) {
      const { watched } = data;
      if (!watched) return;
      if (memory.name !== watched.name) { memory.name = watched.name; memory.last = memory.lost = undefined; }
      write(g, fitText(watched.name, 'text', b.w - 44), b.x, b.y + 13, { font: 'text', raw: true });
      elements['hud-health'].draw(g, b, el, { data: watched, memory, dt });
    }
  },
  // Rounds in the magazine as marks, the one in the chamber stands apart. After the line the rounds the player has beside it, or how many go into a magazine when they never run out
  'hud-rounds': {
    name: 'Rounds', size: [92, 30], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { count, chamber, full, magazine, drum, spare } = data.shooter.load, all = count + chamber, low = all <= full / 4, color = !all ? RED : low ? WARM : PALE;
      write(g, all, b.x, b.y + 11, { font: 'num', color });
      write(g, magazine ? `/ ${spare ?? full}` : 'no magazine', b.x + (all > 9 ? 27 : 16), b.y + 13, { font: 'text', color: spare === null || !magazine ? 'rgba(233,239,230,.75)' : !spare ? RED : spare < full ? WARM : 'rgba(233,239,230,.75)' });
      const gap = full > 20 ? 0.9 : 1.4, w = (b.w - 6 - gap * (full - 1)) / full;
      if (!drum) { g.fillStyle = chamber ? color : DARK; g.fillRect(b.x, b.y + 25, 3, 1.8); }
      for (let i = 0; i < full; i++) { g.fillStyle = i < count ? color : DARK; g.fillRect(b.x + 6 + i * (w + gap), b.y + 25, w, 1.8); }
    }
  },
  // Focus between health and rounds: how full it is, the key when it can be used, and over it what has just paid
  'hud-focus': {
    name: 'Focus', size: [44, 30], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { focus } = data.shooter, mid = b.x + b.w / 2;
      if (!focus || focus.free) return;
      const { full, who, left, said } = focus, own = who === 'me', now = own ? left : focus.energy;
      m.seen = own ? now : (m.seen ?? now) + (now - (m.seen ?? now)) * min(1, dt * 9);
      if (own || full) {
        const wide = measure('Focus', 'small'), key = keys.name('slow'), cap = own ? 0 : capWidth(key) + 3, x = mid - (wide + cap) / 2;
        if (!own) keycap(g, key, x, b.y + 13);
        write(g, 'Focus', x + cap, b.y + 13, { color: LIME });
      } else write(g, 'Focus', mid, b.y + 13, { align: 0.5, color: 'rgba(233,239,230,.85)' });
      g.fillStyle = DARK; g.fillRect(b.x, b.y + 25, b.w, 1.8);
      g.fillStyle = own || full ? LIME : PALE; g.fillRect(b.x, b.y + 25, b.w * m.seen, 1.8);
      said.forEach(({ text, age }, i) => {
        g.save();
        g.globalAlpha *= min(1, (1 - age) / 0.35) * (i ? 0.55 : 1);
        write(g, text, mid, b.y - 34 - i * 11 - 5 * min(1, age * 5), { align: 0.5, font: 'text', color: LIME });
        g.restore();
      });
    }
  },
  // The combo beside the sights: what the next kill is multiplied by, or against zombies how much less harm the player gets, how long it still counts, the last moves. After a kill the points
  'hud-combo': {
    name: 'Combo', size: [120, 72], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { combo, asked } = data.shooter;
      if (!combo || asked || data.board) return;   // cards of upgrades or the scoreboard are in its place
      const { paid, lost, on, times, left, moves, beat, risk, guards, harm } = combo, less = share => `−${Math.round(100 * share)} %`, worth = t => guards ? less(guardOf(t)) : `×${t.toFixed(1)}`, pop = t => 1 + 0.35 * max(0, 1 - t / 0.16) ** 2;
      if (paid) {
        const { age, points, kills } = paid;
        g.save(); g.globalAlpha *= min(1, (1 - age) / 0.25);
        large(g, `+${points}`, b.x, b.y + 12, 1.5 * pop(age * 2.2), GREEN);
        const under = [kills > 1 && tr('{0} kills', kills), paid.times > 1 && tr('combo ×{0}', paid.times.toFixed(1)), ...Object.entries(paid.by).map(([by, n]) => n > 1 ? `${n} ${tr(FINISH[by].many)}` : `${tr(FINISH[by].short)} ×${FINISH[by].times}`)].filter(Boolean).join('   ');
        if (under) write(g, under, b.x, b.y + 32, { font: 'combo' });
        g.restore();
        if (!data.wave && !data.goes) return;   // nothing else goes on after the last kill of a round
      }
      const y = b.y + (paid ? guards ? 55 : 46 : 0);
      if (!on) {
        if (lost?.repeated && !paid) {
          g.save(); g.globalAlpha *= min(1, (1.1 - lost.age) / 0.3); large(g, worth(lost.times), b.x, y + 12, 1.3, CRIMSON);
          g.fillStyle = CRIMSON; g.fillRect(b.x - 3, y + 11.5, 50 * min(1, lost.age / 0.12), 2);
          write(g, 'Repeated', b.x, y + 32, { font: 'combo', color: CRIMSON }); g.restore();
        } else if (lost && !paid) { g.save(); g.globalAlpha *= max(0, 1 - lost.age / 0.5) * 0.6; large(g, worth(lost.times), b.x, y + 12 + 14 * lost.age, 1.2, LIGHT); g.restore(); }
        return;
      }
      const color = times >= 3 ? ORANGE : times >= 2 ? GREEN : LIGHT;
      if (guards) write(g, 'Less damage', b.x, y - 5, { font: 'combo' });
      large(g, guards ? less(1 - harm) : worth(times), b.x, y + 12, (1.35 + 0.12 * min(4, times - 1)) * pop(beat), color);
      g.fillStyle = DARK; g.fillRect(b.x, y + 27, 64, 2.4);
      g.fillStyle = color; g.fillRect(b.x, y + 27, 64 * left, 2.4);
      if (risk) { const x = b.x + 70; write(g, tr('{0} again ends it', tr(risk)), x, y + 28, { font: 'combo', color: CRIMSON }); }
      moves.slice(-3).reverse().forEach(({ id, more }, i) => {
        g.save(); g.globalAlpha *= [1, 0.6, 0.35][i];
        const name = trickOf(id);
        write(g, name, b.x, y + 38 + i * 10.5, { font: 'combo' });
        if (more > 0) write(g, guards ? less(GUARD.each * more) : `+${more.toFixed(1)}`, b.x + measure(name, 'combo') + 5, y + 38 + i * 10.5, { font: 'combo-small', color });
        g.restore();
      });
    }
  },
  // All weapons with their keys, the one in the hand is bright
  'hud-weapons': {
    name: 'Weapons', size: [130, 100], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { list, shown, mode } = data.shooter, right = b.x + b.w, side = list.length > 1 ? 9 : 0;   // room for the key, one weapon has none
      let y = b.y + b.h;
      for (let i = list.length - 1; i >= 0; i--) {
        const on = i === shown, h = on ? 23 : 18;
        y -= h;
        g.save();
        g.globalAlpha *= on ? 1 : 0.5;
        if (list.length > 1) write(g, i + 1, right, y + h / 2, { align: 1 });
        lift(g);
        const w = silhouette(g, list[i].id, right - side, y + h / 2, on ? 50 : 30, on ? 19 : 13);
        flat(g);
        if (on || !w) write(g, list[i].name, right - side - 5 - w, y + h / 2 - (on && mode ? 4 : 0), { align: 1 });
        if (on && mode) write(g, mode, right - side - 5 - w, y + h / 2 + 5, { align: 1, color: 'rgba(233,239,230,.75)' });
        g.restore();
      }
    }
  },
  // A number with a word over and under it: text over, value = key of the number, under, both may have {keys}
  'hud-plate': {
    name: 'Plate', size: [66, 40], make: { over: '', value: '', under: '' }, props: [],
    draw(g, b, el, { data }) {
      const say = text => tr(text).replace(/\{(\w+)\}/g, (all, k) => data[k]);
      g.fillStyle = PLATE; g.fillRect(b.x, b.y, b.w, b.h);
      write(g, say(el.over), b.x + b.w / 2, b.y + 8, { align: 0.5, shadow: false, color: 'rgba(233,239,230,.8)' });
      write(g, data[el.value], b.x + b.w / 2, b.y + 20.5, { font: 'big', align: 0.5, shadow: false });
      write(g, say(el.under), b.x + b.w / 2, b.y + 33, { align: 0.5, shadow: false, color: 'rgba(233,239,230,.8)' });
    }
  },
  // More than two in a match: data.standings = [{ name, points, out, men }], who is out of this round is dark and crossed. men = with teams whether each of them stands
  'hud-standings': {
    name: 'Standings', size: [204, 42], make: { over: '', under: '' }, props: [],
    draw(g, { x, y, w, h }, el, { data }) {
      const many = data.standings?.length || 1, broad = max(w, many * 62), b = { x: x + (w - broad) / 2, y, w: broad, h };   // wider with more names
      const say = text => tr(text).replace(/\{(\w+)\}/g, (all, k) => data[k]), wide = b.w / many, soft = 'rgba(233,239,230,.8)';
      g.fillStyle = PLATE; g.fillRect(b.x, b.y, b.w, b.h);
      write(g, say(el.over), b.x + 8, b.y + 8, { shadow: false, color: soft }); write(g, say(el.under), b.x + b.w - 8, b.y + 8, { align: 1, shadow: false, color: soft });
      (data.standings ?? []).forEach(({ name: whole, points, out, men }, i) => {
        const name = fitText(whole, 'small', wide - 8 - (men?.length > 1 ? 18 : 0)), x = b.x + (i + 0.5) * wide;
        g.save(); if (out) g.globalAlpha *= 0.45;
        write(g, points, x, b.y + 21, { font: 'big', align: 0.5, shadow: false });
        write(g, name, x, b.y + 34, { align: 0.5, shadow: false, color: i ? soft : LIME, raw: true });   // the own side is always the first one
        if (men?.length > 1) men.forEach((up, k) => { g.fillStyle = up ? LIME : 'rgba(233,239,230,.25)'; g.beginPath(); g.arc(x + measure(name, 'small') / 2 + 7 + k * 6, b.y + 34, 2, 0, Math.PI * 2); g.fill(); });
        if (out) { const w = measure(name, 'small') + 6; g.fillStyle = RED; g.globalAlpha = 1; g.fillRect(x - w / 2, b.y + 33.6, w, 1); }
        g.restore();
      });
    }
  },
  // The score and what was added to it a moment ago
  'hud-score': {
    name: 'Score', size: [120, 16], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      if (data.score > (m.last ?? data.score)) { m.more = (m.time > 0 ? m.more : 0) + data.score - m.last; m.time = 1.6; }
      m.last = data.score; m.time = max(0, (m.time ?? 0) - dt);
      const text = grouped(data.score);
      write(g, text, b.x, b.y + 8, { font: 'big' });
      const x = b.x + 5 + text.length * 7.6;
      write(g, 'points', x, b.y + 9.5, { color: 'rgba(233,239,230,.75)' });
      if (m.time > 0) { g.globalAlpha *= min(1, m.time / 0.4); write(g, '+' + m.more, b.x, b.y - 6, { font: 'text', color: LIME }); }
    }
  },
  // Keys that are wanted right now: data.hints = [[key, what it does], ...], in the middle under the sights
  // The others in a game of zombies: { name, hp, whole, down, up: how far somebody got them up, level, weapon: in the hand, rounds: in it, spare: beside it, taken: upgrades as cards }
  // The end of a zombie game: what everybody did, data.table as duel/board.js wants it
  'menu-table': {
    name: 'Scoreboard at the end', size: [336, 128], make: {}, props: [],
    draw(g, b, el, { data: { table } }) { if (table) paintBoard(g, b.w, b.h, { ...table, wide: b.w, at: [b.x, b.y] }); }
  },
  'hud-mates': {
    name: 'Friends', size: [104, 150], make: {}, props: [],
    draw(g, b, el, { data }) {
      let y = b.y + 8;
      for (const m of data.mates ?? []) {
        life(g, m, b.x, y, b.w);
        if (m.down) {
          write(g, 'down', b.x + b.w, y - 3, { align: 1, color: RED, shadow: false });
          g.fillStyle = LIME; g.fillRect(b.x, y + 5, b.w * min(1, m.up), 1.8);
        }
        write(g, m.rounds, b.x, y + 14, { font: 'digits', color: m.rounds ? PALE : RED, raw: true });
        write(g, `/ ${m.spare}`, b.x + 14, y + 14, { color: m.spare ? 'rgba(233,239,230,.75)' : RED, raw: true });
        write(g, tr('Level {0}', m.level), b.x + 53, y + 14, { align: 0.5, raw: true });
        if (m.weapon) { lift(g); silhouette(g, m.weapon, b.x + b.w, y + 14, 30, 10); flat(g); }
        y += 22;
        y += smallIcons(g, m.taken, b.x, y, b.w) + 13;
      }
    }
  },
  'hud-hints': {
    name: 'Keys wanted', size: [300, 14], make: { load: true }, props: [],
    draw(g, b, el, { data }) {
      const all = [...(el.load !== false && data.shooter.empty ? [data.shooter.out ? ['', 'Out of rounds'] : [keys.name('load'), 'Load']] : []), ...(data.hints ?? [])].map(([key, text]) => [key, tr(text)]), widths = all.map(([key, text]) => (key ? capWidth(key) + 4 : 0) + text.length * 4.1);
      let x = b.x + b.w / 2 - (widths.reduce((a, w) => a + w, 0) + 12 * (all.length - 1)) / 2;
      all.forEach(([key, text], i) => { const w = key ? keycap(g, key, x, b.y + 7) + 4 : 0; write(g, text, x + w, b.y + 7); x += widths[i] + 12; });
    }
  }
};
// The name of a friend over the head, point = the middle of it. up = 0 to 1 while they are being got up, null = they stand
export function overHead(g, w, h, camera, { x: a, y: b, z: c }, name, up = null) {
  const e = camera.matrixWorldInverse.elements, p = camera.projectionMatrix.elements, at = b + (up === null ? 0.42 : 0.3), X = e[0] * a + e[4] * at + e[8] * c + e[12], Y = e[1] * a + e[5] * at + e[9] * c + e[13], Z = e[2] * a + e[6] * at + e[10] * c + e[14];
  if (Z > -0.05) return;
  const x = w / 2 + (X * p[0] + Z * p[8]) / -Z * w / 2, y = h / 2 - (Y * p[5] + Z * p[9]) / -Z * h / 2, color = up === null ? LIME : RED;
  g.save(); g.globalAlpha = Math.hypot(X, Y, Z) < 1.5 && up === null ? 0.35 : 0.9; g.fillStyle = color;
  g.beginPath(); g.moveTo(x - 3.5, y - 3); g.lineTo(x + 3.5, y - 3); g.lineTo(x, y + 1.5); g.fill();
  write(g, name, x, y - 9, { align: 0.5, color, raw: true });
  if (up > 0) { g.fillStyle = PLATE; g.fillRect(x - 20, y + 4, 40, 3); g.fillStyle = LIME; g.fillRect(x - 20, y + 4, 40 * min(1, up), 3); }
  g.restore();
}
// Edges of the picture while the time runs slower, deep = 0 to 1
export function slowed(g, w, h, deep) {
  if (deep < 0.01) return;
  const f = g.createRadialGradient(w / 2, h / 2, h * 0.38, w / 2, h / 2, w * 0.62);
  f.addColorStop(0, 'rgba(6,16,14,0)'); f.addColorStop(1, `rgba(6,16,14,${(0.62 * deep).toFixed(3)})`);
  g.fillStyle = f; g.fillRect(0, 0, w, h);
}

// Where to go: a mark over a place in the world with how far it is. When it is not seen, it stays at the edge of the picture on its side. at = [x, y, z], person = that of the stage
export function showWay(g, w, h, { camera, position }, [x, y, z], name) {
  const e = camera.matrixWorldInverse.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], p = camera.projectionMatrix.elements, far = Math.hypot(x - position.x, z - position.z);
  if (far < 2.2) return;
  const ahead = Z < -0.1, k = 1 / max(0.1, -Z), sx = ahead ? X * p[0] * k : Math.sign(X || 1) * 9, sy = ahead ? Y * p[5] * k : 0, out = !ahead || Math.abs(sx) > 0.86, side = Math.sign(sx);
  const px = w / 2 + max(-0.86, min(0.86, sx)) * w / 2, py = h / 2 - max(-0.5, min(0.6, sy)) * h / 2;
  g.save(); g.fillStyle = LIME; g.beginPath();
  if (out) { g.moveTo(px + side * 9, py); g.lineTo(px + side * 2, py - 5); g.lineTo(px + side * 2, py + 5); } else { g.moveTo(px, py + 5); g.lineTo(px - 5, py - 2); g.lineTo(px + 5, py - 2); }
  g.fill();
  write(g, name, px, py - 16, { align: 0.5, color: LIME }); write(g, `${round(far)} m`, px, py - 8, { align: 0.5, font: 'small', color: PALE, raw: true });
  g.restore();
}
