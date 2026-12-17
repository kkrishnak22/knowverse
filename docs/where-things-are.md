# Where things are: screen by screen

Start here when you want to know which code makes something you see. Every screen of the site
is below: what you see, and which folder and file it comes from. For the rules behind the folders,
read [how-the-code-is-organised.md](how-the-code-is-organised.md). `tests/where-things-are.test.js`
checks that every path written here exists and that every folder in `app/` is listed, so this
page cannot fall out of date.

## Find anything in three steps

1. **Look at the address.** The word after `#/` names the page: `#/note/…` is Documentation,
   `#/learn` is Learn. `PAGES` in `app/start-the-app.js` says which folder each word opens.
2. **Find that page below.** Each page has its own folder in `app/`, with a `start-here.md` inside
   the big ones.
3. **A piece inside a note or lesson** (a game, a film, a quiz) is written in the note as
   ```` ```kv-something ````. `app/lesson-blocks/lesson-blocks-list.js` says which folder each one
   lives in (`kv-film` → `app/lesson-blocks/played-film/`).

## Around every page

| What you see | Where it comes from |
|---|---|
| The top bar (site name, page name, language switch, note count) and the left menu | `app/start-the-app.js` |
| The search box (Ctrl K) | `app/search/search-box.js` |
| The settings window (Claude key, GitHub) | `app/ai-note-writer/settings-window.js` |
| Dotted-underlined words and their small cards | `app/notes/underlined-words.js`, meanings in `app/notes/word-meanings.js` |
| The side panel when you click a linked word | `app/notes/quick-look-panel.js` |
| Designed tooltips on hover | `app/shared/tooltips.js` |
| Colours, fonts and sizes of the whole site | `app/shared/site-look.css` |
| English or Telugish | `app/shared/language.js` |

## The pages

### Home: the multiverse (`#/`)
Every universe as a glowing galaxy you can drag and zoom.
- The page: `app/home-multiverse/multiverse-page.js`, its look in `app/home-multiverse/multiverse.css`
- The card beside a galaxy: `app/home-multiverse/universe-card.js`
- The glowing dots and links (shared with the knowledge graph): `app/shared/graph-drawer/`
- The list of universes: `notes/multiverse.json`

### Knowledge graph (`#/u/<universe>`, `#/graph`)
One universe's notes as a graph, with a preview drawer.
- The page: `app/knowledge-graph/knowledge-graph-page.js`
- The drawing: `app/shared/graph-drawer/`

### Documentation: reading a note (`#/note/<note id>`)
The file tree on the left, the note in the middle, the side panel (local graph, outline, links) on the right.
- The page: `app/documentation/documentation-page.js`; the notes tree on the left `app/documentation/notes-tree.js`, the article `app/documentation/note-article.js`, the side panel (small graph, outline, backlinks) `app/documentation/note-side-panel.js`; its Q&A tab `app/documentation/questions-panel.js` (questions are written in the note under `## Questions`, read by `app/notes/questions-in-a-note.js`)
- The lines to drag that make the notes list or the side panel wider: `app/shared/panel-divider.js` (placed by `app/learn/learn.css`)
- The note's text turned into a page: `app/notes/markdown-to-page.js`
- Every note and link: `app/notes/all-notes.js`; questions like "which notes link here": `app/notes/search-the-notes.js`
- The notes themselves: `notes/<universe>/…` (Markdown files)
- Games, films and quizzes inside a note: `app/lesson-blocks/` (see below)

### Learn (`#/learn`, `#/learn/<lesson>`)
A course as a journey map; each lesson played as a level. See `app/learn/start-here.md`.
- Today's questions card on the Learn home: `app/learn/questions-today/questions-today.js` (when each question comes back: `app/notes/questions-that-come-back.js`)
- The page: `app/learn/learn-page.js`, words in `app/learn/learn-page-words.js`, look in `app/learn/learn.css`
- The journey map in 3D: `app/learn/course-map/` (the world in `3d-world/`); without 3D: `course-map/flat-map/`
- One lesson played as a level: `app/learn/lesson-player/`
- The short films on the map: `app/learn/story-films/`
- How far the learner got: `app/learn/learner-progress.js`
- Reading a course from the notes: `app/notes/read-the-course.js`, `app/notes/lesson-parts.js`

