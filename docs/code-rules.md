# Knowverse engineering standards

These rules apply to every change, whoever or whatever writes it. They exist so the product
keeps feeling like one smooth app as it grows. If a rule gets in the way, change the rule here
first, with the reason; don't quietly work around it.

## 1. The bar

- **60 frames a second while the user is touching something.** A frame has 16 ms. Work that
  can't fit goes off the main thread, is spread across frames, or is computed ahead of time.
- **Zero work when nothing is happening.** An idle screen must not burn CPU or battery.
- **Never blank, never jumping.** Show what you have while more loads; fade changes in.
  Nothing pops, flashes or shifts layout under the pointer.
- **Motion is measured in milliseconds, not frames.** It must feel identical at 60 Hz and 120 Hz.
- **Every interaction can be interrupted.** A new input always wins over a running animation.

## 2. Motion (`app/shared/motion/`)

Anything that moves, zooms or animates is built on these. Do not re-implement them.

| Module | Use it for | Never do instead |
| --- | --- | --- |
| `loop.js` (`frameLoop`) | Every animation. Add a drawer (`frameLoop.add(draw)`); it returns `MOVING`, `MOVING_GENTLY` or `RESTING`. | Call `requestAnimationFrame` or `setInterval` yourself. |
| `camera.js` | Pan, zoom, glide (`glideCameraToward`), fit (`cameraThatShowsTheBox`), the glide after a flick (`Glide`). | Hand-rolled `lerp(x, target, 0.1)` per frame. |
| `labels.js` | Deciding which names fit without overlapping (`chooseLabelsThatFit`). | Drawing every label and hoping. |
| `timeline.js` | Scripted sequences that can be paused, slowed, skipped or stepped (the demos). Every wait is `wait(ms)`; `play(beats)` handles Next / Previous. | Flags checked after every `await`, or errors used to jump. |
| `graph.js` (`NoteGraph`) | A graph of dots and links you can drag, zoom and click (the multiverse, the knowledge graph, the small graph beside a note). Its parts are the `graph*.js` files next to it. | A second graph drawer. |
| `flight.js` | Showing what moved where: a copy glides from source to target. `finishAll()` before the screen changes. | A one-off clone animation inside a component. |

Rules that follow from the loop:

- A drawer receives `timePassed` in milliseconds. Use `shareOfTheWayThisFrame(timePassed, slowness)` for easing.
- Return `MOVING` only while something is really changing; `MOVING_GENTLY` for decoration (twinkles,
  drifting particles); `RESTING` when there is nothing to draw.
- After changing state from outside a frame (input, new data), call `wake()`.
- Simulations run on a fixed time step, not once per frame.

## 2a. CSS motion

- **Animate only `transform` and `opacity`.** The graphics card runs those without repainting.
  Animating `box-shadow`, `filter`, `background`, `width`, `height`, `top` or `left` repaints (or
  re-lays-out) every frame and makes scrolling stutter, most of all on `infinite` animations.
  For a glow or ring that pulses, put the shadow on a `::after` and animate its scale and opacity
  (see `.guide` in `app/learn/learn.css`).
- **One exception: opening and closing things on a click.** A side panel, drawer or section may
  animate its size (a registered custom property such as `--tree-w`, or `block-size` with
  `interpolate-size`), because the space next to it must change. Keep it to one click, 0.2–0.3s,
  never while scrolling and never `infinite`. Fade the contents and keep their width so text never
  squashes mid-animation (see "Collapse / expand" in `app/learn/learn.css`).
- **Never write a bare `transition: 0.15s`.** It animates every property. Use
  `transition: var(--t-ui)` for hover and press states, or list the properties.
- No `backdrop-filter` or `filter` on elements inside a scrolling area.
- **Every scrolling area has a solid background** (or `will-change: scroll-position` when it sits
  on glass). Without one, Chrome repaints the content on every scroll frame on screens under
  150% scaling. The list of scrollers is in the "Scrolling" block of `app/shared/site-look.css`; add new
  ones there.
- **Measure in a real browser.** Add `?perf` to the URL (before the `#`) for the dev panel's frame meter:
  it shows dropped frames overall and while scrolling, and names the script behind any long
  frame. A change that touches rendering is checked with it before it is called done.
- To audit a page, list `document.getAnimations()` and check that no `infinite` animation
  touches anything other than `transform` and `opacity`.

