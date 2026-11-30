# Knowverse Learn — plan

Learn turns Knowverse universes into interactive courses. The first course is **Python**, in the Programming universe.

## Problem

Engineering students learn concepts from text and lectures they can't picture. They forget them, and they can't explain them in exams or interviews. Teachers don't have time to make visual material. Colleges don't prepare students for placements.

## Who it's for

1. **Students first** — complete beginners learning Python, on laptops or college lab PCs.
2. **Teachers later** — the reusable kit becomes a library they can project in class.

## Success

- The visuals and interactions are smooth and high quality — it should feel like playing, because the interaction itself is fun (not because of points).
- **The test:** a complete beginner plays through Module 0 alone, enjoys it, and can then explain how code runs in their own words. Watch 5 real beginners use it.

## Decisions

| Topic | Decision |
|---|---|
| Where it lives | Inside Knowverse. A **Learn** mode in every universe; universes without a course show "coming soon". |
| First course | Python, starting from zero (what is a program?). |
| Core feature | **Live Lab**: type code, watch it come alive in 3D. |
| Content | AI drafts each lesson; the owner reviews it (`status: draft` until reviewed). |
| Budget | Claude Pro only. Nothing in Learn needs an API key. The future AI tutor uses the student's own Anthropic API key (billed separately from Claude Pro). |
| Hosting | GitHub Pages (already set up). |
| Theme | Dark, but redesigned and more polished across all of Knowverse. |
| Out of scope | XP, tiers, daily missions, leaderboards, mobile-first design. |

## How it maps onto the project

Courses are ordinary notes, so they follow the vault's hierarchy and show up in the graph and docs too:

```
content/programming/universe.md                       hub      "Programming Universe" (front door: ```kv-journey```)
content/programming/python/python.md                  category = a course    ("Programming with Python")
content/programming/mission-control/mission-control.md topic   = chapter 1   ("What is programming?")
content/programming/mission-control/mission-1.md      subtopic = a level     (lesson: true, order: 1, level: rover, mission: 1)
content/programming/python/module-0-….md              topic    = chapter 2
content/programming/python/variables.md               subtopic = a level     (lesson: true, order: 9)
```

Lesson frontmatter adds `lesson: true` and `order: <n>` (counted across the whole course, in textbook
order). A rover level adds `level: rover` and `mission: <n>`: it opens Mission Control on that mission.

**Learn is a journey, not a list** (`js/kit/journey/`):
- `#/learn` is the **journey map**, a 3D world (`map3d.js` + `world3d.js`): a pale Mars plain with a
  paved road, a stone pad per level, and each chapter's buildings beside its stretch (Mars Base →
  Launch Bay → Python City). Pads are green (done), blue (current), amber (skipped) or grey (ahead);
  nothing is locked. A glass panel (right; a bottom sheet on phones) always shows one level: the
  current one unless another pad is picked, so its Start button is also "continue". A progress pill
  sits at the top and a legend bottom left. The breadcrumb and language switch stay in the app's top
  bar (never repeated on the map). The rover parks at the current pad and drives on after a level.
  Drag pans, wheel or pinch zooms, arrow keys step through levels. three.js loads when the visitor
  came by a click (or points at the map on a cold load). The buildings are merged into one mesh per
  material, so the first frame stays short. Without WebGL the flat SVG map (`journey.js`) is used.
- `#/learn/<lesson id>` plays a **level**: rover levels open the game in level mode (Explain, drive,
  checkpoint, Finish level); other lessons play chapter by chapter (the idea → try it → remember →
  explain it → exam) with one big Next, the voice where recorded, and auto-next after the voice when
  there is nothing to do. "Level complete" shows the stars and starts the next level by itself.
- Stars: idea, try, quiz (or the last chapter). Progress lives in `js/core/progress.js`
  (`snu.learn` in this browser; tested in `tests/progress.test.js`).

The body of a lesson:

~~~markdown
```kv-lab              ← the stage at the top (before the first ## heading)
age = 20
```

Intro text.

## See        ← chapters of the level: See (with the intro) · Play · Remember · Explain · Exam (missing ones are skipped)
## Play
## Remember
## Explain
## Exam
~~~

## The kit (reusable pieces)

Build once, reuse in every lesson. Any view that renders Markdown can host kit blocks — the lesson page and the docs viewer both do.

