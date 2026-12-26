// The HUD of Deadstunt: small, a narrow font, white marks and blue for what is ready or was just earned, black plates only at the top and on the scoreboard. The same elements and data as in ui/hud.js, ui/levels.js, ui/crates.js and ui/shop.js, project.js puts it over them. Where each one is: ui/places.js
import { FINISH, trickOf } from '../arena/combo.js';
import { GUARD, guardOf } from '../arena/guard.js';
import { tr } from '../lang/index.js';
import { COLUMNS, createClock, frames } from '../game/frames.js';
import { avatar, faceOf } from './avatars.js';
import { LIME as BLUE, WARM, capWidth, fitText, flat, keycap, lift, measure, wrap, write } from './draw.js';
import { keys } from './keys.js';
import { names } from './names.js';
import { BONE, HOT, SOFT, paintOf, slab } from './plates.js';
import { settings } from './settings.js';
import { dollars } from './shop.js';
import { loadIcons, upgradeIcon } from './upgrade-icons.js';

const { ceil, floor, max, min, round } = Math, CASH = '#a5e08c', WHITE = '#fbfaf5', BLACK = 'rgba(8,8,8,.74)', FAINT = 'rgba(251,250,245,.2)', GONE = 'rgba(8,8,8,.42)';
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
// Upgrades the player has, STEP from one to another
const TILE = 15, STEP = 17;
function placesOf(b, taken) {
  const row = max(1, floor((b.w + STEP - TILE) / STEP));
  return taken.map((_, i) => [b.x + i % row * STEP, b.y + floor(i / row) * STEP]);
}
function tile(g, one, x, y, size, on = false) {
  g.fillStyle = paintOf(one.rarity); g.fillRect(x, y, size, size); if (on) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, size, size); }
  upgradeIcon(g, one, x + size * 0.05, y + size * 0.05, size * 0.9, size * 0.9);
}
// Upgrades of a friend, too small for how many there are of each. What does not fit into the rows is only counted
const SMALL = 9.5, SMALL_STEP = 10.6, SMALL_ROW = 10, SMALL_ROWS = 2;
function smallTiles(g, taken, x, y) {
  const most = SMALL_ROW * SMALL_ROWS, shown = taken.length > most ? taken.slice(0, most - 1) : taken, at = i => [x + i % SMALL_ROW * SMALL_STEP, y + floor(i / SMALL_ROW) * SMALL_STEP];
  shown.forEach((one, i) => tile(g, one, ...at(i), SMALL));
  if (shown.length < taken.length) { const [a, b] = at(most - 1); put(g, `+${taken.length - shown.length}`, a + SMALL / 2, b + SMALL / 2, { font: 'small', align: 0.5, shadow: true }); }
}
// What an upgrade does, the same as under the mouse in the pause: .about in menu/taken.css, 1 cqw there = 6.4 here
function tip(g, b, one, x, y) {
  const name = tr(one.name), lines = wrap(one.text, 'about', 117.8), wide = max(measure(name, 'about-name'), ...lines.map(line => measure(line, 'about'))) + 10.2, first = 9.4, step = 8.15, high = first + lines.length * step + 7.7;
  const left = max(b.x, x), top = y + TILE + 2.6 + high > 354 ? y - 2.6 - high : y + TILE + 2.6;
  g.fillStyle = 'rgba(11,14,9,.95)'; g.fillRect(left, top, wide, high);
  write(g, name, left + 5.1, top + 3.5 + first / 2, { font: 'about-name', color: BONE, shadow: false, raw: true });
  lines.forEach((line, i) => write(g, line, left + 5.1, top + 3.5 + first + (i + 0.5) * step, { font: 'about', color: BONE, shadow: false, raw: true }));
}
function plate(g, x, y, w, h) { g.fillStyle = BLACK; g.fillRect(x, y, w, h); }
export const put = (g, text, x, y, more) => write(g, text, x, y, { font: 'hud-name', color: BONE, shadow: false, raw: true, ...more });

