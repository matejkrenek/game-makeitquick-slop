// Finds the texts for the player in the code, for check.mjs and the tests. It reads files as text, so nothing has to run: every string that looks like words is a text, except for those that are clearly something else (names for editors, addresses, errors).
import { readFileSync, readdirSync } from 'node:fs';
import { strangers } from '../duel/friend.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8');
// Where texts for the player are. A new folder or file with some goes here
const PLACES = ['menu/', 'ui/', 'achievements/', 'collection/', 'arena/', 'assembly/', 'tutorial/', 'range/', 'game/', 'data/credits.js', 'data/feedback.js', 'sound/theme.js', 'weapons/finishes.js', 'weapons/stats.js', 'weapons/glock-19/grips.js', 'weapons/sights/sights.js', 'weapons/muzzle/muzzles.js', 'weapons/foregrips/foregrips.js', 'weapons/rail/beams.js', 'duel/', 'duel/maps/list.js', 'arena/maps/list.js'];
// Only for editors and for trying things out, printed on things in the world like the signs of a map, or without any texts
const SKIPS = /^(ui\/(draw|upgrade-icons)\.js|assembly\/(grips|hands)\.js|arena\/(exhibit|testing|box-models)\.js|duel\/(watch|impacts|chain|ground|exhibit|clothes|pieces)\.js|game\/(acrobat|debug|theme|tags|telemetry)\.js|range\/(belt|workbench|stripping|bench|filling|performance|target)\.js|range\/(moves|reloads|inspects|idle|ways|pump|bolt|openbolt|breakopen|slap|revolver|surfaces)\.js)/;
// The same in every language: names of things, keys and signs
export const SAME = new Set(['1% low', '0.1% low', 'Deadstunt', 'Cheeseness', 'Reitanna', 'Tonsofpaperbrokenpen', 'Make It Quick', 'MakeItQuick', 'RATOS & CLAUDE', 'Stack It', '(: Honzíg :), Lexiik, Mrkvička', 'Glock 19', 'CZ P-10 C', 'Walther PDP', 'Desert Eagle', 'Colt 1911', 'AK-47', 'Remington 870', 'SSG 10', 'Dragunov SVD', 'MAC-10', 'Saiga-12', 'MP5', 'Esc', 'Shift', 'Ctrl', 'Alt', 'Tab', 'Caps Lock', 'ABC 234', 'R8 Revolver', 'Operator', 'Ranger', 'Pad', 'Num ', 'Num +', 'Num -', 'Num *', 'Num /', 'Num .', 'Num Enter', '2× @dodge', 'Matěj “RATOS” Křenek', 'CC BY', 'CC BY 3.0', 'CC BY 4.0', 'CC0 1.0', 'OFL 1.1']);

