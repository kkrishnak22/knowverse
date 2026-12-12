# Rover game: start here

The Mars rover game (levels 1–4 of the Programming course, and the `kv-rover` block). The files
come in four families; the start of each name says which.

**How it fits together:** `rover-game.js` builds one `game` object out of the `rover-game-…`
parts, in order, and starts it. Every part reads and changes the same `game` (its values such as
`game.mi`, the mission shown, its screen pieces, and its functions such as `game.runAll()`).
The rules know nothing about the screen, and the 3D world loads only when the player presses Play.

## The game itself (`rover-game-…`)

| File | What it does |
|---|---|
| `rover-game.js` | Puts the parts together and starts the game; undoes everything when it closes |
| `rover-game-state.js` | The values the game keeps while it is played (mission, program, running…) |
| `rover-game-screen.js` | Every button, panel and label, built once |
| `rover-game-words-on-screen.js` | Fills in every fixed word, in English or Telugish |
| `rover-game-messages.js` | The checkpoint dock, the definition line, the speech bubble, the log |
| `rover-game-program-chips.js` | Command chips: tapping, dragging, flying into the program |
| `rover-game-controls.js` | The program controls and the drawn path |
| `rover-game-missions-and-notes.js` | Loading a mission; the notes panel |
| `rover-game-running.js` | Running the program, the result, mission 4's prediction |
| `rover-game-focus-mode.js` | The game across the window, and full screen |
| `rover-game-demo-beats.js` | "Show me how": the ghost cursor's steps |
| `rover-game-explain.js`, `rover-game-explain-and-demo-controls.js` | Explain, the teacher with voice, and its controls |
| `rover-game-checkpoint-and-final.js` | The question after a win, and the final challenge |
| `rover-game-keyboard.js` | The keys |
| `rover-game-basics.js`, `rover-game-sound.js` | Fixed values (keys, speeds) and sound effects |

## Rules and words

| File | What it does |
|---|---|
| `game-rules.js` | The rules: moving, rocks, reading the player's code, the report (tested in `tests/rover-game.test.js`) |
| `missions.js` | The four missions: maps, words, checkpoint questions |
| `game-words.js` | Every word on the game's screen, in English and Telugish |
| `explain-walkthrough.js` | What Explain's teacher says, step by step (`voice/` holds the recordings) |
| `how-to-play-demo.js` | The demo's player: steps, pause, slow mode |

## Explain's teaching stage (`idea-explainer…`)

`idea-explainer.js` is the stage; `idea-explainer-scenes.js` the scenes; `idea-explainer-helpers.js`
the headlines, options and cards; `idea-explainer-drawing.js` shapes and colours;
`idea-explainer-words.js` the words. Mission 4's Earth and Mars: `earth-and-mars-3d.js`.

## The 3D Mars (`mars-…`)

`mars-scene-3d.js` is the scene (one class, `MarsScene`); its other methods are in
`mars-scene-loading.js`, `mars-scene-camera.js`, `mars-scene-path.js`, `mars-scene-motion.js`,
`mars-scene-ground-pieces.js` and `mars-scene-effects.js`. What is in it: `mars-ground-look.js`,
`mars-sky.js`, `mars-rover-rocks-and-flag.js`, `mars-particles.js`, `mars-sun-and-colours.js`,
the landscape's shape in `mars-landscape-heights.js` (built off the main thread by
`build-landscape-in-background.js`), the real rover in `load-the-rover-model.js`, and the picture
quality that adjusts itself in `automatic-picture-quality.js`.

Before calling a change here done, run the scenario sweep: `?sweep` (see `docs/quality-checklist.md`).
