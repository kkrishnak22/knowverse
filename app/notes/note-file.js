// Note files: reading them and writing them.
//
// A note is a Markdown file that starts with a short list of details between two "---" lines:
//
//   ---
//   title: Loops
//   type: subtopic
//   parent: Chapter 3 · The basics
//   ---
//   A loop runs the same block of code again and again…
//
//   readNoteFile(text)            → { data, body }: the details, and the rest of the text
//   writeNoteFile(fields)         → the file's text for a note with these fields
//   noteFromFile(id, text, cameFrom, { universeOf })  → a note, as the rest of the app uses it
//   translationFromFile(text)     → { title, description, body } of a Telugish version
//   addressNameFor('Hello World') → 'hello-world' (lower case, dashes, safe in an address)

/** A title as a short name that is safe in an address: 'Hello, World!' → 'hello-world'. */
export const addressNameFor = (text) =>
  String(text || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'untitled';

/** Text written in quotes, without the quotes. */
function withoutQuotes(text) {
  const inDoubleQuotes = text.length >= 2 && text[0] === '"' && text.at(-1) === '"';
  const inSingleQuotes = text.length >= 2 && text[0] === "'" && text.at(-1) === "'";
  if (inDoubleQuotes) {
    try {
      return JSON.parse(text); // understands \" and \n inside
    } catch {
      return text.slice(1, -1);
    }
  }
  if (inSingleQuotes) return text.slice(1, -1);
  return text;
}

/** One detail's value: a list [a, b], true, false, or text. */
function readValue(text) {
  text = text.trim();
  const isAList = text.startsWith('[') && text.endsWith(']');
  if (isAList) return text.slice(1, -1).split(',').map((item) => withoutQuotes(item.trim())).filter(Boolean);
  if (text === 'true') return true;
  if (text === 'false') return false;
  return withoutQuotes(text);
}

/**
 * Split a note file into its details and the rest: { data, body }. The details understand a
 * simple form: "name: value" lines, and lists written as "name:" followed by "  - item" lines.
 */
export function readNoteFile(text) {
  text = String(text || '').replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const detailsBlock = text.match(/^---\n([\s\S]*?)\n---[ \t]*\n?/);
  if (!detailsBlock) return { data: {}, body: text.trim() };
  const data = {};
  let listBeingRead = null; // the name of a list whose "- item" lines we are reading
  for (const line of detailsBlock[1].split('\n')) {
    const listItem = line.match(/^\s+-\s+(.*)$/);
    if (listItem && listBeingRead) {
      data[listBeingRead].push(withoutQuotes(listItem[1].trim()));
      continue;
    }
    const nameAndValue = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!nameAndValue) continue;
    const [, name, value] = nameAndValue;
    if (value === '') {
      data[name] = [];
      listBeingRead = name;
    } else {
      data[name] = readValue(value);
      listBeingRead = null;
    }
  }
  // An empty list is really an empty detail (except tags, which are always a list).
  for (const [name, value] of Object.entries(data)) if (Array.isArray(value) && !value.length && name !== 'tags') data[name] = '';
  return { data, body: text.slice(detailsBlock[0].length).trim() };
}

/** A value written so that reading it back gives the same text (in quotes when it needs them). */
const writeValue = (text) => (/^[\w][\w .,()/&+'-]*$/.test(text) && !/^(true|false|null|~)$/i.test(text) ? text : JSON.stringify(text));

/** The file's text for a note with these fields. */
export function writeNoteFile(fields) {
  const lines = ['---', `title: ${writeValue(fields.title || 'Untitled')}`, `type: ${fields.type || 'topic'}`];
  if (fields.category) lines.push(`category: ${writeValue(fields.category)}`);
  if (fields.parent) lines.push(`parent: ${writeValue(fields.parent)}`);
  if (fields.description) lines.push(`description: ${writeValue(fields.description)}`);
  if (fields.tags?.length) lines.push(`tags: [${fields.tags.map(writeValue).join(', ')}]`);
  lines.push(`status: ${fields.status || 'published'}`);
  lines.push(`updated: ${fields.updated || new Date().toISOString().slice(0, 10)}`);
  lines.push('---', '', (fields.body || '').trim(), '');
  return lines.join('\n');
}

/** A note's Telugish version: only the words change; where the note sits in the library does not. */
export function translationFromFile(text) {
  const { data, body } = readNoteFile(text);
  return { title: data.title ? String(data.title) : '', description: data.description ? String(data.description) : '', body };
}

const NOTE_TYPES = ['hub', 'category', 'topic', 'subtopic'];

/**
 * A note as the rest of the app uses it. `cameFrom` is 'repo' (a file in notes/) or 'local'
 * (saved only in this browser). `universeOf(id)` says which universe the note belongs to.
 */
export function noteFromFile(id, text, cameFrom, { universeOf }) {
  const { data, body } = readNoteFile(text);
  const tags = Array.isArray(data.tags) ? data.tags : data.tags ? String(data.tags).split(',').map((tag) => tag.trim()).filter(Boolean) : [];
  return {
    id,
    universe: universeOf(id),
    raw: text,
    body,
    source: cameFrom,
    title: String(data.title || id.split('/').pop().replace(/-/g, ' ')),
    type: NOTE_TYPES.includes(data.type) ? data.type : 'topic',
    category: String(data.category || ''),
    parent: String(data.parent || ''),
    description: String(data.description || ''),
    status: String(data.status || ''),
    updated: String(data.updated || ''),
    placeholder: data.placeholder === true,
    // Learn: a lesson note says `lesson: true`, with its `order` in the course.
    lesson: data.lesson === true,
    order: Number(data.order) || 0,
    // A lesson played somewhere special: `level: rover` with `mission: n` is a level of the rover game.
    level: String(data.level || ''),
    mission: Number(data.mission) || 0,
    tags,
  };
}
