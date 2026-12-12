# Choosing the narrator's voice

The lessons are narrated in English and in Telugish. This page records what we need from a voice,
what was researched (December 2026), and how we choose.

## What we need

- **Free and local.** No paid subscriptions. The voice is made on our own computer
  (`npm run voice`, `tools/record-voices.mjs`) and only the finished MP3s go on the site. No
  model ships to students.
- **A licence that allows any use.** Apache-2.0 or MIT. Models whose weights are
  "non-commercial" (CC BY-NC) are out.
- **Runs on our machine.** An NVIDIA GTX 1650 with 4 GB of video memory, or the processor
  alone. Models that need 6 GB or more are out.
- **Sounds like a person explaining to a friend**, not a robot reading. Telugish mixes Telugu
  and English words in one sentence, so the Telugu voice must say English words naturally.

## What we use today

| Language | Model | Licence |
|---|---|---|
| English | Kokoro-82M, voice `af_heart` | Apache-2.0 |
| Telugu, films | Indic Tiny TTS Telugu, voice `female` (since 2026-12-09) | CC-BY-4.0 (credit needed) |
| Telugu, rover game | AI4Bharat Indic Parler-TTS, voice `Lalitha` | Apache-2.0 |

**2026-12-09: the films' Telugu voice changed.** The owner listened to Indic Tiny TTS Telugu and
chose it. Its weights are CC-BY-4.0, which is not one of the two licences in the rule above:
anyone may use it, even commercially, but every place that shares its audio must credit the
model and the AI4Bharat Rasa dataset. Waiting on the owner: widen the rule to "CC-BY with
credit" and add a credit line on the site.

The rover game's Explain walk-through uses Kokoro and Parler (see
`app/lesson-blocks/rover-game/voice/voice.json` and `voice/te/voice.json`).

The Telugu voice reads a Telugu-script version of the Telugish text (`<lesson>.te.voice.txt`),
because Telugu voices cannot read Telugu written in English letters.

## Candidates to test

| Language | Model | Licence | Why it is a candidate |
|---|---|---|---|
| English | Kokoro-82M (today) | Apache-2.0 | The usual pick for English in 2026 reviews; tiny and fast |
| English | Chatterbox | MIT | Ranked the best fully open model on TTS Arena by one review; adds a hidden watermark |
| English | Qwen3-TTS | Apache-2.0 | Recommended by several reviews; check that it fits in 4 GB |
| Telugu | IndicF5 (AI4Bharat) | MIT | Fewest reading mistakes on Telugu in one benchmark; copies the voice of a short reference clip |
| Telugu | Indic Parler-TTS (today) | Apache-2.0 | Good, but slower, and slightly more mistakes than IndicF5 in the same benchmark |

Left out: F5-TTS (non-commercial weights), XTTS-v2 (non-commercial), Orpheus 3B (needs more
memory than we have), Sarvam Bulbul (very good at Telugu and English mixed, but paid only,
with no open weights).

The reviews disagree with each other and most are blogs, so no ranking decides it. **Our ears
decide.**

## How we choose: a listening test

1. Take two beats of a real lesson: one English sentence, and the same sentence in Telugish
   (which mixes in English words such as "upgrade" and "script").
2. Record them with every candidate, using the same text.
3. Play them to the owner without saying which model made which clip.
4. The owner picks one English voice and one Telugu voice. Write the result and the date below.

## Result

**2026-12-08: keep the voices we already have.** The owner listened to the rover game and rated
both its English (Kokoro `af_heart`) and Telugu (Indic Parler-TTS `Lalitha`) voices as good. So
lessons and playable scenes use the same two voices, recorded with `npm run voice`. (The design
mockup sounded bad because it used the browser's built-in voice as a stand-in.)

The candidates above are only for later, if we ever want a better voice. Run the listening test
first, and switch only if a candidate clearly wins.

## Sources (read December 2026)

- [Best local TTS models in 2026, licences checked](https://www.yaps.ai/blog/best-local-tts-models)
- [Open-source TTS models compared by licence](https://www.cartesia.ai/learn/open-source-tts)
- [10 best open-source TTS models, licence-checked](https://www.cekura.ai/blogs/open-source-tts)
- [Benchmarking TTS across Hindi, English and Telugu](https://www.superteams.ai/blog/benchmarking-tts-hindi-english-telugu/)
- [Indic Tiny TTS Telugu (comparison with IndicF5 and Parler)](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-telugu)
- [Indic TTS benchmark 2026 (Bulbul, ElevenLabs, AI4Bharat)](https://caller.digital/blog/indic-tts-benchmark-bulbul-elevenlabs-sarvam-google-ai4bharat-2026)
