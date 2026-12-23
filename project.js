// MakeItQuick Slop: plugs the game's content into the engine. What can be passed is described in engine/extend.js
import { start, extend } from 'engine';
import { screens } from './range/view.js';

extend({
  project: { hide: ['model', 'story', 'ui', 'world', 'cutscenes'], empty: true, ui: 'smooth' },   // the hidden views of the engine are for pixel art or not needed yet
  views: [
    { id: 'range', name: 'Range', icon: 'hit', root: 'range', load: () => import('./range/view.js').then(m => m.createRangeView) },
    { id: 'trial', name: 'Trial', icon: 'cube', root: 'trial', load: () => import('./trial/view.js').then(m => m.createTrialView) }
  ],
  screens
});
start({ first: 'range' });
