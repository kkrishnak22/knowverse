---
name: film-detail-pass
description: Polish one shot of a Knowverse played film until every element has a reason, every screen differs, and every second is planned for the viewer, using small helper agents on cheaper models (frame checker, pace checker, idea finder) while the lead model plans and builds. Use after a film part is drawn, or whenever the owner says the details are off, screens repeat, or a shot is not creative or relatable enough.
---

# Film detail pass

`make-a-film-part` gets a part drawn with one picture per idea. This pass makes each shot good: the
owner's bar (2026-12-10) is "each and everything: why add it, how it fits the whole shot; every second
and millisecond planned for the viewer; use things people know from daily life, like shopping, food
delivery and cab apps".

**Work one shot at a time.** Never polish a whole part in one go: plan one shot, show the plan, build
it, check it, then the next.

## Who does what

| Who | Model | Job |
|---|---|---|
| You (lead) | the session's top model | Decide, plan, write the drawings and cues, judge the reports |
| `film-frame-checker` | Haiku | Looks at saved frames, lists everything that looks off |
| `film-pace-checker` | Haiku | Runs `tools/film-second-by-second.mjs`, lists dead, crowded or off-word moments |
| `film-idea-finder` | Sonnet | Finds the everyday app moment (delivery status, cab "driver assigned", UPI tick) that shows the same idea |

The agents live in `.claude/agents/`. If a session started before they existed, it cannot call them by
name yet: start a `general-purpose` agent with `model: haiku` (or `sonnet`) and paste the agent file's
body as the prompt, plus the inputs. Run the three in parallel; each reports back, nothing else.

## Steps for one shot

1. **Save frames** of the shot: in `scratch-preview/moments.html?film=<film>` call `paint(seconds)`
   for its key moments, zoom the film area at full size, and copy the images to
   `scratch-preview/frames/<part>/<seconds>-<shot>-<moment>.png` (never committed).
2. **Send the agents** (in parallel): the frame checker gets the frames and the shot table; the pace
   checker gets the film and beat; the idea finder gets the shot's idea and words.
3. **Element table** (you write it, from the reports and your own look). One row per thing on screen:

   | Element | Why it is there (what idea or feeling) | What the viewer already knows it from | How it joins the rest of the shot | Keep, change or cut |

   Cut anything with no reason. Every screen in a shot shows something different and real for that
   person (a support agent sees a queue, a manager a dashboard, HR a form). Background people do
   different things (one on a call, one reading, one sipping tea), so the place looks lived in.
4. **Second-by-second plan**. For each 0.5 s of the shot: what is said, where the eye should be, what
   moves to lead it there, and why that helps the viewer understand. One main thing moves at a time;
   small life (typing, blinking lights, steam from a cup) keeps held pictures alive.
5. **Show the owner** the element table and the second plan in plain words; wait for an OK.
6. **Build** it, then repeat steps 1-2 on the new frames until the frame checker finds nothing
   serious and the pace checker finds no dead or crowded moment.
   The helpers are cheap, not always right: a frame frozen mid-slide looks "misaligned", a shared
   app header looks "repeated". Judge each finding against the plan before fixing it, and say which
   ones you set aside and why.
7. **Write down what you learned**: a row in `docs/making-played-lessons.md` §6 for each new kind of
   mistake, and a line here if it is a step that gets skipped.

## Relatable, but our own

- Borrow patterns from daily apps: an order status stepping forward, a "driver assigned" card, a
  success tick, a notification sliding down. They make a ServiceNow idea feel familiar.
- Real apps may be named as examples (Zomato, Uber, Rapido, Amazon, Flipkart: the owner asked,
  2026-12-10), as plain text names and web addresses on a page we draw ourselves: never their logo,
  mascot or a copied screen. The real ServiceNow screen stays the main thing.
- Check the real ServiceNow detail before drawing it (`fact-check before writing`).