const STRINGS = /\/\*[^]*?\*\/|(?<![:'"`\\])\/\/[^\n]*|'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`/g;
const plain = text => text.replace(/\\n/g, '\n').replace(/\\u([0-9a-f]{4})/gi, (all, code) => String.fromCharCode(parseInt(code, 16))).replace(/\\(.)/g, '$1');
// Words: it begins with a capital letter, or there are at least two words, and nothing in it looks like code
const words = t => /[A-Za-z]{2}/.test(t) && !/[<>=;#_]|\{fps\}|^YXZ$|^Digit$|blur\(|\d+px|^\W*do:|\bpx\b|rgba?\(|\/\/|\.(js|png|webp|json)\b|^@\w+$|^[A-Z][a-z]+[A-Z0-9]/.test(t) && (/^[A-Z{+0-9,]/.test(t) || / /.test(t.trim())) && !/^\W*\{\w+\}\W*$/.test(t);
const files = path => path.endsWith('.js') ? [path] : readdirSync(new URL(path, root), { withFileTypes: true }).filter(f => f.isFile() && f.name.endsWith('.js')).map(f => path + f.name);

// { found: text → where it is, bare: [texts put together without tr()] }
export function textsOf(places = PLACES) {
  const found = new Map(), bare = [];
  const add = (text, where) => { if (/[a-z]/i.test(text) && !found.has(text) && !SAME.has(text)) found.set(text, where); };
  for (const path of [...new Set(places.flatMap(files))].filter(p => !SKIPS.test(p))) {
    const src = read(path);
    // Also those inside of a template
    for (const m of src.matchAll(/\btr?\('((?:\\.|[^'\\\n])+)'/g)) add(plain(m[1]), `${path}:${src.slice(0, m.index).split('\n').length}`);
    for (const m of src.matchAll(STRINGS)) {
      const text = m[1] ?? m[2] ?? m[3], line = src.slice(0, m.index).split('\n').length, said = path === 'duel/friend.js' || /\bsay\(/.test(src.slice(src.lastIndexOf('\n', m.index), m.index)) && path.startsWith('duel/'), where = `${path}:${line}`;
      if (text === undefined || text.includes('${') && m[3] === undefined) continue;
      const before = src.slice(Math.max(0, m.index - 40), m.index), after = src.slice(m.index + m[0].length, m.index + m[0].length + 60);
      if (!(m[3] ?? '').includes('${') && (/\b(tr?\(|write\(g, |small\(g, )$/.test(before) || /\bsay\($/.test(before) && path.startsWith('duel/'))) { add(plain(text), where); if (said) for (const one of [true, false]) add(strangers(plain(text), one), where); continue; }
      // Of weapons only their own names are for players, their parts belong to the Objects view
      if (path.startsWith('weapons/') && !(/\bid: '[\w-]+', name: $/.test(before) && !path.endsWith('grips.js') || /\b(of|under)\('[\w-]+', $/.test(before) || path.endsWith('finishes.js') && /\b(AREAS =|called:) \{.*: $/.test(src.slice(src.lastIndexOf('\n', m.index), m.index)) || path.endsWith('grips.js') && src.indexOf('export const skins') < m.index && src.indexOf('export const hands') > m.index && (/name: $/.test(before) || /\['\w+', $/.test(before)))) continue;
      // In the credits a row with a licence has the name of an author
      if (path === 'data/credits.js' && (/\brow\('[^']*', $/.test(before) && /^, ([A-Z]|'[^'])/.test(after) || /\brow\(.*', $/.test(src.slice(src.lastIndexOf('\n', m.index), m.index)) && !/\brow\('[^']*', $/.test(before))) continue;
      // The menu is HTML: classes, selectors and shapes begin with a small letter, a mark or are a path
      if (path.startsWith('menu/') && (/^[^A-Z{0-9]|^M\d/.test(text) || /[<[]/.test(text) || /With\($/.test(before))) continue;
      // Names of elements, screens and controls are for editors, the rest here is code
      if (/\bname: $/.test(before) && /^, (size:|full:|props:|a:|\.\.\.at\(|\.\.\.\(|cards)/.test(after) || /name: $/.test(before) && /^ \+ \(/.test(after) || /[sS]creen\(id, name \+ $/.test(before) || /[sS]creen\('[\w-]+', $/.test(before) || /(Error\(|import\(|from |getItem\(|\bkey: |\bid: |\bcode: |\bfamily: |\.font = |key ===? |console\.\w+\()$/.test(before) || /\w+: \[$/.test(before) && /^, \(\) => /.test(after) || /^: |^\]?: \[/.test(after) && /[{,]\s*$/.test(before)) continue;
      if (m[3] !== undefined && text.includes('${')) {
        const own = text.replace(/ ?\bFPS\b/g, '').replace(/\$\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, '\0');
        if (/[A-Za-z]{3,}/.test(own) && !own.includes('${') && /^[^#(]*$/.test(own) && !/[-:/;=<]\0|\0[-:/;=<]|\brgba?\b|calc|px|url/.test(own)) bare.push(`${where}  \`${text}\``);
      } else if (words(plain(text)) && !(path === 'collection/tiers.js' && /^[a-z]/.test(text))) { add(plain(text), where); if (said) for (const one of [true, false]) add(strangers(plain(text), one), where); }
    }
  }
  return { found, bare };
}
