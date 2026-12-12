// Voice explanations, generated on this computer: English with Kokoro-82M (Apache-2.0), Telugu with
// AI4Bharat Indic Parler-TTS (Apache-2.0). The site only ever gets the finished MP3s; no model ships.
//
//   npm run voice -- programming/python/what-is-a-program [more lesson ids] [--voice af_heart]
//   npm run voice -- --game        the rover game's Explain walk-through (app/lesson-blocks/rover-game/explain-walkthrough.js)
//   npm run voice -- --stories     the course map's stories (app/learn/story-films/film-scripts.js), one clip
//                                  per beat in app/learn/story-films/voice/, listed in its voice.json
//   npm run voice -- programming/python/what-is-a-program --te [--voice Lalitha]
//                                  the Telugish lesson, read in Telugu
//
// Lessons: for each part (intro, See, Play…) it reads what a narrator would say (speechText in
// app/notes/lesson-parts.js) and writes <lesson>.voice/<part>.mp3 plus <lesson>.voice.json.
// Game: one clip per Explain step, in app/lesson-blocks/rover-game/voice/, listed in app/lesson-blocks/rover-game/voice/voice.json;
// with --te, the Telugu clips (read from each step's `say`) in app/lesson-blocks/rover-game/voice/te/.
// Telugu: the voice reads <lesson>.te.voice.txt, a Telugu-script narration of the .te.md (a Telugu
// voice cannot read Telugu in English letters), and writes <lesson>.te.voice/<part>.mp3 plus
// <lesson>.te.voice.json. Each clip is keyed to the Telugish text shown on screen, so it plays only
// while that text is unchanged. A part whose lesson text changed but whose narration did not is left
// out and reported, so the narration is updated before it is recorded again.
// Every manifest records each clip's text fingerprint and length. A clip is re-recorded only when
// its text changed, and the site plays a clip only while its fingerprint still matches.
//
// One-time setup (Python 3.10–3.12), in the project folder:
//   python -m venv .venv-voice
//   .venv-voice/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
//   .venv-voice/Scripts/python -m pip install "kokoro>=0.9.2" soundfile
// Telugu has its own environment, because Parler-TTS needs an older transformers than Kokoro:
//   python -m venv .venv-voice-te
//   .venv-voice-te/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
//   .venv-voice-te/Scripts/python -m pip install git+https://github.com/huggingface/parler-tts.git soundfile
//   .venv-voice-te/Scripts/python -m pip install --upgrade protobuf sentencepiece   (the pinned protobuf fails to load the tokenizer)
//   Accept the model's terms at https://huggingface.co/ai4bharat/indic-parler-tts, then sign in once:
//   .venv-voice-te/Scripts/hf auth login
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTheNarrationFile, splitIntoSections, whatTheNarratorSays, fingerprintOf } from '../app/notes/lesson-parts.js';

import { TEACH, IDEA, clipId, ideaClipId } from '../app/lesson-blocks/rover-game/explain-walkthrough.js';
import { STORIES, voiceClipName } from '../app/learn/story-films/film-scripts.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const voiceAt = args.indexOf('--voice');
const te = args.includes('--te');
// af_heart: American English, the Kokoro card's top-graded voice. Lalitha: a recommended Telugu speaker.
const voice = voiceAt >= 0 ? args.splice(voiceAt, 2)[1] : te ? 'Lalitha' : 'af_heart';
const model = te ? 'Indic-Parler-TTS' : 'Kokoro-82M';
const game = args.includes('--game');
const stories = args.includes('--stories');
const ids = args.filter((a) => !a.startsWith('--'));
if (!ids.length && !game && !stories) {
  console.error('Usage: npm run voice -- <lesson id> [...] [--game] [--stories] [--te] [--voice af_heart | Lalitha]');
  process.exit(1);
}
const venv = te ? '.venv-voice-te' : '.venv-voice';
const python = [`${venv}/Scripts/python.exe`, `${venv}/bin/python`].map((p) => join(root, p)).find(existsSync);
if (!python) {
  console.error(`No voice environment (${venv}). See the setup steps at the top of tools/record-voices.mjs.`);
  process.exit(1);
}

