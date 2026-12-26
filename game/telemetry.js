// The one that tells how far this player got, see reports.js. The developer mode sends nothing, so that testing is not counted, and neither does the app, which may not connect there
import { desktop, dev } from 'engine';
import { TELEMETRY } from '../data/telemetry.js';
import { language } from '../lang/index.js';
import { VERSION } from '../ui/changes.js';
import { settings } from '../ui/settings.js';
import { createReports } from './reports.js';

export const telemetry = createReports({
  settings, key: TELEMETRY.key, game: TELEMETRY.game,
  able: () => !!TELEMETRY.key && !desktop && !dev.on,
  about: () => ({ version: VERSION, language: language.id, page: location.hostname }),
  send: body => fetch(TELEMETRY.address, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
});
export const conditions = { measured: ['The game can send how far the player got', () => telemetry.able] };
addEventListener('visibilitychange', () => telemetry.seen(!document.hidden));
addEventListener('pagehide', () => telemetry.end());
