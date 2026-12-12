---
name: film-studio
description: Make or re-imagine a part of a Knowverse played film the way a patient teacher would, with a team of helper agents doing one job each (script writer, learner tester, inspiration finder, camera director, voice recorder, frame and pace checkers) while the lead model reviews the learnings, decides and builds. Use whenever a film part is planned, rewritten or re-imagined, or the owner says learners won't understand it, it rushes, or it lacks detail or real examples. Start here before make-a-film-part and film-detail-pass.
---

# Film studio

The owner's bar (2026-12-10): "Learners should understand it. Real people teach like that, they
won't rush." Every idea gets explained, shown with something people know (Zomato, Uber, Rapido,
Amazon, Flipkart), and given room; a curious learner can open any part of the picture to go deeper.
One part at a time, one idea at a time, quality over speed. Don't limit yourself to the current code.

## 0. Review the learnings first (every time, before any work)

Read, and say in one line which rows apply to this part:
- `docs/making-played-lessons.md` §1 (the owner's standard) and §6 (every mistake we made).
- `docs/writing-notes-and-lessons.md` (words), `docs/telugu-style-guide.md` §1b (Telugish).
- The memory notes on films (2D motion graphics, describe before designing, nothing over the film,
  details step by step, playful visual metaphors, fact-check before writing).
If a learning is missing a rule you needed, add it at the end (step 9).

## The team

| Step | Who (agent) | Model | Gives back |
|---|---|---|---|
| Words | `lesson-script-writer` | Sonnet | learner questions, the spoken line, the look-closer tree, note changes |
| Check the words | `learner-tester` | Haiku | where a beginner gets lost, bored or curious |
| Pictures people know | `film-idea-finder` | Sonnet | everyday moments and real app examples per idea |
| Camera | `film-camera-director` | Sonnet | shot list, eye path, where look-closer hints sit |
| Voice | `film-voice-recorder` | Haiku | recorded clips and their scores |
| Frames | `film-frame-checker` | Haiku | what looks off in still frames |
| Timing | `film-pace-checker` | Haiku | dead, crowded or off-word moments |
| Lead | you | top model | reviews learnings, decides, writes Telugish (`write-telugish`), builds (`make-a-film-part`, `film-detail-pass`) |

Run helpers that don't depend on each other in parallel. Helpers are cheap and sometimes wrong: judge
every finding against the plan, and say which you set aside and why.

## The order for one part

1. **Words.** Script writer, then learner tester on its draft; repeat until nothing "blocks" the
   learner. The film speaks the note's words, so new sentences go into the note too (status stays
   draft).
2. **Owner OK on the words** (English line, look-closer tree, note changes). Nothing is drawn yet.
3. **Telugish** with the `write-telugish` skill.
4. **Voice**: the voice recorder records both; rewrite any sentence whose best take is over 10%.
5. **Inspiration**: the idea finder per idea, in parallel.
6. **Camera**: the camera director turns words + inspiration into a shot plan. Show the owner the
   plan (shots, look-closer hints and where they sit) and wait for an OK.
7. **Build one idea at a time** (`make-a-film-part`), showing frames after each.
8. **Check**: frame and pace checkers, then `film-detail-pass` until clean; `npm run check`.
9. **Update the learnings**: a row in §6 for each new kind of mistake, a line in the skill whose step
   was missed, a memory note for any new owner direction.

## Look-closer moments

A curious learner can open a thing in the picture (a colleague's screen, the broken laptop) to hear
one level more, the way a teacher answers "what's that?" without derailing the class.
- The hint is the thing itself softly glowing or pulsing *inside the picture*, appearing only after
  the voice finishes that idea; no button or badge on top of the film (memory: nothing over the
  film). Tell the owner where hints sit before building them.
- Opening one pauses the main film, the camera pushes into that thing, a short voiced moment plays,
  then the camera returns exactly where it was and the main film carries on. At most two levels deep.
- The main film must make sense without opening anything.
- How to build one (player, data, voice, checks): `docs/making-played-lessons.md` §6b. Moment words go
  through the same steps as the main line (learner tester, owner OK, Telugish, voice score).
- Pair Telugu timing words only where both languages say them in the same order, and print where each
  pair lands before drawing; anything on the film clock must finish before a waiting point.
