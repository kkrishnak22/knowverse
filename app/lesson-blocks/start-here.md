# Lesson blocks: start here

The pieces a note or lesson can contain: games, labs, quizzes, pictures, films. A note asks for one
with a fence such as ```` ```kv-rover ````, and `lesson-blocks-list.js` says which folder it lives in.
A block's code downloads only when a page really shows it.

Every block works the same way: its main file (named like its folder) has one function,
`openTheX(where, blockText)`, that builds the block inside `where` and gives back a function that
undoes everything it started.

| Folder | In a note | What it is |
|---|---|---|
| `live-lab/` | `kv-lab`, `kv-watch` | Python on the right, a picture of memory on the left |
| `guess-then-run/` | `kv-predict`, `kv-quiz` | Guess the answer, then run the code |
| `computer-reads-a-program/` | `kv-machine` | A computer reading a program line by line |
| `instruction-cards-game/` | `kv-robot` | Drag instruction cards to program a robot |
| `tea-steps-game/` | `kv-tea` | Put the tea-making steps in order |
| `rover-game/` | `kv-rover` | The Mars rover game; see `rover-game/start-here.md` |
| `drawn-pictures/` | `kv-figure` | Pictures drawn in code |
| `course-front-door/` | `kv-journey` | The journey's front door |
| `played-film/` | `kv-film` | A note told as a voiced film; see `docs/making-played-lessons.md` |
| `mensuration-lab/` | `kv-mensuration` | Interactive 3D Cube, Cuboid & Cylinder with net unfolding and chalkboard mode |
| `cuboid-surface/` | `kv-cuboid-surface` | The textbook's cuboid in six steps: count its parts, find the twin faces, cut it open into the net, paint every face, build the TSA, LSA, and open-top formulas, and compare boxes. Played as "Box Lab": six tasks with a tasks card opened from Tasks and a "What we found out" end card (`lab-screens.js`), the top bar with the six tasks, Guide, Options, Big view and Full screen (`lab-top-bar.js`), the Options panel (`options-panel.js`, options in `game-settings.js`), task banner and "Task done" note (`task-notes.js`), zoom and move (`stage-controls.js`), the 3D floor (`floor-grid.js`), a guide for every part (`section-guides.js`), dotted words that light up parts (`clickable-words.js`), the size sliders and paper meter (`box-size-panel.js`), the layout (`lab-layout.js`: tool rail `tool-rail.js`, lesson column `lesson-sidebar.js`, Names and Clean view `clean-view.js`), dragging and tapping (`turning-by-hand.js`), what shows over and under the box (`over-the-box.js`, kept clear of the box by `room-for-the-box.js`), taking the box apart (`take-apart.js`), parts that slide out with their meaning (`pull-out-a-part.js`, `parts-to-show.js`, `box-camera.js`), which way to drag (`which-way-to-turn.js`); layout in `lab-space.css`, guidance styles in `lab-guiding.css`, the glass look in `lab-glass.css`, colour sets in `colour-sets.css`; "Watch the lesson" turns the lab into a voiced, captioned lesson that moves the box on its words and stops for the student's turn: `lesson-in-the-lab.js` the button, `lesson-running.js` the lesson while it runs (downloaded on the button), `lesson-player.js` the clock, stops and Show me, `lesson-remote.js` the moves the voice makes in the lab, `lesson-presses-buttons.js` how the voice rings and presses the lab's own buttons (so watching and playing use the same tools), `lesson-bar.js` the player bar under the box (`lesson-progress-bar.js` its line of time with parts, handle and hover preview, `lesson-timeline.js` the parts laid out in time, `lesson-settings.js` speed and voice language), `lesson-loading.js` getting the lesson ready in English or Telugu, `chosen-step-glides.js` the highlight that glides between the six tasks, `caption-follows-the-light.js` with `where-the-caption-goes.js` the caption that glides beside whatever the voice lights up, `lesson-count-chapter.js` chapter 1, `lesson-words.js` the bar's words, `lab-lesson.css` its look; the spoken lines are in `app/lesson-blocks/played-film/films/box-lab-lesson/beats-english.js` and `beats-telugish.js`. `lab-parts.js` makes and lays out every piece. Round the picture: view buttons and switches (`cuboid-surface/box-toolbar.js`), the face readout, the pointing hand and hints |
| `cuboid-volume/` | `kv-cuboid-volume` | Interactive 3D unit-cube packer, scaling lab (`k²` vs `k³`), and capacity unit converter |
| `cuboid-diagonal/` | `kv-cuboid-diagonal` | Rotatable translucent cuboid for 2-stage Pythagoras face and space diagonals plus a rod-fit tester |
| `cuboid-apps/` | `kv-cuboid-apps` | Real-world cuboid applications (room painting, open tank, brick packing) and 4 valid 7-cut nets |
| `balance-scale/` | `kv-balance` | Interactive pan balance for solving linear equations |
| `algebra-tiles/` | `kv-tiles` | Visual area-model proof for algebraic identities |
| `python-runner/` | (used by others) | Real Python in the page, step by step, and the code editor |
| `memory-picture/` | (used by others) | The 3D picture of Python's memory |

**To add a block:** make a folder, write `openTheX(where, blockText) → close` in a file named like
the folder, and add one line to `BLOCK_MAKERS` in `lesson-blocks-list.js`.
