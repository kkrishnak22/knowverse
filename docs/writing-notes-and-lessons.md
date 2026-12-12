# Content standard

`docs/code-rules.md` is the bar for code. This is the bar for what students read. A page is not
"done" until it meets every point below and the owner has approved it (`status: published`).

The reference page is **What is a program?** (`notes/programming/python/what-is-a-program.md`
and its Telugish version `what-is-a-program.te.md`). When in doubt, copy its shape.

## 1. Truth first

- Every fact is one we are sure of. If a fact is not common knowledge, check it against an
  official source (python.org docs, the ServiceNow docs) before writing it.
- Code in a lesson must run and print exactly what the lesson says it prints.
- Keep `status: draft` until the owner has read and approved the page.

## 2. Plain words

- One idea per sentence. State it, then show it. No selling lines ("watch your code come alive").
- Bold the word being defined the first time it appears.
- Short paragraphs: three sentences at most.
- **Whole sentences, never shorthand.** Write "When the condition and the action are simple, use the
  Condition Builder", not "Simple condition and simple action: use the Condition Builder". A
  "label: answer" fragment has to be read twice to find the idea. This holds in recaps, lists,
  the Q&A and the "in short" line too. A list item can start with a bold label, but then it is
  a full sentence ("**Code last.** Write a script only when the first two can't do the job.").
  It holds for plans shown to the owner as well: a film plan shows the real spoken lines, written
  as the voice will say them, never a short summary ("Companies try a change safely first" means
  nothing to a reader; only the line the voice will really say can be judged).
- **A fix is for the whole course, not one line.** When the owner points out one bad sentence, the
  same habit is almost always on other pages and in the film's spoken lines. Go through every note
  of the course, its Telugish, its Q&A and the film narration, and fix them all in one go.
- **Colour that helps reading.** The page colours bold words for you: a paragraph's or list item's
  bold opening is blue, a bold word being explained is amber. Use `**words**{.go}`, `{.wait}` and
  `{.stop}` (green, amber, red) only where the meaning is safe, careful or risky, like ServiceNow's
  "no code first, low code next, code last". Don't bold words just to add colour.
- **Say what it is, not what it looks like.** Name the idea ("configuration", ServiceNow's own word
  for setting things up with its built-in tools), not one control on the screen ("menus"). A screen
  word sounds narrow and is often wrong for the other cases.
- Language must never be the barrier. Write the way you would explain it to a friend: short
  sentences, everyday words, no long chains of clauses.
- Answer **why** before **how**. Every rule or advice comes with its reason, made concrete: not
  "scripts are hard to maintain" but "scripts grow from one to a hundred, and after every upgrade
  someone must check all of them". The reason is what makes it easy to remember.
- Make it something you can picture: a small example with real names ("send every Hardware
  incident to the Hardware team"), a number ("imagine 500 scripts"), or an order of steps
  ("no code first, then low code, then code").

## 3. A thing to try under every key sentence

Each key sentence gets a picture, a lab or a question right under it, so it is learnt by doing:

| Kit block | Use it for |
|---|---|
| `kv-machine` | Watching the computer run lines one at a time |
| `kv-lab` | Changing real Python and watching memory change |
| `kv-predict` | "What happens when this runs?" before the student runs it |
| `kv-robot`, `kv-tea`, `kv-rover` | Ordering and planning instructions as a game |

Nothing plays by itself: the student clicks, and a caption says what to click next.

## 4. The lesson shape

The intro (before the first `##`) holds the main interactive picture and one line on how to use
it. Then the tabs, with these exact headings in every language:

- `## See`: the idea, an analogy (`> [!analogy]`) and the common wrong idea (`> [!mistake]`).
- `## Play`: two to four things to try, ending with at least one `kv-predict`.
- `## Remember`: a one-breath recap (`> [!recap]`) and three short bullets. **Leave it out when the
  note has a `## Questions` section**: the Q&A tab already gives the page in short and its answers,
  so a recap only makes the note longer.
- `## Explain`: how to answer it in an interview (`> [!interview]`), plus one likely follow-up.
- `## Exam`: (when ready) 2-mark and 10-mark answers.

## 5. Words a beginner may not know

- Every such word is in `app/notes/word-meanings.js` with an English and a Telugish meaning. Lesson text is
  underlined automatically wherever a glossary word appears (once per lesson).
- Link other topics with `[[Topic]]` (or `[[Topic|label]]`) so Quick look can explain them.

## 6. Telugish

- Every page gets a Telugish version next to it: `<name>.te.md`, with `title` and `description`
  in its frontmatter and the translated body.
- Telugish is Telugu written in English letters, the way people talk: keep the English tech words
  students will meet (program, loop, variable, Run). Never translate code, output or error names.
- Keep the same `##` headings (See, Play, …) and the same lesson blocks in the same order, with the
  code unchanged. `tests/i18n.test.js` fails if a translation drifts from its English page.
- Telugish is drafted by Claude and reviewed by the owner, like everything else.

## 7. The word check (every page, every time)

Write for a reader who has **never used the product**: a student who has never seen ServiceNow does
not know what an upgrade, an instance, a record or a field is. One unknown word and the whole
paragraph is lost. So before a page is done:

1. Read it as that student and list every word they might not know: product words (instance,
   upgrade, record, field, incident), tech words (debug, script, low code) and words that only
   seem everyday (release, version, platform).
2. Put each one in `app/notes/word-meanings.js`: the page underlines it and shows its meaning on
   hover, everywhere it appears. **Never add a separate "words we will use" list**: it only makes
   the page longer. Explain a word in the text itself only when the reasoning needs it (an
   upgrade is "like your phone getting a new Android version"), and then in the same sentence.
3. When a reason depends on how something works, explain how it works first. "Upgrades break
   scripts" means nothing until the page has said what an upgrade is and what it does.
4. Check every word is in `app/notes/word-meanings.js` (English and Telugish). A word that only
   appears inside `code` is not underlined, so if its meaning matters, put it in the hover text of
   a word nearby (as the meaning of *field* explains "Assignment group").

## 8. Simple, but never wrong

- Simpler words must not turn a fact into a false one. "After an upgrade your code is no longer
  valid" is wrong; "most scripts keep working, but a script can break if it uses something the new
  version changed" is right, and just as easy to read.
- Check every reason against an official source (the ServiceNow docs, python.org) before writing
  it, not after. Note what was checked in the page's review.

## Checklist for a page

- [ ] Every fact checked against an official source; every code sample runs as described
- [ ] Word check done: every word a newcomer may not know is in the word list (no separate word lists on the page)
- [ ] Every line, the recap and Q&A included, is a whole sentence, not a "label: answer" fragment
- [ ] One thing to try under each key sentence
- [ ] A "your turn" exercise asks for every step the demo just showed (the condition and the action)
- [ ] The same fix made on every page of the course and in the film's spoken lines
- [ ] See / Play / Explain filled in (Remember too, only when the note has no Questions)
- [ ] New words added to `app/notes/word-meanings.js` (English and Telugish)
- [ ] `<name>.te.md` written and `npm run check` passes
- [ ] Owner approved → `status: published`
