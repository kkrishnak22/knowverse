---
name: write-telugish
description: Write, review or fix Telugish (Telugu in English letters, with English tech words kept) for Knowverse notes (.te.md) and films (beats-telugish.js), and record its Telugu voice. Use whenever Telugish is written or changed, or the owner says a Telugu line sounds translated, wrong or not fluent.
---

# Write Telugish

The rules live in `docs/telugu-style-guide.md`; read it first every time, above all **§1b, the
table of signs a line was translated**. It grows with every correction the owner makes.

## Writing a line

1. Read the English sentence and get the idea, not the words.
2. Say it out loud the way you would tell a colleague at work in Telugu, then write that down.
   Verb last, the describing part before the thing it describes, spoken words ("cheyyandi",
   "untundi"), "meeru" for the student.
3. Check the line against every row of §1b. The usual slips:
   - "daanni" / "daani" (it, its): name the thing again, or split the sentence.
   - "lo evaro" (someone in): "lo nunchi evaraina" (anyone from).
   - "evaro … cheyyali" (someone must): "evaro okaru … cheyyali".
   - an English "which is …" aside or a trailing "with …": its own short sentence, or "andulo … untayi".
   - book words ("salahaa", "nirminchina", "vidhanam"): the everyday word.
4. English tech words stay English, with the one spelling in `tools/telugu/word-list.tsv`; add a
   new word there before using it.

## Films: the voice line

- `te` (caption, English letters) and `say` (Telugu script the voice reads) have the same words in
  the same order; keep `same` timing pairs pointing at words that still exist, in order.
- `npm run check` runs the spelling and real-word checks; fix every complaint.
- Record changed parts only: `npm run film-voice -- <film> --te <part numbers>`.
- Read the per-sentence best scores. **A sentence whose best take stays above about 12% wrong
  gets rewritten, not re-recorded more times** (§5 of the guide: a very short sentence ending on an
  English word is the usual cause; join it to the next with a comma when that is natural).

## After every correction from the owner

Add a row to §1b (translated version, Telugu version, why), save it to memory, and fix the same
pattern everywhere in the course you are working on (now: the ServiceNow course only), not just
the line they pointed at. `tests/telugu-names-the-thing.test.js` guards "daanni"; add a test when
a new slip can be caught by a rule.

Always show Telugu to the owner in English letters with the English meaning beside it: they don't
read Telugu script.
