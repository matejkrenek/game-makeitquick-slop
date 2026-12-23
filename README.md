# MakeItQuick Slop

A first person game in the browser about handling a pistol: load it, shoot it, unload it, take it apart and put it back together, faster and more precisely every time. The first weapon is a Glock 19 Gen5. Realistic look. Built on [Slopforge Engine](https://github.com/matejkrenek/game-slopforge-engine).

**The rule:** this repository holds only what belongs to this game. A change that belongs to the engine is made in the engine repository, even when it comes up while working on the game, and the game then moves to the new engine version. The game imports only from `'engine'` and never patches files in `engine/`.

Everything in the repository is in English.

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
`npm run files` prints the files of the page, engine included, as `[{ as, path }]`. The page uses the artifact capabilities `db` and `downloads`.

## Folders
`project.js` plugs everything into the engine with one `extend({ ... })`.
- `trial/` the technical trial of phase 0
- `tools/blender/` Python scripts that make the models, never published. `models/` the GLB files they make, committed
- `weapons/` weapons as data: the description of the Glock, its rules and tests. What any weapon needs goes to the engine
- `range/` the shooting range
- `sound/` recordings, each with its source and licence in this file