## 2b. Micro-interactions (the basics nobody asks for)

Small motions that show what just happened. Users never request them but always notice when
they are missing. Check every change against this list:

- **Nothing snaps.** Panels, drawers, sections, menus and cards open and close with motion
  (0.2–0.3s for panels, 0.15s for hover and press), using `--ease`. Snapping is a bug.
- **Things leave the way they came.** A panel that slides in from the left slides out to the left.
- **Every press answers.** Buttons have hover, pressed (`:active` scale) and focus states; a
  disabled button looks disabled.
- **Nothing jumps.** Content that appears does not push the page around (reserve space, stable
  scrollbars); a list keeps its scroll position when it updates.
- **Space is used.** When panels close, the content grows into the room (text keeps a readable
  line length; pictures and labs take the width).
- **State is remembered.** Collapsed panels, open tabs and chosen language survive a reload.
- **Respect "reduce motion".** The global rule in `app/shared/site-look.css` and the frame loop handle it;
  never bypass them.
- **Check it by eye.** Open and close it, at desktop and phone width, and watch it.

## 3. Components

Every page (a folder in `app/`) and every lesson block (`app/lesson-blocks/`) has the same shape: it opens, and
gives back a function that closes it again.

```js
export function open(where, whatToShow) {   // a lesson block: openTheX(where, blockText)
  // build the page, start work
  return () => { /* undo everything */ };
}
```

- **The close undoes everything the open did**: listeners, observers, timers, tickers,
  network requests, GPU resources. A component that is mounted and unmounted 100 times must
  leave nothing behind.
- Add listeners with an `AbortController` signal so one `abort()` removes them all.
- Heavy work (Python, 3D, large data) starts only when the component scrolls into view:
  `whenItComesIntoView(piece, start)` from `app/shared/page-pieces.js`.
- Build pages with `make()` / `showInside()` from `app/shared/page-pieces.js`. Never put user or note text in
  as page code (`html:`); note Markdown goes through `markdownToPage`, which makes it safe.

## 3a. 3D scenes and games

Follow `app/lesson-blocks/rover-game/` for anything with a WebGL scene:

- **Three parts:** rules as pure functions with tests (`missions.js`), the 3D world as a class with
  `dispose()` (`mars-scene-3d.js`), and the page pieces as a lesson block (`rover-game.js`).
- **Load late:** the block imports its scene with `import()` inside `whenItComesIntoView`, so three.js is
  never on the page-load path.
- **Render on demand:** the scene adds one `frameLoop` drawer: `MOVING` while something
  animates, `MOVING_GENTLY` for idle motion, `RESTING` when an `IntersectionObserver` says it is off screen.
- **Shapes in code, surfaces scanned:** terrain shapes, rocks and layout come from seeded noise
  (`rover/noise.js`), so the world is deterministic. Surfaces use scanned CC0 textures in
  `media/mars-ground-pictures/` (credited in `media/mars-ground-pictures/CREDITS.md`), resized to about 1 MB each, loaded only
  after Play. A texture is drawn at a size that still reads from the game camera (detail smaller
  than a pixel just turns into flat colour).
- **Open without a stall:** heavy generation runs in a Web Worker (`rover/terrainWorker.js` builds
  the landscape from the pure `rover/terrain.js`); textures decode off the main thread
  (`ImageBitmapLoader`) and go to the graphics card one per frame; shaders, post-processing included,
  compile in the background (`compileAsync`). Nothing is drawn until `whenReady()` resolves, so the
  first frame the player sees is already smooth. Textures for small on-screen objects are resized to
  what the screen can show before upload.
- **Automatic quality:** while something moves, the scene measures its frame times and, if they
  are slow, lowers the cost one step at a time (resolution, then bloom; `rover/quality.js`, tested).
  Fast machines keep full quality; the level is remembered per browser.
- **Never change the number of lights while playing:** hiding a light (or a group that holds one)
  makes three.js recompile every lit shader, a freeze of a second or more. Fade it to intensity 0
  instead. The sweep fails any frame of 250 ms or more while the rover drives (`smooth` steps).
- **Draw only what changed:** shadows are redrawn only while something moves
  (`shadowMap.autoUpdate = false`).
