// The achievements of this player and what the screen says about a new one. They are finished in the game and paid in the main menu, see ui/achievements.js.
//   achieve(shooter.sfx)('kill', facts)   something happened in a place whose sounds these are
import { createAchievements } from 'engine';
import { telemetry } from '../game/telemetry.js';
import { collection } from '../collection/own.js';
import { LIST } from './list.js';

export const achievements = createAchievements(LIST);
export const fresh = [];   // finished and not yet shown, the one on the screen first
export const achieve = sfx => (event, facts) => {
  const now = achievements.tell(event, facts);
  if (!now.length) return;
  fresh.push(...now);
  for (const { id } of now) telemetry.tell('achievement_finished', { achievement: id });
  sfx.play('achievement', {}, { delay: 0.35 });   // after the sounds of the kill
};
// Brass for one of them, 0 = it was paid already or is not finished
export const claim = id => collection.earn(achievements.claim(id));
export const claimAll = () => achievements.waiting.reduce((sum, id) => sum + claim(id), 0);