// What hud-fps shows. A column of the graph goes from the average of its time down to its slowest picture, so a drop is a line down, red below half of the average of the game
const TOPS = [30, 60, 90, 120, 144, 180, 240, 360, 500, 1000], clock = createClock();
let measured = null;   // the data of the mode that `frames` are about
globalThis.document?.addEventListener('visibilitychange', () => clock.hide());
function course(g, w, h, now) {
  const { used, average, time, slowest } = frames, x = 5, wide = w - 23, low = h - 21, high = 13, one = wide / max(used, COLUMNS / 2), half = average / 2;
  plate(g, 0, 0, w, h);
  put(g, `${now} FPS`, x, 6.8);
  put(g, `${floor(time / 60)}:${String(floor(time % 60)).padStart(2, '0')}`, w - x, 6.8, { font: 'small', color: SOFT, align: 1 });
  let most = 0;
  for (let i = 0; i < used; i++) most = max(most, frames.at(i));
  const top = TOPS.find(n => n >= most * 0.98) ?? most, y = n => low - (low - high) * min(1, n / top);
  g.fillStyle = FAINT; g.fillRect(x, y(top), wide, 0.4); g.fillRect(x, y(top / 2), wide, 0.4); g.fillRect(x, low, wide, 0.4);
  for (let i = 0; i < used; i++) {
    const up = y(frames.at(i)), dip = frames.dip(i);
    g.fillStyle = dip < half ? HOT : BLUE; g.fillRect(x + i * one, up, one, max(0.8, y(dip) - up));
  }
  put(g, top, w - x, y(top) + 2.6, { font: 'about', color: SOFT, align: 1 });
  const right = w / 2 + 3, pair = (name, value, left, end, line, color = BONE) => { put(g, tr(name), left, line, { font: 'small', color: SOFT }); put(g, value, end, line, { font: 'digits', align: 1, color }); };
  pair('Average', round(average), x, w / 2 - 3, h - 14.5); pair('Slowest', `${round(slowest * 1000)} ms`, right, w - x, h - 14.5, slowest > 0.05 ? HOT : BONE);
  pair('1% low', round(frames.low(0.01)), x, w / 2 - 3, h - 5.5); pair('0.1% low', round(frames.low(0.001)), right, w - x, h - 5.5);
}

// A thin line of how much there is, on the running game without a plate
function line(g, x, y, w, h, share, color, lost = 0) {
  const part = (k, c) => { g.fillStyle = c; g.fillRect(x, y, w * max(0, min(1, k)), h); };
  g.fillStyle = GONE; g.fillRect(x - 0.4, y - 0.4, w + 0.8, h + 0.8);
  if (lost > share) part(lost, HOT);
  part(share, color);
}
// Life as ten leaning pieces, the last one is only partly full. lost = what was there a moment ago
export function pieces(g, x, y, w, h, now, lost, color) {
  const n = 10, gap = 1.3, lean = h * 0.4, wide = (w - lean - gap * (n - 1)) / n;
  const part = (from, to, c) => {
    g.beginPath();
    for (let i = floor(from * n); i < n && i / n < to; i++) { const a = max(0, from * n - i), b = min(1, to * n - i), l = x + i * (wide + gap); if (b <= a) continue; g.moveTo(l + wide * a + lean, y); g.lineTo(l + wide * b + lean, y); g.lineTo(l + wide * b, y + h); g.lineTo(l + wide * a, y + h); g.closePath(); }
    g.fillStyle = c; g.fill();
  };
  part(0, 1, GONE); part(now, lost, HOT); part(0, now, color);
}
// A player without a plate: the picture, the name, life, and under it focus when there is any
function card(g, b, { name, mask, hp, whole, shields = 0, focus }, m, dt) {
  const now = max(0, hp / whole), low = now <= 0.3, lost = trail(m, now, dt), x = b.x + 26, right = b.x + b.w, inside = right - x, number = String(ceil(max(0, hp)));
  m.time = (m.time ?? 0) + dt;
  avatar(g, mask, b.x, b.y, 22, { down: hp <= 0 });
  const wide = measure(number, 'hud-num');
  put(g, number, right, b.y + 6.5, { font: 'hud-num', align: 1, color: low ? HOT : WHITE, shadow: true });
  for (let i = 0; i < shields; i++) { const a = right - wide - 9 - i * 7.5, y = b.y + 3.6; g.fillStyle = WHITE; g.beginPath(); g.moveTo(a, y); g.lineTo(a + 5.6, y); g.lineTo(a + 5.6, y + 3.4); g.lineTo(a + 2.8, y + 6.8); g.lineTo(a, y + 3.4); g.fill(); }   // hits the vest still stops
  put(g, fitText(name, 'hud-name', inside - wide - 4 - shields * 7.5), x, b.y + 6.5, { shadow: true });
  g.save(); if (low) g.globalAlpha *= 0.72 + 0.28 * Math.cos(m.time * 9); pieces(g, x, b.y + 14, inside, 2.6, now, lost, low ? HOT : WHITE); g.restore();
  if (!focus || focus.free) return;
  const own = focus.who === 'me', ready = own || focus.full, share = own ? focus.left : focus.energy, key = keys.name('slow'), cap = focus.full && !own ? max(8, measure(key, 'digits') + 4) : 0, long = inside - (cap ? cap + 3 : 0);
  m.seen = own ? share : (m.seen ?? share) + (share - (m.seen ?? share)) * min(1, dt * 9);
  line(g, x, b.y + 19.4, long, 1.3, m.seen, ready ? BLUE : BONE);
  if (cap) { g.fillStyle = BLUE; g.fillRect(right - cap, b.y + 17.8, cap, 7.6); put(g, key, right - cap / 2, b.y + 21.7, { font: 'digits', align: 0.5, color: '#0c1116' }); }
}
// To the next one or the one before: an arrow and the key, for the two buttons of a mouse a small mouse. x = the end at the plate, way = 1 goes from it to the right
function button(g, action, x, y, way) {
  const code = keys.of(action)[0], side = { Mouse0: -1, Mouse2: 1 }[code], wide = side ? 9 : capWidth(keys.name(action)), left = way > 0 ? x : x - wide, tip = x + way * (wide + 9);
  if (side) {
    lift(g); g.beginPath(); g.roundRect(left, y - 6.5, 9, 13, 4.5); g.fillStyle = '#12150f'; g.fill(); flat(g);
    g.save(); g.clip(); g.fillStyle = WHITE; g.fillRect(side < 0 ? left : left + 4.5, y - 6.5, 4.5, 5.6); g.restore();
    g.strokeStyle = BONE; g.lineWidth = 0.8; g.beginPath(); g.roundRect(left, y - 6.5, 9, 13, 4.5); g.stroke();
  } else keycap(g, keys.name(action), left, y);
  lift(g); g.strokeStyle = WHITE; g.lineWidth = 1.4; g.beginPath(); g.moveTo(tip - way * 3.4, y - 3.6); g.lineTo(tip, y); g.lineTo(tip - way * 3.4, y + 3.6); g.stroke(); flat(g);
}
// Adds to the path a round lying on its side with the bullet to the right, `w` long and `h` high, x = its left end, y = its middle
function cartridge(g, x, y, w, h) {
  const r = h / 2, neck = w * 0.62;
  g.rect(x, y - r, w * 0.07, h); g.rect(x + w * 0.11, y - r * 0.94, neck - w * 0.11, h * 0.94);
  g.moveTo(neck + x + w * 0.04, y - r * 0.8); g.quadraticCurveTo(x + w * 0.88, y - r * 0.75, x + w, y); g.quadraticCurveTo(x + w * 0.88, y + r * 0.75, neck + x + w * 0.04, y + r * 0.8); g.closePath();
}

