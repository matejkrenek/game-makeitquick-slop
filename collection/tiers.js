// How rare each thing is that comes out of a crate. Only data, runs in Node. A new weapon, thing for it or piece of clothes needs its id here, `npm test` says when one is missing

// From the most common. odds = how many crates of a hundred, colour = of the crate and of the texts, tint = the same as paint on the crate
export const TIERS = [
  { id: 'common', name: 'Common', colour: '#c3c8c1', tint: '#7e8580', odds: 48 },
  { id: 'uncommon', name: 'Uncommon', colour: '#62d873', tint: '#1f9a3a', odds: 27 },
  { id: 'rare', name: 'Rare', colour: '#4ea3ff', tint: '#1462d8', odds: 15 },
  { id: 'epic', name: 'Epic', colour: '#bb6bff', tint: '#a81fc4', odds: 7 },
  { id: 'legendary', name: 'Legendary', colour: '#ffb731', tint: '#e58a00', odds: 2 },
  { id: 'mythic', name: 'Mythic', colour: '#ff4a55', tint: '#e0101f', odds: 1 }
];
export const shareOf = tier => { const all = TIERS.reduce((sum, t) => sum + t.odds, 0); return all ? tier.odds / all : 0; };   // of all crates, 0 to 1. Odds can be tuned, so they need not make a hundred
export const CRATE = { price: 100 };          // brass for one crate
export const AGAIN = { pays: 50, odds: 0.5 };   // a thing the player already has: brass for it, and how often it comes against a new one of the same tier
export const SURE = { tier: 3, within: 10 };  // epic or better comes in the tenth crate at the latest
// Weapons are what one plays with, so they come more often than another colour of the same tier. The others are 1
export const WEIGHT = { weapon: 6, sight: 2, muzzle: 2, grip: 2, rail: 2, gloves: 2, finish: 2 };

// kind: { tier: ids }. Kinds are SLOTS of the loadout and keys of LOOK in duel/wardrobe.js. A colour is common and a camouflage uncommon, so they are not here
export const RARE = {
  weapon: { uncommon: 'cz-p10c', rare: 'walther-pdp pump-shotgun', epic: 'colt-1911 ak-47 r8-revolver mac-10 mp5 m4', legendary: 'desert-eagle ssg10 svd saiga-12 m249 m79' },
  sight: { uncommon: 'fibre night notch peep drum', rare: 'ring box slim window wide', epic: 'round micro' },
  muzzle: { uncommon: 'weight', rare: 'compensator brake choke duckbill', epic: 'suppressor' },
  grip: { uncommon: 'stubby', rare: 'angled', epic: 'vertical' },
  rail: { rare: 'light', epic: 'laser' },
  finish: { uncommon: 'sand woodland', rare: 'arctic carbon tiger', epic: 'wave night christmas', legendary: 'lava regal viper' },
  gloves: { uncommon: 'rubber dishes woodland desert', rare: 'tartan christmas street toon paws field winter covert cow', epic: 'cognac wave glacier toxic night showtime xray googly assassin gala hotdog melon zombie', legendary: 'lava regal disco jackpot agent', mythic: 'viper' },
  mask: { uncommon: 'three operator woodland tartan nordic winter', rare: 'reindeer tiger skull field', epic: 'shark demon gas agent', legendary: 'covert' },
  hat: { uncommon: 'turned trucker beanie woodland tartan bucket hazard melon flatcap', rare: 'boonie beret desert rat skulls nordic cowboy cow bee finish sunset fedora helmet country infantry', epic: 'ushanka flames santa smiley egg leopard rhinestone propeller frog agent ivory parade admiral field winter', legendary: 'duck cone crown covert' },
  top: { uncommon: 'knit combat cable argyle highland puffer crew ducks jacket', rare: 'hoodie nordic reindeer ranger aloha tuxedo bee retro pizza field carrier tweed', epic: 'skull tiger dye flames jersey muscles shark cash laser agent pinstripe parade covert assault', legendary: 'golden gala ivory' },
  legs: { uncommon: 'operator joggers digital hunter jeans cow caution suit', rare: 'ripped track tiger tartan nordic ducks banana arcade cardboard field covert tweed', epic: 'bones flames contestant grandprix hologram pizza agent pinstripe parade', legendary: 'cash disco bare gala' },
  shoes: { uncommon: 'tactical high desert woodland hazard oxford field jungle', rare: 'oxblood checker snow neon leopard contestant cow covert arctic veteran brogue', epic: 'flames splash santa pizza toon melon glitch bunny clown agent parade spectator', legendary: 'croc cashout duck roller' }
};
