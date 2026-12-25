// Languages: every text for the player has its translation, tr() fills values in and one key may have more meanings
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, language, tr } from '../../lang/index.js';
import { textsOf } from '../../lang/texts.mjs';

after(() => language.set('en'));
const holes = text => (text.match(/\{\w+\}/g) ?? []).sort().join();

test('every text is in every language, with the same values in it', () => {
  const { found, bare } = textsOf();
  assert.ok(found.size > 600);
  assert.deepEqual(bare, [], 'put together without tr()');
  for (const { texts } of Object.values(LANGUAGES)) if (texts) {
    assert.deepEqual([...found].filter(([text]) => !Object.hasOwn(texts, text)).map(([text, where]) => `${text}  ${where}`), [], 'missing, see npm run lang');
    for (const [text, own] of Object.entries(texts)) assert.equal(holes(own), holes(text), text);
  }
});
test('tr() gives the text of the language, with values', () => {
  language.set('en');
  assert.equal(tr('Round {0}', 3), 'Round 3');
  assert.equal(tr('Back|walk'), 'Back');
  language.set('cs');
  assert.equal(tr('Round {0}', 0), 'Kolo 0');
  assert.equal(tr('Back'), 'Zpět');
  assert.equal(tr('Back|walk'), 'Dozadu');
  assert.equal(tr('Something nobody has translated {0}', 1), 'Something nobody has translated 1');
  assert.equal(tr(12), 12);
  assert.equal(tr('toString'), 'toString');
  language.set('of nobody');
  assert.equal(language.id, 'cs');
});
