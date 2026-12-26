// The achievements of this player and who tells the player about a new one (menu/won.js). They are finished in the game and paid in the main menu, see menu/achievements.js.
//   achieve(shooter.sfx)('kill', facts)   something happened in a place whose sounds these are
import { createAchievements } from 'engine';
import { telemetry } from '../game/telemetry.js';
import { collection } from '../collection/own.js';
import { LIST } from './list.js';

export const achievements = createAchievements(LIST);
let show = () => {};
export const onAchieved = f => { show = f; };   // f(items) gets those that were finished just now
export const achieve = sfx => (event, facts) => {
  const now = achievements.tell(event, facts);
  if (!now.length) return;
  show(now);
  for (const { id } of now) telemetry.tell('achievement_finished', { achievement: id });
  sfx.play('achievement', {}, { delay: 0.35 });   // after the sounds of the kill
};
// Brass for one of them, 0 = it was paid already or is not finished
export const claim = id => collection.earn(achievements.claim(id));
export const claimAll = () => achievements.waiting.reduce((sum, id) => sum + claim(id), 0);
