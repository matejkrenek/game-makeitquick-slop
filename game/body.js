// The body of the player in any place: seen from the neck to the shoes by who looks down, dressed as the loadout says, and its shadow, see `own` in 3d/figure.js of the engine.
//   const body = await createOwnBody(stage);
//   every frame, after shooter.update(): body.pose(dt, shooter.gun.hands.arms); after shooter.after(): body.draw(dt). body.show(false) where the player is not there, such as in the menu
import { createFigure } from 'engine';
import { BODY, FIGHTER } from '../duel/opponent.js';
import { wear } from '../duel/wardrobe.js';
import { settings } from '../ui/settings.js';

export async function createOwnBody(stage) {
  const body = await createFigure(stage, { ...FIGHTER, own: true, scale: stage.person.eye / BODY.eye });
  settings.on(now => wear(body, now));
  return body;
}
