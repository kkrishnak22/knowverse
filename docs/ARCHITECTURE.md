# Architecture

Knowverse is a static site with no build step: plain ES modules, served as they are by GitHub
Pages. A file's path is its public URL, so the structure stays simple and every import is checked
by a test (`tests/architecture.test.js`).

## How a page comes together

```
index.html ─► js/app.js ─► loads notes (core/store) ─► picks a route ─► view.mount(el, param)
                 │                                                        │
                 └─ installs overlays (tooltips, quick look, word cards)   └─ returns a cleanup,
                                                                              run on the next route
```

- **Notes** are Markdown files in `content/`. `npm run index` (and the dev server, on every
  request) bundles them into `content/bundle.json`; `core/store.js` loads that once and builds the
  link graph. A Telugish version, `<name>.te.md`, is attached to its English note.
- **Routes** are listed in `ROUTES` in `js/app.js`. Each screen in `js/views/` exports
  `mount(el, param) → cleanup` and optionally `update(param)`.
- **Lesson blocks** are ```` ```kv-<kind> ```` fences in Markdown. `kit/blocks.js` loads each
  kind's code only when a page contains it, and mounts it with `mountX(el, src) → cleanup`.
- **Animation** runs on the shared frame loop (`engine/loop.js`): full rate while something moves,
  low rate for ambient motion, stopped when nothing does.

## Layers

Each folder is a layer, and a layer may import only the layers listed for it. The rules point one
way (from screens down to basics), so changing a basic piece never needs a screen to change.

| Layer | Holds | May import |
|---|---|---|
| `js/app.js` | Boot, routes, top bar, command palette | anything (nothing imports it) |
| `js/views/` | Screens and the Settings dialog | views, core, engine, data, overlays, services, kit |
| `js/kit/` | Lesson blocks, the Mission Control game, and the Learn journey (`kit/journey/`: map, levels, the `kv-journey` card) | kit, core, engine, data, overlays, vendor |
| `js/overlays/` | Site-wide layers: tooltips, quick look, underlined words | core, data |
| `js/services/` | Outside APIs: Claude (`ai.js`), GitHub (`github.js`) | core, vendor |
| `js/engine/` | Frame loop, camera maths, label placement, graph renderer, timeline (scripted demos), flights (things gliding between places) | engine, vendor |
| `js/core/` | Notes and settings (`store`), DOM helpers and icons (`ui`), language (`i18n`), Markdown, lessons (`lesson`), courses (`course`), learning progress (`progress`) | core |
| `js/data/` | Pure data: the glossary | nothing |
| `js/devtools/` | The dev panel (`?dev`, `?perf`, `?audit`, `?sweep`): frame meter, audit, scenario sweep; the voice dashboard (`?voice`). Loaded only when asked for in the URL | devtools, core, engine, kit |

`tests/architecture.test.js` fails if a file sits outside these folders, imports a layer it may not,
imports the entry point, or imports a file that does not exist.

## Where new code goes

- A new **screen**: `js/views/`, add it to `ROUTES`.
- A new **lesson block**: `js/kit/`, register a loader in `kit/blocks.js`.
- A **helper several layers need** (DOM, formatting, storage): `js/core/`. Check `core/ui.js` and
  `core/store.js` first; never keep two copies of the same logic.
- A **word a beginner may not know**: `js/data/glossary.js` (English and Telugish).
- Text on a translated screen: its `{ en, te }` strings table (`kit/rover/strings.js`,
  `views/learnStrings.js`).
- Something that **talks to another website**: `js/services/`.
- **Third-party code**: bundle it into `vendor/` with esbuild (see `package.json`); Pyodide is the
  one exception and loads from a CDN when a lab is first used.

## Quality and testing

| Layer | Runs | Guards |
|---|---|---|
| `npm run check` | Syntax of every file, then `node --test tests/` | Rules, content, translations, structure, motion, loading |
| `?dev` | In the browser, on any page | Live-page basics: overlap, contrast, sizes, heavy loads (plus the frame meter) |
| `?sweep` | In the browser, on pages with a scripted visit | Plays the page like a visitor at all four screen sizes, in one run |

The standards are [ENGINEERING.md](ENGINEERING.md) (code), [QUALITY.md](QUALITY.md) (the basics
users notice) and [CONTENT.md](CONTENT.md) (what students read).

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: `npm run check`, then build the notes
index, then publish to GitHub Pages. A failing check blocks the deploy.