- **Compressed models need their decoder:** `media/rover-3d-model/rover.glb` is Draco-compressed; the decoder
  is in `outside-libraries/draco/` (copied by `npm run vendor:three`). A model that fails to load must say so
  in the console, never fall back silently.
- **Inspect renders at full resolution:** render to a large canvas and read it back with
  `toDataURL` in the same task (the pane is too small to judge detail by screenshot).

## 3b. Readable code

The goal: any file reads like any other, a newcomer can follow one feature without reading the
rest, and adding a thing means adding a file. Every new or changed piece of code follows these.

1. **Small pieces, one job each.** A file in `app/` stays under **300 lines**. A function's own
   code stays under **60 lines**; functions written inside it don't count, so a `mount()` made of
   small named helpers is fine, and one long block of logic is not. If you can't say what a file
   does in one sentence, split it. (Word tables such as `glossary.js` and `strings.js` are exempt:
   they are content, see rule 5.)
2. **One shape for each kind of thing.** Learn these shapes and you can read any file:
   - a screen, panel or widget: `openTheX(where, …) → close` (section 3);
   - a 3D piece: `buildX(props) → { object, update?, dispose }`, where `object` is what goes in
     the scene;
   - content: plain objects and arrays, no logic.
3. **Code reads like sentences.** The owner reads this code and is not a programmer. Read each
   line out loud: it should sound like plain English. `app/start-the-app.js` is the example to copy.
   ```js
   whenClicked(findOnPage('#search-trigger'), openTheSearch);
   afterWaiting(160, () => removeFromPage(theDarkCover)); // let it fade out first
   const theSamePageIsShowing = pageOnScreen?.code === page.code;
   ```
   - Long names that spell everything out are better than short ones: `showTheRightPage`, not
     `route`; `theChoiceList`, not `list`; `whatToShow`, not `param`; `openTheSearchBox`, not
     `openPalette`. Describe what it *is* or *does* for the reader, not the technique:
     `createFilmClock`, not `createSeekableLoop`; `glideCameraToward`, not `approach`.
   - No tech words, abbreviations or jargon: `timeline`, not `tl`; `readSaved`, not `lsGet`;
     `showAMessage`, not `toast`; `turnedProfile`, not `lathe`; `LOOP_CORNER_RADIUS`, not
     `LOOP_R`. Short names are fine only for `x`/`y`/`z`.
   - **Browser words stay in one file.** `addEventListener`, `querySelector`, `setTimeout`,
     `classList`, `location`, `preventDefault` and the like are used only inside
     `app/shared/browser-words.js` (and `app/shared/screen-words.js` for frames, sizes, drawing areas and pointing, and `app/shared/whole-screen-and-sound-words.js` for full screen and short sounds),
     which explain each once, and `app/shared/page-pieces.js`, which builds the pieces
     of a page (`make`) on top of it. Everything else uses its plain helpers
     (`whenClicked`, `whenKeyPressed`, `findOnPage`, `addLook`, `afterWaiting`, `currentAddress`,
     `key.stopTheUsualAction()`). If a helper is missing, add it there, with a plain comment.
   - Name a value for what it means before testing it: `const noNotesCouldLoad = …; if
     (noNotesCouldLoad) …`, not a bare condition. Yes/no values read as statements or questions
     (`theSearchBoxIsOpen`, `isChosen`, `hasStory`, `isCleanCut`).
   - Comments say *why* in plain words, next to anything a reader might wonder about.
   - JavaScript's own words (`function`, `const`, `if`, `return`, `await`) and names the browser
     needs (CSS class names, `aria-label`) stay as they are.
   - Older files are rewritten to this style one file at a time: when you work in one, rewrite it.
   - A function does what its name says and nothing else: no hidden branch behind a flag. If it
     sometimes does something different, that is a second function (`onPadClick` decides;
     `select` only selects).
   - When you meet a name that fails this, rename it everywhere in the same change, docs and tests
     included.
4. **Files read top down.** A file opens with a short comment: what it is for, and its exports
   with their shapes. The main export comes first, its helpers below it, so a reader can stop
   once they have what they need.
5. **Content, logic and drawing apart.** *Content* (words, levels, shot lists) lives in data
   files. *Logic* (rules, maths, what happens next) is pure functions with tests. *Drawing*
   (DOM, three.js) is thin code that turns logic into pixels. Most bugs are in logic, and pure
   logic is easy to test (section 6).
