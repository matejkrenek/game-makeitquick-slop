// The screen Credits of the main menu, shown by menu/credits.js: groups from the top down, each { name, rows: [{ what, who, note, page }] }.
// what = on the left, note = the licence on the right, page = a click opens it, raw = names, the same in every language. Neither the studio nor the engine is named here, that is on purpose.
// Songs come from sound/songs.js by themselves. Any other thing made by somebody else needs a row here, and one under CC BY must never lose it (tools/tests/credits.test.js)
import { SONGS } from '../sound/songs.js';
import { THEME, THEMES } from '../sound/theme.js';
import { ZOMBIES } from '../sound/zombies.js';

const row = (what, who, note = '', page = '') => ({ what, who, note, page });
const CC = 'https://creativecommons.org/', BY4 = CC + 'licenses/by/4.0/', BY3 = CC + 'licenses/by/3.0/', FREE = 'CC0 1.0', OFL = 'OFL 1.1';
const freesound = (name, note = FREE) => ({ ...row('', name, note, `https://freesound.org/people/${name}/`), raw: true });

// The author is written only at the first of their songs
function music() {
  const by = new Map();
  for (const song of [...SONGS, ...ZOMBIES.filter(z => !SONGS.some(s => s.page === z.page))]) by.set(song.by, [...by.get(song.by) ?? [], song]);
  return [...by].flatMap(([author, songs]) => songs.map((s, i) => ({ ...row(i ? '' : author, s.title, s.licence, s.page), raw: true })));
}

export const CREDITS = [
  { name: 'Deadstunt', rows: [
    row('Creative director', 'Matěj “RATOS” Křenek'),
    row('Technical realization', 'Claude, AI by Anthropic'),
    row('Special thanks', '(: Honzíg :), Lexiik, Mrkvička'),
    row('', 'for playtesting and ideas for improvements'),
    row('', 'AI, I could not have made this without it'),
    row('Main theme, models and maps', 'Original, made with AI'),
    row('Inspired by', 'The Matrix, John Wick and STRAFTAT')
  ] },
  { name: 'Music', rows: [...[THEME, ...THEMES].map((s, i) => ({ ...row(i ? '' : s.by, s.title), raw: true })), ...music(), row('Against zombies', 'Songs are cut into parts that follow the fight')] },
  { name: 'Sounds', rows: [
    row('Weapons', 'The Free Firearm Sound Library, Ben Jaszczak', FREE, 'https://opengameart.org/content/the-free-firearm-sound-library'),
    row('', 'Restrained Firearms Soundpack, envalid.com', 'CC BY', 'https://github.com/sakkaku/restrained-firearms-soundpack'),
    row('Steps, cases, cloth and zombies', 'Oculus Audio Pack 1, Oculus VR, LLC', 'CC BY'),
    row('Knocks and steps', 'Kenney', FREE, 'https://kenney.nl'),
    row('Blasts and steel', 'rubberduck', FREE, 'https://opengameart.org/users/rubberduck'),
    row('Things that burst', 'OwlishMedia', FREE, 'https://opengameart.org/content/sound-effects-pack'),
    row('Glass', 'Pixel-boy, Sparklin Labs', FREE),
    { ...freesound('InspectorJ', 'CC BY 3.0'), what: 'From freesound.org', raw: false }, freesound('n_audioman', 'CC BY 3.0'),
    ...['14FPanskaZummer_Jakub', 'Adam_N', 'adegenerate', 'akiuee', 'AnnaFalzzzz', 'AnusProductions', 'aust_paul', 'bajko', 'barryshamir', 'CeebFrack', 'Cheeseness', 'cinevid', 'esperri', 'GiocoSound', 'gobbe57', 'ivolipa', 'JonasTisell', 'kemcdonald11', 'klangfabrik', 'kleanthism', 'KoimeMatsuchiya', 'LamaMakesMusic', 'larebl', 'LilMati', 'locontrario23', 'markbolden', 'modusmogulus', 'newagesoup', 'otherthings', 'pikachu09', 'presidentevil4zombie', 'pushkin', 'qubodup', 'ragamuffin', 'Reitanna', 'RutgerMuller', 'SpliceSound', 'strongbot', 'Tonsofpaperbrokenpen', 'trinitrotoluenedev', 'TylerAM', 'u3190', 'Vampirella17', 'Voices_Of_Marz', 'xFromarge1', 'Ñado'].map(name => freesound(name))
  ] },
  { name: 'Pictures and tools', rows: [
    row('Photographed surfaces', 'Poly Haven', FREE, 'https://polyhaven.com'),
    row('', 'ambientCG', FREE, 'https://ambientcg.com'),
    row('X-rays', 'Mikael Häggström, Sbks medicos', FREE, 'https://commons.wikimedia.org'),
    row('Logo on a poster in the hospital', 'STRAFTAT, Sirius and Léonard Lemaitre', '', 'https://store.steampowered.com/app/2386720/STRAFTAT'),
    row('Base of the body and hands', 'MakeHuman', FREE, 'http://www.makehumancommunity.org'),
    row('Photos weapons were drawn after', 'Rama, Land68, Fdik, Shistorybuff and others', 'Wikimedia', 'https://commons.wikimedia.org'),
    row('Fonts', 'Barlow, Jeremy Tribby', OFL, 'https://github.com/jpt/barlow'),
    row('', 'Jost, Owen Earl', OFL, 'https://github.com/indestructible-type/Jost'),
    row('', 'Saira, Omnibus-Type', OFL, 'https://github.com/Omnibus-Type/Saira'),
    row('', 'Sofia Sans, Lettersoup', OFL, 'https://github.com/lettersoup/Sofia-Sans'),
    row('', 'Inter, Rasmus Andersson', OFL, 'https://rsms.me/inter/'),
    row('', 'Jost*, Owen Earl', OFL, 'https://indestructibletype.com/Jost.html'),
    row('', 'Fonts of the posters: Anton, Archivo, Shrikhand, Roboto Slab, Playfair Display, Reenie Beanie, Rye, Limelight, Metal Mania, Pirata One, Courier Prime', OFL, 'https://fonts.google.com'),
    row('', 'Fonts of the graffiti: Modak, Titan One, Knewave, Sedgwick Ave Display', OFL, 'https://fonts.google.com'),
    row('', 'Permanent Marker, Font Diner', 'Apache 2.0', 'https://fonts.google.com/specimen/Permanent+Marker'),
    row('3D graphics', 'three.js', 'MIT', 'https://threejs.org')
  ] },
  { name: 'Licences', rows: [
    row('CC BY 4.0', 'Songs, made equally loud and smaller', '', BY4),
    row('CC BY 3.0', 'Songs, made equally loud and smaller, and sounds, cut', '', BY3),
    row('CC BY', 'Sounds, cut. Their authors name no version'),
    row('CC0 1.0', 'Given to everybody', '', CC + 'publicdomain/zero/1.0/'),
    row('OFL 1.1', 'Fonts', '', 'https://openfontlicense.org')
  ] }
];
