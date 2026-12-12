# Every address

Every address the site answers to, in one place. Run `npm start` and open these on
http://localhost:3000. On the live site, swap that for the GitHub Pages address.

`tests/every-address.test.js` checks this page against the code: a page or developer tool that is
added but not written here fails `npm run check`.

## Pages (the part after the `#`)

Which page goes with which address: `PAGES` in `app/start-the-app.js`. An address it does not
know opens the home page.

| Address | Page | Example |
|---|---|---|
| `#/` | The multiverse (home): every universe as a galaxy | http://localhost:3000/#/ |
| `#/u/<universe>` | Step into one universe and see its graph | http://localhost:3000/#/u/programming |
| `#/graph` | The knowledge graph of the universe you are in | http://localhost:3000/#/graph |
| `#/note/<note id>` | One note, read as an article | http://localhost:3000/#/note/programming/python/loops |
| `#/learn` | Learn: the course as a journey map | http://localhost:3000/#/learn |
| `#/learn/<note id>` | One lesson, played as a level | http://localhost:3000/#/learn/programming/python/python |
| `#/architect` | The AI Knowledge Architect (writing notes with Claude) | http://localhost:3000/#/architect |

- **Universe ids** are the `id`s in `notes/multiverse.json` (`programming`, `servicenow`, `ai-ml` …).
- **A note id** is its file path inside `notes/` without `.md`:
  `notes/programming/python/loops.md` → `programming/python/loops`. `notes/index.json` lists every
  note. The Programming Universe page (the rover game) is `#/note/programming/universe`.

## Developer tools (the part before the `#`)

Put one before the `#` of any page above, e.g. http://localhost:3000/?perf#/learn. Visitors never
load these: `app/start-the-app.js` imports a tool only when its word is in the address.

| Add | What opens | Code |
|---|---|---|
| `?dev` | The developer panel, with the quality audit running | `app/developer-tools/developer-panel.js` |
| `?audit` | The same as `?dev` | `app/developer-tools/quality-audit.js` |
| `?perf` | The developer panel with the frame meter (frames per second) | `app/developer-tools/frame-meter.js` |
| `?sweep` | Plays the page at every screen size in `docs/quality-checklist.md`, one after another (pages with a scenario, e.g. http://localhost:3000/?sweep#/note/programming/universe) | `app/developer-tools/play-every-scenario.js` |
| `?voice` | The voice studio: every recorded explanation and its state, live while `npm run voice` runs (http://localhost:3000/?voice#/learn) | `app/developer-tools/voice-studio.js` |
| `?film-check` | The film frame checker: steps through a played film and lists words cut off by the picture's edge, spilling out of their sign, or covered by another piece, with their times (http://localhost:3000/?film-check=what-is-an-instance; add `&film-check-language=te` for Telugish, `&from=48&to=75` for part of it) | `app/developer-tools/film-frame-checker.js` |
| `?director` | The film shot framer, for lining up the map's short films | `app/developer-tools/film-shot-framer.js` |

`?sweep-child` is used by `?sweep` itself (each screen size opens in a frame with it); you never
type it.
