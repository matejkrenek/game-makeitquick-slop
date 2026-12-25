# For whoever works on this game

Read `README.md` first: how the game is built, where things are, publishing.

## Texts
Every text for the player is written in English in the code and in Czech in `lang/cs.js` in the same change, see Languages in `README.md`. `npm run lang` has to pass.

## Every change has a version
The main menu shows the version of the game and opens the list of all changes. It is kept by hand, so **every pull request that a player can notice** (something new, changed, faster or repaired) also:

1. Raises the version. New things raise the middle number (0.21.0 → 0.22.0), only repairs and small adjustments the last one (0.21.0 → 0.21.1). 1.0.0 is decided by Matěj.
2. Writes it in `"version"` of `package.json` and as a new entry on top of `data/changelog.js`, with today's date and one short line for each change, as `[English, Czech]`. The line says what the player gets, without names from the code.
3. Runs `npm run changelog`, it has to pass.

Changes only in the code, tools, editors or these files need no version, and neither does anything still hidden from players.

Several pull requests are often open at once. When `main` has meanwhile taken the number, merge `main` and give yours the next one. Never change or remove an entry that is already in `main`, except for a mistake in it.
