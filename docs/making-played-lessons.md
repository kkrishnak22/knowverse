# Making played lessons (voice + motion graphics)

A "played" lesson is a note turned into a short film: a voice reads the note sentence by sentence,
captions show each word as it is spoken, and pictures move on the spoken words. The first one is
"Before you script" (ServiceNow → Scripting), built as a design mockup in `docs/mockups/v3/`.

This page keeps everything learned while making it (December 2026), so the next one starts here.
`docs/writing-notes-and-lessons.md` still governs the words; this page covers turning them into a film.

## 1. What the owner asked for, in their words (the standard)

- **The film must teach as clearly as the note.** "Since the content is so good on notes we cannot
  compromise on this playable content." Every sentence of the note is spoken, word for word.
- **Not what a common AI tool makes.** No easy way out: creative, complex to build, real
  video-editor quality. Step by step, quality over speed, one thing at a time.
- **Don't limit yourself to the existing code.** Research outside it: YouTube explainers, authentic
  sites, papers. "Don't take inspiration from current code."
- **Pictures people can read in the moment.** A robot holding a file, a van of fixes: rejected.
  "Nobody can imagine or interpret that in that moment." Use common, relatable things.
- **Connect the dots.** When a new idea is introduced (instance), show why it matters for what
  comes next (scripts live inside it, so when it changes, they change). A developer fills the gap
  in their head; a beginner can't.
- **Explain what people might not know.** "People won't understand what an upgrade is." Never
  assume a word: explain it where it first appears (word check, writing standard §7).
- **Real examples.** Real web addresses (`acme.service-now.com`), real release names (Xanadu,
  Yokohama, Zurich), the real ServiceNow screen.
- **Captions like Insta and YouTube.** The full sentence appears a few words at a time, the word
  being spoken is bigger and brighter, then the phrase leaves for the next one.
- **Every word audible.** Sentence endings were too quiet once; that is a bug.
- **Free, local voices only.** No paid services.
- **Telugu must flow "like butter".** Research every word the voice is asked to say.

## 2. Pictures: how to choose them

1. **Research first.** Look at how good explainers picture the idea (Kurzgesagt, 3Blue1Brown,
   Fireship, product explainers), and at what the idea really is (official docs, community posts).
   For "Before you script" that found: game mods break after updates because they hook into code
   the update changes; ServiceNow's "skipped records" are exactly "you changed it, so the upgrade
   leaves it alone and someone reviews it by hand".
2. **Start with the real thing when it is easy to read.** Beat 1 shows a ServiceNow script editor
   typing a script, then the script deleting itself on "avoid it".
3. **One running everyday picture (a metaphor ladder).** Everyday picture → one layer closer →
   the real system, and say where the comparison stops. "Before you script" uses a gated villa
   community: ServiceNow is the builder, each villa is one company's instance, the nameplate is its
   web address, the renovation is the upgrade, new locks are security fixes, catalogue furniture
   is a rule picked from menus, wiring done by hand is a script, a builder's wardrobe the family
   painted is a skipped record. Beat 13 says "Now the real ServiceNow screen" and switches over.
4. **Cut what doesn't carry the idea** (Mayer's coherence principle: extra pictures hurt learning,
   18 of 19 tests). No decoration, no symbol that needs explaining.
5. **Describe the plan in words and get an OK before drawing** (it is cheaper to change a sentence).

## 3. Motion: what gives the video-editor feel

