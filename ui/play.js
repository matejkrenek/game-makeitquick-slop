// The HUD in the new look: the same elements as in ui/hud.js, ui/levels.js, ui/crates.js, ui/shop.js and ui/achievements.js, reading the same data. project.js puts it over the old one
import { fresh } from '../achievements/own.js';
import { FINISH, trickOf } from '../arena/combo.js';
import { GUARD, guardOf } from '../arena/guard.js';
import { tr } from '../lang/index.js';
import { brassIcon } from './crates.js';
import { capWidth, fitText, flat, keycap, lift, measure, silhouette, wrap, write } from './draw.js';
import { keys } from './keys.js';
import { medal } from './medals.js';
import { BONE, DARK, EMPTY, GOLD, HOT, INK, PAINT, SOFT, badge, bar, head, paintOf, slab } from './plates.js';
import { dollars } from './shop.js';
import { loadIcons, upgradeIcon } from './upgrade-icons.js';

const { ceil, floor, max, min, round } = Math, CASH = '#a5e08c', note = { since: 0 };
const grouped = n => String(round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const say = (text, data) => tr(text).replace(/\{(\w+)\}/g, (all, k) => data[k]);
// What was there a moment ago: it waits and then runs out. m = memory, now = 0 to 1
function trail(m, now, dt, wait = 0.4) {
  m.wait = now < (m.last ?? now) - 0.003 ? wait : max(0, (m.wait ?? 0) - dt); m.last = now;
  m.lost = m.wait > 0 ? max(m.lost ?? now, now) : max(now, (m.lost ?? now) - dt * 0.7);
  return m.lost;
}
// What was added to a number is seen for `time` s
function added(m, now, dt, time) {
  const was = m.last ?? now;
  if (now !== was) { m.more = (m.time > 0 && m.more > 0 === now > was ? m.more : 0) + now - was; m.time = time; }
  m.last = now; m.time = max(0, (m.time ?? 0) - dt);
  return min(1, m.time / 0.4);
}
// A number that jumps when it changes
function beat(m, now, dt) { if (now !== m.said) { m.hop = m.said === undefined ? 0 : 1; m.said = now; } m.hop = max(0, m.hop - dt * 6); return 1 + 0.22 * m.hop ** 2; }

// Upgrades the player has, STEP from one to another
const TILE = 19, STEP = 21, TIP = 160;
function placesOf(b, taken) {
  const row = max(1, floor((b.w + STEP - TILE) / STEP));
  return taken.map((_, i) => [b.x + i % row * STEP, b.y + floor(i / row) * STEP]);
}
function marks(g, { rarity, most = 1, level }, x, y) { if (most > 1 && most <= 10) for (let i = 0; i < most; i++) { g.fillStyle = i < level ? BONE : 'rgba(230,228,216,.25)'; g.fillRect(x + i * 9, y, 7, 2); } }
function tile(g, one, x, y, size, on = false) {
  g.fillStyle = paintOf(one.rarity, !on); g.fillRect(x, y, size, size);
  upgradeIcon(g, one, x + size * 0.05, y + size * 0.05, size * 0.9, size * 0.9);
}
function tip(g, b, one, x, y) {
  const lines = wrap(one.text, 'text', TIP - 16).slice(0, 3), counts = one.most > 1 && one.most <= 10, high = 25 + lines.length * 11.5 + (counts ? 8 : 0);
  const left = max(b.x, min(x, b.x + max(b.w, TIP) - TIP)), top = y + TILE + 3 + high > 354 ? y - 3 - high : y + TILE + 3;
  slab(g, left, top, TIP, high, { color: 'rgba(16,20,14,.95)' });
  g.fillStyle = paintOf(one.rarity); g.fillRect(left, top, 2.5, high);
  write(g, fitText(tr(one.name), 'name', TIP - 16), left + 9, top + 10, { font: 'name', shadow: false, raw: true });
  lines.forEach((line, i) => write(g, line, left + 9, top + 23 + i * 11.5, { font: 'text', color: SOFT, shadow: false, raw: true }));
  if (counts) marks(g, one, left + 9, top + high - 7);
}
// Those of a friend, two rows at most and then how many more there are. Returns how high it is
function smallTiles(g, taken, x, y, w) {
  const size = 11, step = 12.2, row = floor((w + step - size) / step), most = row * 2, shown = taken.length > most ? taken.slice(0, most - 1) : taken, at = i => [x + i % row * step, y + floor(i / row) * step];
  shown.forEach((one, i) => tile(g, one, ...at(i), size));
  if (shown.length < taken.length) { const [a, b] = at(most - 1); write(g, `+${taken.length - shown.length}`, a + size / 2, b + size / 2, { align: 0.5, font: 'digits', shadow: false, raw: true }); }
  return ceil(min(taken.length, most) / row) * step;
}

export const elements = {
  // The large message under the top of the screen: a wave, who won a round
  'hud-message': {
    name: 'Message', size: [420, 24], make: { text: '' }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const text = say(el.text, data);
      if (text !== m.text) { m.text = text; m.age = 0; }
      m.age += dt;
      if (!text) return;
      const k = min(1, m.age / 0.12), wide = measure(text.toUpperCase(), 'head'), size = min(1, b.w / wide);
      g.globalAlpha *= k; head(g, text, b.x + b.w / 2, b.y + b.h / 2, { size: size * (1 + 0.3 * (1 - k) ** 2), align: 0.5, raw: true });
    }
  },
  'hud-health': {
    name: 'Health', size: [92, 30], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const now = max(0, data.hp / data.max_hp), right = b.x + b.w, low = now <= 0.3, color = low ? HOT : BONE, lost = trail(m, now, dt);
      head(g, ceil(data.hp), right, b.y + 11, { align: 1, color, raw: true });
      bar(g, b.x, b.y + 24, b.w, 3.4, now, { color, lost, right: true });
      for (let i = 0; i < (data.shields ?? 0); i++) { const x = right - 54 - i * 10, y = b.y + 7; lift(g); g.fillStyle = GOLD; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y); g.lineTo(x + 7, y + 5); g.lineTo(x + 3.5, y + 9.5); g.lineTo(x, y + 5); g.fill(); flat(g); }   // hits the vest still stops
    }
  },
  // Rounds in the magazine as marks, the one in the chamber stands apart. After the line those beside it
  'hud-rounds': {
    name: 'Rounds', size: [92, 30], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { count, chamber, full, magazine, drum, spare } = data.shooter.load, all = count + chamber, color = !all ? HOT : all <= full / 4 ? GOLD : BONE;
      head(g, all, b.x, b.y + 11, { color, raw: true });
      write(g, magazine ? `/ ${spare ?? full}` : 'no magazine', b.x + measure(String(all), 'head') + 6, b.y + 13.5, { font: magazine ? 'name' : 'text', color: magazine && spare === 0 ? HOT : magazine && spare !== null && spare < full ? GOLD : SOFT });
      const gap = full > 20 ? 0.9 : 1.4, w = (b.w - 6 - gap * (full - 1)) / full, y = b.y + 24;
      if (!drum) { g.fillStyle = chamber ? color : EMPTY; g.fillRect(b.x, y, 3.4, 3.4); }
      for (let i = 0; i < full; i++) { g.fillStyle = i < count ? color : EMPTY; g.fillRect(b.x + 6 + i * (w + gap), y, w, 3.4); }
    }
  },
  // Between health and rounds: how full it is, the key when it can be used, and over it what has just paid
  'hud-focus': {
    name: 'Focus', size: [44, 30], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { focus } = data.shooter, mid = b.x + b.w / 2;
      if (!focus || focus.free) return;
      const { full, who, left, said } = focus, own = who === 'me', now = own ? left : focus.energy, ready = own || full;
      m.seen = own ? now : (m.seen ?? now) + (now - (m.seen ?? now)) * min(1, dt * 9);
      if (full && !own) {
        const key = keys.name('slow'), cap = capWidth(key) + 3, x = mid - (cap + measure('Focus', 'name')) / 2;
        keycap(g, key, x, b.y + 13); write(g, 'Focus', x + cap, b.y + 13, { font: 'name', color: GOLD });
      } else write(g, 'Focus', mid, b.y + 13, { font: 'name', align: 0.5, color: own ? GOLD : SOFT });
      bar(g, b.x, b.y + 24, b.w, 3.4, m.seen, { color: ready ? GOLD : BONE });
      said.forEach(({ text, age }, i) => {
        g.save(); g.globalAlpha *= min(1, (1 - age) / 0.35) * (i ? 0.55 : 1);
        write(g, text, mid, b.y - 34 - i * 12 - 5 * min(1, age * 5), { align: 0.5, font: 'name', color: GOLD });
        g.restore();
      });
    }
  },
  // Whom a player who fell watches
  'hud-watched': {
    name: 'Whom one watches', size: [130, 30], make: {}, props: [],
    draw(g, b, el, { data: { watched }, memory: m, dt }) {
      if (!watched) return;
      if (m.name !== watched.name) { m.name = watched.name; m.last = m.lost = undefined; }
      write(g, fitText(watched.name, 'name', b.w - 48), b.x, b.y + 13, { font: 'name', raw: true });
      elements['hud-health'].draw(g, b, el, { data: watched, memory: m, dt });
    }
  },
  'hud-boss': {
    name: 'Boss', size: [220, 14], make: {}, props: [],
    draw(g, b, el, { data: { boss }, memory: m, dt }) {
      if (!boss) return;
      if (m.name !== boss.name) { m.name = boss.name; m.last = m.lost = undefined; }
      const now = max(0, boss.hp / boss.whole), lost = trail(m, now, dt, 0.35);
      head(g, boss.name, b.x + b.w / 2, b.y + 2.5, { align: 0.5, font: 'name', size: 1.1 });
      g.fillStyle = DARK; g.fillRect(b.x - 1, b.y + 8.5, b.w + 2, 6);
      g.fillStyle = BONE; g.fillRect(b.x, b.y + 9.5, b.w * lost, 4);
      g.fillStyle = HOT; g.fillRect(b.x, b.y + 9.5, b.w * now, 4);
    }
  },
  // A number on a slab, the word over it is a badge on its edge
  'hud-plate': {
    name: 'Plate', size: [66, 40], make: { over: '', value: '', under: '' }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const mid = b.x + b.w / 2, value = data[el.value], over = say(el.over, data);
      slab(g, b.x, b.y + 5, b.w, b.h - 3);
      badge(g, over, mid, b.y + 5, { align: 0.5, raw: true });
      head(g, value, mid, b.y + 21, { size: 0.76 * beat(m, value, dt), align: 0.5, raw: true });
      write(g, say(el.under, data), mid, b.y + 34.5, { align: 0.5, shadow: false, color: SOFT, raw: true });
    }
  },
  // More than two in a match, the own side is the first one and light. Who is out of this round is dark and crossed
  'hud-standings': {
    name: 'Standings', size: [204, 42], make: { over: '', under: '' }, props: [],
    draw(g, { x, y, w }, el, { data }) {
      const all = data.standings ?? [], many = all.length || 1, broad = max(w, many * 66), gap = 3, wide = (broad - gap * (many - 1)) / many, left = x + (w - broad) / 2, top = y + 14;
      const by = badge(g, say(el.over, data), left, y + 5, { raw: true });
      write(g, say(el.under, data), left + by + 5, y + 5, { raw: true });
      all.forEach(({ name: whole, points, out, men }, i) => {
        const at = left + i * (wide + gap), mid = at + wide / 2, dots = men?.length > 1 ? 7 + men.length * 6 : 0, name = fitText(whole, 'small', wide - 10 - dots), long = measure(name, 'small'), ink = i ? BONE : INK, start = mid - (long + dots) / 2;
        g.save(); if (out) g.globalAlpha *= 0.55;
        slab(g, at, top, wide, 30, { color: i ? DARK : BONE });
        head(g, points, mid, top + 11, { size: 0.7, align: 0.5, color: ink, raw: true });
        write(g, name, start, top + 23.5, { shadow: false, color: ink, raw: true });
        if (dots) men.forEach((up, k) => { g.fillStyle = up ? i ? BONE : PAINT : i ? 'rgba(230,228,216,.25)' : 'rgba(26,26,23,.2)'; g.fillRect(start + long + 6 + k * 6, top + 21.5, 4.4, 4.4); });
        if (out) { g.fillStyle = i ? HOT : PAINT; g.globalAlpha = 1; g.fillRect(start - 3, top + 23, long + 6, 1.2); }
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
      const { paid, lost, on, times, left, moves, beat, risk, guards, harm } = combo, less = share => `−${round(100 * share)} %`, worth = t => guards ? less(guardOf(t)) : `×${t.toFixed(1)}`, pop = t => 1 + 0.35 * max(0, 1 - t / 0.16) ** 2;
      const large = (text, y, size, color) => head(g, text, b.x, y, { size, color, raw: true });
      if (paid) {
        const { age, points, kills } = paid;
        g.save(); g.globalAlpha *= min(1, (1 - age) / 0.25);
        large(`+${points}`, b.y + 12, 1.3 * pop(age * 2.2), GOLD);
        const under = [kills > 1 && tr('{0} kills', kills), paid.times > 1 && tr('combo ×{0}', paid.times.toFixed(1)), ...Object.entries(paid.by).map(([by, n]) => n > 1 ? `${n} ${tr(FINISH[by].many)}` : `${tr(FINISH[by].short)} ×${FINISH[by].times}`)].filter(Boolean).join('   ');
        if (under) write(g, under, b.x, b.y + 32, { font: 'name', raw: true });
        g.restore();
        if (!data.wave && !data.goes) return;   // nothing else goes on after the last kill of a round
      }
      const y = b.y + (paid ? guards ? 55 : 46 : 0);
      if (!on) {
        if (lost?.repeated && !paid) {
          g.save(); g.globalAlpha *= min(1, (1.1 - lost.age) / 0.3); large(worth(lost.times), y + 12, 1.15, HOT);
          g.fillStyle = HOT; g.fillRect(b.x - 3, y + 11.5, 54 * min(1, lost.age / 0.12), 2.4);
          write(g, 'Repeated', b.x, y + 32, { font: 'name', color: HOT }); g.restore();
        } else if (lost && !paid) { g.save(); g.globalAlpha *= max(0, 1 - lost.age / 0.5) * 0.6; large(worth(lost.times), y + 12 + 14 * lost.age, 1.05, BONE); g.restore(); }
        return;
      }
      const color = times >= 3 ? HOT : times >= 2 ? GOLD : BONE;
      if (guards) write(g, 'Less damage', b.x, y - 6, { font: 'text' });
      large(guards ? less(1 - harm) : worth(times), y + 12, (1.15 + 0.1 * min(4, times - 1)) * pop(beat), color);
      bar(g, b.x, y + 27, 64, 3, left, { color });
      if (risk) write(g, tr('{0} again ends it', tr(risk)), b.x + 71, y + 28.5, { font: 'name', color: HOT, raw: true });
      moves.slice(-3).reverse().forEach(({ id, more }, i) => {
        g.save(); g.globalAlpha *= [1, 0.62, 0.36][i];
        const name = trickOf(id), at = y + 40 + i * 11;
        write(g, name, b.x, at, { font: 'text' });
        if (more > 0) write(g, guards ? less(GUARD.each * more) : `+${more.toFixed(1)}`, b.x + measure(name, 'text') + 5, at, { font: 'digits', color, raw: true });
        g.restore();
      });
    }
  },
  // All weapons with their keys, the one in the hand is bright
  'hud-weapons': {
    name: 'Weapons', size: [130, 100], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { list, shown, mode } = data.shooter, right = b.x + b.w, side = list.length > 1 ? 15 : 0;   // room for the key, one weapon has none
      let y = b.y + b.h;
      for (let i = list.length - 1; i >= 0; i--) {
        const on = i === shown, h = on ? 25 : 18, mid = y - h / 2;
        y -= h;
        g.save(); if (!on) g.globalAlpha *= 0.55;
        if (side) { if (on) keycap(g, String(i + 1), right - 11, mid); else write(g, i + 1, right - 5.5, mid, { font: 'digits', align: 0.5, raw: true }); }
        lift(g); const w = silhouette(g, list[i].id, right - side, mid, on ? 54 : 30, on ? 20 : 13); flat(g);
        if (on || !w) {
          write(g, list[i].name, right - side - 6 - w, mid - (on && mode ? 5 : 0), { font: 'name', align: 1 });
          if (on && mode) write(g, mode, right - side - 6 - w, mid + 5.5, { align: 1, color: SOFT });
        }
        g.restore();
      }
    }
  },
  'hud-score': {
    name: 'Score', size: [120, 16], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const k = added(m, data.score, dt, 1.6), text = grouped(data.score), x = b.x + measure(text, 'big') + 5;
      write(g, text, b.x, b.y + 8, { font: 'big', raw: true });
      if (k && m.more > 0) { g.globalAlpha *= k; write(g, `+${grouped(m.more)}`, x, b.y + 9, { font: 'name', color: GOLD, raw: true }); }
      else write(g, 'points', x, b.y + 9.5, { color: SOFT });
    }
  },
  'hud-level': {
    name: 'Level', size: [92, 14], make: {}, props: [],
    draw(g, b, el, { data: { levels }, memory: m, dt }) {
      if (!levels) return;
      loadIcons();   // before the first offer comes
      const { level, share, waiting, up } = levels, k = max(0, 1 - up / 0.8);
      if (level !== m.level) { m.level = level; m.seen = 0; }
      m.seen = (m.seen ?? 0) + (share - (m.seen ?? 0)) * min(1, dt * 8);
      write(g, tr('Level {0}', level), b.x, b.y + 3, { font: 'name', color: k ? GOLD : BONE, raw: true });
      if (waiting) badge(g, `+${waiting}`, b.x + b.w, b.y + 2, { align: 1, color: GOLD, raw: true });
      bar(g, b.x, b.y + 10.5 - k, b.w, 3 + 2 * k, m.seen, { color: waiting ? GOLD : BONE });
    }
  },
  // Brass of this game. data.earned
  'hud-brass': {
    name: 'Brass of this game', size: [90, 14], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const k = added(m, data.earned, dt, 2.4), y = b.y + b.h / 2, text = String(data.earned);
      if (!data.earned) return;
      brassIcon(g, b.x + 1, y, 9 + k * 1.5);
      write(g, text, b.x + 10, y, { font: 'name', raw: true });
      if (k && m.more > 0) { g.globalAlpha *= k; write(g, `+${m.more}`, b.x + 15 + measure(text, 'name'), y, { font: 'name', color: GOLD, raw: true }); }
    }
  },
  // Money of this game. data.cash
  'hud-cash': {
    name: 'Cash of this game', size: [90, 14], make: { right: false }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const k = added(m, data.cash, dt, 2.4), y = b.y + b.h / 2, text = dollars(data.cash);
      if (el.right) { const w = measure(text, 'big') + 16; slab(g, b.x + b.w - w, b.y, w, b.h); write(g, text, b.x + b.w - 8, y, { font: 'big', color: CASH, align: 1, shadow: false, raw: true }); return; }
      write(g, text, b.x, y, { font: 'name', color: CASH, raw: true });
      if (k) { g.globalAlpha *= k; write(g, m.more > 0 ? `+${m.more}` : `−${-m.more}`, b.x + 6 + measure(text, 'name'), y, { font: 'name', color: m.more > 0 ? GOLD : HOT, raw: true }); }
    }
  },
  // The others in a game of zombies, see ui/hud.js
  'hud-mates': {
    name: 'Friends', size: [104, 150], make: {}, props: [],
    draw(g, b, el, { data, memory }) {
      let y = b.y;
      for (const m of data.mates ?? []) {
        const own = memory[m.name] ??= {}, now = max(0, m.hp / m.whole), low = now <= 0.3, x = b.x + 5, right = b.x + b.w - 5, inside = b.w - 10, icons = m.taken.length ? min(2, ceil(m.taken.length / floor((inside + 1.2) / 12.2))) * 12.2 + 1 : 0;
        slab(g, b.x, y, b.w, 34 + icons, { color: m.down ? 'rgba(98,26,18,.82)' : DARK });
        write(g, fitText(m.name, 'name', inside - 26), x, y + 8, { font: 'name', shadow: false, raw: true });
        if (m.down) write(g, 'down', right, y + 8, { font: 'name', align: 1, shadow: false });
        else write(g, ceil(m.hp), right, y + 8, { font: 'digits', align: 1, color: low ? HOT : BONE, shadow: false, raw: true });
        bar(g, x, y + 14.5, inside, 2.6, m.down ? m.up : now, { color: m.down ? GOLD : low ? HOT : BONE, lost: m.down ? 0 : trail(own, now, 1 / 60) });
        write(g, m.rounds, x, y + 26, { font: 'digits', color: m.rounds ? BONE : HOT, shadow: false, raw: true });
        write(g, `/ ${m.spare}`, x + measure(String(m.rounds), 'digits') + 3, y + 26, { color: m.spare ? SOFT : HOT, shadow: false, raw: true });
        write(g, tr('Level {0}', m.level), b.x + b.w / 2 + 1, y + 26, { align: 0.5, color: SOFT, shadow: false, raw: true });
        if (m.weapon) silhouette(g, m.weapon, right, y + 26, 26, 10);
        if (icons) smallTiles(g, m.taken, x, y + 34, inside);
        y += 38 + icons;
      }
    }
  },
  // Keys that are wanted right now: data.hints = [[key, what it does], ...], in the middle under the sights
  'hud-hints': {
    name: 'Keys wanted', size: [300, 14], make: { load: true }, props: [],
    draw(g, b, el, { data }) {
      const all = [...(el.load !== false && data.shooter.empty ? [data.shooter.out ? ['', 'Out of rounds'] : [keys.name('load'), 'Load']] : []), ...(data.hints ?? [])], widths = all.map(([key, text]) => (key ? capWidth(key) + 4 : 0) + measure(text, 'text')), y = b.y + 7;
      let x = b.x + b.w / 2 - (widths.reduce((a, w) => a + w, 0) + 14 * (all.length - 1)) / 2;
      all.forEach(([key, text], i) => { const w = key ? keycap(g, key, x, y) + 4 : 0; write(g, text, x + w, y, { font: 'text', color: key ? BONE : HOT }); x += widths[i] + 14; });
    }
  },
  // Upgrades of the player. While its key is held the mouse goes over them: data.peek = [x, y] from the corner, see arena/view.js
  'hud-taken': {
    name: 'Upgrades of the player', size: [STEP * 6 - 2, 100], make: {}, props: [],
    draw(g, b, el, { data: { levels, peek, left } }) {
      const taken = levels?.taken ?? [];
      if (!taken.length) return;
      const places = placesOf(b, taken), low = places.at(-1)[1] + TILE;
      let over = null;
      if (peek) { peek[0] = max(0, min(b.w - 1, peek[0])); peek[1] = max(0, min(low - b.y - 1, peek[1])); }
      taken.forEach((one, i) => {
        const [x, y] = places[i], on = !!peek && b.x + peek[0] >= x && b.x + peek[0] < x + STEP && b.y + peek[1] >= y && b.y + peek[1] < y + STEP;
        tile(g, one, x, y, TILE, on);
        if (on) { over = [one, x, y]; g.strokeStyle = BONE; g.lineWidth = 1.2; g.strokeRect(x + 0.6, y + 0.6, TILE - 1.2, TILE - 1.2); }
        if (one.level > 1) write(g, one.level, x + TILE - 1.5, y + TILE - 5, { font: 'digits', align: 1, raw: true });
      });
      if (over) tip(g, b, ...over);
      if (peek) { g.save(); g.fillStyle = BONE; g.strokeStyle = '#000'; g.lineWidth = 0.5; g.translate(b.x + peek[0], b.y + peek[1]); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 9); g.lineTo(2.3, 7); g.lineTo(6.3, 6.5); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      else if (!left) write(g, 'What it does', b.x + keycap(g, keys.name('board'), b.x, low + 9) + 4, low + 9);
    }
  },
  // The note about a new achievement. It has its own clock, because the menu of one place and the fight of another both draw it
  'achieved': {
    name: 'A new achievement', size: [190, 38], make: {}, props: [],
    draw(g, b) {
      const [item] = fresh;
      if (!item) { note.since = 0; return; }
      const now = performance.now() / 1000;
      note.since ||= now;
      const t = now - note.since, long = fresh.length > 1 ? 2.4 : 4.2;   // s, less when others wait
      if (t > long) { fresh.shift(); note.since = 0; return; }
      const k = min(1, t / 0.28, (long - t) / 0.28), x = b.x + (1 - k) ** 2 * 40, right = x + b.w - 8, pays = `+${item.pays}`, inside = b.w - 49;
      g.save(); g.globalAlpha *= k;
      slab(g, x, b.y, b.w, b.h, { light: true });
      medal(g, item, x + 20, b.y + b.h / 2, 14 * (1 + 0.35 * max(0, 1 - t / 0.35) ** 2));
      write(g, 'Achievement', x + 41, b.y + 8, { color: '#3b3b36', shadow: false });
      write(g, fitText(tr(item.name), 'name', inside), x + 41, b.y + 18.5, { font: 'name', color: INK, shadow: false, raw: true });
      const text = tr(item.note, ...item.with ?? []), small = max(0.76, min(1, inside / measure(text, 'small')));
      g.save(); g.translate(x + 41, b.y + 29.5); g.scale(small, small); write(g, fitText(text, 'small', inside / small), 0, 0, { color: '#3b3b36', shadow: false, raw: true }); g.restore();
      write(g, pays, right, b.y + 8, { font: 'name', align: 1, color: INK, shadow: false, raw: true });
      brassIcon(g, right - measure(pays, 'name') - 7, b.y + 8, 8.5);
      g.restore();
    }
  }
};
