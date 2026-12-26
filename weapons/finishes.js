// Finishes, the skins of weapons: paint over a weapon and over everything that is on it. All of them fit every weapon, the player gets them from crates and chooses them for each weapon in the loadout, one for all of it or another one for every area.
// Pictures by tools/finishes/finishes.py, the format is in 3d/coat.js of the engine: rough, metal = [of the paint, of the special places of the picture].
// A new one: its function there, an entry here, its tier in collection/tiers.js and `node tools/ui/gear.mjs` for its card. No three.js or DOM here
const TILE = 0.192;   // m of the weapon in one picture
const of = (id, name, how) => ({ id, name, map: new URL(`../models/finish-${id}.webp`, import.meta.url).href, tile: TILE, ...how });

export const finishes = [
  of('sand', 'Sand', { rough: [0.62, 0.62], worn: 0.9 }),
  of('woodland', 'Woodland', { rough: [0.66, 0.66], worn: 0.9 }),
  of('arctic', 'Arctic', { rough: [0.6, 0.6], worn: 0.8 }),
  of('carbon', 'Carbon', { rough: [0.26, 0.26], metal: [0.25, 0.25], worn: 0 }),
  of('tiger', 'Tiger', { rough: [0.5, 0.5], worn: 0.5 }),
  of('wave', 'Big wave', { rough: [0.34, 0.24], metal: [0, 1], worn: 0.3 }),
  of('night', 'Night city', { rough: [0.3, 0.3], metal: [0.3, 0], worn: 0, glow: 1 }),
  of('christmas', 'Christmas', { rough: [0.85, 0.85], worn: 0 }),
  of('lava', 'Lava', { rough: [0.8, 0.5], worn: 0, glow: 1.8 }),
  of('regal', 'Royal gold', { rough: [0.22, 0.24], metal: [0, 1], worn: 0 }),
  of('viper', 'Viper', { rough: [0.3, 0.26], metal: [0.35, 0.8], worn: 0, pearl: 0.45 })
];
// Parts that stay bare metal under any paint: what slides inside, springs, pins and barrels that move in and out of a slide
const INSIDE = 'markings.*|.*spring.*|firing_pin.*|striker.*|recoil_.*|mag_follower|locking_block|connector|ejector|extractor|trigger_bar|trigger_housing|rails|serial_plate|pins|sear|disconnector|link|lifter|bolt|bolt_carrier|piston|cleaning_rod|grip_screws|bead|mag_numbers';
// Areas of a weapon that are painted each on its own, and what they are called. body = all that is no other area, things = sights, things on the muzzle and whatever else is put on it
export const AREAS = { body: 'Body', barrel: 'Barrel', things: 'Attachments' };
// How a weapon takes the paint, `coat` of its entry in range/weapons.js. Nothing covers the barrel of a long weapon or of the Desert Eagle, and the magazine of the AK-47 is seen whole.
// areas = parts of the model that are not its body, with everything on them, see 3d/coat.js. What covers the barrel is painted instead of a hidden one, called = its name then
const SLIDE = { areas: { barrel: /^slide$/ }, called: { barrel: 'Slide|part' } };
export const COATS = {
  pistol: { bare: new RegExp(`^(${INSIDE}|barrel|mag_body)$`), ...SLIDE },
  machine: { bare: new RegExp(`^(${INSIDE}|barrel|mag_body)$`), areas: { barrel: /^upper_receiver$/ }, called: { barrel: 'Upper part' } },   // the MAC-10, nearly all of its barrel is inside
  open: { bare: new RegExp(`^(${INSIDE}|mag_body)$`), areas: { barrel: /^barrel$/ } },
  long: { bare: new RegExp(`^(${INSIDE})$`), scale: 1.5, areas: { barrel: /^(barrel|gas_tube|mag_tube|mag_cap)$/, body: /^handguard_(lower|upper)$/ } },
  belted: { bare: new RegExp(`^(${INSIDE}|charging_handle|flash_hider|gas_regulator|feed_tray)$`), scale: 1.5, areas: { barrel: /^(barrel|heat_shield)$/, body: /^(handguard|feed_cover|gas_tube)$/ } },   // the M249, its box takes the paint too
  scoped: { bare: new RegExp(`^(${INSIDE}|scope_glass|scope_cup)$`), scale: 1.5, areas: { barrel: /^barrel$/, body: /^rear_block$/, things: /^scope$/ } },   // a long weapon with a scope of its own
  roller: { bare: new RegExp(`^(${INSIDE}|hammer)$`), scale: 1.5, areas: { barrel: /^(barrel|cocking_tube|front_base)$/ } },   // the MP5, the cocking tube covers its barrel
  revolver: { bare: new RegExp(`^(${INSIDE}|trigger|hammer|loader_.*|sight_insert)$`), areas: { barrel: /^barrel$/ } },   // steel in the hand of the lockwork, and the loader is not a part of it
  breaking: { bare: new RegExp(`^(${INSIDE}|trigger|loader.*)$`), scale: 1.5, areas: { barrel: /^barrel$/, body: /^forend$/, things: /^leaf$/ } },   // breaks open, the grenade in the hand is not a part of it
  bolted: { bare: new RegExp(`^(${INSIDE}|bolt_.*|trigger|scope_glass)$`), scale: 1.5, areas: { barrel: /^barrel$/, things: /^scope$/ } }   // a bolt action: the whole bolt stays as it is
};
export const finishOf = id => finishes.find(f => f.id === id) ?? null;
// What a weapon is painted with: { body, barrel, things }, ids of finishes or null = as it was made
export const allOver = id => Object.fromEntries(Object.keys(AREAS).map(area => [area, finishOf(id) && id]));
export const wrap = (coat, paint, ready = null) => Promise.all(Object.keys(AREAS).map(area => coat.put(finishOf(paint?.[area]), ready, area)));
