// What players are asked about the game: the page Feedback (menu/feedback.js) and the window after some games (menu/after.js). Ids are what is sent, graphs stand on them, so they do not change once somebody has answered. Texts are English, their Czech is in lang/cs.js
// The page: what can be rated from 1 to 5, whether they would tell a friend, and what a message can be: [its name, the question over the field]
export const RATED = { fun: 'Fun', shooting: 'Shooting', weapons: 'Weapons', moves: 'Movement and tricks', enemies: 'Zombies and bots', maps: 'Maps', controls: 'Controls', graphics: 'Graphics', sounds: 'Sounds', music: 'Music', menu: 'Menu', smooth: 'Smoothness' };
export const BEST = 5;
export const FRIEND = { yes: 'Yes', maybe: 'Maybe', no: 'No' };
export const TOPICS = { opinion: ['Opinion', 'What is good and what is not?'], bug: ['Bug', 'What happened, and what did you do before it?'], idea: ['Idea', 'What would you add or change?'] };
export const LONGEST = { text: 2000, mail: 120, short: 500 };   // characters, short = the field of the window
// The window after a game: [id, question, answers]
export const QUESTIONS = [
  ['fun', 'Did you enjoy it?', { 1: 'Not at all', 2: 'A little', 3: 'It was okay', 4: 'Yes', 5: 'Very much' }],
  ['level', 'How hard was it?', { easy: 'Too easy', right: 'Just right', hard: 'Too hard' }],
  ['bug', 'Did anything go wrong?', { no: 'Nothing', small: 'A small bug', big: 'A big bug' }]
];
