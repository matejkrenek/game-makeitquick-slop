// A shorter way to draw with the kit of the large maps: it knows what bullets find in each material of Desert town and which way its grain goes.
//   const q = pen(kit); q.put(geometry, 'wood', [x, y, z], turn); q.solid(x0, y0, z0, x1, y1, z1, 'wood');     far = true: nobody gets there, no shadow and no bullets
const { min, abs } = Math;
// Those that are not here are only looked at
const SURFACE = { sand: 'sand', clay: 'clay', ochre: 'clay', white: 'clay', rose: 'clay', stone: 'clay', jar: 'clay', wood: 'wood', door: 'wood', trunk: 'wood', iron: 'metal', sack: 'sand', red: 'cloth', blue: 'cloth', sail: 'cloth', carpet: 'cloth', fruit: 'wood', spice: 'sand', gold: 'sand', dark: 'clay', water: 'clay' };

export const pen = (kit, far = false) => ({
  // turn = [x, y, z] or only y. uv as in put() of the kit
  put(geo, name, at = [0, 0, 0], turn = 0, { uv = /wood|door/.test(name) ? 'grain' : 'metres', ...o } = {}) { kit.put(name, geo, at, { turn, uv, far, hit: far ? null : SURFACE[name] ?? null, ...o }); },
  // Stops people and cases, bullets meet what is drawn
  solid(x0, y0, z0, x1, y1, z1, surface = 'clay') { kit.solid(abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), [(x0 + x1) / 2, min(y0, y1), (z0 + z1) / 2], surface, { shot: false, cases: true }); }
});
