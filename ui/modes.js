// Modes after Play in the main menu. A new mode = an entry here, a line in CARDS of menu/modes.js, its picture by tools/ui/modes.mjs and what its action does in range/view.js and game/view.js
// length = how long one game takes, loads = key of the data that says it is on its way
export const MODES = [
  { id: 'arena', name: 'Zombies', length: 'Until you fall', loads: 'loading' },
  { id: 'free', name: 'Free for all', length: '3 to 5 min', loads: 'free_loading' },
  { id: 'teams', name: '2 v 2', length: '3 to 5 min', loads: 'teams_loading' },
  { id: 'range', name: 'Range', length: 'As long as you like', loads: 'range_loading' },
  { id: 'assembly', name: 'Assembly', length: 'About a minute', loads: 'assembly_loading' },
  { id: 'tutorial', name: 'Tutorial', length: 'About 5 min', loads: 'tutorial_loading' }
];
