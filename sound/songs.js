// The playlist of the game: pop and rap that may be shared, whole songs in songs/<id>.mp3 made by tools/sound/songs.py.
// The author, the licence and the page of the song must be seen wherever it is played (CC BY), ui/player.js shows them. A new song = a line in SONGS there and a line here
const DIR = new URL('./songs/', import.meta.url).href, HOME = 'https://freemusicarchive.org/music/', BY = 'CC BY 4.0', FREE = 'CC0 1.0';
const song = (id, title, by, licence, page) => ({ id, title, by, licence, page: HOME + page, url: `${DIR}${id}.mp3` });

export const SONGS = [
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