- **One continuous world and a camera**, never slides. The camera flies, dives into a window,
  whips (fast pan with motion blur), match-cuts (the villa's version plate becomes the phone).
- **The voice sets the timing** (Kurzgesagt's way). Every cue fires on a spoken word:
  `[when, piece, change, seconds, ease]` with `when` = a word, `word#2`, `word+0.3`, `end-1` or seconds.
- **Everything is worked out from the clock alone**, so pausing, scrubbing and jumping always look right.
- **Motion blur from how fast the screen moves**, not from zoom alone; blur only above a threshold.
- **Pop, drop, ripple, shake, flash**, used on the word they belong to, sparingly.
- **Captions**: chunks of up to 4 words, broken at punctuation or a pause; the spoken word scales
  up; key words turn yellow; spoken spellings join back into written ones
  ("acme dot service now dot com" → `acme.service-now.com`).
- **Nothing moves while paused.** No endless CSS animations (a blinking caret kept the screen busy).

## 4. Voice: English

- **Kokoro-82M, voice `af_heart`** (Apache-2.0), the rover game's voice. It gives every word's
  start and end, which drives the captions and cues (`beat-N.words.json`).
- **Even out every clip** (`tools/voice/even_out_voice.py`): a gentle compressor so quiet words
  (sentence endings) are as easy to hear as loud ones, then about −18 dB, then a soft limiter. This
  fixed "some parts not audible": the quietest word went from 15.6 dB to at most 8 dB below average.
- **The film follows the voice**, never the other way round. Seeking the audio to catch up with the
  film made it skip words.
- **Load clips whole (as blobs)** before playing: a plain file server can't seek inside an MP3, so
  jumping to a beat started the voice at 0.
- Write numbers and web addresses the way they are said; captions join them back.

## 5. Voice: Telugu (Telugish)

Write the lines by `docs/telugu-style-guide.md` first: natural Telugu, English tech words kept with
the word list's spelling. The recorder refuses a film whose Telugu does not match its captions.

The Telugish film shows Telugish captions (English letters, from the `.te.md` note) and plays a
Telugu voice. Recorded with `npm run film-voice -- <film> --te` (`tools/voice/record-film-telugu.py`); the beats are in the film's `beats-telugish.js`.

**Model (since 2026-12-09).** **Indic Tiny TTS Telugu** (`sulabhkatiyar/indic-tiny-tts-telugu`),
the **female** voice. The owner listened and chose it; it records a beat in seconds instead of
minutes. Its settings are the owner's pick by ear and stay as they are: 20 steps, temperature 0.5,
speed 0.95 (the model's own defaults are 4, 0.667 and 1.0). Its weights are CC-BY-4.0: whoever
shares the audio must credit the model and the AI4Bharat Rasa dataset it was trained on (see
`docs/voice-choice.md`). Every beat of a film uses the same voice: never mix models in one film.

**Earlier model.** AI4Bharat **Indic Parler-TTS**, speaker **Lalitha** (Apache-2.0), still used
by the rover game and still available with `--model parler`. Its notes below (the description)
apply only to it. Considered and left out: Indic-Speak (3B parameters, too big for our 4 GB card,
and a licence that limits hosting), Sarvam Bulbul (paid).

**Writing what the voice reads (`say`), and why:**
- **Telugu script, never English letters.** The model is trained on Telugu script. Research on a
  similar Indic model found English letters inside Telugu text are silently dropped; writing them in
  Telugu script cut the mistakes on mixed Telugu-English from about 80% to 14% of words.
- **English tech words in Telugu script, the way a Telugu speaker says them**: సర్వీస్‌నౌ, అప్‌గ్రేడ్,
  స్క్రిప్ట్, ఇన్‌స్టెన్స్, వెర్షన్, ఫిక్సెస్. Join a word's parts with the zero-width non-joiner (as in
  సర్వీస్‌నౌ) so it stays one word.
- **Spoken Telugu, not book Telugu**: చెయ్యండి, ఉంటుంది, అవ్వొచ్చు (not చేయును).
- **Numbers as words** (500 → ఐదు వందల); captions join them back to "500".
- **Commas where a speaker breathes**: the model card says punctuation controls the pauses.
- **One Telugu word for each caption word**, in the same order, so word n of the voice times word n
  of the caption. The recorder refuses a beat whose counts differ.
- **Never a sentence under five words on its own**: the model garbles very short text ("ఇప్పుడు మీ
  టర్న్." alone came back 57–79% wrong). The recorder joins it to the next sentence with a comma.
- **The description**: names the speaker (so every sentence keeps the same voice), "slightly
  expressive", "moderate speed", and "very clear audio" (the model card's words for best quality).
  Emotion words are not used: the card says Telugu emotion prompts are untested.

**How "butter" is made, step by step:**
1. Each sentence is recorded on its own (the model drifts on long text), three times with different seeds.
2. A Telugu speech recogniser (`swechatelangana/swecha-gonthuka-asr`, AGPL, used only on this
   computer, never shipped) listens to every take. Fewest letters wrong wins; among takes within 3
   points of the best, the one whose pace is nearest the beat's usual pace wins, so no sentence
   rushes or drags next to its neighbours.
3. Silence the model leaves at either end is cut; sentences are joined with set pauses (0.32 s after
   a full stop, 0.40 s after a question), 8 ms fades so no join clicks; then the clip is evened out.
4. The recogniser lines the script's letters up with the finished clip (forced alignment, torchaudio)
   and gives every word its start and end, for the captions.
5. `voice/te/report.json` keeps every take's score and what the recogniser heard. **A sentence whose
   best take is over 20% wrong gets rewritten and recorded again** (takes are cached in
   `.voice-takes/`, so only changed sentences are recorded).
6. **The owner listens.** Scores catch wrong words; only ears judge flow.

**Pictures in Telugu.** The scenes fire on English words. Each Telugu beat lists `same` pairs
([English cue word, Telugish word]); the engine moves each cue to the matching Telugu moment and
stretches the time between pairs, so pictures still land on the spoken word.

## 6. Mistakes we made, so they don't come back

| Mistake | Fix |
|---|---|
| Invented symbols (robot with a file, van of fixes) | Research, then everyday pictures and the real screen |
| Pictures from the existing code's style | Look outside the codebase first |
| A new idea with no "why it matters next" | Connect each beat to the next one out loud |
| Browser robot voice as a stand-in | Always the real local voices |
| Quiet sentence endings | Even out every clip |
| Film seeking the audio to catch up | The film follows the voice |
| Voice started at 0 after a jump | Load clips whole |
| Pieces from one scene showing in another | Every piece starts hidden or off-stage; scenes teleport pieces at their start |
| Labels cut off or under the captions | Walk every beat at 1366×768 (`at(beat, seconds)` in the console, `?timer` in the slow test pane) |
| A blinking caret kept the screen busy | Nothing animates forever |
| Year counter showed "2,026" | Counters use plain numbers |
| One office picture held for 15 seconds while the voice talked about browsers, laptops, IT and servers (part 1 of "What is an instance") | Every idea the voice says gets its own picture change; screens show different real pages; servers are shown as servers. Skill: `make-a-film-part` |
| Telugu lines that only swapped English words for Telugu ones | `docs/telugu-style-guide.md` §1b and the `write-telugish` skill |
| A cue on "You" fired on an earlier "you" (cue words ignore case, so the install shot never came) | When a cue word is said more than once in the beat, write which one: `'You#2'`, and the Telugu pair too (`'Meeru#2'`); look at a frame of every shot |
| Office screens showed different pages, but their words were too small to read in the 1.5 s the office is on screen, so they still looked alike | A screen seen small must differ by **shape** (a list, a card grid, timeline bars, a big Approve button, a page of text), not by its words; words only on screens the camera is close to |
| People typing, seen from behind, looked like they had their hands behind their heads, all in the same pose | Each person does a different, readable action (on a call, sipping tea, pointing at a colleague's screen); check every pose in a still frame |
| Things cut by the picture's edge, or laptops floating with no desk after a shake | Look at a frame of every shot, including mid-shake; keep what matters inside the picture with a margin |
| A change that tells the story (Approved, Requested) was small text on a small screen, invisible in the wide shot | In a wide shot, story changes are big colour changes (a whole row or button turns green), plus one large sign like a phone's tick |
| The camera was still pulling back when the key click happened, so it played blurred | The camera settles before anything that matters happens; check the cue times with `tools/film-second-by-second.mjs` |
| A hand on a mouse, seen from behind, read as a wave; front-row plants hid back-row people | Show clicks as a cursor on the screen; leave props off a desk when they would hide someone behind it |
| "An app for work", "like any website", "stops working" said without showing what work, which websites, what breaks; learners were left curious | Every sentence answers the learner's next question with a concrete example (Asha needs a laptop; Zomato, Amazon, Flipkart; won't switch on, Wi-Fi drops, too slow); the rest goes into look-closer moments. Run the `learner-tester` on every script |
| Called ServiceNow "software", then said "you never installed anything": a beginner thinks software means installing | Check each script for words that clash with a later claim; say "a website" for what you open in a browser |
| The voice said "you" while the picture showed a named person | Name the person in the words when the picture shows them ("Take Asha…") |
| Telugu put a word in a different place from English ("website" last in its sentence), so a move tied to it landed late in Telugu and ran into the next cut | Pair only words that sit in the same order in both languages; check where each pair lands (`momentOf` on both word files) before drawing |
| A glow meant to breathe three times was still breathing when the film stopped to wait, so it froze half lit | Anything on the film clock must finish before a waiting point: the clock stands still while the film waits |
| A warm hint glow on a screen stayed on inside the look-closer moment and washed the page yellow | A moment hides the hints of the thing it opens (coming back brings them back) |
| A look-closer moment's captions ran but its voice stayed silent: right after a download the browser reports a recording's length as 0, and the moment only played when the time was under that length | Treat a length of 0 as "not known yet" and play anyway (the main film already did); listen to every new kind of playback in the real player, not only the captions |
| Every office screen showed ServiceNow, so a beginner could think a company works only in ServiceNow (owner, 2026-12-10) | Show the other work apps too (mail, chat, a spreadsheet, drawn plainly with no brand), and let people switch to ServiceNow on the word that says they need something; the agents whose job is the requests stay in it |
| A data-centre rack said amazon.service-now.com and a laptop said zudio.service-now.com, but neither company is a confirmed ServiceNow customer, and real instance names don't always match the company | Use made-up company names in addresses (acme…); name real customers only from ServiceNow's own customer stories, as plain text with no logo or address |
| Inside a look-closer moment the play button showed ▶ while it played, the clock stood at the film's time, the last caption stayed on after the end, and nothing said what to do next (owner, 2026-12-10) | A moment shows its own time and play state in the bar; at its end the words leave the picture and the bar says the next step ("Tap the glowing ‘All items’…, or go back" / "That’s all here. Go back") with Back lit blue. Play every moment to its end and back in the real player |
| Up close, the IT person's screen (back row) was half hidden behind Asha's monitor (front row); in the wide shot the tap areas of whole desks overlapped | Before a back-row screen gets a moment, check its close-up for anything in front of it; tap areas are the screens (`<id>-app`), never the whole desk |
| A Telugu sentence scored 19% though the voice said it right: the check hears "raise" as రైజ్ and we had written రెయిజ్ | When a take's "heard" text matches the words, fix the spelling in `word-list.tsv` to the usual one instead of rewriting the sentence |
| The approved script compared approving a request to "approving a payment request on a UPI app", but UPI stopped person-to-person payment requests on 1 October 2025 (NPCI) | Fact-check every everyday-app comparison for how the app works today, not only the ServiceNow facts; prefer a comparison that won't change (a food order waiting for the restaurant to accept it) |
| A sign's second line was 8 px wider than the sign, and a push-in on the seven-screen office always cut an edge screen; looking at frames missed both, `?film-check` found them | Run `?film-check` in both languages for every part; in a room wider than the picture, frame the whole room or move to one thing, not halfway |
| Blinking lights and typing were timed in plain English seconds, so in Telugu they ran in the wrong shot | Time repeating moves from a spoken word with `startingOn(word, cues)` (scenes-office-life.js), never with English seconds |
| Three more screens joined the waiting glows, and the last ones' breaths now ended after the cue that put the glows out, so two screens glowed again during the next shot | When a staggered list grows, check its last item still finishes before the next cue that undoes it, in the slower language too |
| The IT person in the close-up (blue shirt, black headset) looked nothing like the IT person at desk c1 in the office, so learners would meet two different people | One person looks the same (hair, shirt, headset) in every place the film shows them; check every place a named person appears |
| A loading spinner stopped turning while it was still in the picture next to the phone, which reads as fixed | Anything that keeps going (a spinner, blinking lights) runs until the camera has left it in the slower language too, not just until the next word |
| Server racks side by side listed the same company names one row apart, so the picture read as copy-paste | Repeated labels get a different order per copy (a different step through the list), and a frame of the close-up is checked for neighbours in step |
| The change manager's pointing arm, fine in the wide office, covered half her calendar in the close-up | Look at every close-up for the person's own body: an arm or head over the screen comes down (fades) while the moment plays, and Back brings it back |
| A web search shown on a work screen kept the ServiceNow header and menu around it, so it read as ServiceNow's own search | A picture of another app covers the whole screen, with its own tab, so it reads as a different place |
| A row under the film bar had no room (the bar has a fixed height), and growing it would make the picture jump | While the film waits, the look-closer words and buttons take the place of the part's name in the bar, with a fade |
| Part 2's first plan gave every friend group its own server, a night-sky game and a "You" in the chat list, while the words say many worlds run on the company's servers and the film is about Priya in daytime | Before drawing a part, list what the earlier parts already showed (people, colours, time of day, who holds what) and what the words claim (one world per server or many); every new picture follows both, and an older part that now disagrees is written down to fix next |
| The Telugu pairs first matched "picks" with "phone", but Telugu says "friends tho … aadadaniki phone": friends come before the phone, so the friend list would have popped before the phone was up | Print the Telugu word times before choosing pairs; a cue that follows a word in English pairs with the Telugu word in the same place in the sentence, never with a word that comes earlier |
| The friends' ring in a look-closer moment never showed: it was drawn TINY (size 0) and only faded in with show(), and it was a pale fill on dark glass | A TINY piece comes in with pop() (size and fade); a HIDDEN one with show(). Anything that marks people on a dark picture gets a bright outline, not only a see-through fill; look at a frame of every moment while it plays, not just its first picture |
| Parts 3 and 4 were an early sample ("your world", a night sky, a server under each world) and still played after part 2 had changed the story to Priya, daytime and many worlds on shared computers | When a part changes who the story follows or how the world works, read every later part's words and pictures the same day and bring them in line (words, voice, people, colours, time of day) before calling the part done |
| The note and part 5 still used zudio.service-now.com and "Google and Zudio" after the owner's rule (made-up names in addresses) had been applied to part 1 only | When a rule changes an example, search every note, its Telugish, every film's words and pictures for the old example (`grep -ri`) and change them all in the same pass |

## 6b. Look-closer moments

A part can stop at a **waiting point**, where things in the picture glow and the learner can tap one
to see a short voiced moment about it, the way Scrimba lets you stop and look (owner's ask,
2026-12-10). The main film must make sense without opening anything.

- **Where**: a `['word', 'wait', { spots: 'group' }]` cue in the part's scene (add `hint: { en, te }` when the glowing things are not screens, so the bar names them). The film stops there; the
  bar shows "Tap a glowing screen to look closer" and Carry on (or Space). Nothing is put over the picture:
  the tap targets are see-through buttons over the glowing things (a ring shows only for the keyboard).
- **What**: the film's `lookCloser` (group → `[{ piece, moment, label }]`) and `moments`
  (`moments-english.js`, `moments-telugish.js`, `moments-scenes.js` in the film's folder).
- **How it plays** (`film-look-closer.js`, `film-moment.js`): the film's picture stays as it was; the
  moment's cues carry on from there (usually the camera pushes into the thing) with its own voice and
  captions. Back (or Esc) moves every piece the moment touched, and the camera, back to exactly where it
  was. A moment can have its own waiting point, one level deeper; two levels at most.
- **The glow**: drawn as a piece of the film (`<id>-hint`) and breathed by the scene three times, ending
  before the waiting point, then steady.
- **Voice**: `npm run film-voice -- <film> moments [id]` (and `--te`), files `moment-<id>.mp3`.
- **Checks**: `tests/played-film.test.js` checks every spot opens a moment that exists and every moment's
  cue words are spoken in both languages; `tests/telugu-spelling.test.js` checks the moments' Telugu.

## 7. Checking a film

- `?film-check=<film>` (add `&film-check-language=te`, or `&from=48&to=75` for one part) steps through the film and lists every word cut off by the picture's edge while the camera holds still, spilling out of its sign, or covered by another piece. Run it in both languages before looking at frames; each line it reports is a real mistake or a framing choice to justify. It found a sign too narrow for its words that frame-by-frame looking had missed. A small local vision model (gemma3:4b) was tried for this job and was not reliable.
- `?timer` makes the slow test pane run (16 ms steps instead of screen frames).
- In the console: `at(b, t)` = `jumpTo(film.beats[b-1].start + t)`; screenshot each beat's key moments.
- Paused screen: count changes for 2 s with a watcher; it must be 0.
- Real speed and the real sound can only be judged in a normal browser, by ear. Say so in every report.

## 8. How it joins the real site

The film does not replace the note. Reading stays the main way; the film is a second way in, on the
same Documentation page (`#/note/…`). Look-and-feel mockup over the real pages: `docs/mockups/film-on-note-pages.html` (open it
from the site's server, http://localhost:3000/docs/mockups/film-on-note-pages.html).

**Where, page by page** (hub → category → topic → subtopic):

| Page | What it gets |
|---|---|
| **Category (Scripting), `#/note/servicenow/scripting/scripting`** | **The film** (owner's choice, 2026-12-09): a poster card (16:9, at most 720 px wide) right under the title, description and tags, above "Description": "Watch first: Before you script · 4 min". |
| Topic, `#/note/servicenow/scripting/before-you-script` | A slim "▶ Watch this topic · 4 min" chip under its tags, opening the same film. |
| Subtopic, `#/note/servicenow/scripting/avoid-scripting-with-the-condition-builder` | A slim "▶ Watch this part (0:30)" chip under its tags. It opens the same film at beat 13, "The Condition Builder". It gets its own film later. |
| Learn, the lesson's level | The same film as the Explain chapter. |

A film covers one topic: its beats follow the topic note, and the last beats may come from its
first subtopic (as "Before you script" does with the Condition Builder).

**How it behaves:**
1. **Poster card**: a still frame of beat 1 (the script editor), "▶ Watch · 4 min", and the
   language shown in the note (EN or Telugish). Nothing heavy loads and nothing moves until the
   click (quality checklist: nothing heavy before a click).
2. **Click ▶**: the card grows into a theatre over everything under the site's top bar, with the
   shared camera motion, never a snap. Inside is the same player as the mockup: the sentences on
   the left (the spoken one lit), the film on the right, the controls and chapter strip below.
   On a phone it is full screen.
3. **Esc or ✕**: it shrinks back into the card, at the same place in the note.
4. **Language**: the film follows the site's EN | Telugish switch (`kv-lang-changed`), keeping the beat.

**How it is built (done 2026-12-09):**
1. A lesson block, written in a note as a fence. Card on the Scripting category, chips on the
   topic and the subtopic (the subtopic's starts at part 13):
   ```` ```kv-film ```` then `before-you-script`, `look: card` or `look: chip`, `from: 13`,
   `length: 0:30`. `openTheFilm(where, blockText) → close`, listed in `BLOCK_MAKERS`, so
   Documentation and Learn both show it with no extra code.
2. `app/lesson-blocks/played-film/`, one job per file:
   `played-film.js` (the card and chip), `film-theatre.js` (grows out of them, Esc or ✕ shrinks it
   back), `film-player.js` (sentences, picture, bar; the clock follows the voice, runs on the
   shared `frameLoop`, and stops when paused), `film-sentences.js`, `film-controls.js` (the
   bar under the picture, as wide as it), `film-part-line.js` (the slim line of parts on that bar), the line between
   sentences and picture is the shared `app/shared/panel-divider.js`,
   `film-stage.js` (the 16:9 picture that fits its room), `film-painter.js` (pieces and camera),
   `film-moves.js` (where everything is at time T), `film-timeline.js` (spoken words → cue times,
   the Telugu stretch), `film-captions.js`, `film-loading.js`, `film-block-text.js`,
   `film-words.js`, `all-films.js` (every film with its title), `played-film.css`.
3. `films/before-you-script/`: `film.js` (puts it together), `beats-english.js`,
   `beats-telugish.js`, `scenes.js`, the world in `world.js` + `world-drawing-kit.js` +
   `world-community.js` + `world-rooms.js` + `world-menus-and-advice.js`, and `screen-pieces.js`
   (the editor, the ServiceNow-like screen, the "your turn" check).
4. Voice files beside the film's code, like the rover's: `films/before-you-script/voice/en/` and
   `/te/` (`beat-N.mp3` + `beat-N.words.json`), still recorded with
   `npm run film-voice -- before-you-script` (English) and `... --te` (Telugu), which run
   `tools/voice/record-film-english.py` and `record-film-telugu.py` and write straight into the film's folder.
5. Tests (`tests/played-film.test.js`): every cue word is spoken in its part, the recordings say
   the written words, `te` and `say` have the same word counts, every `same` pair resolves, and
   the clock maths (cue words, stretch, moves, captions, block text).
6. Not done yet: the Explain chapter in Learn (the Scripting notes are not lessons yet; the block
   will work there as soon as they are), text fingerprints on clips, and cuts instead of camera
   flights for reduced motion.

## 9. The first Telugu recording (2026-12-09): results

- **The owner's verdict: the Telugu audio came out "very good".**
- Long sentences: the best take came back 2–9% of letters wrong, almost all spelling variants the
  recogniser prefers (అర్ధం for అర్థం, చేయండి for చెయ్యండి, words run together), not real mistakes.
- Short sentence alone ("ఇప్పుడు మీ టర్న్."): 57–79% wrong in all three takes, which led to the
  "never under five words alone" rule.
- "మెనూస్" comes back as "మేను" and "సర్వీస్‌నౌ" as "సర్వీస్ న": listen to these two words.
- Takes in one beat ran from 11 to 15 letters a second; picking by pace keeps neighbours close.
- Speed on this computer (processor only): about 30–60 s a take, about 2 hours for 14 beats at 3
  takes. The graphics card (4 GB) could make it faster if a CUDA build of torch is installed in
  `.venv-voice-te`. Not needed yet.
- Pictures stayed in sync: beat 1's three new looks landed on మొదట, సర్వీస్‌నౌ and మారుతుందో.

## 10. What we do next, in order

1. **Owner review of the Telugish beats** (`docs/mockups/v3/beats-te.js`, the `te` lines) and a
   listen to all 14 Telugu clips. Mark lines to fix; I rewrite them, and only those sentences
   are recorded again.
2. **Phone layout** of the film in the mockup (stage on top, captions and big buttons below).
3. ~~Build it into the site~~ (done, §8). Still open: the Explain chapter in Learn once the
   Scripting notes become lessons, and reduced-motion cuts.
4. **The next film**: the Condition Builder subtopic on its own, using this page from step 1.

## Sources (read December 2026)

- [Indic Parler-TTS model card](https://huggingface.co/ai4bharat/indic-parler-tts) (speakers, description tips, licence)
- [Praxy Voice, arXiv 2604.25441](https://arxiv.org/html/2604.25441) (English words in native script before synthesis)
- [Swecha Gonthuka Telugu speech recogniser](https://huggingface.co/swechatelangana/swecha-gonthuka-asr)
- [Forced alignment for many languages (torchaudio)](https://docs.pytorch.org/audio/stable/tutorials/forced_alignment_for_multilingual_data_tutorial.html)
- [Simple and effective multi-sentence TTS (Amazon)](https://ar5iv.labs.arxiv.org/html/2206.14643) (why sentences recorded alone can sound disconnected)
- [Skipped updates after an upgrade (ServiceNow Community)](https://www.servicenow.com/community/itsm-blog/don-t-skip-a-review-of-skipped-updates-after-a-version-upgrade/ba-p/2266363)
- `docs/voice-choice.md` for the voice decision and its sources.