### AI Knowledge Architect (`#/architect`)
Writing notes with Claude, then publishing them to GitHub.
- The page: `app/ai-note-writer/ai-note-writer-page.js`; the drafts on the left `app/ai-note-writer/draft-list.js`, the conversation `app/ai-note-writer/chat-pane.js`, the draft on the right `app/ai-note-writer/draft-pane.js`, the review steps `app/ai-note-writer/review-and-publish.js`, the drafts themselves `app/ai-note-writer/note-writer-state.js`
- Talking to Claude: `app/ai-note-writer/ask-claude.js`; publishing: `app/ai-note-writer/publish-to-github.js`

## Pieces inside notes and lessons (`app/lesson-blocks/`)

See `app/lesson-blocks/start-here.md`. One folder per piece:

| In a note | What you see | Folder |
|---|---|---|
| `kv-lab`, `kv-watch` | Python on the right, a picture of memory on the left | `app/lesson-blocks/live-lab/` |
| `kv-predict`, `kv-quiz` | Guess the answer, then run the code | `app/lesson-blocks/guess-then-run/` |
| `kv-machine` | A computer that reads a program line by line | `app/lesson-blocks/computer-reads-a-program/` |
| `kv-robot` | Drag instruction cards to program a robot | `app/lesson-blocks/instruction-cards-game/` |
| `kv-tea` | Put the tea-making steps in order | `app/lesson-blocks/tea-steps-game/` |
| `kv-rover` | The Mars rover game (four missions); its files come in families, see `app/lesson-blocks/rover-game/start-here.md` | `app/lesson-blocks/rover-game/` |
| `kv-figure` | Pictures drawn in code | `app/lesson-blocks/drawn-pictures/` |
| `kv-journey` | The journey's front door | `app/lesson-blocks/course-front-door/` |
| `kv-film` | A note told as a voiced film (card, chip, theatre) | `app/lesson-blocks/played-film/` |
| `kv-mensuration` | Interactive 3D Cube, Cuboid & Cylinder with net unfolding | `app/lesson-blocks/mensuration-lab/` |
| `kv-cuboid-surface` | The Class 9 cuboid in six steps: count, find the twins, cut and open, paint it (`paint-the-box.js`), build the TSA, LSA, and open-top formulas, and compare boxes (`compare-the-boxes.js`). The view buttons and switches are `box-toolbar.js`, the 1 cm squares `face-squares.js`, the face readout `face-readout.js`, the pointing hand `hand-pointer.js`, hints `hint-box.js`, folding sections `folding-section.js`; their styles are `round-the-picture.css`. It plays as "Box Lab": `lab-parts.js` makes and lays out the pieces, `lab-screens.js` the tasks card (opened from Tasks) and the "What we found out" card, `lab-top-bar.js` the bar with Guide, Options, Big view and Full screen, `options-panel.js` with `game-settings.js` the Options, `task-notes.js` the task banner and "Task done" note, `stage-controls.js` zoom and move, `floor-grid.js` the 3D floor that turns with the box, `section-guides.js` the "?" guide on every part and the Guide tour, `clickable-words.js` the dotted face/corner/edge words, `lab-layout.js` where every part sits (top bar with the six tasks, tool rail, box space, lesson column, view dock), `tool-rail.js` the left rail whose icons open one drawer at a time, `lesson-sidebar.js` the lesson column that slides away to a tab, `clean-view.js` the Names and Clean view buttons (key H), `turning-by-hand.js` dragging, tapping and the arrow keys, `explain-the-area.js` the squares that fill a face of the net in Cut open, `over-the-box.js` what shows right over and under the box (the line, the guess and Next buttons, the live count), `room-for-the-box.js` keeps the box clear of the words over and under it, `take-apart.js` the take-apart button and slider, `box-camera.js` how the box lands in the picture (and pulled-out parts), `pull-out-a-part.js` a part sliding out with its meaning, `parts-to-show.js` which part a dotted word shows, `box-size-panel.js` the l/b/h sliders and paper meter, `which-way-to-turn.js` which way to drag to see hidden parts; their styles are `lab-look.css`, `lab-space.css` (the layout), `lab-guiding.css` (the line over the box, dotted words, guide dots, drawer insides), `lab-glass.css` (the frosted-glass look of the whole lab) and `colour-sets.css` (the nine colour sets) "Watch the lesson" turns the lab into a voiced, captioned lesson that moves the box on its words and stops for the student's turn: `lesson-in-the-lab.js` the button, `lesson-running.js` the lesson while it runs (downloaded on the button), `lesson-player.js` the clock, stops and Show me, `lesson-remote.js` the moves the voice makes in the lab, `lesson-presses-buttons.js` how the voice rings and presses the lab's own buttons (so watching and playing use the same tools), `lesson-bar.js` the player bar under the box (`lesson-progress-bar.js` its line of time with parts, handle and hover preview, `lesson-timeline.js` the parts laid out in time, `lesson-settings.js` speed and voice language), `lesson-loading.js` getting the lesson ready in English or Telugu, `chosen-step-glides.js` the highlight that glides between the six tasks, `caption-follows-the-light.js` with `where-the-caption-goes.js` the caption that glides beside whatever the voice lights up, `lesson-count-chapter.js` chapter 1, `lesson-words.js` the bar's words, `lab-lesson.css` its look; the spoken lines are in `app/lesson-blocks/played-film/films/box-lab-lesson/beats-english.js` and `beats-telugish.js`. | `app/lesson-blocks/cuboid-surface/` |
| `kv-cuboid-volume` | Interactive 3D unit-cube packer, scaling lab, and capacity unit converter | `app/lesson-blocks/cuboid-volume/` |
| `kv-cuboid-diagonal` | Translucent cuboid for 2-stage Pythagoras face and space diagonals plus a rod-fit tester | `app/lesson-blocks/cuboid-diagonal/` |
| `kv-cuboid-apps` | Room painting, open tank, brick packing, and 4 valid 7-cut cuboid nets | `app/lesson-blocks/cuboid-apps/` |
| `kv-balance` | Interactive pan balance for solving linear equations | `app/lesson-blocks/balance-scale/` |
| `kv-tiles` | Visual area-model proof for algebraic identities | `app/lesson-blocks/algebra-tiles/` |

