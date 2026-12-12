---
name: make-a-film-part
description: Draw and animate one part (beat) of a Knowverse played film, the voiced 2D motion-graphics explainers of the ServiceNow notes. Use whenever the owner asks to make, redo or improve a film part, shot or scene, or says a film's picture is boring, static, wrong or doesn't match the words.
---

# Make a film part

The owner's rules are written down; this skill is the order to apply them in, so none is skipped.
Read these first, every time (they change as the owner corrects us):

- `docs/making-played-lessons.md`: the standard (§1), how to choose pictures (§2), motion (§3),
  the mistakes table (§6) and how to check a film (§7).
- Memories: films in 2D motion graphics, describe before designing, playful visual metaphors,
  nothing over the film, picture always matches the words.

## 1. Split the part into shots, one per idea

Take the part's spoken English line and its word times (`voice/en/beat-N.words.json`). Write one
row per idea the voice says. **Every idea gets its own picture change**; a held picture may last
only while one idea is spoken. (Mistake, 2026-12-10: part 1 of "What is an instance" showed one
office picture for 15 seconds while the voice talked about browsers, laptops, IT and servers.)

| Shot | Words it covers (English, with start time) | What we see | What moves, on which word |

For each row ask:
- **Is it the real thing, shown so anyone can read it in a second?** (a laptop screen going black,
  a server rack with "ServiceNow" on its screens). Prefer the real thing; use an everyday picture
  only when the real thing can't be read, and never an invented symbol.
- **Does it vary?** Screens show different real pages (a ticket list, an incident form, a
  dashboard, a catalog), not one picture copied everywhere. People do different things.
- **Is it playful where it can be?** (an "INSTALL" box that bursts, a laptop that sighs out smoke).
- **Does it connect to the next shot?** Prefer camera moves and match cuts inside one continuous
  world (a screen fills the picture and becomes the next scene) over plain cuts.

Research how good explainers show the idea first (search the web; cite what you used).

## 2. Say the plan in words, then build

Show the owner the shot table in plain words before drawing, unless they already approved this
part's shot list (then say which plan you are following). Then build.

## 3. Build it in the film's world

- Drawings are SVG pieces in `app/lesson-blocks/played-film/films/<film>/` (`world-*.js` files,
  each under 300 lines, one place per file, a kit file for shared people and things). Pieces are
  `piece(id, x, y, inner, HIDDEN)` from `film-drawing-basics.js`.
- Cues go in `scenes.js` with the helpers in `film-cue-makers.js` (`pop`, `show`, `hide`, `go`,
  `cam`, `whip`, `cut`, `shake`, `flash`, `arc`, `type`, `stagger`, `scene`). Every cue fires on a
  spoken English word (`'word'`, `'word+0.3'`, `'word#2'`). Cue words ignore case and take the first time the word is said:
  when it is said more than once, write which one (`'You#2'`), in the Telugu pairs too.
- Look: flat vector, soft gradients, no outlines, warm light, a little motion on every held shot
  (typing hands, a slow camera drift, blinking lights that are driven by the film clock).
- Every piece starts hidden or off-stage, so nothing leaks into another part.

## 4. Telugu timing

Add `same` pairs to the part's entry in `beats-telugish.js` for every English word a cue uses, so
the picture lands on the matching Telugu word. Pairs must keep the same order in both languages.

## 5. Check, then show

- Paint key moments with `scratch-preview/moments.html?film=<film>` (`paint(seconds)`; add `te`
  for Telugu) and look at a frame for every shot, in both languages. `timeline.cueWordsMissing`
  must be empty.
- Run the frame checker in both languages: `http://localhost:3000/?film-check=<film>&from=<part start>&to=<part end>` and the same with `&film-check-language=te`. Fix or justify every line it lists (words cut by the edge, spilling out of their box, covered).
- `npm run check` must pass.
- Report with the shot table, frames, and a Quality check line saying what you could not check
  (real speed and sound need the owner's browser and ears). Ask for feedback before the next part.
- Then polish it one shot at a time with the `film-detail-pass` skill (helper agents check frames,
  timing and everyday-app ideas; every element needs a reason).
- When the owner corrects something, add a row to `docs/making-played-lessons.md` §6 and, if it is
  a step people will skip, a line to this skill.
