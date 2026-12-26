// How far players get, so that it can be seen where they stop. Only those who allowed it send anything: the screen menu-consent asks once before the main menu, `telemetry` in the settings changes it at any time. The game never waits for it and does not mind when it fails. Runs in Node, game/telemetry.js puts it together for the game.
// Every event has: the name of the game and its version, a random number made for this browser (forgotten when the player turns it off), the mode, minutes with the game in sight, the language and the website. No name, no text of the player, nothing about the computer.
//   visit_started, visit_ended
//   mode_opened { friends }                                          the mode is in every event: range, zombies, free, teams, assembly, tutorial, or menu
//   match_finished { won, map, level, players, points, friends }     a match to its end
//   zombies_finished { map, wave, score, friends }                   also when the player left before the end
//   weapon_built { weapon, helped, seconds }
//   achievement_finished { achievement }
// Answers of the player go the same way, but by their own hand, so also without that permission: feedback_given (the page Feedback: ratings from 1 to 5, favourite, friend, topic, text, mail) and game_rated (the window after a game: mode, fun, level, bug, text), both with the browser and the size of its window. Without the permission, and always with an e-mail, each has a random number of its own, so that nobody can be followed by them
// Whatever else is sent has to be in the text of the question too (menu/ask.js). Names of events and ids are what graphs are made of, so they do not change
const KEY = 'player-number', WAIT = 12000;   // ms before sent answers count as lost

// able() = it can be used here at all, reach() = answers can be written here, though the developer mode does not send them, send(body, options of fetch) = a promise, about() = what is added to every event, now() = ms
export function createReports({ settings, able, reach = able, send, about = () => ({}), store = globalThis.localStorage, now = () => performance.now(), key = '', game = '' }) {
  let made = null, open = false, begun = false, mode = 'menu', seen = 0, since = now();   // made = the number when the browser cannot remember it, seen = ms before the page was hidden, since = when it was shown, null = it is hidden
  const allowed = () => able() && settings.now.telemetry === 'on';
  function player() {
    try {
      const kept = store.getItem(KEY);
      if (kept) return kept;
      made ??= crypto.randomUUID();
      store.setItem(KEY, made);
    } catch { made ??= crypto.randomUUID(); }
    return made;
  }
  function forget() { made = null; begun = false; try { store.removeItem(KEY); } catch {} }
  function tell(event, more) {
    if (!allowed()) return;
    try { send(body(event, player(), more)).catch(() => {}); } catch {}
  }
  function body(event, id, more) {
    const minutes = Math.round((seen + (since === null ? 0 : now() - since)) / 6000) / 10;
    return { api_key: key, event, distinct_id: id, timestamp: new Date().toISOString(), properties: { game, mode, minutes, ...about(), ...more, $process_person_profile: false, $geoip_disable: true } };
  }
  function begin() { if (!open || begun || !allowed()) return; begun = true; tell('visit_started'); }
  settings.on(({ telemetry }) => { if (telemetry === 'on') begin(); else forget(); });
  return {
    get able() { return able(); },
    get reachable() { return reach(); },
    // The player has not answered yet
    get asks() { return able() && settings.now.asked === 'no'; },
    answer(yes) { settings.set('asked', 'yes'); settings.set('telemetry', yes ? 'on' : 'off'); },
    begin() { open = true; begin(); },
    opened(id, friends = false) { mode = id; tell('mode_opened', { friends }); },
    // Back in the main menu
    left() { mode = 'menu'; },
    tell,
    // What the player has answered: 'sent', 'off' = nothing is sent from here, 'lost' = it did not get there
    async answers(event, given) {
      if (!able()) return 'off';
      try { return (await send(body(event, allowed() && !given.mail ? player() : crypto.randomUUID(), { ...given, browser: globalThis.navigator?.userAgent, window: `${globalThis.innerWidth} x ${globalThis.innerHeight}` }), { signal: AbortSignal.timeout(WAIT) })).ok ? 'sent' : 'lost'; } catch { return 'lost'; }
    },
    seen(yes) { if (yes) since ??= now(); else if (since !== null) { seen += now() - since; since = null; } },
    end() { if (begun) tell('visit_ended'); }
  };
}