Shared by several pieces: `app/lesson-blocks/python-runner/` (real Python in the page, the code
editor) and `app/lesson-blocks/memory-picture/` (the 3D picture of memory).

## Tools only the owner sees (`app/developer-tools/`)

Add the word before the `#` of any address, e.g. `http://localhost:3000/?dev#/learn`.
The full list is in [every-address.md](every-address.md).

| Add | What opens | File |
|---|---|---|
| `?dev`, `?audit` | The quality audit (the "nothing over a lab's picture" rule is `covering-check.js`) | `app/developer-tools/quality-audit.js` |
| `?perf` | The frame meter | `app/developer-tools/frame-meter.js` |
| `?sweep` | Plays a page at every screen size | `app/developer-tools/play-every-scenario.js` |
| `?film-check` | The film frame checker (its rules are in `film-frame-rules.js` beside it) | `app/developer-tools/film-frame-checker.js` |
| `?voice` | The voice studio (its parts are the `voice-studio-…` files beside it) | `app/developer-tools/voice-studio.js` |
| `?director` | Framing a story's shots | `app/developer-tools/film-shot-framer.js` |

## Used by everything (`app/shared/`)

See `app/shared/start-here.md`. Building page pieces (`page-pieces.js`), the browser's words in
plain English (`browser-words.js`, `screen-words.js`, `whole-screen-and-sound-words.js`), animation (`motion/`), sound
(`play-recordings.js`), language (`language.js`), what is remembered in this browser
(`saved-in-this-browser.js`).

## Outside `app/`

| Folder | Holds |
|---|---|
| `notes/` | What students read (Markdown) |
| `tests/` | The automatic checks (`npm run check`) |
| `tools/` | Commands the owner runs: start the site, list the notes, record voices (`npm run voice`, `npm run film-voice`, makers in `tools/voice/`) |
| `media/` | Pictures and 3D models more than one feature uses |
| `outside-libraries/` | Code we did not write (three.js, the Claude library) |
| `docs/` | How the site is built and its rules; `docs/mockups/` holds design drafts, not site code |