| Piece | File | Block |
|---|---|---|
| Python in the browser + tracer (records every step: line, names, objects, output) | `js/kit/python.js` | — |
| 3D memory scene (names, objects, arrows, function frames, lists) | `js/kit/memoryScene.js` | — |
| Code editor (highlighting, active/error line) | `js/kit/editor.js` | — |
| Live Lab (editable, live re-run) | `js/kit/lab.js` | ` ```kv-lab ` |
| Watch scene (read-only, click to run each line, narrated by `# comments`) | `js/kit/lab.js` | ` ```kv-watch ` |
| Predict-then-run | `js/kit/predict.js` | ` ```kv-predict ` |
| The computer reads your program (2D: processor, memory, screen; one click per small step) | `js/kit/machine.js` | ` ```kv-machine ` |
| Robot game (drag instruction cards into a program, run one step at a time) | `js/kit/robot.js` | ` ```kv-robot ` |
| Tea game (steps given in the wrong order; drag to reorder; a kitchen robot does each step literally) | `js/kit/tea.js` | ` ```kv-tea ` |
| Mission Control (Mars rover in 3D: four missions unlock the definition of programming; Parsons ordering, plain English failing, predict-then-observe under a signal delay; ends with the player's program in Python) | `js/kit/rover.js`, `js/kit/rover/` | ` ```kv-rover ` |
| Tooltips for the whole app (any `title` becomes a designed tooltip) | `js/overlays/tooltip.js` | — |
| Questions and answers (no code) | `js/kit/predict.js` | ` ```kv-quiz ` |
| Quick look panel for linked words (`[[word]]`), with "currently unavailable" for missing topics | `js/overlays/peek.js` | — |
| Underlined words: dotted underline, hover meaning, word card beside the word, "See it", Words list; one shared word list (draft, owner reviews) | `js/data/glossary.js`, `js/overlays/words.js` | tests/glossary.test.js |
| Language switch: English / Telugish (top bar), one { en, te } table per screen, game re-renders in place | `js/core/i18n.js`, `js/kit/rover/strings.js` | tests/i18n.test.js |
| Registry | `js/kit/blocks.js` | — |

Block options go on the first lines: `#! title: …`, `#! inputs: Ravi | 19`.

Lesson callouts: `> [!analogy]`, `> [!mistake]`, `> [!recap]`, `> [!interview]`, `> [!exam]`.

## Rules for every lesson (from the owner's review)

- **Plain words only.** State the idea in one short sentence with a clear conclusion. No selling sentences ("watch your code come alive").
- **Every key sentence gets a picture or a game right under it**, so it is remembered by doing, then questions and answers.
- **Nothing plays by itself.** The student clicks; a pulsing button and a caption say what to click next.
- **Picture, playground or game on the left; code on the right.**
- **Hover text** on every part that can be named.
- **Link words** with `[[...]]` so the quick look panel can explain them, even if the topic doesn't exist yet.
- Collapse and expand: side panels and the notes tree in Docs, modules on the course map.

## Explain: teach like a good video, but interactive

Explain (the guided walk-through in the Mars game, `js/kit/rover/ideas.js` + `IDEA` in `js/kit/rover/teach.js`) runs in three acts: **the idea** (taught on the real 3D rover), **where it is on screen** (the pointer tour), **your turn** (three plain steps). The idea act follows what research on multimedia learning and on the best teaching products says keeps learners watching and learning:

- **Hook with a problem, not a definition.** Open with two big lines that pose a problem ("Our rover won't move. Can you fix it?") in the first seconds (Brilliant asks before it explains; 3Blue1Brown starts with why anyone would care).
- **Let them guess before any answer.** A guess (any answer goes on, each gets its own reply), then the reveal.
- **Voice + moving pictures; only the key word on screen.** No paragraph to read while the voice reads it (Mayer's redundancy principle). One key word per idea animates in when the voice says it (signalling), then settles into a corner. Subtitles are a toggle, off by default, on automatically when a line has no recording.
- **Show it on the real thing.** The 3D rover does each instruction, with camera shots (close, follow, wide) and sound.
- **Predict, then check.** Tap the square where the rover will stop; it drives there (or not) and says why; try again until right.
- **Nothing extra.** Every motion carries the idea; anything decorative or repeated is cut (coherence).
- Scenes never solve the mission (`tests/rover.test.js` checks this, that every prediction's answer is where the rover really stops, and that each key word is in its line).

## Milestones

**M1 — Foundation (done)**
- Learn route, course map, lesson page with tabs, lesson strip, progress (this browser).
- Kit: Pyodide + tracer, 3D memory scene, editor, Live Lab, watch scenes, predict.
- Content: Module 0 (4 lessons) and Module 1 (6 lessons), drafted for review.

**M2 — Polish and the computer view**
- **Computer view** in the memory scene: zoom out to CPU, RAM chip and screen (labelled as a simplified model).
- Kit Gallery page (`#/kit`): every piece on its own — later the teacher library.
- Light up completed lessons in the knowledge graph (the roadmap).

**M3 — More interaction patterns**
- Fix-the-bug and drag-to-build blocks.
- Flowchart scene for conditions and loops.
- Recap cards that come back for revision.

**Placeholders (shown as "coming soon")**
- Ask — AI tutor (student's own API key).
- Squad — collaborative learning (needs accounts and a backend).
- Placements — interview practice, aptitude, resume, micro projects.
- University exams — syllabus mapping, previous-year questions.
- Regional languages.

## Reviewing a drafted lesson

1. Open it in Learn (`#/learn/…`) and play every lab and predict card.
2. Check facts, wording and the interview answers.
3. Change `status: draft` to `status: published`.
4. Try it with a real beginner and note where they got stuck.
