const fs = require('fs'), t = fs.readFileSync('game/view.js', 'utf8'), to = t.replace('let places = null,', 'globalThis.__go = { get places() { return places; }, get opens() { return opens; } }; let places = null,');
if (to === t) throw new Error('nothing to open');
fs.writeFileSync('game/view.js', to);
