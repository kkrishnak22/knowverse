// A lesson's structure and its spoken form, shared by the Learn screen and the voice generator
// (scripts/voice.mjs), so both agree exactly on what each part says.
//
// A lesson body is an intro (before the first ## heading) and known sections (## See, ## Play…).
// speechText() turns one part into what a narrator reads: the explanation only, with code blocks
// and interactive pieces left out. textKey() fingerprints that text: a recording is played only
// while its fingerprint still matches the lesson, so an edited lesson never plays stale audio.

export const SECTIONS = [
  { key: 'see', label: 'See', ico: 'eye' },
  { key: 'play', label: 'Play', ico: 'code' },
  { key: 'remember', label: 'Remember', ico: 'clock' },
  { key: 'explain', label: 'Explain', ico: 'message' },
  { key: 'exam', label: 'Exam', ico: 'file' },
];

/** Split a lesson body into the intro (before the first ## heading) and the known sections. */
export function splitSections(body) {
  const lines = String(body).split('\n');
  const parts = { intro: [] };
  let cur = 'intro';
  let inFence = false;
  for (const line of lines) {
    if (/^```/.test(line)) inFence = !inFence;
    const m = !inFence && line.match(/^##\s+(.+?)\s*$/);
    if (m) {
      const key = SECTIONS.find((s) => s.label.toLowerCase() === m[1].toLowerCase())?.key;
      if (key) {
        cur = key;
        parts[cur] = [];
        continue;
      }
    }
    (parts[cur] ||= []).push(line);
  }
  return Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.join('\n').trim()]));
}

/** Inline Markdown to plain words: links by their text, code read as words, no emphasis marks. */
function plainInline(s) {
  return s
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2') // [[Note|shown text]]
    .replace(/\[\[([^\]]+)\]\]/g, '$1') // [[Note]]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // [text](url)
    .replace(/`([^`]+)`/g, (_, code) => code.replace(/[()[\]{}=<>]/g, ' ')) // print("Hi") → print "Hi"
    .replace(/<[^>]+>/g, '') // stray HTML
    .replace(/\s*→\s*/g, ', then ') // definition → example
    .replace(/(\*\*|__|\*|_)(?=\S)([^*_]+?)\1/g, '$2') // **bold**, *italic*
    .replace(/\s+/g, ' ')
    .trim();
}

/** End a spoken line with a stop, so the narrator pauses between items. */
const stop = (s) => (/[.!?:…]["')]?$/.test(s) ? s : `${s}.`);

/**
 * What a narrator reads for one lesson part: one paragraph per line. Code blocks, interactive
 * pieces (```kv-…), tables and images are skipped; a callout is read with its title.
 */
export function speechText(markdown) {
  const out = [];
  let para = [];
  let inFence = false;
  const flush = () => {
    const text = plainInline(para.join(' '));
    if (text) out.push(stop(text));
    para = [];
  };
  for (const raw of String(markdown).split('\n')) {
    if (/^\s*```/.test(raw)) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    let line = raw.trim();
    if (!line || /^\|/.test(line) || /^!\[/.test(line) || /^-{3,}$/.test(line)) {
      flush();
      continue;
    }
    const quoted = /^>\s?/.test(line);
    if (quoted) line = line.replace(/^>\s?/, '');
    const callout = line.match(/^\[!(\w+)\]\s*(.*)$/);
    if (callout) {
      flush();
      if (callout[2]) out.push(stop(plainInline(callout[2])));
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const item = line.match(/^(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (heading || item) {
      flush();
      para.push((heading || item)[1]);
      flush();
      continue;
    }
    para.push(line);
  }
  flush();
  return out.join('\n');
}

/**
 * A narration file (<lesson>.te.voice.txt): what the Telugu voice reads, in Telugu script, part by
 * part under "## <part>" lines (intro, see, play…). Lines starting with a single "#" are notes for
 * the reviewer; blank lines are ignored. Returns { part: text } with one paragraph per line.
 */
export function splitNarration(text) {
  const parts = {};
  let cur = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    const head = line.match(/^##\s+(\w+)\s*$/);
    if (head) cur = (parts[head[1].toLowerCase()] = []);
    else if (cur && line && !/^#(?!#)/.test(line)) cur.push(line);
  }
  return Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.join('\n')]).filter(([, v]) => v));
}

/** A short fingerprint of spoken text (FNV-1a, 32-bit, hex). */
export function textKey(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
