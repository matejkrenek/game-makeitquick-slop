// MakeItQuick Slop: plugs the game's content into the engine. What can be passed is described in engine/extend.js
import { start, extend } from 'engine';

extend({
  project: { hide: ['model', 'story', 'ui', 'world', 'cutscenes'], empty: true, ui: 'smooth' },   // the hidden views of the engine are for pixel art or not needed yet
  views: [
    { id: 'trial', name: 'Trial', icon: 'cube', root: 'trial', load: () => import('./trial/view.js').then(m => m.createTrialView) }
  ]
});
start({ first: 'trial' });