// A word in capitals on a small leaning plate, x = its left end, y = its middle. more = what is written after it in `tint`. Returns how wide it is
export const LEAN = 0.22, caps = text => String(text).toUpperCase();
const TAG = 10.5, tagWide = (text, more = '') => 9 + measure(caps(text), 'hud-caps') + (more ? 4 + measure(more, 'hud-caps') : 0);
function tag(g, text, x, y, { more = '', tint = BLUE, color = 'rgba(8,8,8,.82)', h = TAG } = {}) {
  const w = tagWide(text, more), d = h * LEAN;
  g.fillStyle = color; g.beginPath(); g.moveTo(x + d, y - h / 2); g.lineTo(x + w + d, y - h / 2); g.lineTo(x + w, y + h / 2); g.lineTo(x, y + h / 2); g.fill();
  put(g, caps(text), x + 4.5 + d / 2, y + 0.3, { font: 'hud-caps', color: WHITE });
  if (more) put(g, more, x + w - 4.5 + d / 2, y + 0.3, { font: 'hud-caps', color: tint, align: 1 });
  return w;
}
export const eased = t => 1 - (1 - max(0, min(1, t))) ** 3;
// A large number with a smaller sign before it, y = its middle. Returns how wide it is
function number(g, sign, text, x, y, k, color, unit = '') {
  g.save(); g.translate(x, y); g.scale(k, k);
  const a = sign ? measure(sign, 'big') + 1 : 0, b = measure(text, 'num');
  if (sign) put(g, sign, 0, 1.6, { font: 'big', color, shadow: true });
  put(g, text, a, 0, { font: 'num', color, shadow: true });
  if (unit) put(g, unit, a + b + 1.5, 1.6, { font: 'big', color, shadow: true });
  g.restore();
  return (a + b + (unit ? 1.5 + measure(unit, 'big') : 0)) * k;
}

