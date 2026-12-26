// How hands hold the Saiga-12 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Its grip, trigger and handle are those of the AK-47, so are the holds of them. Only the box of shells is deeper
import { hands as ak } from '../ak-47/grips.js';

const own = {
  magazine: {},
  support: {}
};
export const grips = ak.grips.map(g => ({ ...g, ...own[g.id] }));
export const hands = { ...ak, grips };
