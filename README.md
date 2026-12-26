# MakeItQuick Slop

A first person game in the browser about handling a pistol: load it, shoot it, unload it, take it apart and put it back together, faster and more precisely every time. The first weapon is a Glock 19 Gen5. Realistic look. Built on [Slopforge Engine](https://github.com/matejkrenek/game-slopforge-engine).

**The rule:** this repository holds only what belongs to this game. A change that belongs to the engine is made in the engine repository, even when it comes up while working on the game, and the game then moves to the new engine version. The game imports only from `'engine'` and never patches files in `engine/`.

Everything in the repository is in English, except for the other languages of the game in `lang/`.

## Run
```
git clone --recurse-submodules https://github.com/matejkrenek/game-makeitquick-slop.git
npm start
```
Then open http://localhost:8080. In an existing clone run `npm run setup` first. Without the artifact database nothing is saved.

## Engine version
`engine/` is a git submodule, its commit is the engine version the game runs on. To move to the latest one:
```
git -C engine fetch && git -C engine checkout origin/main
git add engine && git commit -m "Update engine"
```

## Publish
Artifact: https://claude.ai/artifact/BZoMEXYp75W8p7UamRmfK6

`npm run files` joins the engine into `engine/engine.js` and the modules of the game into the folder `code`, and prints the files of the page as `[{ as, path }]`. After a change of the engine publish these joined files, never single ones from `engine/`. Names in `code` change with what is inside, so remove those that are no longer listed. A page may have 512 files at most, so all takes of a sound are in one file. The page uses the artifact capabilities `db` and `downloads`.

### GitHub Pages
https://matejkrenek.github.io/game-makeitquick-slop/ is the game for players: no editors, saves stay in the browser. `.github/workflows/pages.yml` publishes it after every change of `main`, by hand it is started in Actions, Pages, Run workflow. The code of the last three days stays there too, so a page that was open before still loads its maps. The editors are not there at all and nothing opens them, they are in the artifact and after `npm start` (Developer mode in `engine/README.md`). Edits made in the artifact's editors are only in its database, the page does not have them until they are in the code.

## Export
`npm run export` lists what the game can be exported to, `npm run export -- web desktop steam itch` makes it in `dist/`. On GitHub the same is in Actions, Export, Run workflow, the files are then at the bottom of the finished run. The name, icon and other settings are in `export/`, everything is described in `engine/README.md`, Export. Actions, Steam sends it to a branch of Steam, once there are ids of Steam in `export/export.json` and the two secrets.

## Folders
`project.js` plugs everything into the engine with one `extend({ ... })`. Views of the engine the game does not need yet are hidden there.
- `data/tuning.js` which numbers the Database view shows (see Tuning), `range/fighters.js` health, speeds and clumsiness of the player and the opponent, `range/tempo.js` the same moves of the hands quicker or slower
- `trial/` the technical trial: a model, a locked mouse and a sound in the published page. Its results are on the screen and in the database as `trial/last`
- `tools/blender/` Python scripts that make the models, never published. `models/` what they make, committed
- `tools/finishes/` the script that makes the pictures of finishes, never published
- `weapons/` weapons as data: the description of the Glock, its rules and tests, the pump shotgun, the AK-47, the Desert Eagle, the Colt 1911, the R8 revolver, the SSG 10, the Dragunov SVD and the MAC-10. What any weapon needs goes to the engine
- `range/` the shooting range. `build.js` the room and its lamps, `surfaces.js` materials computed in code, `target.js` the paper target at 10 m, `view.js` controls and the loop, `moves.js` what hands do and steps of the player as numbers, `reloads.js` ways to reload the Glock, `workbench.js` a weapon taken apart and put together by hand at the table, with its rules, time and mistakes in `stripping.js`, `drops.js` empty magazines that fall and stay on the ground, `bench.js` filling a magazine at the table, `filling.js` its rules for the mouse
- `range/loadout.js` what the player takes: one long weapon and one pistol with a sight, a thing on the muzzle and a foregrip, `ui/loadout.js` its screen, `game/showcase.js` the weapon in 3D behind it, see Loadout below
- `achievements/` what can be achieved, see Achievements below. `ui/achievements.js` its page and the note about a new one, `ui/medals.js` the medals
- `collection/` brass, crates and what the player has, see Brass and crates below. `ui/crates.js` its screen, `game/crate.js` the crate in 3D, `game/thing.js` anything from a crate as a model
- `game/body.js` the body of the player in every place: the chest, the legs and the shoes seen by looking down, and the shadow
- `duel/wardrobe.js` what the fighter may wear and how it is put on, `ui/wardrobe.js` its screen, `game/portrait.js` the fighter behind it, `ui/cards.js` what both screens of the loadout draw, see Character below
- `range/shooter.js` the player with the weapons, the same on the range and in the arena: keys, loading, changing weapons, sights, slow motion
- `arena/` the zombie mode: `waves.js` all numbers (kinds, health, harm, waves), `enemies.js` what they do, `acid.js` what they spit, `heights.js` how they get onto things, `supply.js` rounds the player has and when boxes come, `boxes.js` the boxes on the floor, `maps/` its maps, `kit.js` what places to fight in are built with, `view.js` the game around it and its screens
- `assembly/` two hands take a weapon apart and put it together (see Assembly)
- `duel/` one against one, alone or with a friend (see Duel with a friend): `opponent.js` the opponent with the body, hands and weapon of the player, `brain.js` what he wants, `match.js` rounds, `lines.js` how he runs chains of moves, `ground.js` what a map means for him, `maps/` the maps, `aims.js` whom he fights when there are three, `spectate.js` the camera of a player who fell, `veil.js` the picture of a map over the stage until it is ready, `exhibit.js` the fighter with all his moves in the Objects view, `pieces.js` and `clothes.js` every piece of his clothes there, `view.js` the game around it and its screens
- `index.html` also has the loading page: the Glock in the dark, lit as far as the game has come, until the menu is ready. Its two pictures are inside the page, `node tools/ui/loading.mjs` makes them from the model (Loading page in `engine/README.md`). When the menu needs many more or fewer megabytes, change `data-more` there
- `game/` the view the game opens with. **What the menu does not show must not delay it**: `build` of the range makes only the room, `arm()` lays the table and brings the weapons, then the first map to fly through is made, all while the player is in the menu. The zombies, the duel and Assembly are made when they are first wanted. **Behind the main menu** the camera flies through maps of the duel (`flyover.js`), a little darker: `flights.js` has the flights of every map as places and where to look, a new map gets two lines there. They are slow and without quick turns, because a restless picture makes people sick (`tools/tests/flights.test.js`). Until the first map is ready there is its picture from `duel/maps/pictures/`, a slow computer keeps such pictures all the time. One visit of the game has 2 maps by chance, each takes about half a GB of the graphics card, so when a mode opens they leave it and come back with the menu. `view.js` the logo of the studio (`studio/` of the engine, it covers the loading), the main menu and going between it, the range and the arena, `table.js` the table from which the player gets up into the range
- `ui/modes.js` the grid after Play in the main menu: name, what it is, how long a game takes and a picture of every mode. A new mode = an entry there, a line in `onUse` of `range/view.js`, a place in `game/view.js` and a picture, `node tools/ui/modes.mjs <id>` takes it from the running game (what is seen in it is in `SHOTS` there). Pictures are downloaded only after the menu is open. The grid has three columns and two rows, a third row does not fit under it yet
- `ui/` what is over the picture: `hud.js` health, rounds, weapons and who fell, `menu.js` the menu, controls and the end of a game, the same in every place, `settings.js` volume, mouse and what is chosen for a duel, remembered in the browser, `graphics.js` the page Graphics of the settings (fullscreen, limit of frames, details of the picture; `graphics` of the engine keeps them), `keys.js` keys the player may change (Settings, Keys), `draw.js` fonts, colours and pictures. A new key = its first code in `FIRST` of `keys.js`, a row in `BINDS` of `menu.js` and `@action` instead of its letter in every text. `pictures/` side pictures of the weapons, made by `tools/ui/silhouettes.mjs`: a new weapon in `range/weapons.js` needs one, then it is in the HUD and in the menu by itself
- `data/changelog.js` versions of the game and what is new in each, `ui/changes.js` the version in the main menu and the list it opens. When to write there is in `AGENTS.md`
- `sound/` `songs.js` the playlist (see Music), the rest is how the pistol sounds: `cues.js` the sounds and places, `takes.js` sets of recordings, `flesh.js` hits into a body, `fall.js` a body that falls, `takes/` the files, one for each set, `cuts.js` where each take is in them, `sources.md` where every one is from
- `handling/` the pistol by sound only: sliders and buttons work the whole weapon, below are its demos at any speed
- `tools/sound/` makes the recordings, never published
- `lang/` the languages: `index.js` `tr()`, `cs.js` Czech, `texts.mjs` and `check.mjs` find what is missing, see Languages below
- `data/credits.js` the screen Credits of the main menu, drawn by `ui/credits.js`. Songs get there by themselves, **anything else made by somebody else needs a row**, `npm test` checks authors of recordings. The studio and the engine are left out on purpose

## Tuning
The **Database** view (after `npm start`, or in the artifact) changes numbers of the game without the code: weapons (damage, recoil, accuracy, rate of fire, magazine, speed of loading), the player and the opponent (health, speeds, slide, dodge, how often flips and vaults go wrong), body parts, bots by level, zombies, kicks, odds of crates, brass. Players do not have it.
- Numbers stay where they were, in `weapons/`, `arena/waves.js`, `range/fighters.js`, `duel/brain.js`, `collection/`. `data/tuning.js` only says where each one is, `tuned()` of the engine writes a change right there. So **read such a number when it is needed, never keep a copy**: a change counts in the next shot, step, crate or round
- A new weapon is in the table by itself. One with automatic fire needs a line in `CYCLE`, `npm test` says when it is wrong. A new number = one more field
- Only what was changed is saved. The page for players has no database: what should be there has to be written into the code, or given to `extend({ edits })`
- With friends every game counts with its own numbers, so changes are for trying things out alone

## Languages
The game is in English and Czech, English is the first one. The player switches it in Settings, at once and for good (`language` in `ui/settings.js`).

Every text for the player is written in English where it is used, and in the same change in Czech in `lang/cs.js`, where the English text is the key:
- A whole text needs nothing more: `write()`, `small()`, `measure()`, `wrap()`, `fill()` and `keycap()` of `ui/` translate what they get. Names written by players and titles of songs go with `raw: true`.
- A text put together from more, or shown by something else (messages of `data`, elements `text` of the engine, HTML), goes through `tr()` of `lang/index.js`: `tr('Round {0}', n)`. Never join pieces of a sentence.
- One English text with two meanings has a note after `|`, which is never shown: `tr('Back|walk')`.
- `tr()` is called when the text is shown, never in a constant when a file is loaded, or the switch would not change it. Lists stay in English.

`npm run lang` says what is missing, and so does a test. What is the same in every language is in `SAME` of `lang/texts.mjs`. Editors and errors for developers stay in English. A new language is a file like `lang/cs.js` and a line in `LANGUAGES`.

## Hidden maps, weapons and attachments
`data/shown.js` names maps, weapons and attachments (sights and things on the muzzle) that are finished but not offered to the player now. The eye beside each of them in the **Maps** and **Objects** views (or *Offered to the player* in the Database view) hides or shows them at once, but only in the artifact and after `npm start`. What everybody should see is changed in the file. What is not named there is shown.
- Menus, the loadout, crates, weapons and maps by chance, Assembly and the flights behind the main menu offer only what is shown, and achievements for every weapon count only those. **Whatever offers a map or a weapon asks** `shownOf('maps', ids)` or `isShown('weapons', id)`, never the whole list. For what goes on a weapon it is `loadout.options(id, 'sight')` and `loadout.may('sight', id)`
- A new kind of attachment is offered by itself and gets its row in the Database view from `LISTS` in `collection/items.js`. Its object for the Objects view needs `row: { table: 'attachments', id: 'kind-id' }` to have the eye
- Nobody loses anything: who has a hidden weapon or attachment or had chosen it, or a hidden map, has it again once it is back. Meanwhile there is another one instead. A friend with an older version of the game may still bring it
- The first pistol cannot be hidden, everybody has it from the start

## Shortcuts of the browser
Every mode has `guard: true` in its stage: going into it opens the whole screen, where Ctrl + W, Ctrl + T and the like do nothing. Whoever turns Fullscreen off in the settings stays in a window, there the browser at least asks before it closes a game in progress. A new mode needs `guard: true` too.

## More than two in a duel
Free for all and 2 v 2 are played on the same stage: `stage.among('free')` or `stage.among('teams')` before it opens. The first opponent is always `foe`, the others are `rival`, `third` and `fourth` (`OTHERS` in `duel/match.js`), the one who helps the player is `mate`. They are made when somebody first wants them, and until then they cost nothing.
- **Free for all** has 2 to 5 players, as `players` in the settings says. For the code each number is a game of its own (`FREE` in `duel/friend.js`): `duel`, `trio`, `four`, `five`. With two it is a duel: rounds are counted as 1 : 0, an own bullet pays the other one, and there is training with a dummy. `resize` in `duel/view.js` adds or takes away fighters when the player changes the number on the first screen
- `sideOf(id)` says on whose side somebody is. Only another side can be hurt, a bullet into a teammate does nothing, and a bot does not shoot while one stands before its weapon (`foe.holds`)
- Points as in the duel, in 2 v 2 they belong to the side. A kill pays at once and the round goes on until one side is left (`goesOn` of `won()` in `duel/match.js`), nobody gets anything for an own bullet. Who has enough points and more than the others at the end of a round wins
- Whom a bot fights is in `duel/aims.js`: the nearest one it sees, the player is nothing special
- When the player falls first, `duel/spectate.js` is the camera behind the teammate or one of the others, Space goes to the next round. The key of Push away (V), which nobody needs on the floor, changes between that camera and the eyes of whom it follows, and the choice stays for the next rounds. Their name and health are at the bottom (`hud-watched`)
- `fighters()` in `duel/view.js` are those who play besides the player, `against(id)` those of them on another side, `every()` those who were made. Whatever is done to `foe` has to be done to all of them
- Everybody begins apart, `ground.several(n)`. Teams begin together, `ground.teams()`. The teammate has a sign over the head, also behind a wall
- With friends too, the computer takes the places that are left, see Duel with a friend

## Duel with a friend
Free for all, Play with friends makes a room on `net/` of the engine and shows its code of six letters, the friend writes it into the field on the same screen (`duel/sheet.js`), or beside Play in the main menu, where no mode has to be chosen: the room says what is played, and both press Play. The host chooses the map and the points, the code is good as long as the room is there. `duel/friend.js` is all of it that goes over the network, without a picture, tested by `tools/tests/friend.test.js`.
- **More than two**: everybody writes the same code.
- **How many**: the host may change Players in Free for all also while friends are here, until the match begins (`friend.play`). The code stays, nobody is sent away, and whoever comes when all places are taken is told so (`full`)
- **Places**: The computer takes the places that are left, one friend is enough to begin. Who comes in the middle gets the place of a bot in the next round, who leaves is replaced by a bot at once. The host waits `PATIENCE` seconds for those who are here but not ready. In 2 v 2 the first friend plays with the host, the next ones against them (`FIRST`). Everybody may press Switch team (`friend.trade`): who presses it goes to the other side in place of a bot, or of a player who then comes instead. The host always has the seat 0, so for the host another one becomes the teammate and the two sides change their names and points. In a match it waits for the next round: people keep what they did, points stay with the team
- **Names**: the player writes them on the screen Names (`namesScreen`), before a match or in its pause. `ui/names.js` remembers them, the host says to all how everybody and both teams are called (`crew`). Everybody names the own team, the other one only while nobody but bots is there. `nameOf` and `teamOf` of `duel/view.js` give what is written anywhere
- **Who won a round** is said by `wins` of `duel/view.js`, also over its replay. Tab shows the scoreboard (`duel/board.js`) from `match.men`, what each fighter did in this match. In a room of friends it also has the code (`friend.invite`), for guests too, so that anybody can call one more
- **Seats**: guests are connected only to the host, who passes on what the others should see (`cast`). In messages everybody is a seat, 0 is the host, in 2 v 2 seats 0 and 2 play against 1 and 3. In each game the player is `me` and the others `foe`, `rival` and so on, `localOf` and `seatOf` translate. Only the host moves the bots, says where they are and counts what they hit, `friend.mine(id)` says who is moved here. On all the other computers a bot follows the host like any friend (`led` in `peers` of `duel/view.js`), its own brain never thinks there, or everybody would see it elsewhere. A round where only bots stand ends after `ALONE` seconds
- **Search for an opponent** on the first screen of Free for all finds somebody unknown who searches too (`findRoom` of the engine, `duel/search.js`). The player may fight the computer meanwhile. Whoever was found is a friend to the rest of the game (`friend.meet`), only the words differ (`friend.say`), nobody waits longer than `STRANGER` for them and the room is over when one of the two leaves. Only the same `version` in `GAME` meets, so while few people play it may find nobody. Each number of players and 2 v 2 have their own places to meet (`GAME.game` + `trio`, `four`, `five` or `teams`). One player who was found is enough, bots take the other places, and until the room is full once whoever searches later comes into it, also in the middle of a match. The host goes on with bots to the end of a match when all leave, then the room is over
- Everybody moves their own fighter and says what their bullets hit. The host alone counts health and points, a guest's `match.js` follows (`match.follows`)
- The friend is the opponent of `opponent.js` with `foe.follow(friend)` instead of the brain: in every picture, up to 120 times a second, where they are, and shots, reloads and what they wear as messages, by ids. He is shown `friend.late` seconds back, as little as the connection allows (`createTrail` of the engine). Shots and hits go as `urgent`, so they may come in another order: they carry their time, the number of the round and the health that is left. His weapon fires without the way of the finger (`shooter.prompt`) and comes up when the friend's does (`ready`). What a player does with the hands and another one should see goes to `ACTS` and `shooter.onBegin`
- **Weapons** on the first screen (`arms` in the settings, `duel/arms.js`), also against the computer: everybody with their own loadout, only pistols or only long weapons (another one by chance in every round), or one chosen weapon. Then all have the same one and nothing else, also who does not own it, with the things and the skin each has on it. The host draws the weapon of the next round right after a round began (`friend.arm`), its file is fetched meanwhile and the model is made when the round is over
- Raise `version` in `GAME` whenever messages change. Nothing from the other browser is used before `stateOf` and `kitOf` looked at it
- A menu does not stop the game. Focus slows the time of both: a press asks the host, who says one moment on the clock of the room (`focus`), and both count the same curve from it. `?friend` in the address makes a room at once
- The replay after a round is made by each game from what it saw. It is skipped when all want it (`skip`), and the next round of the host ends it for all
- The two games talk straight to each other. Some networks do not allow that, one of the two is enough: then `duel/relay.js` says which server passes the data on, with the name and password of its free account
- An artifact may not connect anywhere, so there the screen links to the public page (`PAGE`)
- Try it alone: open the game in another window beside the first one and write the code there. A hidden tab stands

## Models
Written as Python scripts for Blender, which runs without a window. Needs Python 3.13:
```
pip install bpy==5.2.6
python tools/blender/trial_block.py
```
- One unit is one metre
- A script ends with `save('name')` from `save.py`. It makes `models/name.gltf.json`, ordinary glTF 2.0 with geometry inside as base64, and its pictures as PNG beside it. `loadModel(url)` of the engine loads it
- No Draco compression in the export, the `bpy` package does not have it

### The Glock 19 and the round
`python tools/blender/glock19.py` makes `glock-19` and `round-9mm` with their textures in about 6 minutes on 4 cores, `glock19.py 512` a quick draft. It needs also `pip install scikit-image shapely scipy fast-simplification`.
- `glock19_parts.py` the shapes of all metal parts, the magazine and the round, `glock19_frame.py` the polymer frame, `surface.py` materials and baking, `shapes.py` and `sdf.py` the tools
- It is a game model by looks and published outside sizes. The inside is simplified so that its movement reads well
- Names, origins and axes of the parts are described in `weapons/glock-19/parts.js`, the Objects view and the mechanics depend on them. A new thing of the game goes to `weapons` in `project.js`, into the folder it belongs to (`inFolder`), so that it can be looked at on its own
- The back of the magazine has a numbered hole for every round from 4 to 15, computed from `stack()`. Rounds in it always follow the state of the weapon, so the lowest hole with brass in it is the number that is left. Whoever shows the magazine to the player turns its back to the eyes
- Writing is on separate parts `markings_slide`, `markings_barrel` and `markings_frame`, so it can be switched off. The name and logo belong to the maker: switch it off before the game is public

### Pistols like the Glock: the CZ P-10 C and the Walther PDP
`python tools/blender/glock19.py 2048 cz_p10c` and `... walther_pdp` make `cz-p10c` and `walther-pdp`, about 8 minutes for both at once. They have the inside of the Glock, its lengths and its shape under the hands, so its grips and every move of the hands fit without any tuning, and a change of those changes all three. How they shoot, sound and move is their own, so that each is another weapon: the CZ is quick and sharp, the Walther heavy, slow and deep.
- `weapons/<id>/feel.js` says only what differs from the Glock in how it shoots: slide, trigger, recoil, where it is held, its sounds (`CZ` and `Walther` in `sound/cues.js`). How much a bullet harms is in `arena/waves.js`
- `range/ways.js` says which ways of reloading and looking over come with it and how often, how fast, and where it is held meanwhile. The moves are those in `range/reloads.js` and `range/inspects.js`
- What looks different is in `cz_p10c.py` and `walther_pdp.py`: slide, sights, trigger, levers, frame, texture of the grip, colours. Drawn over photos on Wikimedia Commons named in the files, writing is made up
- `weapons/glock-19/family.js` puts such a pistol together from its name, its `feel.js` and notes. Changes of grips of the Glock saved in the Objects view hold for them too (`like` in `range/weapons.js`)
- A new one: such a Python file, `weapons/<id>/pistol.js` and `feel.js`, a way in `range/ways.js`, its sounds in `sound/cues.js`, a line in `range/weapons.js`, `arena/waves.js`, `project.js` and `tools/tests/grips.test.js`, and a side picture by `tools/ui/silhouettes.mjs`

### The AK-47 and its round
`python tools/blender/ak47.py` makes `ak-47` and `round-762`, `ak47.py 512` a draft in half a minute. It needs the same packages as the Glock. It moves and shoots in the Objects view: `weapons/ak-47/mechanics.js` how, `shooting.js` how it kicks and throws cases, `Rifle` in `sound/cues.js` how it sounds. Its grips are in `weapons/ak-47/grips.js`, ways to look it over are `LOOK_RIFLE` in `range/inspects.js`. Its rear sight is level with the front post, so the sights are right on the range
- `ak47_parts.py` the shapes, drawn over a public domain side view of a type II with a milled receiver (its name is in the file). The inside is made up and simplified. `ak47.py` materials, baking and the tree of nodes
- Names and origins of the parts are in `weapons/ak-47/parts.js`. `socket_sight` on the dust cover is the place for other sights
- The writing is made up and is a separate part `markings_receiver`

### The Desert Eagle and its round
`python tools/blender/deagle.py` makes `desert-eagle` and `round-50ae` in about 5 minutes, `deagle.py 512` a draft in half a minute. It needs the same packages as the Glock. `weapons/desert-eagle/` says how it moves, kicks and is held, `Magnum` in `sound/cues.js` how it sounds, `massive` in `range/ways.js` which ways of reloading and looking over come with it
- `deagle_parts.py` the shapes. The side view was measured on a photo, [Desert-Eagle-p1030134.jpg](https://commons.wikimedia.org/wiki/File:Desert-Eagle-p1030134.jpg) by Rama, CC BY-SA 2.0 FR, the outside sizes are those the maker publishes. The inside is made up and simplified. The finished model is 85 % of the real size, in the hands of the game the real one looked far too big
- Names and origins of the parts are in `weapons/desert-eagle/parts.js`. The rail is a part of the barrel, all sights fit it (`deagleSights`)
- The writing is made up and is on separate parts `markings_slide`, `markings_frame` and `markings_grips`

### The Colt 1911 and its round
`python tools/blender/colt1911.py` makes `colt-1911` and `round-45` in about 6 minutes, `colt1911.py 512` a draft in 40 s. It needs the same packages as the Glock. `weapons/colt-1911/mechanics.js` says how it moves (the hammer is the `striker` with a `cam`, the barrel hangs on a link), `shooting.js` how it kicks, `Colt` in `sound/cues.js` how it sounds
- `colt1911_parts.py` the shapes, drawn over the proportions of a side view of an M1911A1 (M1911A1.png on Wikimedia Commons, CC BY-SA 3.0, the picture itself is not used). The inside is made up and simplified, the writing on it too. `colt1911.py` materials, baking and the tree of nodes
- Its grips started from those of the Glock and were settled by `fitHand`. It loads, unloads and is looked over by the moves of the Glock in its own way, `classic` in `range/ways.js`, `COLT` in `range/moves.js` says how long its magazine and slide are
- It takes what the other pistols take: `coltSights` moves the iron sights to its own dovetails and puts the holographic ones on a saddle in the place of its rear sight, `coltMuzzles` says where its barrel ends

### The pump shotgun and its shell
`python tools/blender/shotgun.py` makes `pump-shotgun` and `shell-12`, `shotgun.py 512` a draft in half a minute, about 5 minutes for the full one. A Remington 870 with a short barrel and a tube for six shells, drawn after public photographs, its writing is made up.
- `weapons/pump-shotgun/mechanics.js` says how it moves (`slide.manual` and `magazine.tube` of the engine), `PATH` is the way of a shell from the belt to the tube, `HAND` where the hand stays. `shooting.js` has nine pellets and one heavy kick, sounds are the `shotgun-` cues
- What hands do is in `range/pump.js`: they pump by themselves after every shot in one of three ways, load shell by shell (the trigger breaks it off after the shell in the hand), unload by pumping
- `pellets.spread` in `shooting.js` is the edge of the pattern in radians
- In `arena/waves.js` its harm is that of one pellet

### The R8 revolver, its speedloader and its round
`python tools/blender/revolver.py` makes `r8-revolver` and `round-357`, `revolver.py 512` a draft in half a minute, the full one takes several minutes. It needs the same packages as the Glock. A revolver for eight rounds after the Smith & Wesson M&P R8. The inside is made up and simplified, the finished model is 87 % of the real size. `revolver_parts.py` has the shapes, `revolver.py` materials, baking and the tree of nodes
- `weapons/r8-revolver/mechanics.js` says how it moves (A revolver in `engine/README.md`), `PATH` is the way of the speedloader from the belt to the cylinder. `shooting.js` how it kicks, `Revolver` in `sound/cues.js` how it sounds
- What hands do is in `range/revolver.js`. Reloading is put together by chance from three parts: how the cases go out (`OUT`: the thumb pushes the rod, pushes twice, or with a jerk of the weapon up), how the rounds go in (`INTO`) and how the cylinder is shut (`CLOSE`). It is never shut by a flick of the wrist, that bends the crane. Loading always throws everything out, also what was not fired
- `LOOK` are the ways of looking it over: both sides, the rounds from behind, spinning the cylinder, cocking the hammer and letting it down. `mending` shuts the cylinder when any of it is broken off by a shot
- The trigger is long, 0.07 s from the click to the shot. B cocks the hammer with the thumb, then the next pull is short
- The left hand is `cylinder`, `rod-thumb` and `loader` in `grips.js`, the thumb of the right one goes to the latch and to the hammer in `pistol`

### The SSG 10 and its round
`python tools/blender/ssg10.py` makes `ssg10` and `round-300` in about 8 minutes, `ssg10.py 512` a draft in half a minute. A bolt action sniper rifle after the Novritsch SSG10 A3, drawn over its public pictures ([the product](https://us.novritsch.com/product/ssg10-a3-airsoft-sniper-rifle/), videos [1](https://www.youtube.com/watch?v=1_Y1XSkx2sk) and [2](https://www.youtube.com/watch?v=rjGydhUDoSE)). The original is an airsoft rifle, so the inside, the magazine and the round are made up, the writing too. `ssg10_parts.py` has the shapes, `ssg10.py` materials, baking and the tree of nodes
- `weapons/ssg10/mechanics.js` says how it moves: the first `LIFT` mm of its slide are the turn of the handle, the rest is the way of the bolt. `Sniper` in `sound/cues.js` how it sounds, `COATS.bolted` in `weapons/finishes.js` that paint leaves the bolt as it is
- What hands do is in `range/bolt.js`: after every shot the eye stays in the scope for a third of a second, then the right hand works the bolt by itself in one of three ways. The left hand changes the magazine, the bolt is worked after it only when the chamber is empty
- The scope is `scope` of the pose in `shooting.js`, its zooms are chosen by the wheel (`person.magnify`), how it is drawn says A scope in `engine/README.md`. `loose` throws the bullet aside there
- Another weapon with a scope: `scope: { zooms }`, `sight` in its rear lens, `relief` about 8 cm

### The Dragunov SVD and its round
`python tools/blender/svd.py` makes `svd` and `round-762r` in about 5 minutes, `svd.py 512` a draft in half a minute. The semi-automatic sniper rifle: ten rounds, a shot for each pull, the wooden stock with a hole for the thumb and its own scope with four times zoom. Drawn over [a picture of the original](https://i.ytimg.com/vi/dxGxgCrt5nU/maxresdefault.jpg) ([video](https://www.youtube.com/watch?v=dxGxgCrt5nU)) and made at 90 % of its real size, a whole one is 1.2 m long and nothing of it would be seen from the hip. The inside is simplified and the writing is made up. `svd_parts.py` has the shapes, `svd.py` materials, baking and the tree of nodes
- `weapons/svd/mechanics.js` says how it moves, `reloadingMarksman` in `range/moves.js` is the reload of the AK-47 for ten rounds, `Marksman` in `sound/cues.js` how it sounds, `COATS.scoped` in `weapons/finishes.js` paints it
- `scope.reticle: 'chevrons'` in `weapons/svd/shooting.js` draws its own marks in the scope instead of the cross, see A scope in the README of the engine

### The MAC-10
`python tools/blender/mac10.py` makes `mac-10` in about 3 minutes, `mac10.py 512` a draft in 10 s. It needs the same packages as the Glock. Its round is that of the Colt
- `mac10_parts.py` the shapes, drawn over the proportions of a side view ([MAC10.jpg](https://commons.wikimedia.org/wiki/File:MAC10.jpg) on Wikimedia Commons, the picture itself is not used), without the wire stock. The inside is made up and simplified, the writing too. `mac10.py` materials, baking and the tree of nodes
- `weapons/mac-10/mechanics.js` says how it moves. It shoots from an open bolt (`slide.sear`, A submachine gun with an open bolt in `engine/README.md`): the bolt waits at the back, the shot comes 33 ms after the trigger and the bolt slams shut on the empty magazine. About eighteen rounds a second, B changes to single shots. `shooting.js` how it kicks, `MAC-10` in `sound/cues.js` how it sounds
- What hands do is in `range/openbolt.js`: the left one takes the magazine where it stands out of the grip and presses the catch at its heel, and draws the knob on the top only when the bolt lies in front, so after the last round and not with rounds left. Unloading ends with the bolt eased forward by the hand
- It is a long weapon in the loadout (`slot: 'long'`), but it has no stock: `small` in `range/weapons.js` says that hands hold it and push with it as with a pistol, and its pose has no `butt`
- `macMuzzles` says where its barrel ends, it takes everything a pistol does

### What attachments do
`weapons/stats.js` is the one place for it: shares of recoil (`rise`, `side`, `shove`) and spread (`spread`, `hip`) that are left with each thing. Muzzles lower spread or recoil, grips recoil, the laser spread from the hip, sights are only looks. A new one = a line in `STATS` and `stats: STATS[id]` in its option. The engine multiplies all that is on the weapon (`gun.help`), the loadout writes it beside the name and the Database view has it in Attachments

### Things on the muzzle
The suppressor, compensator, muzzle brake and match weight are one system for the Glock, the CZ, the Walther, the Colt and the MAC-10. K or Muzzle in the menu goes through them, the hand screws the old one off and the new one on.
- `weapons/muzzle/devices.js` says what each weighs and does with gas, the engine works out the rest (`3d/muzzle-device.js`): `quiet` = a suppressor, `up` = a compensator, `keeps` = a brake, `spread` and `steady` = bullets closer together. `felt` and `jet` make it stronger than it really is, so that everyone is known at the first shot
- `weapons/muzzle/muzzles.js` lists them: name, sound, the grip that holds it and by how many turns it goes on. A new one is one entry in both files and a group in the model, then the key, the menu, the Objects view, recoil, fire and the opponent in a duel follow. Another weapon needs `muzzles` in `range/weapons.js`, `body` in its `shooting.js` and its own `muzzlesOf({ at, reach })`, `at` = the end of its barrel
- `python tools/blender/muzzle.py` makes all of them as `muzzle` with one set of textures in about 3 minutes, `muzzle.py 512` is a draft. Our own designs with made up names, the inside is only there to look good when cut open
- `range/fitting.js` is the way of the hand and the turns, grips are `suppressor` and `muzzle-short`. Sounds are the group `Muzzle` in `sound/cues.js`. Every pistol has its own shot through every one: `devices` there makes them out of the bare shot, another weapon needs a line of it and the ids in `sounds` of its `feel.js`
- In a duel the opponent hears the suppressor only from near and not exactly where. `air` of a map = degrees outside: in the cold the bullet is quicker than sound and cracks

### Grips under the handguard
Three foregrips for the rifles, the AK-47, the Dragunov and the SSG 10: `stubby`, `angled` and `vertical`. The left hand holds them and the weapon kicks less, the spread stays. The shotgun has its pump there and pistols have no place for them.
- `weapons/foregrips/foregrips.js` lists them for each weapon: the part they are under and where. `holds.js` is how the hand holds each, from the zero of its model, so another weapon with a flat bottom of its handguard only needs one `gripsOf(part, at)`. How much they help is in `weapons/stats.js`
- An option brings `grips`: the hold with the id `support` takes the place of that of the weapon while it is on (`hands.replace` in the engine), so reloading, looking the weapon over, vaulting and shoving bring the hand back to it by themselves. `idle` is what the hand does there out of boredom
- `python tools/blender/foregrip.py` makes all of them as `foregrip` in about 20 s, `foregrip.py 256` is a draft. Our own designs, zero is the middle of the top of the mount
- They are chosen only in the loadout, there is no key for them

### The sights
`python tools/blender/sights.py` makes `sight-*`: a rail, three iron sights (`peep`, `notch`, `drum`) and three holographic ones (`window`, `wide`, `micro`), about 80 s each on 4 cores. `sights.py 256 window` is a draft of one in a few seconds.
- They are our own designs without names of makers. Shapes are in `sights_parts.py`, zero is the middle of the top of the rail
- `weapons/sights/sights.js` says what they are, how high the line of sight is and what mark shines in the glass. `onRail({ parent, at, zero, hide, relief })` makes options for any weapon with a rail, `rail` names the model of a rail for one without, such as `ak-rail`, the saddle for the dust cover of the AK-47 (`akSights`). `glockSights` is what the slide of the Glock, the CZ and the Walther can carry, chosen in the loadout
- Sights only for pistols (`pistolSights`): iron `fibre`, `night` (looks over a suppressor, shines in the dark) and `ring`, holographic `box`, `round` and `slim`. Shapes are in `pistol_sights_parts.py`, all six are one model `sight-pistol` with one set of pictures, because the page is near its limit of files. `sights.py 512 pistol` is a draft in 10 seconds, the whole one takes 2 minutes
- The iron ones hide `front_sight` and `rear_sight` of the pistol and need its two dovetails (`seats` in `glock19_parts.py`)

### The laser and the light
A green laser and a white light for every weapon (`weapons/rail/`), kind `rail`. Pistols and the MAC-10 have it under the barrel, long weapons on the left side of the barrel on a ring made in code, where the player sees it. L switches it on and off, everybody else in the game sees it too, also a friend (`beam` in `duel/friend.js`).
- **Laser**: the dot lies where the shot goes, and `STATS` leaves 45 % of the spread that is added at the hip. Over the sights it changes nothing
- **Light**: nothing for the shot. It lights dark places, and an opponent on the computer who looks into it from up to 14 m aims worse for a moment: `DAZZLE` and `dazzled()` in `weapons/rail/beams.js`, `DAZED` in `duel/brain.js`. A player sees the glare. Opponents on the computer do not carry any
- How they shine: `3d/beams.js` of the engine, its numbers are `BEAMS` in `weapons/rail/beams.js`
- `RAILS` in `weapons/rail/rails.js` says where they are on each weapon. A new weapon needs a line there, `barrel: { high, r }` gives it the ring
- `python tools/blender/rail.py` makes both models with one set of textures

### Finishes, the skins of weapons
One picture painted over a weapon and over everything that is on it. Every finish fits every weapon, so a crate brings it for all of them at once and for any area. The player chooses them for each weapon in the loadout (Skin), one for all of it or another one for its body, barrel and attachments. In code they are `finish`, because `skin` is the colour of the player's skin.
- `weapons/finishes.js` lists them: name, picture, how rough and metallic it is, what shines. `COATS` there says which parts stay bare, how large the pattern is on a kind of weapon and which parts are its barrel (`areas`). A pistol has its slide there, because it covers the barrel, and `called` is what the tab says then. A scope that is a part of the model counts as an attachment, whatever is put on a weapon does so by itself. The paint itself is `3d/coat.js` of the engine
- `python tools/finishes/finishes.py [id ...]` makes `models/finish-<id>.webp`: 192 x 192 mm of a weapon that repeats, all of them in a few minutes, one after another because of memory. Its alpha marks gold or what shines
- A new one is a function there, an entry in `finishes`, its tier in `collection/tiers.js` and `node tools/ui/gear.mjs` for its card. A new weapon needs `coat` in `range/weapons.js`, things on it are painted by themselves
- Everybody in a duel sees it: `finish: { body, barrel, things }` is in the kit of the weapon (`duel/friend.js`). The computer has a plain Glock

### The arms
`python tools/blender/arms.py` makes `arm`: the right arm in a tactical glove and a sleeve, with a skeleton, in about 3 minutes. The engine mirrors it for the left one.
- The hand under the glove is cut from the base of [MakeHuman](http://www.makehumancommunity.org), whose graphic assets are CC0. `hand_base.py` takes it from the packages of MakeHuman into `hand_base.json`, needed only to change the base
- **Folds** are computed by `wrinkles.py`: the glove is a sheet that is a little too large for the hand and buckles where the fingers bend. Threads, the grain of leather and pores are drawn at their real size by `surface.py`. All of it is baked from a fine shape into the pictures of a light one
- **What it is made of** is in the alpha of the colour: 0.5 rubber, 0.62 polished leather, 0.75 plain, 1 soft cloth. `3d/fabric.js` of the engine reads it
- **Holes are real**: `shell.py` cuts them, turns their edge and puts a bare hand under them as another mesh, `skin`, with nails, tendons, veins and pores. It is baked neutral, `arms.paint('skin', '#colour')` colours it, `TONE` is its colour until then
- `arms.py 2048 glove` makes only the first glove again and puts it into `arm`, the sleeve stays. The number is the size of the pictures, 1024 is a draft
- `sleeve.py` pushes a cloth tube along the arm by simulation, so the folds are real. Colours are in one place in `arms.py`
- **Other gloves**: `python tools/blender/arms.py rubber` and `arms.py christmas` make `arm-rubber` and `arm-christmas`, about 1.5 minutes each. They are described in `skins.py`: shape, details and material on the same hand and skeleton, so all grips and moves fit. Ten more (`night`, `glacier`, `lava`, `viper`, `cognac`, `tartan`, `street`, `wave`, `toxic`, `regal`) are a cut from `cuts.py` (sport, driver, wraps or the armoured first glove) with a finish from `finishes.py` (colours, pattern, roughness, metal). They bake in about 2 to 4 minutes each. A new one = an entry in `SKINS` there and in `skins` in `weapons/glock-19/grips.js`. All of them end under the sleeve. In Range H changes them, or the buttons while paused
- All moves of the hands (shooting, every way to reload, unloading, looking it over, standing still, walking and sliding) can be played in the Objects view, Animations. `range/performance.js` does them with the same shooter as in the game, so a new way in `reloads.js`, `inspects.js` or `idle.js` is there by itself, it only needs a `name`. A new weapon needs `moves: movesOf(id)` in `project.js`
- Grips are in `grips.js` of every weapon. Change them in the Objects view, Hands, where they are saved at once for the range too. Copy gives one for the file

### The fighter of the duel
`python tools/blender/fighter.py <makehuman data> <targets.npz>` makes `fighter` in about 7 minutes, `512` as the last argument is a draft in 2. `look` only takes pictures of it to `/tmp`, `look boots cap` only of some pieces.
- He wears a long sleeve shirt, army trousers with a belt, army boots, a ski mask and a cap. Each is a mesh of its own (`shirt`, `trousers`, `boots`, `mask`, `cap`, and `face` for what is seen through the mask) and one function in the file. Gloves are the ones of first person with all their skins
- The skeleton has the names and the tree of HumanIK and Mixamo, so animations made for those can be moved over. `engine/3d/figure.js` moves it by the parts of the dummy, which is inside of him as targets for bullets and for the fall
- The body under the clothes is the CC0 one of MakeHuman. Shirt and trousers are cloth that falls on it, the rest are distance fields. The cloth of the shirt is in `shirt.py`, the sleeves of first person are made of it too, so change it for both. Both are seen only until the chosen top is loaded, see Tops
- Blood is `createBlood` of the engine, in the duel and when he is shot in the Objects view. How much of it there is comes from `push` in `arena/waves.js`, so a new weapon needs nothing more
- He is in the Objects view with all his moves, and so is every piece alone: `duel/pieces.js` lists them, `duel/clothes.js` shows them

### Ski masks
`python tools/blender/masks.py <makehuman data> <targets.npz> [skins]` makes `mask-cut-<cut>.gltf.json` and `mask-<skin>-colour.webp`, all of them in about 4 minutes; `1024` as the last argument is a draft. They fit the fighter instead of his own mask by `figure.wear('mask', ...)` of the engine.
- `tools/blender/mask_skins.py` has the cuts (knitted, knitted with a hole for each eye, fleece with flat seams, the same with a panel of mesh) and the paints. All skins of a cut share its model, normals and roughness, `mask-cut-<cut>-*.webp`, so one more skin is only a picture of colours
- A new skin = an entry in `SKINS` there and a line in `duel/masks.js` with its cut, then `node tools/ui/gear.mjs`. `dyed` there means light grey for the colour the player chose, the others have colours of their own
- Patterns of knitted masks are written as letters, one for every stitch. Drawings on fleece are `Sheet`: shapes and strokes in mm around the head and over the eyes
- `putMask(figure, id, colour)` of `duel/masks.js` puts one on. The Objects view has them all under Character, Ski mask

### Boots
`python tools/blender/boots.py [skins]` makes `boots-cut-<cut>.gltf.json` and `boots-<skin>-colour.webp`, about two minutes for each cut, cuts can be made side by side; `768` as the last argument is a draft. They fit the fighter instead of his own by `figure.wear('boots', ...)` of the engine. It needs no MakeHuman.
- `tools/blender/boot_skins.py` has the cuts (combat, the same of crocodile leather, light with a zip, high canvas shoes with a sock, winter with a rubber shell and fur) and the paints. All skins of a cut share its model, normals and roughness, `boots-cut-<cut>-*.webp`, so one more skin is only a picture of colours
- A new skin = an entry in `SKINS` there and a line in `duel/boots.js`, then `node tools/ui/gear.mjs`. `dyed` ones take the colour of the player on their leather only: `boots-cut-<cut>-spots.webp` says where rubber, laces and metal are, their colours are in `duel/boots.js`
- Seams are `Curve`: a few points on the boot, laid on it as a smooth line. Panels, stitches and the zip follow it
- Both boots together are 8400 triangles, the left one is the mirror of the right one with the same pictures. From 180 mm up a boot has to stay inside of the trousers, `npm test` checks that

### Hats
`python tools/blender/hats.py <makehuman data> <targets.npz> [skins]` makes `hat-cut-<cut>.gltf.json` and `hat-<skin>-colour.webp`, about a minute for each cut; `768` as the last argument is a draft. It uses the way of `masks.py` from fields to a mesh and pictures.
- `tools/blender/hat_skins.py` has the cuts (cap, cap backwards, trucker cap, beanie, the same with a pompom, boonie hat, beret, ushanka, Santa) and the paints. As with the masks, skins of a cut share its model and normals, `hat-cut-<cut>-*.webp`
- A new skin = an entry in `SKINS` there, a line in `duel/hats.js` and a run of `tools/ui/gear.mjs`. A new cut = a class with its parts as distance fields and the height of its threads
- Hats have to cover every ski mask. The script reads all `mask-*` and says which of them looks out and where, so run it also after a new cut of a mask
- `putHat(figure, id, colour)` of `duel/hats.js` puts one on. The Objects view has them all under Character, Hats

### Tops
`python tools/blender/tops.py <makehuman data> <targets.npz> [cuts or skins]` makes `top-<cut>.gltf.json` and `top-<skin>-colour.webp`, one to two minutes for each cut, cuts can be made side by side; `1024` as the last argument is a draft. It needs no Blender: numpy, scipy, scikit-image, pillow, numba and pyfqmr.
- Every cut (`knit`, `cable`, `commando`, `hoodie`, `combat`) is one model with two meshes and the same pictures: `shirt` for the fighter (`figure.wear`), about 8,500 triangles, and `sleeve` for the hands of first person (`arms.dress`), 4,500 for each arm. The first skin of a cut is in its model, the others are only one more picture of colours
- It is made as real clothes are. `tops_shape.py` lays cloth around the body of `tops_body.py`, cuts it along its seams, lets it fall by the simulation in `tops_cloth.py` and lays every piece flat, so threads run along the cloth and stop at its seams. `FITS` there says how long and wide it is and how it folds. `tops_hood.py` adds the hood, cloth that falls as well
- `tops_skins.py` has the threads and seams of the cuts as heights in mm on the flat pieces, and the paints. Patterns of knitted ones are written by stitches: `yarn(at)` gives the column and the row, `put` a row of motifs
- A new skin = an entry in `SKINS` there, a line in `duel/tops.js` and its card by `node tools/ui/gear.mjs`. `dyed` ones take the colour or the camouflage of the player, `top-<cut>-spots.webp` says where its four colours are. Colours are dark on purpose, the lamp is right over the sleeves
- Tops over the trousers end at 945 mm and lie 24 mm from the skin at the belt, the shirt is tucked in, 4.5 mm there. The cuff is at the end of the old sleeve, so all gloves fit
- `putTop(figure, id, colours)` and `putSleeves(arms, id, colours)` of `duel/tops.js` put one on. The Objects view has them all under Character, Tops

### Trousers
`python tools/blender/trousers.py <makehuman data> <targets.npz> [skins]` makes `trousers-cut-<cut>.gltf.json` and `trousers-<skin>-colour.webp`, all of them in about 2 minutes; `1024` as the last argument is a draft. They fit the fighter instead of his own trousers by `figure.wear('trousers', ...)` of the engine. About 7,700 triangles with the belt and pockets.
- `tools/blender/trouser_skins.py` has the cuts (ripstop field trousers with cargo pockets, work trousers with knee pads, jeans, joggers) and the paints. All skins of a cut share its model, normals and roughness, `trousers-cut-<cut>-*.webp`, so one more skin is only a picture of colours
- The folds are cloth that falls on the leg by a simulation in `trousers.py`. `longer`, `drag` and `stiff` of a cut say where and how large they are. A fallen cut is kept in the folder of temporary files, so only a change of its shape takes longer
- A new skin = an entry in `SKINS` there, a line in `duel/trousers.js` and its card by `node tools/ui/gear.mjs`. `dyed` there means light grey for the colour or the camouflage the player chose. `trousers-spots.webp` says where the four colours of a camouflage are, the same for every cut
- The hem lies around the shaft of the boot at 186 mm, boots stay inside of the ellipse 48 x 57 mm there. The belt is at 1000 mm, at most 20 mm from the skin: a shirt over it has to be further, one under it closer than 7 mm

### Zombies
`python tools/blender/zombies.py <makehuman data> <targets.npz> [names] [size]` makes `zombie-man`, `clerk`, `woman`, `runner`, `spitter`, `bloater` and `brute`, about 15 s each: the CC0 body of MakeHuman with a face, clothes and wounds of its own, one mesh of 7 to 10 thousand triangles with a rougher one for shadows. What the engine wants of such a model is at the top of `engine/3d/crowd.js`.
- A new one = an entry there, how it carries itself in `BODIES` of `arena/enemies.js`, and its name in `bodies` of a kind in `arena/waves.js`
- `models/dummy.gltf.json` is the skeleton under them and under fighters: 15 stiff parts on joints that bullets hit and that fall (`tools/blender/dummy.py`). Nobody sees it, so its textures are not kept here

## What the published page allows
| What | Result |
| --- | --- |
| `.glb` | Only for the owner and people invited as Commenters or Editors. On a public link HTTP 415, the same for `.gltf`, `.bin`, `.hdr`, `.exr` and `.ktx2`. Hence `.gltf.json` |
| `fetch` of a `data:` address | Refused, so glTF with embedded geometry does not load directly. `loadModel` of the engine decodes it by itself |
| Textures as PNG files | Work |
| Mouse lock | Works after a click. Catch a refusal, the browser also refuses a new lock right after Esc |
| Sound from MP3 | Works after a click. Use MP3, WAV or OGG, not M4A |

## How the Glock moves
`weapons/glock-19/mechanics.js` describes it for the machine in the engine (`engine/README.md`, Weapons): places on the way of the slide, springs, speeds, which part follows which number and the demos to play. Values are tuned for the look and feel of the game, they are not measures of the real parts.
- `npm test` checks the rules in Node, such as 16 shots from a full pistol, a slide let go slowly, a trigger without a reset or the wrong order of taking apart. It imports `engine/weapon/index.js` directly, because the whole engine needs a browser
- `/tools/rough/` after `npm start` plays the whole mechanics on plain boxes, cut open, without the model

## Shooting
In Range: left button shoots, right one aims, R loads in about 2 s, every time another way (see below), X unloads (Glock: the left hand lays the magazine on the table, or throws it away when there is none in reach, pulls the slide three times and shows the open chamber), I looks the weapon over, every time another way (`range/inspects.js`: both sides, the round in the chamber, the magazine out and back, a new hold of the grip). A shot or aiming breaks it off, a magazine that is out goes back in first, U at the table (hidden now, see below) fills a magazine round by round (the mouse is the left hand, the right one holds the magazine: hold the left button over a round, bring it over the magazine, down to press, right to slide it in; right button pushes the top round out, Space does it alone) and the next R takes that magazine, G hangs a new paper, T slows the time down and the wheel changes how much, 5 to 200 times. Holes are counted in the corner, places of all of them are in `stage.range.holes()`, metres from the middle of the paper.

Work at the table, filling magazines (U) and taking apart (N), is hidden from the player: `TABLE_WORK` in `range/view.js` set to `true` brings both back.

Taking apart (N at the table, hidden now): the weapon is unloaded first, then the right hand holds it and the mouse is the left one. Hold the left button on a thing and move. The Glock in the real order: pull the trigger (right button), the slide lock down, the slide to the left, the spring up out of it, the barrel up, and the same back in the opposite order. At the end pull the slide and the trigger. Space does it alone, but that is no record. A wrong thing is refused and counts as a mistake. Another weapon needs `stripping` in `range/weapons.js`, the grips `strip-*`, `strip` and `takedown` in `mechanics.js`: with `takedown.frees` the lock is a lever that frees that unit (Desert Eagle, its barrel), without it a catch of the slide (Glock)

- The Glock, the CZ P-10 C, the Walther PDP, the pump shotgun, the Desert Eagle, the AK-47, the Colt 1911, the R8 revolver, the SSG 10, the Dragunov SVD and the MAC-10 can be chosen now. `IN_GAME` in `range/weapons.js` says which, one that is not there stays only in the Objects view
- Weapons of the range are listed in `range/weapons.js`, keys 1 and 2 change the two of the loadout (`range/swap.js`), B changes single shots and automatic fire of the AK-47 and the MAC-10, K what is on the muzzle. A new weapon is one more entry there: mechanics, shooting with `pose`, grips and moves for loading
- A new long weapon: `pose` in its `shooting.js` also says `butt` (the middle of the end of the stock) and `blade` (how far the body stands sideways behind it, 0.5, up to 0.7 when the hand is far ahead), then everybody seen from the outside has it at the shoulder. `hip` and `relief` are only for what the player sees. Its grip `support` starts as a copy of the one of the AK-47: right in front of the magazine, the hand rolled so that the forearm comes from the left and below, the wood deep in the palm and the thumb flat along its side, no gap between them seen from the eyes. `fitHand` with `cover: 0.4` and `touch` high for `hand` and `thumb1` to `thumb3` presses it on, Settle the hand in Objects only moves it a little. Add it to `LONG` in `tools/tests/grips.test.js`, `npm test` says when the left arm cannot reach it bent. A stock is about 36 cm from the trigger, a longer one pushes everything away
- Space towards a wall or a crate goes over it or onto it, see Over things in the way in `engine/README.md`. In every place, with every weapon and without losing speed; shooting, aiming and loading go on. The left hand leans on it (`lean` in `weapons/glock-19/grips.js`, `lean()` in `range/shooter.js`) unless it is loading. From the inside it is held where the player sees it, the real place is mostly below the picture. In Objects: Fighter of the duel, and Over a wall of any weapon
- Whoever jumps beside a wall in a hurry runs on along it, see Along a wall in `engine/README.md`. It has no key of its own. Six kinds, never the same twice in a row: with a wall on the left the left hand may slide on it (`leanSeen()` in `range/shooter.js`), with a wall on the right it may go out for balance, and any of them leaves both hands to aiming, shooting and loading. The steps sound as the wall does. It fills Focus and counts in a combo (`wallrun` in `arena/style.js`). The opponent does it now and then on his way (`wall` of `LEVELS` and `WALL` in `duel/brain.js`), friends see the same kind (`walling` of the state and its id among the acts). In Objects: Fighter of the duel, Along a wall. `tools/tests/wallrun.test.js`
- Reloading the Glock is put together by chance from three parts in `range/reloads.js`: how the empty magazine goes out (`OUT`: falls, is flicked away, falls while the hand is already at the belt, is kept), how the full one goes in (`INTO`: the palm drives it home, along the index finger in one push, a second tap, it catches on the edge first) and how the slide closes (`CLOSE`: pulled by thumb and index finger, or the left thumb presses the slide stop). Slow ways come only 4 s after the last shot. A new way = an entry there, `npm test` tries all combinations
- C in a hurry is a slide, forward or aside: about 0.9 s and 4 to 5 m, quicker than the run at first, and it brakes only in its second half. A jump out of it keeps the speed and C pressed any time in the air is a slide on the ground, so slide, jump, slide stays over 5 m/s. Chains are not quicker than a sprint in the end (`person.test.js`). Shooting, aiming and loading work in it, C or a jump ends it. The left hand keeps balance over the ground (grip `balance`, `balance()` in `range/shooter.js`) and comes back to the weapon at once when it is needed. A weapon without that grip is held in both hands
- Caps Lock or a button at the side of the mouse is a dodge: one quick step of 2 m where the player goes, back without a direction, again after 0.5 s. Shooting, aiming and loading go on in it, C right after it slides, Space jumps. The body does it by `engine/3d/moves/dodge.js`, a friend sees it by the flag `dodging`
- The same key pressed twice does the big move: Caps Lock again in the dodge is a roll (twice in the air = on landing), Space again right after the ground is a flip, both where the player goes, a flip back without a direction. All of them are in `engine/3d/stunts.js`, each in a file of its own in `engine/3d/moves/`, several variants come by chance. One of the rolls back stops on the back with the weapon up between the knees, there the player can shoot. There is no shooting while the weapon is at the chest, the finger waits. The view goes around with the body, Settings > View in rolls and flips keeps it level. A friend sees them by `friend.did(id, weapon, seed)`, Objects has all of them under Rolls and flips, a roll towards something up to 1.2 m high, 1.05 m backwards, goes over it or up onto it (`over` of its kind, `findRoll()` in `engine/3d/vault.js`), over what is higher it is a vault. `tools/tests/stunts.test.js` checks every new one by itself
- Space in the air at a wall pushes off it: beside the player over to the other side, in front of them back with the eyes and the weapon still on it, behind them ahead. Up to three times before the feet are on the ground, never twice in a row off the same wall, so two walls near each other lead up and one does not. It takes an edge before the wall when both are there. Flying at a wall and pulling back at once is a back flip off it. Shooting and aiming go on (not in the flip), a flip, a dodge, a slide or another wall may follow in the air. Eight variants in `engine/3d/moves/wall-jump.js` come by what fits and by chance, Objects has them under Off a wall, `wall` in `LEVELS` of `duel/brain.js` is how often the opponent does it
- Space towards a thing that is too high to vault climbs onto it, 1.35 to 2.65 m from the ground and also out of a jump. Six ways come by chance and by the run-up. The weapon lies on the edge meanwhile: no shooting, loading and changing it wait until the hands are free. C lets go of the edge. A whole climb is a trick (`climb` in `arena/style.js`). It is on in duels on all maps (`person.climbs`, set in `duel/view.js`), and nobody gets out of the `area` of the map by it. The opponent does not climb by himself
- Now and then a flip (15 %) or a vault (8 %) goes wrong, never twice in a row: the player comes down on the back, the belly or a side and stays lying, for 0.6 s without getting up or shooting, then it is lying as ever. It does not hurt and earns no Focus. The opponent falls over things too. `clumsy` in `range/fighters.js` says how often, `clumsy` in `engine/3d/person.js` how it works. A friend sees the same: `seed` of a flip carries it, a fall over a thing goes by the flags `falls`, `onBack` and `lying`. Objects has all of them under Falls
- The player can shoot the own body (`shootsSelf()` in `game/body.js`): only what is right where the weapon points, never by chance in a fall, a flip, a vault or while lying down, and never the hands. It hurts, bleeds and kills like a bullet of somebody else, in a duel the other one wins the round. With a friend the host counts it (`friend.own()`), on the range nobody dies
- Z (Y on a Czech keyboard, it goes by the place of the key) lies down and gets up again, so do Space and a new Shift, C goes to a crouch. The head goes first: crawling ahead is on the belly, aside on a side, back on the back, and who stays and looks around or up rolls over under the weapon. Out of a run it is a dive, out of a slide or walking back a fall on the back, Caps Lock aside rolls over the ground. Shooting, aiming and loading go on in all of it but that roll. The rules and numbers are in `engine/3d/lie.js`, the body in `engine/3d/moves/lie.js`. A friend sees it by the flag `lying` with `axis` (where the head points) and `spin`, Objects has it under Lying, sounds are `lie` and `crawl`. The opponent lies down now and then when it is far away (`LIE` and `lie` of `LEVELS` in `duel/brain.js`)
- The opponent slides too (`SLIDE` and `slide` of `LEVELS` in `duel/brain.js`): past the player with the weapon up, on when they meet on the run, and out of sight with an empty weapon. On Normal and Hard it also jumps out of a slide into the next one (`chain`). On Hard about three slides in two rounds, on Easy one in three. It asks for it by `wish.slide`, the same key as the player's. Somebody it sees who shoots makes it dodge aside (`DODGE`, `dodge` of `LEVELS`), sometimes on into a slide. After a change let the new brain fight the old one, each level should stay as strong as it was
- `loosely` in the same file makes no two times alike: the weapon is held up to 6 cm higher or lower and drifts, the left hand takes things elsewhere, comes from another side and pushes harder or softer. Unloading and looking the Glock over go through it too. For trying one way out add `style: { out, into, close }` to what `reloading` gets
- Every 6 to 13 seconds of standing still the hands take a firmer hold: the weapon slips, the left hand wraps around again, fingers stretch. The moves are in `range/idle.js`, a weapon chooses them by `idle` in `range/weapons.js`. A shot, aiming, loading or hurrying breaks them off at once
- `weapons/glock-19/shooting.js` is the feel of the Glock as data: how it is held, recoil, flash, how cases fly. The rest is `createFirearm` of the engine
- `felt` in the same file is what the player feels on the whole screen: shake, a jump closer, blurred and dark edges, ringing ears (`engine/3d/senses.js`). It adds up while shooting quickly and never moves the aim. The paused screen has a choice of off, mild and full
- The trigger takes about 45 ms from rest and 25 ms from the reset, so a click must last that long. That is on purpose, it is the way of a real trigger
- Sights are right at 10 m. Chance adds 0.4 milliradians, 4 mm at that distance. From the hip `loose` adds about 10 cm there, more on the run, less in a crouch or lying, and `bloom` more after quick shots. Slides, jumps and flips cost no accuracy, the game wants them
- `recoil` moves the weapon and it comes back by itself. `climb` moves the aim: the mouse has to pull it down, a part comes back alone. The AK-47 and the MAC-10 also go from side to side, always in the same order (`engine/3d/afterkick.js`). A new weapon needs `climb`, `loose` and `bloom` too, `tools/tests/afterkick.test.js` says so
- A new thing on the range gets its material in `names` in `build.js`, then bullets and cases know what they hit
- Bullets go through paper, cloth, planks up to 25 cm and thin sheets and are slower and less harmful behind them, for the player, the opponent and a friend alike (Shooting in `engine/README.md`, `matter.js`). Whoever shot says what was hit, so nothing about it goes over the network
- Concrete, stone, marble, tile and clay lose pieces: a pit in the middle, a real piece from an edge or a corner. It lasts for the whole match and is the same for a friend (`chip` in `duel/friend.js`). A core stays, so a cover is always a cover. In a map it is `breaks` of `kit.add`, `kit.box` and `kit.block`, what lies on such a thing gets `breaks: { core: false }` or `{ shred: true }`, how it works is `3d/crumble.js` of the engine

## Focus
T in the arena and in a duel slows time down for 1.4 s, about one of it in full: the world runs at 28 %, the player who spent it at 55 %. Looking around and the sights stay as quick as ever. It needs a full bar and takes all of it. The bar begins half full, goes over from round to round and is filled only by style. On the range, in Assembly and in training with a dummy (or seen from the outside, or with the chain) T is free slow motion as before, the opponent on the computer has no Focus yet.
- `arena/style.js` says what is worth how much (`STYLES`): a hit pays by the health it takes, more from near, into the head, out of a slide, the air or a dodge and after a kick. Of moves at once only the best one counts. A plain hit is worth little, so standing and shooting takes about five opponents for one Focus, a stylish one hardly more than one
- **A new move** (a roll, a flip) = a line in `STYLES` and `did('frontflip')` when it begins, in `range/shooter.js` beside the other `s.person.on...`. A hit soon after it then pays, the move alone only a little and not again for 4 s
- `range/focus.js` puts it together: the bar, what is said on the screen, sounds, and `apply()`, which gives the time to the stage. A place that wants it sets `shooter.focus`, gives the player `dt * stage.pace` and calls `hit()`. The numbers of the slow time are in `createFocus` of `3d/focus.js` of the engine
- `hud-focus` in `ui/hud.js` is the bar between health and rounds, with the key once it is full

## Points and combos
The arena and the duel are won by points, and points come only for a kill. Different tricks right after each other multiply it: slide, jump, frontflip and a shot is ×2.8. A duel goes to 1000 (`FIRST_TO` in `duel/match.js`) unless the player chose other `points`, a plain kill is 75 (`KILL`) and the last hit brings more on top of the combo (`FINISH` in `arena/combo.js`): ×1.5 into the head, ×2 by a kick, a push or a blow with the pistol, only one of them, in the arena too, so whoever has all the kills always wins, and with about as many the one with better combos does.
- `combo` in `STYLES` of `arena/style.js` is what a trick adds, in the same table as Focus. `follows` = it goes on with a combo and never begins one (a jump), `kind` = tricks that are the same when they repeat (all flips, all rolls)
- `arena/combo.js` has the rules and numbers (`COMBO`): 3 s from the end of a trick to the next one or to the kill, five times at most, the same kind again adds half and leaves less time. **Repeating ends it**: the third of one kind in a row, or a sequence of two or three right after itself (flip, roll, flip, roll). A fall and a flip that went wrong end it too. A kill does not, so in the arena several may come out of one combo
- `range/combo.js` adds sounds (`combo-` in `sound/cues.js`: every new kind is a note higher, a tick warns that one more of the same would end it) and what `hud-combo` in `ui/hud.js` shows. A place sets `shooter.combo`, calls `update()` and gives `play()` to whatever counts the kill
- The opponent on the computer has the same rules (`foe.combo`). With a friend everybody counts their own combo and says it with the hit, the host adds up the points
- `match.last` is the last kill: `who`, `points`, `times` of the combo, `by` = `head`, `melee` or nothing, `ago` = s before it when its combo began, `moves`

## Loadout
In the main menu or in a pause the player picks one long weapon (key 1) and one pistol (key 2), a sight, a thing on the muzzle, a grip under the handguard, a laser or a light and skins for each. The range and the duel use them, the zombies only the skins, and the browser remembers them. K in the game changes the same choice of what is on the muzzle, L switches the laser or the light on and off.
- The screen is a grid of weapons, and a click on one takes it and goes on to grids of what can be put on it: tabs over them say Weapon, Sight, Muzzle, Grip, Laser & light, Skin, only those the weapon has. `desk` in `ui/loadout.js` is where the player is, `game/showcase.js` turns the 3D weapon and brings it near by it. Back and Esc go from a part to the weapons first, `packs()` in `ui/menu.js` does it for every place
- **Skin** has a second line of tabs: Whole weapon, Body, Barrel and Attachments (`desk.area`). Whole weapon paints all of them at once, and Attachments is there only for a weapon that can carry something or has a scope of its own. `loadout.paint(id, finish, area)` and `loadout.painted(id)` keep them. What was chosen when there was one skin for all of it stays on all areas
- Grids and tabs of both parts of the loadout are `cardGrid()` and `tabs()` in `ui/cards.js`. What does not fit is scrolled by the wheel, so lists may grow without a change of the screen
- Everything on the screen comes from `range/weapons.js`: `slot: 'long'` makes a long weapon, `sights`, `muzzles`, `grips`, `rails` and `finishes` are its cards. A weapon added to `IN_GAME` is there by itself
- `node tools/ui/gear.mjs` makes the pictures on the cards from the models, after a new weapon, sight, thing on the muzzle, foregrip, finish, gloves, mask, hat or boots and after a change of how one looks. `npm test` says when one is missing
- Only the two chosen weapons are loaded. `shooter.equip()` brings the others when the loadout was changed, so whatever has to know of a weapon (targets, listeners) uses `shooter.each((gun, kind) => ...)`, which is called for later ones too. `shooter.guns` are only the two, `shooter.every` also those put away
- There is one loadout screen, over the range. From the pause of a duel `game/view.js` goes to it and back (`visit`), that place stands meanwhile. A duel with a friend cannot stand: it has the same cards without the 3D weapon (`duel-loadout`) and the weapons come with the next round
- `createShooter({ weapons: [kind] })` is somebody without the loadout, such as the opponent, who has the first pistol

### Brass and crates
At first the player has the Glock with nothing on it, the first clothes and every colour of skin. The rest comes out of crates for brass, which is earned by playing and never costs real money. Everything is kept in the browser under `collection`.
- **Brass**: numbers in `collection/rewards.js`. The zombies pay for every cleared wave, for the end and for a new best score, the duel only for its end: 75 for a victory and 25 for a defeat in a match of 1000 points on Normal, by the level of the opponent and the length of the match. The range pays nothing. A new mode calls `collection.earn(n)` and adds it to `data.earned`, which `hud-brass` and the last screen show
- **How rare**: `collection/tiers.js` has six tiers with their odds and colours, the price (`CRATE`), and `RARE`: the tier of every weapon, sight, thing on the muzzle, finish and piece of clothes. A colour of clothes is common and a camouflage uncommon by itself. **Whatever new is added to the loadout needs its id in `RARE`**, `npm test` says when it is missing
- **What comes**: `collection/collection.js` pays and keeps the thing at once, the show comes after it. A thing the player already has may come again: then `AGAIN.pays` brass comes back, and `AGAIN.odds` says how often it comes against a new thing of the same tier. Both are in the Database view. The screen says Duplicate and shows the brass only after the crate is open. A sight comes only when the player has a weapon for it, and epic or better in ten crates at the latest, maybe a duplicate too. Whoever has everything cannot open more crates
- **Opening**: every crate starts as a common one, is charged and either gets a better colour or opens, so nobody knows in advance where it stops. Times are in `collection/opening.js`, the picture in `game/crate.js`, sounds in `sound/cues.js`, Crates. A click or Space hits the crate and makes it quicker, Esc skips it. Screen shake in Settings calms it down
- Everything that changes what the player wears or holds asks `collection.owns(kind, id)`. The Objects view shows everything and does not ask. A friend in a duel is seen with what the friend has
- To try things out: the **debug menu** `game/debug.js`, the button Debug in the right bottom corner of the main menu or the key under Esc. It gives crates, single things or everything, chooses how good the next crates are, makes a new player, and Back to what I really had returns everything from before the first gift. New things are in it by themselves. It is only in the artifact and after `npm start` with the editors on, `game/debug.players.js` stands in for it in the page for players

### Achievements
`achievements/list.js` is the whole list, the engine (`createAchievements`) counts, remembers and pays each of them once. A new one shows a note over any screen of the game, its brass waits for the player in **Achievements** in the main menu.
- **A new one** is a line in the list: kind, rank, id, medal, name, note and `when(facts)`. `goal` is for how many times, `each` for so many different ones, `best` for a number to reach. The id is what is remembered, so it never changes. The page shows it by itself and `npm test` checks its medal and texts
- **What it can ask for**: `kill` in the arena and the duel, with facts from `achievements/witness.js` (how the player stood when the shot was fired, a turn before it, kills in a row, the combo; about a zombie also its kind and what it was doing, `die` in `arena/enemies.js`), then `match`, `round`, `wave`, `burst` (of a bloater, whoever it kills is no `kill`), `crate`, `build`, `crash` and `own`. A place tells them by `achieve(shooter.sfx)(event, facts)`. The dummy to train with and the range count for nothing
- **Prizes** by rank are `PRIZES` in `collection/rewards.js`, also in the Database view. A new weapon to be carried as a pistol belongs to `PISTOLS` in the list
- To try them out: the debug menu finishes or forgets all of them. Steam can later get them from `onDone` and `finished` of the engine

### Character
The third part of the loadout, key 3: ski mask, hat, top and trousers with their colours, boots, gloves and skin. First the player chooses a part, the camera goes near to it and stays there, and beside it are a grid of its styles and a grid of its colours. The fighter holds the pistol of the loadout and the mouse turns him.
- `LOOK` in `duel/wardrobe.js` has the choices, `START` what is worn at first, `CAMO` the camouflages of four colours. The key of a choice is its colour. `ui/settings.js` takes these lists as they are, so they are remembered and checked with the other settings
- `wear(figure, look)` dresses a figure, `sleeves(arms, look)` the hands of first person with the sleeves of the top. `THINGS` are choices that are no colours. Everybody who makes a figure calls the first one, `range/shooter.js` does the second one for all its weapons, a moment after the last change
- A new piece: a list in `LOOK`, its start, its mesh in `wear()`, a part in `PARTS` of `ui/wardrobe.js` and where the camera looks in `VIEWS` of `game/portrait.js`. The friend in a duel sees it by itself: `look` goes with the weapons in `shooter.kit`, and what the other game does not know is as in `START`
- Clothes and weapons change at once: `duel/closet.js` starts with the first screen of the loadout and brings `models/drafts.webp` first, a small copy of every picture that is seen until the real one is there, then the shapes and then the pictures, still packed, of what the player owns. Weapons and gloves are whole models, `range/view.js` adds them. The piece or card under the mouse is unpacked before the click. Elsewhere it downloads nothing, so neither the start nor the game wait for it. After a new skin, a new weapon (its name also into `KINDS` there) or a change of a picture run `python3 tools/ui/drafts.py`, `npm test` says when a picture is missing there
- Gloves belong to the hands: `skins` in `weapons/glock-19/grips.js`. The computer in a duel wears something else in every match, see Duel

## Duel
The opponent is the player once more: the same `createShooter`, only on a stage of his own (`createDouble` of the engine), with a body around the arms. Whatever is changed on the hands, the reload or the gloves is changed on him too. The player has the same body, it is not seen but casts the shadow and is what bullets hit.
- `duel/brain.js` gets only what he could see and hear and answers what he presses. `LEVELS` has the three opponents: time to react, error of the first aim, how the hands sway. It runs in Node. He jumps over things too when that is shorter than the way around (`shortcut`)
- `duel/match.js`: rounds until somebody has `FIRST_TO` points, pauses around them. Harm of bullets is the one of the arena, `arena/waves.js`
- Bullets are not all: see Strikes
- What he wears is chance: clothes, gloves and the paint of the pistol out of all there are, `duel/disguise.js`. It changes when nobody sees the last match any more (`fresh()` in `duel/view.js`), and so does the map when Random is chosen, never the same one twice in a row. Play waits for both
- `duel/lobby.js` is the menu before a duel: the player and the opponent stand beside it as they will come, the computer already in the look `disguise.js` gave it. With a friend the other one appears as soon as their kit has come
- **Screens before a mode** have only Play, what can be set about it and Back (`startScreen`, `readyScreen`, `friendScreen`, `pickScreen` in `ui/menu.js`). Loadout, Settings and Controls are in the main menu and in a pause
- There is no crosshair anywhere, only sights of the weapons
- `duel/maps/` has one file for each map, see below. The menu makes the stage again for another map while the old one stays on the screen
- For music and tests the stage has `match.phase` (`ready`, `fight`, `fallen`, `replay`, `done`), `data.hp`, `foe.person.position`, `foe.brain.sees`, `foe.brain.known`; shots are `gun.weapon.on(e => e.name === 'fire')` of `shooter.guns` and `foe.shooter.guns`

### What a fight leaves in the map
Holes, blood, broken walls and glass, cases, magazines and weapons of those who fell stay for the whole match, so the place looks worse with every round. Between rounds only the bodies go. A new match, another map and the menu begin clean: `tidy()` in `duel/view.js`.
- Whatever new a fight leaves behind belongs into `tidy()`. When it can be told from the time it came, give it `now`, `rewind(t)` and `resume()` like `createBlood` and `createBodies` of the engine have and add it to `strewn()` in `duel/film.js`: a replay then shows the map as it was in that moment
- The most of everything: 4000 marks of blood, 1500 holes of one surface, 500 holes right through, 400 cases of one weapon, 600 pieces of walls, 4000 of glass, 40 magazines and weapons of one fighter. Then the oldest one goes
- Nothing that lies there stops anybody. Magazines and weapons get a lighter shape once they lie, see `range/drops.js`

### The replay after a round
1.5 s after somebody fell the end of the round is shown once more as a film, whoever won: the winner from the outside, then through their eyes up to the shot, then the fall in slow motion. It begins 0.5 s before the combo of the kill did, or 2.4 s before a kill without one, at most 6 s. Space or the trigger skips it.
- `duel/cut.js` says which views follow one another and how fast time runs, `duel/film.js` puts it on the screen. Recording and the camera are `3d/replay.js` and `3d/cameraman.js` of the engine
- A new sound or effect of a fighter that should be heard or seen in it too goes through `replay.tap()` there. Those of a weapon, of `shooter.sfx` and blood already do, `QUIET` are the sounds that belong to the game and not to the fight
- Whoever fell is a limp body like the opponent, hidden from their own eyes, so that the replay can show it
- The health of everybody is in the black stripe at the top, as it was in that moment: `lives` in `duel/film.js`, one line for each time it changed. Replays after a match and their videos have it too
- Who aimed through a scope is seen through it too, with the same magnification, also a bot or a friend (`zoom` in what the games tell each other). The same goes for watching somebody after a fall (`person.see` of the engine)
- Through somebody's eyes it is not shown when the view rolled in that moment, such as in a flip

### The end of a match
Both fighters side by side with the score, the winner stands and the loser kneels, then a montage of up to five kills, then the results. Space, the trigger or Esc skips it, each player for themselves. The results say how it went (`ui/films.js`) and lead to Replays: the whole match and every round as pictures. A click watches one, the arrow in its corner downloads its video, which is made behind the menu while the player goes on. With a friend a new match begins when both want it, the other one reads that in the results.
- `duel/finale.js` is all of it, `duel/pair.js` finds where they stand from `show` of the map, `bestOf()` in `duel/cut.js` chooses the kills: the last one always, then those with the most points. `film.keep()` puts every round aside, 23 at most, about 3 MB each
- A video is made while it plays (`lib/video.js` of the engine), for the player or behind the menu without a sound (`finale.tend()`), so a match itself costs nothing and a download takes as long as the replay, unless it was watched before. Several wait for one another. Leaving for another menu begins the one again that was being made, a new match forgets all. 1280 x 720, under 10 MB. Where the browser or the page cannot save it, Replays says so
- The music in it is always the main theme (`game/theme.js`), which belongs to the game. Songs of the player or of others may not be in a video somebody shares. The other music is silent meanwhile, `music.hush()`

### Training with a dummy, seen from the outside
For tuning of moves: the button Train with a dummy in the debug menu, or the keys in any Free for all of two without a friend. Only with the editors, `duel/watch.players.js` stands in for it in the page for players.
- The player sees out of the own body (`person.truth` of the engine), Settings > First person: in the body, in the body with steadier eyes, or the classic view with hands of their own. `range/shooter.js` applies it
- P changes the view: own eyes, from behind, from the front, from the side, a standing camera. The wheel = how far it is. The player aims and moves as always
- O turns the dummy on and off, J puts it in front of the player. It takes every shot, kick and push, says how much it hurt and how far it was thrown, gets up after 2.5 s and is healthy again after 4 s. No rounds and no brass
- U shows the chain: how much each move of the body (`3d/moves/` of the engine) changes the posture in the last 6 s, so it is seen how they go over into each other, shots (white) and hits (red) in it, and what was done with its time. T slows the time down, the chain counts the time of the game
- `duel/watch.js`: who is seen is a second fighter led by the player as a friend is over the internet, so it looks as a friend sees it. Chances of the hands are thrown again, so a reload may be another one than in first person. `duel/chain.js` is the chain, `stage.eyes` and `body.trace` are in the engine

### Show impacts, for trying hitboxes
The button Show impacts in the debug menu, or N in a match. Only with the editors and without friends, `duel/impacts.players.js` stands in for it in the page for players.
- Every bullet of everybody leaves its way and a point where it hit, seen through walls: green = the hitbox is where something is seen (3 cm), yellow = up to 8 cm from it, red = nothing is seen there, pink = the bullet flew through a thing or a body that is seen but has no hitbox there
- The last shot of the player also shows the shape it met for 6 s, on a body all parts as they stood in that moment. The list on the right says the surface or the part of the body, how far the hitbox is from what is seen, and how much it went through
- The last 60 stay for the whole match, N twice clears them. `duel/impacts.js` is the switch and the words, `3d/impacts.js` of the engine finds and draws it

### Maps of the duel
A map is one file in `duel/maps/` and one line in `duel/maps/list.js`, `id: { name, load: () => import('./file.js') }`. The menu then offers it, unless `data/shown.js` hides it. `hall.js` is the shortest example.
```js
export default {
  area: { min: [-13, -13], max: [13, 13] },   // [x, z] where the opponent goes, inside of the outer walls
  start: [0, 8],                              // a free place in it, everything one cannot walk to from there is left out
  light: [0, 1.6, 0],                         // the eyes from which the light of the surroundings is taken, not inside of a thing
  show: { at: [3.3, 1.5], yaw: 0.42, eye: [2.28, 1.35, 4.6], look: [2.35, 1, 1.5], fov: 38 },   // the menu: the fighter [x, z] and the eyes that look at him. He belongs to the right, the menu is on the left
  room: 'field',                              // echo, from `rooms` in sound/cues.js
  ground: 'sand',                             // optional, what is under the feet, one of GROUNDS in sound/grounds.js. Without it concrete
  floors: [{ ground: 'wood', min: [-2, 1], max: [2, 4] }, { ground: 'puddle', at: [5, -3], r: [1.2, 0.6] }],   // optional, where it is something else: a rectangle or a circle in [x, z], the last one that is there counts. build() may return more of them
  look: { exposure: 1.1, air: { beams: 0.6, lamps: 0.5, thick: 0.004 } },   // optional, values of the picture, see 3d/picture.js and 3d/air.js of the engine
  lines: [[[0, 6], [0, 3, 'vault'], [0, -1, 'slide'], [0, -5]]],   // optional, ways to chain moves for the opponent, see duel/lines.js: points and what he does from each towards the next one
  spawns: [[-9, 4], [9, -4]], apart: 13,      // optional, places where a round begins and how far apart, m. Without them any free place will do
  surfaces: createMaterials,                  // optional, a function that makes the materials of the map by makeSurface. They are computed in small pieces and come to build() as the third argument
  async build({ scene, person }, kit, surfaces) { ...; return { update(dt, stage) {} }; }   // fills the scene, the return is optional
};
```
- `kit` (`arena/kit.js`): `add(geometry, material, x, y, z, { solid, hit, cast, turn, parent })` puts a thing there, `m` are the materials of `range/surfaces.js` (shared by all places, clone before a change), `known(material, 'wood')` says what bullets find in a material of the map, `solid({ min, max, surface })` stops without a thing, `hide({ min, max })` only hides, such as branches
- The opponent needs nothing else. Ways, cover, places of rounds and who sees whom come from `solid` and `hide`. They are boxes along the axes, so turned things take more room than they show
- Bullets go through what is thin, so the box they meet has to be as thick as the thing looks and at most 3 cm from it, then real holes are seen in it. An empty thing says it: `hollow: 0.005` in `solid` of the kits of the large maps and of `christmas.js`, such as presents and walls of containers
- **Round and open things** in the kit of the large maps: `kit.put` and `kit.box` with `hit: 'wood'` = bullets meet exactly what is drawn (logs, trunks, the frame of a wagon). It costs next to nothing, all of one surface is one mesh with quick answers. People still need a box, `kit.solid(..., { shot: false, cases: true })`. `kit.shaped('stone', geometry, at, 'concrete', { high })` does both for a rock or a heap: its boxes for people are cut from the shape (`large/slabs.js`), about 14 for a rock. The step under 42 cm in `levels` is what lets one vault over a low one. Every box is asked by everybody in every frame, so not hundreds of them
- The ground is flat at y 0. Dunes and snowdrifts are either a picture a few centimetres high or a `solid`. Things lower than 25 cm are walked over, higher than 1.8 m under
- Blood lands on what bullets hit. Where bullets meet only unseen shapes and the ground that is seen lies higher, `build` returns those meshes as `seen: [mesh]`, as `christmas.js` does with its snow
- The map must be closed by `solid` things all around, nothing else keeps the player in. At least one tall thing in the middle, so that two places `apart` do not see each other
- `garage.js` is a map with many small things: what stands still is drawn as one mesh per material and only its own unseen meshes are hit by bullets, `twice` puts everything there once more turned half around the middle. Its cars (`cars.js`: `sedan`, `hatch`, `van`, or under a cloth) are computed in code, numbers in `KINDS`
- The map can be changed in the menu without a hitch and that has to stay so. Never call `makeSurface` in `build`, only in `surfaces`. A long `build` stops for a breath: `const rest = pace();` and `await rest();` between its parts. It is called once, the map is then kept
- Until a map is ready the menu shows its picture `duel/maps/pictures/<id>.jpg`. `node tools/ui/maps.mjs <id>` takes it, again after every change of how the map or its `show` looks
- **So that it does not look painted**: one strong light and little light from everywhere (`HemisphereLight`, `environmentIntensity`), air that is seen a little (`look.air`), dust (`createMotes`) and `close` of each surface by what it is: stone and plaster 0.8 to 1, wood 0.6 with `along: [0.12, 1]`, paint, snow and cloth 0.3 to 0.4. Haze must not hide who stands 30 m away
- **Steps**: concrete, asphalt, marble, tile, gravel, sand, snow, dirt, mud, puddle, grass, leaves, wood, metal, carpet and rubber have their own steps, jumps, landings, slides and vaults, for the player, the opponent and a friend. On a thing it is the `surface` of its box: `kit.add(..., { solid: true })` takes it from the material, `kit.solid` and `person.solid` need it said
- `stage.ground.problems()` says in words what is wrong, `[]` is right
- **Maps view** of the engine shows every map of `duel/maps/list.js` with its hitboxes, materials, starts and lines, one can walk and shoot there and *Check the map* finds where a bullet flies through what is seen or stops in the air. `duel/maps/show.js` gives it the map, `duel/maps/shown.js` is the list. Hitboxes of the fighter and what a hit takes: Objects, Character, the switch Hitboxes
- `build` makes only the map. Weapons, both fighters and the rules are added after it. Sky, fog and lamps are its own: `scene.background`, `scene.fog`, lights with `userData.detail` as their share of the largest shadow map
- `christmas.js` is a map with its own kit and folder: everything of one material is merged into one mesh, bullets and people meet plain boxes instead (`christmas/kit.js`). `four` and `two` repeat a thing on all or on opposite sides. Its props and surfaces are functions that other maps may use
- `sand.js` is a map with many small things: all of one material in a quarter of the yard is one mesh, so its `surround` is its own. `twice` in it builds a thing and the same one on the other side, so both halves are equal
- **Photographed surfaces**: `duel/maps/surfaces/` has plaster, concrete, wood, bark, sand, grass and other grounds, `photo('timber', { tone: [r, g, b], metres, close })` in `photo.js` makes a material of one, in `surfaces()` of the map. `tone` is its average colour on the screen, so one photograph does for more things. All are from [Poly Haven](https://polyhaven.com) under CC0 1.0. `python tools/photo-surfaces.py <folder with the 2K JPG files>` makes them small and has their ids: one file for each with colours, bumps and roughness, about 6 MB together, because an artifact holds 256 MB and 512 files
- **A map made for moves**: `rooftop.js` (32 x 22 m, a roof at sunrise). Everything that stands there is numbers in `rooftop/plan.js`, sized by what the body can do: walls to vault 0.9 to 1.2 m, a duct to slide under 1.2 m over the ground, landings 1.2 m high to climb, a catwalk at 2.4 m to flip off, stairs to run up, and room for the run between them. `LINES` there chain them, `tools/tests/rooftop.test.js` runs every one with the body of the engine, so a thing that moves and breaks a line is found. The opponent takes one when it leads where he goes (`LINE` and `line`, `commit` of `LEVELS` in `duel/brain.js`), on lines he gets up high too
- `park.js` (34 x 24 m, a town park in May) is the second one, its numbers are in `park/plan.js` and `tools/tests/lines.js` runs the lines of both, a third map needs only `onMap(plan)` there. New in it: slopes of unseen steps 8 cm high with one flat shape for bullets, one runs up and jumps off, hedges that stop people and eyes but no bullets (`shot: false`), a stream and fountains with `puddle` under the feet, a tree over the stream to slide under. Water is one flat surface whose bumps move, the sky in it is a few lines of its shader
- **Glass and a second floor**: `mall.js` (34 x 22 m, a shopping mall by day) is made the same way, numbers in `mall/plan.js`, its lines are run by `tools/tests/lines.js` too, which breaks the panes one runs into. Only one half is written, the other one is it turned around. A gallery at 3 m is reached by escalators (`stair: true`); its railing, 1.02 m, is vaulted and then one falls, so nobody needs a gap in it. The opponent plans his ways on the ground, upstairs he only comes by `lines`. Names of shops are made up, never real ones.
- **Panes of glass**: `kit.pane('pane', w, h, d, at)` in a kit of `large/kit.js`, the material has to be transparent. A bullet, a kick or whoever runs into it (a walk does not) breaks all of it, see `3d/panes.js` of the engine. It stays broken for the whole match, a replay begins with what was broken by then, a friend is told by the message `glass`. `clear: true` on a solid = the opponent sees through it.
- **Stairs**: `stair = true` on the walls that `kit.solid` returns, or `stair: true` in `person.solid`, for steps up to 24 cm
- **Large maps for slow, tactical duels**: `sawmill.js` (60 x 44 m, autumn wood), `port.js` (64 x 40 m, at night after the rain) and `hotel.js` (52 x 36 m, inside). They share `duel/maps/large/`: `kit.js` (merged meshes in squares of 24 m, plain boxes for bullets and people, ground of more layers, sky, lights), `build.js` (walls with holes, boards, frames) and `trees.js`. What works on them: lanes 20 to 30 m long beside narrow ways, cover low enough to vault every few metres, every room with two ways out, a start `apart` 20 m and more, and floors that are heard differently, so that a quiet way is a longer one

## Assembly
A weapon is chosen and lies there with an empty magazine and one round in the barrel. The player clears it, takes it apart, puts it together, checks it, fills the magazine, loads it and fires the test shots. The hands reach for things by themselves, every act is done with the mouse: the left button is held and the mouse goes the way that is shown, the hand is as far as the mouse, or a click where there is no way to go. Space does it instead of the player, T slows the time down. The best time without Space stays in the browser.
- `score.js` is how a routine is written: things go somewhere, hands take a hold, numbers change, all from a cursor in seconds. Ways that overlap run into one another. `act(text, way, side, () => ...)` = what is written inside is done by the player, `createClock` stops the time there. `chance` makes every time a little different
- `desk.js` is what all pistols have in common, `glock-19.js` how the Glock comes apart, the CZ P-10 C and the Walther PDP too. `colt-1911.js` and `desert-eagle.js` come apart in their own way: next to the `routine` they give `holds` (grips only they need) and `spring` (how their spring looks when it is out)
- `deeds.js` is what a routine does with the real weapon (`engine/weapon/`), it runs in Node: `tools/tests/assembly.test.js` plays the whole routine with slow and quick players and nothing may be refused
- `hands.js` moves the hands, parts, magazine, rounds and the eyes, `grips.js` are the holds that nothing else needs, made by `fitHand` like the others
- `view.js` the place: choice of a weapon, the routine, the test shots, the result. Another weapon = how it comes apart, a line in `ROUTINES` and in the test

## Strikes
F kicks and V pushes away with the hands, in the duel and in the arena. Where the player looks says which kick it is: the head a high one or an axe, the belly a front one, one to the side or up close the knee, the legs a low one or a sweep. Which of them comes by chance, never the same twice. A second F during a kick or right after it is the spinning back kick. Out of a run and in the air it is the front one. A sprint, a jump and F in the air is a front one or one to the side, and now and then, one in five and never twice in a row, a dropkick (`DROP`): both fall, who jumped is up after 1.7 s, whom it hit after 2.5 s. On the ground one can shoot from the hip and load, not walk, aim or strike. The computer kicks who comes too near, a friend's kicks are seen and felt like his shots.
- `arena/strikes.js`: `STRIKES` = harm, reach and how far each one throws, by its id, `floors` = off the feet, `toss` does it to a person, and `kickOf` which kick it is. The computer runs in for a dropkick too, `CHARGE` in `duel/brain.js`
- V with a pistol: the open left palm, the right hand with the pistol straight (`shove-jab`) or around into the head (`shove-whip`), and for somebody right at the chest the left elbow. A long weapon pushes across the body in both hands, up close the elbow too. Which one comes by chance, never the same twice, and right after one hand comes the other one (`shovesAt`, `shoveOf`). They harm less than a kick and throw as far. They need free hands: not while they load or change the weapon, and no shot comes until they end. How the hands go is in `range/shove.js`, once for the player and once as others see it, the body behind them in `3d/moves/shove.js` of the engine
- Seen from outside a push really touches: `range/shove.js` looks who or which wall is in front (`MEETS` = where each kind lands and how far it comes), the body steps as far as it has to and the hand or the weapon does the rest, also when the player looks up or down. The arms of the other one are swept aside (`one.brushed` of the engine). First person knows nothing of it. A long weapon that is much thinner or thicker than an AK across the body has `slim` in `range/weapons.js`
- No two of them look the same: `LOOSE` in `range/shove.js` says how far the height, the side, the tilt and the lean may go, `styleOf(id, seed)` adds how far apart and how bent the fingers are, `varyOf` does the turn of the body and of the head. Everything comes from one number, the seed, which goes to a friend with the push, so both see the same one
- The moves are in the engine (`3d/strikes.js`, `3d/moves/kick.js`). `range/shooter.js` starts them (`shooter.strike(id)`, kinds by id in `BLOWS`), finds who was hit in `shooter.melee = { others, onHit }` and makes the sounds `kick` and `kick-hit`
- A new strike, by hands too: a line in `STRIKES`, its kind in `BLOWS` and its move. Harm, the push, the list of who fell and the network know it by its id. Raise `version` in `duel/friend.js`

## Zombies
The mode `arena` in the code. The player holds out in the hospital, the only map that is offered now (`cemetery` and `station` are in `HIDDEN`; with more of them shown the menu has a row for the map again by itself). The first wave has 20 of them. Waves come out of gates, through windows and out of graves, find the way around everything and strike. Health does not come back by itself, only from first aid and upgrades: Second wind gives a part of it after a wave (`mended()`), Patch up all of it once, after falling it starts from the first wave. The best score and the furthest wave of each map stay in the browser (`arena/best.js`).
- **Weapons**: every game begins with the bare Glock, the loadout gives only skins. `arena/pack.js` is what the player has in this one game, `createShooter({ pack })` takes it in the place of the loadout: `pack.give('ak-47')` puts a weapon into its slot and the hands take it, `pack.add('glock-19', 'muzzle', 'suppressor')` puts a thing on it, `pack.reset()` leaves the bare Glock again. `shooter.fetch([kind])` loads a weapon sooner, so that nobody waits for it. In the pause there is no loadout
- **No end**: waves go on until the player falls, their size stops at `waveOf`. The best is written after every wave, in a pause and at the end, and whoever starts again before falling is paid too (`settle()` in `arena/view.js`). Whoever makes no step for 10 s where the player cannot see it, or for 25 s anywhere, is taken away and comes again through a gate (`isLost()` in `arena/enemies.js`), so a wave never waits for somebody stuck. When nobody else is to come, spitters stop keeping their distance. When there are too many of one model, those of it who lie there sink first
- **Kinds**: walkers in three bodies, crawlers without legs, runners, spitters that keep their distance and spit acid (a pool of it burns whoever stands in it, so nobody can hide on one place), bloaters that burst when they die or get near, and take the others with them, and brutes that hardly mind a bullet. Each kind has the wave where it is met first, `COMES` in `arena/waves.js`
- **Levels**: points of the run fill them (`LEVELS` in `arena/levels.js`, no DOM), each one brings one of three small upgrades (common ones), a boss one of three big ones (rare and epic, `levels.prize()`). They are chosen after the wave by keys 1 to 3 (4 = others instead) while the game goes on, the next wave waits for it. The upgrades themselves are in `arena/upgrades.js`, what is seen in `ui/levels.js`. For trying it out set `stage.data.score`
- **Limbs**: every part remembers how much it took, after `LIMBS` it comes off while its owner goes on: without a leg it crawls, without arms it bites. A deadly shot tears off the head or a limb as often as `off` of the weapon says
- **Maps with zombies** are in `arena/maps/`, one file and a line in `arena/maps/list.js`. They are written like Maps of the duel, only without `spawns` and `lines`, and say two things more: `yaw`, where the player looks at `start`, and `gates: [{ at: [x, z], way: [x, z], wide, kind: 'door' | 'ground' | 'window' }]`, where zombies come from. `way` is a unit vector into the map, `wide` how far to the sides of `at` they may appear. From a 'door' they walk out of the dark, so `at` is not seen from where the player usually is; at a 'ground' they climb out of the earth; at a 'window' (`windowGate`) they stand outside and climb over the sill, `into` m far, all but crawlers. `build` may put `alarm(s)` on a gate, it is called when somebody comes from there. At least three gates are always more than 10 m from the player, every way is 1.6 m wide or more and there are no dead ends. Zombies climb onto whatever the player stands on (at most as high as the player gets) and over anything up to 1.45 m, and squeeze into gaps, see `arena/heights.js`: no place on a map may be safe
- `cemetery.js` (a graveyard at night, five graves are 'ground'), `hospital.js` (all inside) and `station.js` (a petrol station at dusk) share `arena/maps/things.js`: `doorGate` and `darkRoom` for a gate with the dark room behind it, `signals` for its warning light, `edges` and `above` so that nobody jumps from wall to wall over the edge or onto a roof, `stands` for the box that stops people around something whose shape stops bullets
- **Rounds are not endless there**: `SUPPLY` in `arena/supply.js` has all numbers, in magazines, so a new weapon needs nothing. `shooter.supply` holds what the player has beside the weapons, `null` as in every other mode = always another full magazine. What is left in a magazine is never lost by loading. Boxes of rounds and first aid come to any free place of the floor the player can walk to, so a map says nothing about them: rounds for the health of killed zombies, and at once when the player has less than one magazine and no box lies anywhere, so nobody is stuck. First aid comes with a wave and when health is low, it is the only healing during one
- After a change of such a map run `node tools/ui/zombie-maps.mjs`: it goes from every gate to the start, says what is wrong and takes the picture for the menu. The Maps view shows these maps too, in the folder Zombies
- Numbers are in `arena/waves.js`: `KINDS` (speed, health, harm, size, bodies), `PLACES` (a head counts four times, a hand a third), `WEAPONS` (what their bullets do, a new weapon of the range needs a line there), `SPIT`, `BURST`, `GROWS`, `waveOf(n)`. Every wave is larger, quicker and has more of the bad kinds, and by `GROWS` its zombies also have more health (without an end), hit harder and strike again sooner. Their eyes glow more the tougher they are. A new kind = an entry in `KINDS`, its share in `COMES`, and what it does otherwise in `arena/enemies.js`
- All bodies of one model are one draw call (`createCrowd` of the engine), at most 28 walk and 11 lie there. A walking one costs the processor about 0.02 ms, one that is just falling twenty times more
- For trying things out `stage.send(5)` starts the fifth wave
- **Upgrades**: `arena/upgrades.js` is the table, what is offered (`small` for a level, `big` for five waves and a boss) and what all of it makes together. Shots, the hands and the view ask for those numbers each time, so nothing is written over for good, `upgrades.onTake` in `arena/view.js` changes the rest: health, speed and `shooter.boost`. What acts by itself (fire, electricity, explosions, the vest, getting up, moves that strike) is in `arena/powers.js`. `arena/gear.js` adds weapons (big) and things on them (small) out of `arena/pack.js`. A new one = an entry in the table, its texts in `lang/cs.js`, and somebody who asks for its number

## Frame rate
The goal is a steady 180 frames per second at high quality and 2560 x 1440 on an RTX 4060, so 5.5 ms for a whole frame with a fight in it. Whoever adds something to a fight looks after these limits:

- **Clothes of the figure**: one mesh and one material for a piece, at most 10 000 triangles (boots for both feet, tops 13 000), textures 2048 at most and 1024 where the piece is small on the screen (hat, mask, eyes). Skins of one cut share the model and change only its textures. Nothing under a piece that hides it whole
- **Hands and gloves** have 29 000 triangles each and are seen from near. That is the most, nothing else on a figure needs it
- **Weapons**: parts inside do not cast shadows on the world, `3d/firearm.js` finds them by itself. Cases, holes and blood are drawn as instances of one mesh, never one by one. What is inside of a closed weapon is not drawn at all: after a change of its model or mechanics run `node tools/inside.mjs <id>`, it measures again what can be seen and writes `weapons/inside.js`
- **Maps**: still things of one material joined into one mesh, at most one light with a shadow for the whole map and few small ones. A small lamp costs only where it shines, so keep its `distance` short
- **No stops**: no new material, light or texture during a fight, all of it is made while the map is loading. No new objects in what runs in every frame

After 5 seconds of walking at one quality the range saves the frame rate, the slowest frame in ms, the size of the picture and the graphics card to the database as `trial/range-<quality>`. The rate is limited by the screen and by FPS limit in Settings, Graphics.

| Graphics card | Quality | Picture | Frames per second | Slowest frame |
| --- | --- | --- | --- | --- |
| NVIDIA GeForce RTX 4060 | High | 1583 x 1305 | 177 | 40 ms |

## Music
The main theme, and whole songs (drum and bass, industrial, phonk, pop, rap) that change by themselves: `ui/player.js` in the main menu and in every pause shows the picture, title and author and has back, play, next, shuffle, loudness and own songs. One player for the whole game (`game/music.js`), so a song goes on from the menu to a fight and back.
- `sound/songs.js` is the playlist, `python tools/sound/songs.py [id]` downloads the songs and makes them equally loud. **Only songs that may be shared belong there**: this repository and the page are public. A new song = a line in both, look also at what the file says about itself, some are stricter than their page
- **Songs change by themselves**, `game/shuffle.js` says when and which: the order is random, the main theme and own songs are among them, and none comes again until all were heard (it is remembered in the browser). Another song comes when one ends, or between two rounds or waves when it was heard for 75 s, never in the middle of a fight. The main theme has no end, so in a menu or when nothing happens it goes after 2 minutes. What the player picked stays until its end. The new song sounds before the old one fades. Shuffle off = the order of the list, and the main theme stays
- **Own songs**: + Song or files dropped on the page. They are kept in the browser of the player (`game/shelf.js`, IndexedDB) and sent nowhere. Title, author and picture are read from the file (`game/tags.js`), without them the name of the file is used
- Pictures of the other songs are drawn from their names (`ui/cover.js`), because the licence of a song does not cover its picture
- **The main theme** is what a new player hears first. It is the music of the teaser, 128 beats a minute, computed by `python tools/sound/theme.py [phase]` without any recording, so it is the game's own. It has phases (`sound/theme.js`) and `game/theme.js` changes them exactly on a beat: `menu` (the whole song), `calm`, `tense`, `fight` and `fury` by how tense it is, `breath` between two rounds or waves, `hit` over the change when a fight begins, `won` and `lost` at the end. Worse comes within a second, calmer only after a while. In a pause the phase stays and is heard as if behind a wall
- Only the first phase is downloaded with the menu, the others two seconds after it plays
- The other songs: in a menu the song is heard whole. In the game `game/tension.js` says from 0 to 1 how tense it is (how near and how dangerous the zombies are, shots, health): when nothing happens the song is quieter and duller, so that steps are heard, at the worst it opens. It grows in about 2 s and calms down in about 7 s. In the duel it follows only what the player can know, so that it does not give the opponent away
- Another mode: `music.menu(id !== 'mine', begun)` in `onScreen` (the second one = it is only a pause), `music.end(won)` at the end, `music.feel(tensionOf({ foes, on, health, heat }), rest)` and `music.update(dt)` every frame, `music.toggle()` for `do:music` in `onUse`
- Nothing is downloaded before the main menu is seen, and then only the song that plays

The songs except the main theme are from the [Free Music Archive](https://freemusicarchive.org/) and [free-stock-music.com](https://www.free-stock-music.com/), made equally loud and smaller, otherwise unchanged. The player shows the author, the licence and a link to the page of the song, that must stay there.

| Song | Author | Licence |
| --- | --- | --- |
| [Metaphonk](https://www.free-stock-music.com/alex-productions-metaphonk.html) | Alex-Productions | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Phxntxm](https://www.free-stock-music.com/mehul-choudhary-phxntxm.html) | Mehul Choudhary | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Demons](https://www.free-stock-music.com/alex-productions-demons.html) | Alex-Productions | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Acceleration](https://www.free-stock-music.com/fsm-team-acceleration.html) | FSM Team | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Last Call](https://www.free-stock-music.com/alex-productions-last-call.html) | Alex-Productions | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [no chance](https://www.free-stock-music.com/rexlambo-no-chance.html) | Rexlambo | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Massive](https://www.free-stock-music.com/vtemo-massive.html) | VTEMO | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Ascend (fast version)](https://www.free-stock-music.com/alex-productions-ascend-fast-version.html) | Alex-Productions | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Moonlit](https://www.free-stock-music.com/fsm-team-moonlit.html) | FSM Team | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Night Drive](https://www.free-stock-music.com/alex-productions-night-drive.html) | Alex-Productions | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [Shots Fired](https://freemusicarchive.org/music/Soularflair/cc-by-free-to-use-for-anything-1/shots-fired-soundtrack-trailer-music-electronica-dark/) | Soularflair | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Psychonought](https://freemusicarchive.org/music/Soularflair/cc-by-free-to-use-for-anything-1/psychonought-industrial-dark-fast-aggressive/) | Soularflair | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Relentless](https://freemusicarchive.org/music/Soularflair/cc-by-free-to-use-for-anything-1/relentless-industrial/) | Soularflair | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Accelerated Mind](https://freemusicarchive.org/music/Soularflair/cc-by-free-to-use-for-anything-1/accelerated-mind-drumnbass-electronica-fast-filmic/) | Soularflair | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Special Forces](https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-drum-bass-instrumentals/special-forces/) | 1000 Handz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Shogun](https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-drum-bass-instrumentals/shogun/) | 1000 Handz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Overpower](https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-drum-bass-instrumentals/overpower/) | 1000 Handz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [t4k3 d0p3](https://freemusicarchive.org/music/dj-hu15051/free-phonk/dj-hu15051-t4k3-d0p3/) | DJ HU15051 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Heartless](https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-melodic-rap-instrumentals/heartless-2/) | 1000 Handz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Vanish](https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-melodic-rap-instrumentals-vol-2/vanish/) | 1000 Handz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Party Girls](https://freemusicarchive.org/music/superare/rich-party-people/party-girls/) | SUPERARE | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Don't Go](https://freemusicarchive.org/music/Jay_Kirk/FrostClick_FrostWire_Creative_Commons_Mixtape_Vol_5_/02_KIRK_Dont_Go_Soul_Hop_FROSTCLICK_FROSTWIRE_CREATIVE_COMMONS_MIXTAPE_VOL_5/) | K.I.R.K. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Got a Feeling](https://freemusicarchive.org/music/zane-little/-2/got-a-feeling/) | Zane Little | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [New Mercedes](https://freemusicarchive.org/music/Luce/MUZM_SZN/New_Mercedes/) | Luce Lutu | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Never Let Go](https://freemusicarchive.org/music/amarent/free-soft-pop/never-let-go/) | Amarent | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [All of me](https://freemusicarchive.org/music/SK/none_given_1671/SK_-_All_of_me/) | SK | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [We Do](https://freemusicarchive.org/music/superare/rich-party-people/we-do/) | SUPERARE | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [In the Dark](https://freemusicarchive.org/music/BrokeMC/Seeing_Things/In_the_Dark/) | BrokeMC | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/us/) |
| [Lost Without You](https://freemusicarchive.org/music/anthem-of-rain/freedom/lost-without-you/) | Anthem of Rain | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Moonlove Funk](https://freemusicarchive.org/music/MC_Cullah/Cullahsus/01%20-%20Moonlove_Funk/) | Cullah | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Ill-Fated Fantasy](https://freemusicarchive.org/music/zane-little/-2/ill-fated-fantasy/) | Zane Little | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Seeing You Out](https://freemusicarchive.org/music/BrokeMC/Seeing_Things/Seeing_You_Out/) | BrokeMC | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/us/) |
| [Motor On](https://freemusicarchive.org/music/troigo/the-medicine-ep/motor-on/) | Troigo | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Caught in the Middle](https://freemusicarchive.org/music/amarent/free-soft-pop/caught-in-the-middle/) | Amarent | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Northern Lights](https://freemusicarchive.org/music/nature-connection/the-art-of-overthinking/northern-lights-1/) | Nature Connection | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

## Sounds
The weapon plays by itself: the id of a sound in `sound/cues.js` is the name of an event of the weapon, and force, speed and how full the magazine is move its layers. No sound has a time of its own. Try and change them in Sounds, tab Adaptive, changes are saved in the database as `adaptive`. The format is in `engine/README.md`, Adaptive sounds.
```js
const sfx = createSampler({ room: 'range' }), voice = createWeaponSound(weapon, sfx);
weapon.update(dt); voice.update(dt);      // every frame
```
The weapon does not make these. Whoever does plays them by `sfx.play` or sends them as events by `weapon.bus`, where `pan` from -1 to 1 says from which side. `force` is 0 to 1:
| Sound | Values |
| --- | --- |
| `case-hit` | `force`, `distance` in m, `surface`: `concrete`, `clay`, `metal`, `wood`, `rubber`, `foam`, `mat`, `sand` or `cloth` |
| `case-rest` | `distance`, `surface` |
| `round-land` | `force`, `surface`: `concrete`, `metal` or `mat` |
| `magazine-land` | `force`, `load`, `surface`: `concrete`, `clay`, `wood`, `mat`, `rubber`, `sand` or `cloth`, `distance` |
| `part-land` | `force`, `part` |
| `step`, `step-low` (in a crouch), `jump-land` | `force`, `ground`: one of `GROUNDS` |
| `lie`, `crawl` | `force`, `ground` |
| `jump`, `body-slide` | `ground` |
| `vault` | `force`, `ground`, `hand`: whether a palm leans on the thing, `top`: the ground name of that thing |
| `glove-grip` | `force` |
| `bullet-hit` | `distance`, `surface`: also `paper` |
| `kick` | |
| `kick-hit` | `force`, `distance` |
| `shove` | `force`, `kind` |
| `shove-hit` | `force`, `distance`, `kind` |
| `body-hit` | `force`, `distance`, `place`: `body` or `head` |
| `shotgun-pellets-hit` | `pellets` 1 to 9 that hit one surface, `distance`, `surface` as `bullet-hit` |

`body-hit` is played by `sound/flesh.js`: `createFlesh({ play, ear }).follow(figure)` hears every blow from `figure.onHit` and makes one hit out of many pellets. A duel and the fighter in Objects use it. It sounds 35 ms after the shot and on its bus, otherwise the shot would cover it. It should stay a modest knock.

A body on the ground is `body-fall` (`force`, `distance`, `ground`), an arm, a leg or the head after it `limb-fall` (`force`, `distance`, `place`: `limb` or `head`). A limp figure touches the ground with about twenty parts, `sound/fall.js` makes one or two landings and a few limbs of them: `const fall = createFall(play); figure.onThud = fall.thud; fall.update(dt)`. A player who is knocked over or fails a flip plays `body-fall` once, in `person.onFall`. Both must stay without anything hard, otherwise it sounds like dice.

**Ground**: `sound/grounds.js` knows what is where (`underfoot`) and has a table `SOUNDS` with one line for each ground, concrete is in `cues.js`. A new ground = its name in `GROUNDS`, a line in `SOUNDS`, its recordings in `tools/sound/takes.py` and `sound/takes.js`. Slides are made of pieces of the steps on the same ground.

Levels were set by measuring, `npm test` checks that every event has a sound and that force changes it.

### Recordings
| File | Source | Licence |
| --- | --- | --- |
| Shots, slide, magazine, pump and shells of the shotgun, clicks, brass | [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) by Ben Jaszczak | CC0 1.0 |
| Knocks, cloth, gloves, steps, steel parts | [Kenney](https://kenney.nl) and rubberduck, file by file in `sound/sources.md` | CC0 1.0 |
| Knees in a slide `knee` | gobbe57, JonasTisell, KoimeMatsuchiya and trinitrotoluenedev on freesound, links in `sound/sources.md` | CC0 1.0 |
| Falling cases `case-*` and plastic hulls `hull`, clothes `cloth` and `cloth-rub`, steps `step-floor` | **Oculus Audio Pack 1 by Oculus VR**, cut | CC BY, the credit must stay |
| Steps `on-*`, landings `land-*` and slides `slip-*` on asphalt, snow, dirt, grass, wood and metal | **Oculus Audio Pack 1 by Oculus VR**, cut | CC BY, the credit must stay |
| `on-sand`, `slip-sand` | **n_audioman** on freesound, cut | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), the credit must stay |
| `on-puddle`, `slip-puddle` | **InspectorJ** on freesound, cut | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), the credit must stay |
| `on-*` and `slip-*` on tile, marble, gravel, leaves, mud | SpliceSound, ragamuffin, GiocoSound, markbolden and aust_paul on freesound, links in `sound/sources.md` | CC0 1.0 |
| `on-carpet` | [Kenney](https://kenney.nl) | CC0 1.0 |
| `trial-lock.mp3` | `mechanical-lock-heavy` from [SFX Kit by Wyzowl](https://github.com/wyzowl/sfx-kit), npm package `@fastmotion/sfx` 0.7.0, louder by 6 dB | CC0 1.0 |

- Taken from the npm packages `@adatechnology/game-audio` 0.16.10 and `game-sound-effects` 0.2.1, authors and licences are as they state them, the originals were not compared
- Recordings from freesound are taken from the data set [FSD50K](https://huggingface.co/datasets/Fhrozen/FSD50k) on Hugging Face, which names the author and the licence of each
- What nobody recorded is computed: springs, the hollow magazine and paper, all of them quiet
- To cut them again: `pip install numpy scipy`, have `ffmpeg`, then `python tools/sound/takes.py`, it downloads both packages by itself
