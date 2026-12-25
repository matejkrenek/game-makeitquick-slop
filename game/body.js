// The body of the player in any place: seen from the neck to the shoes by who looks down, dressed as the loadout says, and its shadow, see `own` in 3d/figure.js of the engine.
//   const body = await createOwnBody(stage);
//   every frame, after shooter.update(): body.pose(dt, shooter.gun.hands.arms); after shooter.after(): body.draw(dt). body.show(false) where the player is not there, such as in the menu
//   shootsSelf(shooter, body, ({ part, id, share, way, place }) => ...): a bullet of the player hits the own body. Only what is right where the weapon points, never the head and the arms, see `itself` in 3d/firearm.js of the engine
import { createFigure } from 'engine';
import { WEAPONS } from '../arena/waves.js';
import { BODY, FIGHTER } from '../duel/opponent.js';
import { wear } from '../duel/wardrobe.js';
import { settings } from '../ui/settings.js';

export async function createOwnBody(stage) {
  const body = await createFigure(stage, { ...FIGHTER, own: true, scale: stage.person.eye / BODY.eye });
  settings.on(now => wear(body, now));
  return body;
}

// id = the weapon, share = of its speed at the muzzle that is left. place and way = what body.hit() and blood want
export function shootsSelf(shooter, body, onHit) {
  shooter.each((gun, { id }) => {
    const fastest = gun.weapon.spec.bullet.speed / 1000;
    gun.itself = { find: body.meet, through: WEAPONS[id].through, onHit: ({ part, speed, way, point, normal }) => onHit({ part, id, share: Math.min(1, speed / fastest), way, place: { at: point, normal } }) };
  });
}
