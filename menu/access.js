// Who may come into an own room: Public, Friends, Private. The same row before a game and in its pause, only the host has it
import { LISTS, settings } from '../ui/settings.js';
import { chips, esc, t } from './kit.js';

const MEANS = { public: 'Anybody who searches finds it', friends: 'Only with the code', private: 'Nobody else gets in' };
export const hosts = d => !d.guest && ['waiting', 'here'].includes(d.net);
export const accessOf = d => hosts(d) ? chips('Who can join', 'access', LISTS.access, settings.now.access).replace(/<\/div>$/, `<small>${esc(t(MEANS[settings.now.access]))}</small></div>`) : '';
