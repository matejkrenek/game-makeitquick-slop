// npm run lang: what has no translation, what is no longer used and where a value is missing in one. Ends with 1 when something is missing
import { LANGUAGES } from './index.js';
import { textsOf } from './texts.mjs';

const { found, bare } = textsOf();
let bad = 0;
const say = (title, lines) => { if (lines.length) console.log(`${title}\n${lines.map(l => '  ' + l).join('\n')}\n`); };
const holes = text => (text.match(/\{\w+\}/g) ?? []).sort().join();
for (const [id, { texts }] of Object.entries(LANGUAGES)) if (texts) {
  const missing = [...found].filter(([text]) => !Object.hasOwn(texts, text)), odd = Object.entries(texts).filter(([text, own]) => holes(text) !== holes(own));
  bad += missing.length + odd.length;
  say(`Missing in lang/${id}.js:`, missing.map(([text, where]) => `${JSON.stringify(text)}  ${where}`));
  say(`Other values in {} than the English text, lang/${id}.js:`, odd.map(([text, own]) => `${text}  ->  ${own}`));
  say(`Not found in the code, lang/${id}.js (maybe an old text):`, Object.keys(texts).filter(text => !found.has(text)).map(t => JSON.stringify(t)));
}
bad += bare.length;
say('Put together without tr():', bare);
if (!bad) console.log(`All ${found.size} texts are translated.`);
process.exitCode = bad ? 1 : 0;
