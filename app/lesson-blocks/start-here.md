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
| `balance-scale/` | `kv-balance` | Interactive pan balance for solving linear equations |
| `algebra-tiles/` | `kv-tiles` | Visual area-model proof for algebraic identities |
| `python-runner/` | (used by others) | Real Python in the page, step by step, and the code editor |
| `memory-picture/` | (used by others) | The 3D picture of Python's memory |

**To add a block:** make a folder, write `openTheX(where, blockText) → close` in a file named like
the folder, and add one line to `BLOCK_MAKERS` in `lesson-blocks-list.js`.