6. **Adding a thing means adding a file.** A new story, level, scene or lesson block is a new
   file plus one line in a registry (as `app/lesson-blocks/lesson-blocks-list.js` registers lesson blocks), never a
   new branch inside a long function.
7. **Folders by feature.** Inside a layer, a feature that outgrows one file gets a folder named
   for it, with a file per job (as `app/learn/course-map/3d-world/` does): where something lives should be obvious
   from what it is.
8. **The limits are tested.** `tests/size.test.js` checks rule 1 on every `npm run check`. The
   files and functions that were already too big when the rule arrived are listed there with
   their size then: they may shrink but never grow, and come off the list once they are under
   the limit. When you work in one, leave it smaller than you found it. Never add to that list;
   split the code instead.

## 4. Reuse before writing

Before adding a helper, search for one. Shared code lives in exactly one place:

- Browser words in plain English (`findOnPage`, `whenClicked`, `whenKeyPressed`, `afterWaiting`, the address) → `app/shared/browser-words.js`; for the screen (frames, `whereOnScreen`, drawing areas, `whenPointed`) → `app/shared/screen-words.js`
- Pieces of a page (`make`, `showInside`, `makeIcon`), messages (`showAMessage`), windows on top, `makeSafeForThePage`, `onlyAfterAPause`, `whenItComesIntoView` → `app/shared/page-pieces.js`
- Notes and the links between them → `app/notes/all-notes.js`; questions about them (search, related, links here) → `app/notes/search-the-notes.js`; reading and writing note files → `app/notes/note-file.js`
- Settings, remembered choices, drafts, anything saved in this browser → `app/shared/saved-in-this-browser.js`
- Camera, frame loop, name placement, timelines, flights → `app/shared/motion/`; the graph drawer → `app/shared/graph-drawer/`
- Colours, spacing, radii, shadows, motion curves → the `:root` variables in `app/shared/site-look.css`

Two copies of the same logic is a bug waiting to diverge. If a second use appears, move the
code to the shared place and use it from both.

## 5. Loading

- Load on demand. Code a screen doesn't need at startup is imported with `import()` when used.
- Large libraries (three.js, Pyodide, the Anthropic SDK) are never in the startup path.
- Don't fetch what isn't on screen.
- Nothing in `<head>` may block the first paint except the app's own CSS. Web fonts load
  asynchronously and every font stack includes its metric-matched fallback.
- Small graphs appear already laid out (`presettle: true`); only the large explorable maps
  animate into place.

## 6. Tests and the deploy gate

- `npm run check` must pass before every commit. The deploy workflow runs the same checks and
  refuses to publish if any fail.
- Logic that can be wrong without anyone noticing gets a test in `tests/`: parsing, maths,
  placement, state transitions. Keep such logic in pure functions (no DOM) so it is testable.
- A bug fix comes with a test that fails without the fix.
- Tests run on Node's built-in runner: no dependencies, under a second.

## 7. Definition of done

A change is finished when all of these are true:

1. `npm run check` passes.
2. It was exercised in the browser, including the unhappy paths (empty, slow, failed).
3. No console errors or warnings.
4. Nothing it started is left running after its screen closes.
5. It idles: the frame loop goes to `MOVING_GENTLY` or `RESTING` when the user stops.
6. Keyboard users can reach it, and it respects "reduce motion".
7. New shared pieces are documented here; one-off copies were not introduced.
8. It follows "Readable code" (section 3b), and any too-big file it touched is smaller than before.

## 8. Roadmap of the engine

Done: shared frame loop, camera physics (eased zoom, flick inertia, frame-rate independent),
map-style label placement, test suite and deploy gate, one bundled request for all notes
(`notes/bundle.json`, built at deploy and served fresh by the dev server), non-blocking web
fonts with metric-matched fallbacks, and instant layout for small graphs (`presettle`).

Next, in order:

1. Build step (Vite): minified, fingerprinted, per-screen bundles.
2. Note bodies fetched on demand once the bundle grows past a few hundred KB.
3. GPU renderer for the graphs behind the existing draw interface.
4. Layout simulation in a worker, with positions precomputed at build time.
5. Semantic zoom: multiverse → universe → category → topic → note on one continuous map.
6. Component scope helper, UI kit and design tokens applied across views and lesson widgets.
