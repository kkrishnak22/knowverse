# Knowverse — notes for Claude

A static knowledge-multiverse site: no build step, plain ES modules, served as-is (GitHub Pages).

## Quality bar (read first)

`docs/code-rules.md` is the standard for every change. `docs/writing-notes-and-lessons.md` is the standard for every page students read. The short version:

- Anything that animates uses the shared motion code in `app/shared/motion/` (`frameLoop`, camera, name placement). Never call `requestAnimationFrame` directly or ease with a per-frame `lerp`.
- Every page's `open()` and every lesson block's `openTheX()` returns a function that undoes everything it started.
- Readable code (`docs/code-rules.md` §3b): as little code as does the job, files under 300 lines, a function's own code under 60, one job each, names that say what happens, content / logic / drawing apart, a new thing is a new file. `tests/size.test.js` enforces the sizes; the too-big files listed there may only shrink.
- **Code reads like sentences** (§3b rule 3): long plain names that spell out what happens (`showTheRightPage`, `whenClicked(theSearchButton, openTheSearch)`, `afterWaiting(160, …)`), no tech words or abbreviations. Browser words (`addEventListener`, `querySelector`, `setTimeout`, `classList`, `location`) are used only inside `app/shared/browser-words.js`, `app/shared/screen-words.js` and `app/shared/whole-screen-and-sound-words.js` (and `app/shared/page-pieces.js`, which builds page pieces); everything else uses its plain helpers (add a helper there when one is missing). Every file opens with a plain note on what it is for. `app/start-the-app.js`, `app/shared/`, `app/learn/` and `app/lesson-blocks/memory-picture/` are the examples. Older files (the rover game, the other pages, developer tools) are rewritten this way file by file.
- Reuse before writing: check `app/shared/` (`page-pieces.js`, `browser-words.js`, `screen-words.js`, `saved-in-this-browser.js`, `motion/`), `app/notes/` and the CSS variables first. Never keep two copies of the same logic.
- `npm run check` (syntax + tests) must pass before a commit; the deploy is blocked if it fails. Logic that can be silently wrong gets a test in `tests/`.
- Verify in the browser, and confirm the screen goes idle when the user stops.
- **Quality is part of done.** `docs/quality-checklist.md` lists the basics users notice but never ask for (nothing heavy before a click, nothing snaps, content uses the room, readable lines, contrast, tap targets). Run the `quality-audit` skill (or at least `?audit` on the screens you touched, at desktop and phone width) before calling a change done, and end every report with a "Quality check" line saying what was checked and what could not be. When you find a new kind of problem, add a rule for it (test or audit) so it cannot come back. For the Programming Universe page (the rover game), run the scenario sweep (`?sweep`, which plays all four sizes in `docs/quality-checklist.md` in one go) before calling any change to it done; test at real screen sizes, never only the narrow browser pane.

## Conventions

- Finding code: `docs/where-things-are.md` says, screen by screen, which folder and file makes what you see, and the big folders have a `start-here.md`; keep both true when you add or move things (`tests/where-things-are.test.js` checks).
- Structure: `docs/how-the-code-is-organised.md` maps the folders: one per thing the site does (`learn/`, `lesson-blocks/rover-game/` …), plus `shared/` and `notes/`, with each feature's CSS and recordings beside its code. Names are plain, lowercase with dashes, and say what the file does; a product name is never a file name. `tests/architecture.test.js` enforces the rules and checks every import resolves. Put new files in the feature they belong to.
- Vanilla JS modules; pieces of a page built with `make()` / `showInside()` from `app/shared/page-pieces.js`. Icons: `makeIcon(name)`, drawings in `ICON_DRAWINGS` in `app/shared/page-pieces.js`. Notes: `library` in `app/notes/all-notes.js`; saved settings and choices: `app/shared/saved-in-this-browser.js`.
- Words a beginner may not know: add them to `app/notes/word-meanings.js` (one list for the whole site) and pass text through `termify()` from `app/notes/underlined-words.js`; never hand-write tooltips for vocabulary.
- Language: English or Telugish (Telugu in English letters, English tech words kept; code stays English). A translated screen keeps its text in an `{ en, te }` table read through `translator()` from `app/shared/language.js` (`chosenLanguage()`, `noteInChosenLanguage(note)`), and re-renders on `kv-lang-changed`. The rover game is translated (`app/lesson-blocks/rover-game/game-words.js`), the Learn screen too (`app/learn/learn-page-words.js`), and a note gets a Telugish version as `<name>.te.md` next to it; `tests/i18n.test.js` checks no Telugish line is missing. Telugish is drafted by Claude and reviewed by the owner, following `docs/telugu-style-guide.md` (natural Telugu sentences, English tech words kept, one spelling per English word in `tools/telugu/word-list.tsv`).
- Pages (one folder each in `app/`) export `open(where, whatToShow) → close` and optionally `update(whatToShow)`. Which page goes with which address: `PAGES` in `app/start-the-app.js`. Every address (pages and `?dev`-style developer tools) is written in `docs/every-address.md`; a new page or `?word` goes there too (`tests/every-address.test.js` checks).
- Notes are Markdown with flat YAML frontmatter in `notes/<universe>/…`. Hierarchy: hub → category → topic → subtopic, via `parent:`. After adding or removing notes run `npm run index`.
- Code we did not write is bundled into `outside-libraries/` with esbuild (`npm run vendor`, `npm run vendor:three`). Pyodide is the exception: it loads from jsDelivr at runtime (too large to vendor).
- CSS sits next to the code it styles: `app/shared/site-look.css` (the whole site; design tokens are its `:root` variables), `app/home-multiverse/multiverse.css`, `app/learn/learn.css` (Learn and the lesson blocks), `app/learn/course-map/course-map.css` (the course map and levels), `app/lesson-blocks/rover-game/rover-game.css`.

## Learn

Read `docs/learn-plan.md` first. In short:

- Lessons are subtopic notes with `lesson: true` and `order:`; courses are categories; chapters (modules) are topics. Learn shows a course as a journey map and plays each lesson as a level (`app/learn/`); the rover game's missions are levels 1–4 (`level: rover`, `mission: n`, notes in `notes/programming/what-is-programming/`).
- ```` ```kv-<kind> ```` fences in Markdown become lesson blocks (`BLOCK_MAKERS` in `app/lesson-blocks/lesson-blocks-list.js`, opened by `bringTheBlocksToLife()`). Add a new reusable piece as `openTheX(where, blockText) → close` and add a line there. The rover game still uses `mountRover` until it is rewritten.
- Everything visual runs off the tracer's steps (`app/lesson-blocks/python-runner/run-python-step-by-step.js`): `{ line, event, frames: [{ name, vars: [[name, objId]] }], heap: { objId: { kind, repr, items? } }, out }`.
- Lesson content is drafted by Claude and reviewed by the owner: keep `status: draft` until they approve it. Don't add facts you aren't sure of.
- Follow "Rules for every lesson" in the plan: plain words, a picture or game under each key sentence, nothing autoplays, picture left and code right, hover text, linked words.
- Played lessons (a note as a voiced film, English and Telugu): read `docs/making-played-lessons.md` first. Start any film part with the `film-studio` skill (reviews the learnings, runs the helper agents in order), then `make-a-film-part` for the pictures and `film-detail-pass` to polish each shot and the `write-telugish` skill for any Telugish (notes, films, voice).
- Out of scope: XP, tiers, daily missions, leaderboards.

## Run locally

`npm install` then `npm start` → http://localhost:3000 (set `PORT` to change it). Learn is at `#/learn`.
