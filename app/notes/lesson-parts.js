// A lesson's parts, and the words a narrator reads for each part. The Learn page and the voice
// maker (tools/record-voices.mjs) both use this, so they always agree on what each part says.
//
// A lesson's text is an intro (before the first ## heading) and known sections (## See, ## Play…).
//
//   splitIntoSections(text)    → { intro, see, play, … }: each part's text
//   whatTheNarratorSays(text)  → the explanation only, one paragraph per line (no code, no games)
//   splitTheNarrationFile(text) → { intro, see, … }: the Telugu voice's words for each part
//   fingerprintOf(words)       → a short code for some words. A recording plays only while its
//                                fingerprint still matches the lesson, so an edited lesson never
//                                plays an old recording.

export const LESSON_SECTIONS = [
  { key: 'see', label: 'See', ico: 'eye' },
  { key: 'play', label: 'Play', ico: 'code' },
  { key: 'remember', label: 'Remember', ico: 'clock' },
  { key: 'explain', label: 'Explain', ico: 'message' },
  { key: 'exam', label: 'Exam', ico: 'file' },
];

const isCodeFenceLine = (line) => /^```/.test(line);

/** Split a lesson's text into the intro and the known sections. A "## See" inside a code block does not count. */
export function splitIntoSections(text) {
  const parts = { intro: [] };
  let partBeingRead = 'intro';
  let insideCode = false;
  for (const line of String(text).split('\n')) {
    if (isCodeFenceLine(line)) insideCode = !insideCode;
    const heading = !insideCode && line.match(/^##\s+(.+?)\s*$/);
    const section = heading && LESSON_SECTIONS.find((known) => known.label.toLowerCase() === heading[1].toLowerCase());
    if (section) {
      partBeingRead = section.key;
      parts[partBeingRead] = [];
      continue;
    }
    (parts[partBeingRead] ||= []).push(line);
  }
  return Object.fromEntries(Object.entries(parts).map(([part, lines]) => [part, lines.join('\n').trim()]));
}

/** Markdown inside a line, as plain spoken words: links by their words, code read out, no bold or italic marks. */
function plainWords(text) {
  return text
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2') // [[Note|shown words]]
    .replace(/\[\[([^\]]+)\]\]/g, '$1') // [[Note]]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // [words](address)
    .replace(/`([^`]+)`/g, (_, code) => code.replace(/[()[\]{}=<>]/g, ' ')) // print("Hi") → print "Hi"
    .replace(/<[^>]+>/g, '') // stray page code
    .replace(/\s*→\s*/g, ', then ') // meaning → example
    .replace(/(\*\*|__|\*|_)(?=\S)([^*_]+?)\1/g, '$2') // **bold**, *italic*
    .replace(/\s+/g, ' ')
    .trim();
}

/** End a spoken line with a full stop, so the narrator pauses between items. */
const withAFullStop = (line) => (/[.!?:…]["')]?$/.test(line) ? line : `${line}.`);

/**
 * What a narrator reads for one part of a lesson, one paragraph per line. Code blocks, games and
 * playgrounds (```kv-…), tables and pictures are left out; a callout is read by its title.
 */
export function whatTheNarratorSays(markdown) {
  const spoken = [];
  let paragraph = [];
  let insideCode = false;
  const finishTheParagraph = () => {
    const words = plainWords(paragraph.join(' '));
    if (words) spoken.push(withAFullStop(words));
    paragraph = [];
  };
  for (const original of String(markdown).split('\n')) {
    if (/^\s*```/.test(original)) {
      finishTheParagraph();
      insideCode = !insideCode;
      continue;
    }
    if (insideCode) continue;
    let line = original.trim();
    const isNotSpoken = !line || /^\|/.test(line) || /^!\[/.test(line) || /^-{3,}$/.test(line); // blank, table, picture, line
    if (isNotSpoken) {
      finishTheParagraph();
      continue;
    }
    line = line.replace(/^>\s?/, ''); // a quoted line is read like any other
    const callout = line.match(/^\[!(\w+)\]\s*(.*)$/);
    if (callout) {
      finishTheParagraph();
      if (callout[2]) spoken.push(withAFullStop(plainWords(callout[2])));
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const listItem = line.match(/^(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (heading || listItem) {
      // a heading or a list item is a paragraph of its own
      finishTheParagraph();
      paragraph.push((heading || listItem)[1]);
      finishTheParagraph();
      continue;
    }
    paragraph.push(line);
  }
  finishTheParagraph();
  return spoken.join('\n');
}

/**
 * A narration file (<lesson>.te.voice.txt): what the Telugu voice reads, in Telugu script, part by
 * part under "## <part>" lines (intro, see, play…). Lines starting with a single "#" are notes for
 * the reviewer; blank lines are skipped. Gives back { part: words } with one paragraph per line.
 */
export function splitTheNarrationFile(text) {
  const parts = {};
  let partBeingRead = null;
  for (const original of String(text).split(/\r?\n/)) {
    const line = original.trim();
    const heading = line.match(/^##\s+(\w+)\s*$/);
    const isANoteForTheReviewer = /^#(?!#)/.test(line);
    if (heading) partBeingRead = parts[heading[1].toLowerCase()] = [];
    else if (partBeingRead && line && !isANoteForTheReviewer) partBeingRead.push(line);
  }
  return Object.fromEntries(Object.entries(parts).map(([part, lines]) => [part, lines.join('\n')]).filter(([, words]) => words));
}

/**
 * A short code for some words (8 letters and digits). The same words always give the same code;
 * changed words give a different one. (The recipe is called FNV-1a.)
 */
export function fingerprintOf(words) {
  let code = 0x811c9dc5;
  for (const letter of String(words)) {
    code ^= letter.codePointAt(0);
    code = Math.imul(code, 0x01000193) >>> 0;
  }
  return code.toString(16).padStart(8, '0');
}
