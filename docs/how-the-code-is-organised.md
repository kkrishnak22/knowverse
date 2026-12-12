# How the code is organised

Knowverse is a static site with no build step: plain ES modules, served as they are by GitHub
Pages. A file's path is its public address, so the structure stays simple, and a test checks every
import and every rule below (`tests/architecture.test.js`).

## The project

| Folder | Holds |
|---|---|
| `app/` | The site's own code, one folder per thing the site does; each feature's look (CSS) and recordings sit beside its code |
| `notes/` | The notes (Markdown), grouped by universe; `npm run index` lists them in `notes/index.json` and `notes/bundle.json` |
| `media/` | Pictures and models more than one feature could use: Mars ground pictures, the rover's 3D model |
| `outside-libraries/` | Code we did not write, bundled once: three.js (3D), the Claude library, the 3D model decoder |
| `tools/` | Commands the owner runs: `run-the-site-locally`, `make-the-note-list`, `record-voices` and `record-a-film-voice` (with the voice makers in `tools/voice/`), `check-every-file-reads`, the bundling commands |
| `tests/` | `npm test`: one file per feature or rule |
| `docs/` | How the site is built and what its rules are |

`index.html`, `README.md`, `CLAUDE.md`, `package.json`, `.github/` and `.claude/` keep the names
other tools look for.

## Inside `app/`

```
app/
  start-the-app.js        the frame of the site: top bar, which page goes with which address
  shared/                 used by everything
    page-pieces.js          buttons, boxes, icons, messages, windows on top
    browser-words.js        the browser's words in plain English: clicks, keys, the address, waiting
    screen-words.js         frames, sizes, drawing areas, pointing
    language.js             English or Telugish
    saved-in-this-browser.js, play-recordings.js, number-helpers.js, landscape-noise.js, tooltips.js
    site-look.css           the site's colours, sizes and type (the :root variables)
    motion/                 frame-loop, change-over-time, timeline, film-clock, flying-copies, map-camera, name-placement
    graph-drawer/           the glowing graph of dots and links (home and knowledge graph)
  notes/                  reading and showing notes
    all-notes.js            every note and the links between them
    search-the-notes.js, note-file.js, markdown-to-page.js, read-the-course.js, lesson-parts.js
    word-meanings.js        the word list (glossary), underlined-words.js, quick-look-panel.js
  home-multiverse/        the home page: every universe as a galaxy
  knowledge-graph/        a universe's notes as a graph
  documentation/          reading notes as articles
  ai-note-writer/         writing notes with Claude, publishing them to GitHub, the settings window
  search/                 the search box (Ctrl K)
  learn/                  the Learn page
    learn-page.js, learn-page-words.js, learner-progress.js, learn.css
    course-map/             the course as a map: course-map.js, its panel and labels, map-layout.js
      3d-world/               the 3D world: world.js, camera, ground, road, cities, pads, buildings …
      flat-map/               the drawn map for screens without 3D
    lesson-player/          one lesson played as a guided level
    story-films/            the short films on the map: play-a-film.js, film-scripts.js, shots, camera, voice
      film-set/               the film's own world and cast
  lesson-blocks/          the pieces a lesson can contain (```kv-<kind>``` in a note)
    lesson-blocks-list.js   which block kind loads which code
    python-runner/          runs Python step by step, the code editor
    live-lab/, memory-picture/, computer-reads-a-program/, guess-then-run/, drawn-pictures/,
    instruction-cards-game/, tea-steps-game/, course-front-door/
    played-film/            a note told as a voiced film: card, chip, theatre, player; films/<name>/ holds each film
    rover-game/             drive a Mars rover with a program (four missions)
  developer-tools/        only loaded when asked for in the address (?dev, ?audit, ?sweep, ?voice, ?director)
```

## How a page comes together

```
index.html ─► app/start-the-app.js ─► loads the notes (notes/all-notes.js) ─► picks a page ─► page.open(where, whatToShow)
                                                                                      │
                                                                                      └─ gives back a close, run before the next page
```

- **Pages** are listed in `PAGES` in `app/start-the-app.js`. A page exports
  `open(where, whatToShow) → close` and optionally `update(whatToShow)`.
- **Lesson blocks** are ```` ```kv-<kind> ```` fences in a note. `lesson-blocks-list.js` loads a
  block's code only when a page contains it, and opens it with `openTheX(where, blockText) → close`.
- **Animation** runs on the shared frame loop (`shared/motion/frame-loop.js`): full speed while
  something moves, stopped when nothing does.

## The rules (`tests/architecture.test.js` checks them)

1. **Folders say what the site does**, not what kind of code they hold.
2. **Things that change together live together**: a feature's code, CSS and recordings in one folder.
3. **`shared/` uses only itself; `notes/` uses `shared/`.** A feature uses `shared/`, `notes/`, and
   another feature only through its main file: one at the top of that feature's folder, or a part's
   file named like its folder (`lesson-blocks/rover-game/rover-game.js`). Developer tools may use
   anything; nothing but `start-the-app.js` uses them.
4. **A name says what the file does**, in plain words (`memory-picture.js`, `game-rules.js`).
5. **Names are lowercase with dashes**: the same on every computer (Windows ignores case; the live
   site does not).
6. **A family of more than three files gets its own folder**, and the files inside drop the family
   name (`3d-world/camera.js`).
7. **Product names are not file names**: the rover game is `rover-game`.
8. Imports are relative paths (`./`, `../`), and every one must point at a file that exists.

## Where new code goes

- A new **page**: a new folder in `app/`, added to `PAGES` in `app/start-the-app.js`.
- A new **lesson block**: a folder in `app/lesson-blocks/`, with a line in `lesson-blocks-list.js`.
- A **helper two features need**: `app/shared/` (or `app/notes/` when it is about notes). Look
  there first; never keep two copies of the same logic.
- A **word a beginner may not know**: `app/notes/word-meanings.js` (English and Telugish).
- Text on a translated screen: its `{ en, te }` table (`rover-game/game-words.js`,
  `learn/learn-page-words.js`).
- **Code we did not write**: bundle it into `outside-libraries/` with esbuild (see `package.json`);
  Pyodide is the one exception and loads from a CDN when a lab is first used.

## Quality and testing

| Check | Runs | Guards |
|---|---|---|
| `npm run check` | Every file reads, then `node --test tests/` | Rules, notes, translations, structure, names, motion, loading |
| `?dev` | In the browser, on any page | Live-page basics: overlap, contrast, sizes, heavy loads (plus the frame meter) |
| `?sweep` | In the browser, on pages with a scripted visit | Plays the page like a visitor at all four screen sizes, in one run |

The standards are [code-rules.md](code-rules.md) (code), [quality-checklist.md](quality-checklist.md)
(the basics users notice) and [writing-notes-and-lessons.md](writing-notes-and-lessons.md) (what students read).

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: `npm run check`, then build the note
list, then publish `index.html`, `app/`, `notes/`, `media/` and `outside-libraries/` to GitHub Pages.
A failing check blocks the deploy.
