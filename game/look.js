// Values of the picture that all modes share, a place adds its own. See 3d/picture.js of the engine
import { graphics } from 'engine';

graphics.grained(0.3);   // the grain of the film, always there, the player has no say in it
export const LOOK = { film: 1, sharpen: 0.5, aoSamples: 10 };
