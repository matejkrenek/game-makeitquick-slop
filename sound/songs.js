// The playlist of the game: songs that may be shared (drum and bass, industrial, phonk, pop and rap), whole songs in songs/<id>.mp3 made by tools/sound/songs.py.
// The author, the licence and the page of the song must be seen wherever it is played (CC BY), ui/player.js shows them. A new song = a line in SONGS there and a line here
const DIR = new URL('./songs/', import.meta.url).href, HOME = 'https://freemusicarchive.org/music/', STOCK = 'https://www.free-stock-music.com/', BY = 'CC BY 4.0', BY3 = 'CC BY 3.0', FREE = 'CC0 1.0';
const song = (id, title, by, licence, page) => ({ id, title, by, licence, page: new URL(page, HOME).href, url: `${DIR}${id}.mp3` });
// Music of the zombies, heard only there: `mood` says when, game/mood.js which one it is. They are Opus, a half of the size
const scary = (mood, id, title, page) => ({ ...song(id, title, 'Soularflair', BY, 'Soularflair/cc-by-free-to-use-for-anything-1/' + page), mood, url: `${DIR}${id}.mp4` });

export const SONGS = [
  song('metaphonk', 'Metaphonk', 'Alex-Productions', BY3, STOCK + 'alex-productions-metaphonk.html'),
  song('phxntxm', 'Phxntxm', 'Mehul Choudhary', BY3, STOCK + 'mehul-choudhary-phxntxm.html'),
  song('demons', 'Demons', 'Alex-Productions', BY3, STOCK + 'alex-productions-demons.html'),
  song('acceleration', 'Acceleration', 'FSM Team', BY, STOCK + 'fsm-team-acceleration.html'),
  song('last-call', 'Last Call', 'Alex-Productions', BY3, STOCK + 'alex-productions-last-call.html'),
  song('no-chance', 'no chance', 'Rexlambo', BY3, STOCK + 'rexlambo-no-chance.html'),
  song('massive', 'Massive', 'VTEMO', BY3, STOCK + 'vtemo-massive.html'),
  song('ascend', 'Ascend (fast version)', 'Alex-Productions', BY3, STOCK + 'alex-productions-ascend-fast-version.html'),
  song('moonlit', 'Moonlit', 'FSM Team', BY, STOCK + 'fsm-team-moonlit.html'),
  song('night-drive', 'Night Drive', 'Alex-Productions', BY3, STOCK + 'alex-productions-night-drive.html'),
  song('shots-fired', 'Shots Fired', 'Soularflair', BY, 'Soularflair/cc-by-free-to-use-for-anything-1/shots-fired-soundtrack-trailer-music-electronica-dark/'),
  song('psychonought', 'Psychonought', 'Soularflair', BY, 'Soularflair/cc-by-free-to-use-for-anything-1/psychonought-industrial-dark-fast-aggressive/'),
  song('relentless', 'Relentless', 'Soularflair', BY, 'Soularflair/cc-by-free-to-use-for-anything-1/relentless-industrial/'),
  song('accelerated-mind', 'Accelerated Mind', 'Soularflair', BY, 'Soularflair/cc-by-free-to-use-for-anything-1/accelerated-mind-drumnbass-electronica-fast-filmic/'),
  song('special-forces', 'Special Forces', '1000 Handz', BY, '1000-handz/cc-by-free-to-use-drum-bass-instrumentals/special-forces/'),
  song('shogun', 'Shogun', '1000 Handz', BY, '1000-handz/cc-by-free-to-use-drum-bass-instrumentals/shogun/'),
  song('overpower', 'Overpower', '1000 Handz', BY, '1000-handz/cc-by-free-to-use-drum-bass-instrumentals/overpower/'),
  song('take-dope', 't4k3 d0p3', 'DJ HU15051', BY, 'dj-hu15051/free-phonk/dj-hu15051-t4k3-d0p3/'),
  song('heartless', 'Heartless', '1000 Handz', BY, '1000-handz/cc-by-free-to-use-melodic-rap-instrumentals/heartless-2/'),
  song('vanish', 'Vanish', '1000 Handz', BY, '1000-handz/cc-by-free-to-use-melodic-rap-instrumentals-vol-2/vanish/'),
  song('party-girls', 'Party Girls', 'SUPERARE', FREE, 'superare/rich-party-people/party-girls/'),
  song('dont-go', "Don't Go", 'K.I.R.K.', BY, 'Jay_Kirk/FrostClick_FrostWire_Creative_Commons_Mixtape_Vol_5_/02_KIRK_Dont_Go_Soul_Hop_FROSTCLICK_FROSTWIRE_CREATIVE_COMMONS_MIXTAPE_VOL_5/'),
  song('got-a-feeling', 'Got a Feeling', 'Zane Little', FREE, 'zane-little/-2/got-a-feeling/'),
  song('new-mercedes', 'New Mercedes', 'Luce Lutu', BY, 'Luce/MUZM_SZN/New_Mercedes/'),
  song('never-let-go', 'Never Let Go', 'Amarent', BY, 'amarent/free-soft-pop/never-let-go/'),
  song('all-of-me', 'All of me', 'SK', BY, 'SK/none_given_1671/SK_-_All_of_me/'),
  song('we-do', 'We Do', 'SUPERARE', FREE, 'superare/rich-party-people/we-do/'),
  song('in-the-dark', 'In the Dark', 'BrokeMC', 'CC BY 3.0', 'BrokeMC/Seeing_Things/In_the_Dark/'),
  song('lost-without-you', 'Lost Without You', 'Anthem of Rain', BY, 'anthem-of-rain/freedom/lost-without-you/'),
  song('moonlove-funk', 'Moonlove Funk', 'Cullah', BY, 'MC_Cullah/Cullahsus/01%20-%20Moonlove_Funk/'),
  song('ill-fated-fantasy', 'Ill-Fated Fantasy', 'Zane Little', FREE, 'zane-little/-2/ill-fated-fantasy/'),
  song('seeing-you-out', 'Seeing You Out', 'BrokeMC', 'CC BY 3.0', 'BrokeMC/Seeing_Things/Seeing_You_Out/'),
  song('motor-on', 'Motor On', 'Troigo', BY, 'troigo/the-medicine-ep/motor-on/'),
  song('caught-in-the-middle', 'Caught in the Middle', 'Amarent', BY, 'amarent/free-soft-pop/caught-in-the-middle/'),
  song('northern-lights', 'Northern Lights', 'Nature Connection', BY, 'nature-connection/the-art-of-overthinking/northern-lights-1/')
];
export const ZOMBIES = [
  scary('quiet', 'subscara', 'Subscara', 'subscara-soundtrack-eerie-spooky/'),
  scary('quiet', 'soundscape-26', 'Soundscape 26', 'soundscape-26-deep-dark-frightening/'),
  scary('quiet', 'horrors-persist', 'The Horrors Persist (Cue 1)', 'cue-1-tension-unease-spooky-fingerpicked-guitar-the-horrors-persist/'),
  scary('fight', 'film-trailer', 'Film Trailer 1', 'film-trailer-1-soundtrack-instrumental-frantic/'),
  scary('fight', 'pattern-recognition', 'Pattern Recognition', 'pattern-recogntion-industrial/'),
  scary('fight', 'eviscerate', 'Eviscerate', 'eviscerate-industrial-electronica-experimental/'),
  scary('boss', 'chaos-id', 'Chaos ID', 'chaos-id-tribal-instrumental-metal/')
];
