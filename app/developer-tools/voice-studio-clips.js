// Every clip the site can play, for the voice studio (voice-studio.js): where each one lives, the
// text it must match, its meaning in English, and whether it is ready, waiting or missing.

import { library } from '../notes/all-notes.js';
import { readNoteFile } from '../notes/note-file.js';
import { splitIntoSections, whatTheNarratorSays, fingerprintOf } from '../notes/lesson-parts.js';
import { TEACH, IDEA, clipId, ideaClipId } from '../lesson-blocks/rover-game/explain-walkthrough.js';

const MIN_WORDS = 6; // the same rule as tools/record-voices.mjs: shorter parts get no clip
const body = (md) => readNoteFile(md).body;

/** Every clip the site can play: where it lives, what it must match, and what it means in English. */
export function clipSets() {
  const game = (lang, dir) => ({
    title: 'Rover game · Explain',
    lang,
    manifest: `app/lesson-blocks/rover-game/voice/${dir}voice.json`,
    group: 'clips',
    // Explain's "idea" act first (i1-1…), then its screen tour (m1-1…).
    clips: [
      ...IDEA.flatMap((beats, mi) => beats.map((s, bi) => [ideaClipId(mi, bi), `Mission ${mi + 1} · idea ${bi + 1}`, s])),
      ...TEACH.flatMap((steps, mi) => steps.map((s, si) => [clipId(mi, si), `Mission ${mi + 1} · step ${si + 1}`, s])),
    ].map(([id, label, s]) => ({
      id,
      label,
      file: `app/lesson-blocks/rover-game/voice/${dir}${id}.mp3`,
      key: fingerprintOf(s[lang]),
      meaning: s.en,
      telugish: lang === 'te' ? s.te : '',
    })),
  });
  const sets = [game('en', ''), game('te', 'te/')];
  for (const note of library.allNotes.filter((n) => n.lesson && (n.voice || n.voiceTe || n.te))) {
    const dir = note.id.split('/').slice(0, -1).join('/');
    const name = note.id.split('/').at(-1);
    const english = Object.fromEntries(Object.entries(splitIntoSections(body(note.body))).map(([p, md]) => [p, whatTheNarratorSays(md)]));
    const lesson = (lang, md, suffix) => ({
      title: note.title,
      lang,
      manifest: `notes/${dir}/${name}${suffix}.json`,
      group: 'parts',
      clips: Object.entries(splitIntoSections(body(md)))
        .map(([part, text]) => [part, whatTheNarratorSays(text)])
        .filter(([, said]) => said.split(/\s+/).length >= MIN_WORDS)
        .map(([part, said]) => ({ id: part, label: `Part: ${part}`, file: `notes/${dir}/${name}${suffix}/${part}.mp3`, key: fingerprintOf(said), meaning: english[part] || '', telugish: lang === 'te' ? said : '' })),
    });
    sets.push(lesson('en', note.body, '.voice'));
    if (note.te) sets.push(lesson('te', note.te.body, '.te.voice'));
  }
  return sets.filter((s) => s.clips.length);
}

const exists = (url) => fetch(url, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false);
export const json = (url) => fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null), () => null);

/** Every clip of a set with its state. */
export async function check(set) {
  const manifest = await json(set.manifest);
  const clips = await Promise.all(set.clips.map(async (c) => {
    const listed = manifest?.[set.group]?.[c.id];
    // The game times each step to its clip, so it plays only clips with a length; lessons need none.
    if (listed && listed.key === c.key && (listed.seconds || set.group !== 'clips')) return { ...c, state: 'ready', seconds: listed.seconds };
    return { ...c, state: (await exists(c.file)) ? 'waiting' : 'missing' };
  }));
  return { ...set, clips, engine: manifest ? `${manifest.model} · ${manifest.voice}` : '' };
}