export const elements = {
  // The message under the top of the screen: a wave, who fell, who won a round. What follows three spaces are the points for it, they stand apart in a red plate
  'hud-message': {
    name: 'Message', size: [420, 14], make: { text: '' }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const text = say(el.text, data);
      if (text !== m.text) { m.text = text; m.age = 0; }
      m.age += dt;
      if (!text) return;
      const [what, ...rest] = text.split('   '), more = rest.join(' ').trim(), h = b.h, d = h * LEAN, y = b.y + h / 2, first = measure(caps(what), 'hud-title') + 16, second = more ? measure(caps(more), 'hud-title') + 13 : 0;
      const wide = first + (second ? second + 1.5 : 0), x = b.x + (b.w - wide) / 2 - d / 2, open = eased(m.age / 0.2), late = eased((m.age - 0.12) / 0.2);
      const part = (from, w, color, k) => { g.fillStyle = color; g.beginPath(); g.moveTo(from + d, y - h / 2); g.lineTo(from + w * k + d, y - h / 2); g.lineTo(from + w * k, y + h / 2); g.lineTo(from, y + h / 2); g.closePath(); g.fill(); };
      part(x, first, 'rgba(8,8,8,.8)', open);
      g.save(); g.beginPath(); g.rect(x, y - h, first * open + d, h * 2); g.clip(); put(g, caps(what), x + 8 + d / 2 - 8 * (1 - open), y + 0.4, { font: 'hud-title', color: WHITE }); g.restore();
      if (more && late) { const from = x + first + 1.5; part(from, second, '#b23a2c', late); g.save(); g.beginPath(); g.rect(from, y - h, second * late + d, h * 2); g.clip(); put(g, caps(more), from + 6.5 + d / 2, y + 0.4, { font: 'hud-title', color: WHITE }); g.restore(); }
    }
  },
  'hud-health': {
    name: 'Player', size: [105, 24], make: {}, props: [],
    draw(g, b, el, { data, memory, dt }) { card(g, b, { name: names.now.me || tr('You'), mask: faceOf(settings.now), hp: data.hp, whole: data.max_hp, shields: data.shields, focus: data.shooter.focus }, memory, dt); }
  },
  // Whom a player who fell watches, with the buttons that go to the others beside it. How they are watched is in the corner. data.watched = { name, mask, hp, max_hp, ...spectate.about }
  'hud-watched': {
    name: 'Whom one watches', size: [130, 34], make: {}, props: [],
    draw(g, b, el, { data: { watched }, memory: m, dt }) {
      if (!watched) return;
      if (m.name !== watched.name) { m.name = watched.name; m.last = m.lost = undefined; }
      const { eyes, ends, others } = watched, right = b.x + b.w, mid = b.y + b.h / 2, W = 640 * (b.x + b.w / 2) / 320;
      plate(g, b.x, b.y, b.w, b.h);
      card(g, { x: b.x + 5, y: b.y + 5, w: b.w - 10 }, { name: watched.name, mask: watched.mask, hp: watched.hp, whole: watched.max_hp }, m, dt);
      if (others) { button(g, 'aim', b.x - 8, mid, -1); button(g, 'fire', right + 8, mid, 1); }
      let x = W - 14;
      for (const [key, text] of [[keys.name('shove'), eyes ? 'Third person' : 'First person'], ...ends ? [[keys.name('jump'), 'Skip']] : []]) {
        write(g, text, x, b.y + b.h - 6, { font: 'text', align: 1 }); x -= measure(text, 'text') + 5 + capWidth(key);
        keycap(g, key, x, b.y + b.h - 6); x -= 12;
      }
    }
  },
  // The rounds of the magazine as they lie in it. They go up, so it empties from the bottom, and the one in the chamber lies over them. A weapon that was just taken says its name
  'hud-rounds': {
    name: 'Rounds', size: [90, 90], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { load: { count, chamber, full, magazine, drum, spare }, list, shown, mode } = data.shooter, all = count + chamber, low = all <= full / 4, right = b.x + b.w, bottom = b.y + b.h, step = min(4.4, 72 / max(1, full)), high = step * 0.84, long = 15, lean = 0.12;
      lift(g); g.save(); g.translate(right - long - 1.5, bottom); g.transform(1, 0, -lean, 1, 0, 0);
      const at = i => -(i + 0.5) * step;   // the i-th from the bottom
      for (const there of [false, true]) {
        g.beginPath();
        for (let i = 0; i < full; i++) if (i >= full - count === there) cartridge(g, i % 2 ? 1.5 : 0, at(i), long, high);
        if (!drum && !!chamber === there) cartridge(g, 2.5, at(full) - 2.5, long, max(high, 2.4));
        g.fillStyle = there ? WHITE : FAINT; g.fill();
      }
      g.restore(); flat(g);
      const edge = right - long - 8;
      write(g, all, edge, bottom - 16, { font: 'num', align: 1, color: !all ? HOT : low ? WARM : WHITE, raw: true });
      write(g, magazine ? spare === null ? '∞' : String(spare ?? full) : tr('no magazine'), edge, bottom - 4, { font: 'hud-name', align: 1, color: magazine && spare === 0 ? HOT : SOFT, raw: true });
      const now = list[shown] ? [list[shown].name, mode && tr(mode)].filter(Boolean).join('  ') : '';
      if (now !== m.now) { m.now = now; m.time = 2.4; }
      m.time = max(0, m.time - dt);
      if (m.time) { g.globalAlpha *= min(1, m.time / 0.4); write(g, now, edge, bottom - 30, { font: 'text', align: 1, raw: true }); }
    }
  },
  // Beside the sights. What the next kill is multiplied by, or against zombies how much less harm the player gets, how long it still counts and the last moves, the newest one on a plate. After a kill the points with what they were for
  'hud-combo': {
    name: 'Combo', size: [120, 72], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { combo, asked } = data.shooter;
      if (!combo || asked || data.board) return;   // cards of upgrades or the scoreboard are in its place
      const { paid, lost, on, times, left, moves, beat, risk, guards, harm } = combo, share = v => String(round(100 * v)), pop = t => 1 + 0.3 * max(0, 1 - t / 0.16) ** 2, x = b.x;
      const worth = (t, y, k, color, less = guardOf(t)) => guards ? number(g, '−', share(less), x, y, k, color, '%') : number(g, '×', t.toFixed(1), x, y, k, color);
      if (paid) {
        const { points, kills, by } = paid, age = paid.age * 2.2;   // s
        g.save(); g.globalAlpha *= min(1, (1 - paid.age) / 0.2);
        number(g, '+', grouped(points * eased(age / 0.25)), x, b.y + 10, 1.35 * pop(age), WHITE);
        const reasons = [kills > 1 && [tr('{0} kills', kills)], paid.times > 1 && [tr('Combo'), `×${paid.times.toFixed(1)}`], ...Object.entries(by).map(([id, n]) => [n > 1 ? tr(FINISH[id].many) : tr(FINISH[id].short), n > 1 ? String(n) : `×${FINISH[id].times}`, true])].filter(Boolean);
        let at = x;
        reasons.forEach(([text, more, hot], i) => {
          const k = eased((age - 0.08 - i * 0.07) / 0.16);
          if (k) { g.save(); g.globalAlpha *= k; tag(g, text, at - 8 * (1 - k), b.y + 29, { more, tint: hot ? WHITE : BLUE, color: hot ? '#b23a2c' : undefined }); g.restore(); }
          at += tagWide(text, more) + 2;
        });
        g.restore();
        if (!data.wave && !data.goes) return;   // nothing else goes on after the last kill of a round
      }
      const y = b.y + (paid ? 50 : 0);
      if (!on) {
        m.count = 0;
        if (paid || !lost) return;
        g.save();
        if (lost.repeated) {
          const shake = max(0, 1 - lost.age / 0.25) * Math.sin(lost.age * 70) * 2.5;
          g.globalAlpha *= min(1, (1.1 - lost.age) / 0.3); g.translate(shake, 0);
          const wide = worth(lost.times, y + 10, 1.15, HOT);
          g.fillStyle = WHITE; g.fillRect(x - 3, y + 9.4, (wide + 6) * eased(lost.age / 0.14), 1.6);
          tag(g, tr('Repeated'), x, y + 29, { color: '#b23a2c' });
        } else { g.globalAlpha *= max(0, 1 - lost.age / 0.5) * 0.6; worth(lost.times, y + 10 + 14 * lost.age, 1.1, WHITE); }
        g.restore();
        return;
      }
      const color = times >= 2.2 ? WARM : times >= 1.6 ? BLUE : WHITE, size = 1.1 + 0.13 * min(3, times - 1);
      if (moves.length !== m.count) { m.age = moves.length > (m.count ?? 0) ? 0 : 1; m.count = moves.length; }   // the list holds only the last ones, then `beat` tells of a new one
      m.age = min(m.age + dt, beat);
      if (guards) put(g, caps(tr('Less damage')), x + 1, y - 5, { font: 'hud-caps', shadow: true });
      worth(times, y + 10, size * pop(beat), color, 1 - harm);
      pieces(g, x, y + 21, 58, 2.2, left, left, color);
      if (risk) tag(g, tr('{0} again ends it', tr(risk)), x + 64, y + 10, { color: '#b23a2c' });
      const k = eased(m.age / 0.16);
      moves.slice(-3).reverse().forEach(({ id, more }, i) => {
        const name = trickOf(id), gain = more > 0 ? guards ? `−${share(GUARD.each * more)} %` : `+${more.toFixed(1)}` : '', at = y + 32 + (i ? 1 : 0) + (i - (i ? 1 - k : 0)) * 9.5;
        g.save();
        if (!i) { g.globalAlpha *= k; tag(g, tr(name), x - 12 * (1 - k), at, { more: gain, tint: color }); }
        else { g.globalAlpha *= [0, 0.62, 0.34][i]; put(g, caps(tr(name)), x + 5, at, { font: 'hud-caps', shadow: true }); }
        g.restore();
      });
    }
  },
  'hud-boss': {
    name: 'Boss', size: [180, 14], make: {}, props: [],
    draw(g, b, el, { data: { boss }, memory: m, dt }) {
      if (!boss) return;
      if (m.name !== boss.name) { m.name = boss.name; m.last = m.lost = undefined; }
      const now = max(0, boss.hp / boss.whole), lost = trail(m, now, dt, 0.35);
      plate(g, b.x, b.y, b.w, b.h);
      put(g, tr(boss.name), b.x + 5, b.y + 5.5); put(g, `${ceil(now * 100)} %`, b.x + b.w - 5, b.y + 5.5, { align: 1 });
      g.fillStyle = FAINT; g.fillRect(b.x, b.y + b.h - 2.6, b.w, 2.6);
      g.fillStyle = WHITE; g.fillRect(b.x, b.y + b.h - 2.6, b.w * lost, 2.6);
      g.fillStyle = HOT; g.fillRect(b.x, b.y + b.h - 2.6, b.w * now, 2.6);
    }
  },
  // One line at the top: what goes on and a number of it, in a game for points also those
  'hud-plate': {
    name: 'Plate', size: [66, 14], make: { over: '', value: '', under: '' }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const over = say(el.over, data), rest = el.under === 'left' ? tr('{0} left', data[el.value]) : `${data[el.value]} ${say(el.under, data)}`, points = data.score === undefined ? '' : grouped(data.score), glow = points ? added(m, data.score, dt, 1.2) : 0;
      const parts = [[over, WHITE], [rest, SOFT], [points, glow ? BLUE : WHITE]].filter(([text]) => text), widths = parts.map(([text]) => measure(text, 'hud-name')), wide = widths.reduce((a, w) => a + w, 0) + 9 * (parts.length - 1);
      let x = b.x + (b.w - wide) / 2;
      plate(g, x - 6, b.y, wide + 12, b.h);
      parts.forEach(([text, color], i) => { put(g, text, x, b.y + b.h / 2, { color }); if (i) { g.fillStyle = FAINT; g.fillRect(x - 4.8, b.y + 3.5, 0.6, b.h - 7); } x += widths[i] + 9; });
    }
  },
  // Sides of a match with the round between two of them, or before more. data.standings, the own side is the first one. A line under each: how far to the goal
  'hud-standings': {
    name: 'Standings', size: [204, 17], make: { over: '' }, props: [],
    draw(g, b, el, { data }) {
      const all = data.standings ?? [], over = say(el.over, data), wide = measure(over, 'text') + 12, high = 15, mid = b.y + high / 2, center = b.x + b.w / 2, face = 11;
      if (!all.length) return;
      const width = s => 11 + s.who.length * (face + 1.5) + min(66, measure(s.name, 'hud-name')) + 5 + max(14, measure(String(s.points), 'hud-num'));
      // way = 1: the points are at its left end, -1: at the right one
      const side = (s, x, w, way, own) => {
        const at = (from, size) => way > 0 ? x + from : x + w - from - size, points = max(14, measure(String(s.points), 'hud-num')), name = fitText(s.name, 'hud-name', 66.5), long = measure(name, 'hud-name');
        plate(g, x, b.y, w, high);
        g.save(); if (s.out) g.globalAlpha *= 0.5;
        put(g, s.points, at(4, points) + points / 2, mid - 0.4, { font: 'hud-num', align: 0.5, color: WHITE });
        put(g, name, at(points + 9, long), mid - 0.4);
        s.who.forEach((who, i) => avatar(g, who.mask, at(w - 4 - (s.who.length - i) * (face + 1.5) + 1.5, face), b.y + 1.6, face, { down: !s.men[i] }));
        g.restore();
        const share = max(0, min(1, s.points / (data.goal || 1)));
        g.fillStyle = FAINT; g.fillRect(x, b.y + high, w, 1.8); g.fillStyle = own ? HOT : BONE; g.fillRect(way > 0 ? x : x + w * (1 - share), b.y + high, w * share, 1.8);
      };
      const middle = x => { plate(g, x, b.y, wide, high + 1.8); put(g, over, x + wide / 2, mid + 0.4, { font: 'text', align: 0.5, color: SOFT }); };
      if (all.length === 2) { const w = max(...all.map(width)); middle(center - wide / 2); side(all[0], center - wide / 2 - 1.5 - w, w, -1, true); side(all[1], center + wide / 2 + 1.5, w, 1, false); return; }
      const w = max(...all.map(width)), whole = wide + all.length * (w + 1.5); let x = center - whole / 2;
      middle(x); x += wide + 1.5;
      all.forEach((s, i) => { side(s, x, w, 1, !i); x += w + 1.5; });
    }
  },
  'hud-level': {
    name: 'Level', size: [105, 9], make: {}, props: [],
    draw(g, b, el, { data: { levels }, memory: m, dt }) {
      if (!levels) return;
      loadIcons();   // before the first offer comes
      const { level, share, waiting, up } = levels, k = max(0, 1 - up / 0.8), text = tr('Level {0}', level) + (waiting ? `  +${waiting}` : ''), x = b.x + measure(text, 'text') + 5;
      if (level !== m.level) { m.level = level; m.seen = 0; }
      m.seen = (m.seen ?? 0) + (share - (m.seen ?? 0)) * min(1, dt * 8);
      put(g, text, b.x, b.y + 3.6, { font: 'text', shadow: true, color: k || waiting ? BLUE : SOFT });
      line(g, x, b.y + 3.2 - k / 2, b.x + b.w - x, 1.3 + k, m.seen, k || waiting ? BLUE : BONE);
    }
  },
  // Brass of this game beside the card of the player, only when some more has come
  'hud-brass': {
    name: 'Brass of this game', size: [60, 14], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const k = added(m, data.earned, dt, 2.4), y = b.y + b.h / 2;
      if (!k || m.more <= 0) return;
      g.globalAlpha *= k; g.fillStyle = WHITE; lift(g); g.beginPath(); cartridge(g, b.x, y, 12, 4.4); g.fill(); flat(g);
      write(g, `+${m.more}`, b.x + 16, y, { font: 'hud-name', color: WHITE, raw: true });
    }
  },
  // Money of this game. right = at the merchant
  'hud-cash': {
    name: 'Cash of this game', size: [90, 11], make: { right: false }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const k = added(m, data.cash, dt, 2.4), y = b.y + b.h / 2, text = dollars(data.cash), font = el.right ? 'big' : 'hud-name', w = measure(text, font);
      if (el.right) { plate(g, b.x + b.w - w - 16, b.y, w + 16, b.h); put(g, text, b.x + b.w - 8, y, { font, color: CASH, align: 1 }); return; }
      put(g, text, b.x, y, { color: CASH, shadow: true });
      if (k) { g.globalAlpha *= k; write(g, m.more > 0 ? `+${m.more}` : `−${-m.more}`, b.x + 5 + w, y, { font: 'hud-name', color: m.more > 0 ? CASH : HOT, raw: true }); }
    }
  },
  // The others in a game of zombies, one over another from the bottom: the picture, the name and the level, life, focus that is blue once it is full, rounds, money and the upgrades they have. Three of them have to fit
  'hud-mates': {
    name: 'Friends', size: [105, 150], make: {}, props: [],
    draw(g, b, el, { data, memory, dt }) {
      const x = b.x + 18, right = b.x + b.w, w = right - x;
      let bottom = b.y + b.h;
      for (const m of data.mates ?? []) {
        const now = m.down ? 0 : max(0, m.hp / m.whole), low = now <= 0.3, lost = trail(memory[m.name] ??= {}, now, dt), rows = min(SMALL_ROWS, ceil(m.taken.length / SMALL_ROW)), y = bottom - 26 - rows * SMALL_STEP, level = tr('Level {0}', m.level);
        avatar(g, m.mask, b.x, y + 1, 14.5, { down: m.down });
        put(g, level, right, y + 4.6, { font: 'text', align: 1, color: SOFT, shadow: true });
        put(g, fitText(m.name, 'hud-name', w - measure(level, 'text') - 4), x, y + 4.6, { color: m.down ? HOT : BONE, shadow: true });
        line(g, x, y + 11.2, w, 1.5, m.down ? m.up ?? 0 : now, m.down ? BLUE : low ? HOT : WHITE, m.down ? 0 : lost);
        if (!m.down) line(g, x, y + 14.2, w, 1, m.focus, m.slows || m.focus >= 1 ? BLUE : SOFT);
        if (m.down) put(g, tr('down'), x, y + 20.4, { font: 'text', color: HOT, shadow: true });
        else { put(g, m.rounds, x, y + 20.4, { font: 'digits', color: m.rounds ? WHITE : HOT, shadow: true }); put(g, `/ ${m.spare}`, x + measure(String(m.rounds), 'digits') + 2.5, y + 20.4, { font: 'text', color: m.spare ? SOFT : HOT, shadow: true }); }
        put(g, dollars(m.cash), right, y + 20.4, { font: 'digits', align: 1, color: CASH, shadow: true });
        smallTiles(g, m.taken, b.x, y + 26);
        bottom = y - 5;
      }
    }
  },
  // Somebody is being got up: data.revive = { text, up: 0 to 1, left: s to the end, null = it runs back }, for the one who lies there and for the one who helps. It goes away a moment after the end
  'hud-revive': {
    name: 'Getting up', size: [124, 24], make: {}, props: [],
    draw(g, b, el, { data: { revive }, memory: m, dt }) {
      if (revive) { if (!(m.k > 0)) m.up = revive.up; m.last = revive; }
      m.k = max(0, min(1, (m.k ?? 0) + (revive ? dt / 0.12 : -dt / 0.3)));
      if (!m.k || !m.last) return;
      const { text, left } = m.last, back = left === null, h = 7, d = h * LEAN, y = b.y + 14, w = b.w - d;
      const to = !revive && m.last.up > 0.9 ? 1 : m.last.up;   // the last message may come a little before the end
      m.up += (to - m.up) * min(1, dt * 14);
      const part = (from, long, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(from + d, y); g.lineTo(from + long + d, y); g.lineTo(from + long, y + h); g.lineTo(from, y + h); g.fill(); };
      g.save(); g.globalAlpha *= m.k;
      const time = back ? '' : `${max(0, left).toFixed(1)} s`;
      put(g, fitText(caps(text), 'hud-caps', w - 26), b.x + d, b.y + 6, { font: 'hud-caps', color: back ? HOT : WHITE, shadow: true });
      put(g, time, b.x + b.w, b.y + 6, { font: 'hud-caps', align: 1, color: WHITE, shadow: true });
      part(b.x, w, 'rgba(8,8,8,.82)');
      if (m.up > 0.005) part(b.x, w * m.up, back ? HOT : BLUE);
      g.restore();
    }
  },
  // Pictures per second, when the player wants to see them: the course of the whole game, its average and its drops, see game/frames.js. The numbers stand for a moment, otherwise nobody could read them. It is drawn aside only as often, so that measuring costs next to nothing
  'hud-fps': {
    name: 'Pictures per second', size: [112, 62], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      if (settings.now.counter !== 'on') return;
      if (measured !== data) { measured = data; frames.clear(); }
      const took = clock.took(dt, document.timeline?.currentTime ?? performance.now()), k = g.getTransform().a, w = round(b.w * k), h = round(b.h * k);
      if (took) frames.add(took);
      if (!((m.wait = (m.wait ?? 0) - dt) > 0) || m.sheet.width !== w || m.sheet.height !== h) {
        m.wait = 0.25; m.sheet ??= document.createElement('canvas');
        if (m.sheet.width !== w || m.sheet.height !== h) { m.sheet.width = w; m.sheet.height = h; }
        const page = m.sheet.getContext('2d');
        page.setTransform(1, 0, 0, 1, 0, 0); page.clearRect(0, 0, w, h); page.setTransform(k, 0, 0, k, 0, 0);
        course(page, b.w, b.h, round(data.fps));
      }
      g.drawImage(m.sheet, b.x, b.y, b.w, b.h);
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
        if (one.level > 1) { g.fillStyle = '#0b0e09'; g.fillRect(x + TILE - 5.6, y + TILE - 6, 5.6, 6); write(g, one.level, x + TILE - 2.8, y + TILE - 2.9, { font: 'about', align: 0.5, color: BONE, shadow: false, raw: true }); }
      });
      if (over) tip(g, b, ...over);
      if (peek) { g.save(); g.fillStyle = BONE; g.strokeStyle = '#000'; g.lineWidth = 0.5; g.translate(b.x + peek[0], b.y + peek[1]); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 9); g.lineTo(2.3, 7); g.lineTo(6.3, 6.5); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      else if (!left) write(g, 'What it does', b.x + keycap(g, keys.name('board'), b.x, low + 9) + 4, low + 9);
    }
  }
};