const MIN_WORDS = 6; // shorter lesson parts are not worth a play button

// The live state of a recording run, for the voice dashboard (?voice). Not committed.
const PROGRESS = join(root, 'voice-progress.json');
/** Start the progress file (phase "loading") or merge `changes` into it; the engine updates it as it records. */
async function progress(changes) {
  const now = changes.phase !== 'loading' && existsSync(PROGRESS) ? JSON.parse((await readFile(PROGRESS, 'utf8').catch(() => '')) || '{}') : {};
  // Progress is a nicety: if the file is busy (Windows, while the dashboard reads it), skip it.
  await writeFile(PROGRESS, JSON.stringify({ ...now, ...changes, updatedAt: Date.now() })).catch(() => {});
}
const lessonBody = async (path) => (await readFile(path, 'utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
const readJson = async (path) => (existsSync(path) ? JSON.parse(await readFile(path, 'utf8')) : {});

/**
 * A manifest to write: `items` are { id, text, file, key? } with `file` relative to the manifest's
 * folder; `key` (when given) is what the site checks instead of the fingerprint of `text`.
 * Lesson manifests list clips under "parts" (by lesson part), the game's under "clips" (by step id).
 */
const targets = [];
const stale = []; // Telugu parts whose lesson text changed but whose narration did not
for (const id of ids) {
  if (te) {
    targets.push(await teluguTarget(id));
    continue;
  }
  const mdPath = join(root, 'notes', `${id}.md`);
  const name = basename(id);
  const items = Object.entries(splitIntoSections(await lessonBody(mdPath)))
    .map(([part, md]) => ({ id: part, text: whatTheNarratorSays(md), file: `${name}.voice/${part}.mp3` }))
    .filter((it) => it.text.split(/\s+/).length >= MIN_WORDS);
  targets.push({ path: join(dirname(mdPath), `${name}.voice.json`), group: 'parts', items });
}
// The game's lines: Explain's "idea" act (IDEA, clips i1-1…) and its screen tour (TEACH, clips m1-1…).
const gameLines = () => [
  ...IDEA.flatMap((beats, mi) => beats.map((s, bi) => ({ id: ideaClipId(mi, bi), line: s }))),
  ...TEACH.flatMap((steps, mi) => steps.map((s, si) => ({ id: clipId(mi, si), line: s }))),
];
if (game && !te) {
  const items = gameLines().map(({ id, line }) => ({ id, text: line.en, file: `${id}.mp3` }));
  targets.push({ path: join(root, 'app/lesson-blocks/rover-game/voice/voice.json'), group: 'clips', items });
}
if (stories && !te) {
  // Each beat's subtitle is exactly what is said, so the clip is keyed to that text.
  const items = Object.values(STORIES).flatMap((story) => story.beats.map((b, i) => ({ id: voiceClipName(story, i), text: b.say.en, file: `${voiceClipName(story, i)}.mp3` })));
  targets.push({ path: join(root, 'app/learn/story-films/voice/voice.json'), group: 'clips', items });
}
if (stories && te) console.warn('  Stories have no Telugu narration yet: the Telugish subtitles play without a voice.');
if (game && te) {
  // The Telugu voice reads `say`; the clip is keyed to the `te` caption shown with it.
  const path = join(root, 'app/lesson-blocks/rover-game/voice/te/voice.json');
  const old = await readJson(path);
  const items = [];
  for (const { id, line: s } of gameLines()) {
    const prev = old.clips?.[id];
    if (!s.say) console.warn(`  game ${id}: no Telugu narration (say), so it gets no voice.`);
    else if (prev && prev.key !== fingerprintOf(s.te) && prev.script === fingerprintOf(s.say)) stale.push(`game → ${id}`);
    else items.push({ id, text: s.say, key: fingerprintOf(s.te), file: `${id}.mp3` });
  }
  targets.push({ path, group: 'clips', items, scripted: true });
}

/**
 * A Telugish lesson's manifest. Each clip is keyed to the Telugish text on screen (`key`) and also
 * records the narration it was made from (`script`), so editing the narration re-records the clip.
 */
async function teluguTarget(id) {
  const mdPath = join(root, 'notes', `${id}.te.md`);
  const txtPath = join(root, 'notes', `${id}.te.voice.txt`);
  for (const p of [mdPath, txtPath]) {
    if (!existsSync(p)) {
      console.error(`Missing ${p}. Telugu voice needs the Telugish lesson and its Telugu-script narration.`);
      process.exit(1);
    }
  }
  const said = splitTheNarrationFile(await readFile(txtPath, 'utf8'));
  const name = basename(id);
  const path = join(dirname(mdPath), `${name}.te.voice.json`);
  const old = await readJson(path);
  const items = [];
  for (const [part, md] of Object.entries(splitIntoSections(await lessonBody(mdPath)))) {
    const shown = whatTheNarratorSays(md);
    if (shown.split(/\s+/).length < MIN_WORDS) continue;
    if (!said[part]) {
      console.warn(`  ${id}: part "${part}" has no narration in ${basename(txtPath)}, so it gets no voice.`);
      continue;
    }
    const prev = old.parts?.[part];
    if (prev && prev.key !== fingerprintOf(shown) && prev.script === fingerprintOf(said[part])) {
      stale.push(`${id} → ${part}`);
      continue;
    }
    items.push({ id: part, text: said[part], key: fingerprintOf(shown), file: `${name}.te.voice/${part}.mp3` });
  }
  return { path, group: 'parts', items, scripted: true };
}

// Reuse every clip whose text, voice and file are unchanged; record the rest in one run.
const jobs = [];
for (const t of targets) {
  const old = await readJson(t.path);
  t.manifest = { model, voice, [t.group]: {} };
  for (const it of t.items) {
    const key = it.key || fingerprintOf(it.text);
    const script = t.scripted ? fingerprintOf(it.text) : undefined;
    const out = join(dirname(t.path), it.file);
    const prev = old[t.group]?.[it.id];
    t.manifest[t.group][it.id] = { file: it.file, key, script, seconds: prev?.seconds };
    const same = prev?.key === key && prev?.script === script && old.voice === voice && (old.model || 'Kokoro-82M') === model;
    if (!(same && existsSync(out))) jobs.push({ text: it.text, out, entry: t.manifest[t.group][it.id] });
  }
}

if (jobs.length) {
  const dir = await mkdtemp(join(tmpdir(), 'kv-voice-'));
  const spec = join(dir, 'jobs.json');
  const site = (out) => relative(root, out).split(sep).join('/'); // the clip's path on the site
  const startedAt = Date.now();
  await writeFile(spec, JSON.stringify({ voice, model, speed: 1.0, progress: PROGRESS, startedAt, jobs: jobs.map(({ text, out }) => ({ text, out, file: site(out) })) }));
  await progress({ phase: 'loading', model, voice, startedAt, total: jobs.length, done: 0, queue: jobs.map((j) => site(j.out)), current: null, finished: [] });
  console.log(`Generating ${jobs.length} clip(s) with ${model} (${voice})…`);
  const engine = te ? 'tools/voice/parler_tts_te.py' : 'tools/voice/kokoro_tts.py';
  const run = spawnSync(python, [join(root, engine), spec], { stdio: 'inherit' });
  if (run.status !== 0) {
    await progress({ phase: 'failed', finishedAt: Date.now() }); // keeps the engine's `error`, if it wrote one
    process.exit(run.status || 1);
  }
  const seconds = JSON.parse(await readFile(`${spec}.out.json`, 'utf8'));
  for (const j of jobs) j.entry.seconds = seconds[j.out];
  await rm(dir, { recursive: true, force: true });
} else console.log('Every clip is up to date.');

for (const t of targets) await writeFile(t.path, `${JSON.stringify(t.manifest, null, 2)}\n`);
if (jobs.length) await progress({ phase: 'done', finishedAt: Date.now() });
console.log(`Wrote ${targets.length} voice manifest(s).${ids.length ? ' Run npm run index before deploying.' : ''}`);
if (stale.length) {
  console.warn(`\nThe lesson text changed but its Telugu narration did not, so these parts have no voice until the narration is updated:\n  ${stale.join('\n  ')}`);
}
