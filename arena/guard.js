// The zombie mode only: moves of a combo keep the player safer instead of bringing points. Only arithmetic, runs in Node.
//   const share = guardOf(combo.times), more = escapeOf(id, since); harm *= leftOf(share, more);
import { kindOf } from './combo.js';

// each = share of the harm that ×1 more of a combo takes away, for as long as the combo lasts, most = all of it at most. escape = share of the rest that a move takes away while it goes on and `after` s longer, so that one can get out of a crowd. Moves that do not get anybody away have none
export const GUARD = { each: 0.375, most: 0.6, after: 1, escape: { flip: 0.6, roll: 0.3, slide: 0.3, dodge: 0.3, dive: 0.3, vault: 0.3, climb: 0.3, wallrun: 0.3, 'wall-jump': 0.3 } };
export const guardOf = times => Math.min(GUARD.most, GUARD.each * (times - 1));
export const escapeOf = (id, since = 0) => since <= GUARD.after ? GUARD.escape[kindOf(id)] ?? 0 : 0;   // since = s from its end
export const leftOf = (guard, escape = 0) => (1 - guard) * (1 - escape);   // share of the harm the player still gets
