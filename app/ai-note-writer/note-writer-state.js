// The AI Knowledge Architect's drafts (./ai-note-writer-page.js), and every change made to them.
// The other parts of the screen (draft-list.js, chat-pane.js, draft-pane.js, review-and-publish.js)
// read and change the drafts through here; `redraw` is how they ask for parts of the screen to be drawn again.

import { showAMessage, onlyAfterAPause } from '../shared/page-pieces.js';
import { readDrafts, saveDrafts } from '../shared/saved-in-this-browser.js';
import { library, noteIdFor, findNoteByLink, NOTE_LINK_PATTERN } from '../notes/all-notes.js';
import { readNoteFile, writeNoteFile } from '../notes/note-file.js';

export const STAGES = [
  { id: 'draft', label: 'Draft' },
  { id: 'review', label: 'In review' },
  { id: 'approved', label: 'Approved' },
  { id: 'published', label: 'Published' },
];
const FIELDS = ['title', 'type', 'category', 'parent', 'description', 'tags', 'body'];

/** What the screen is showing: the drafts, the one open, the tab, and a reply still arriving. */
export const state = {
  root: null,
  drafts: [],
  currentId: null,
  tab: 'preview',
  streaming: null, // { text, controller, draftId }
  streamRaf: 0,
};

/** Filled in by ./ai-note-writer-page.js: draw the whole screen or one part again. */
export const redraw = { all() {}, list() {}, doc() {}, status() {}, messages() {} };

const uid = () => Math.random().toString(36).slice(2, 10);
export const current = () => state.drafts.find((d) => d.id === state.currentId) || null;
export const universeOf = (d) => d.universe || 'servicenow';
/** Drafts belonging to the universe being viewed. */
export const mine = () => state.drafts.filter((d) => universeOf(d) === library.universeShown);
export const persist = () => saveDrafts(state.drafts);
export const persistSoon = onlyAfterAPause(persist, 400);
export const draftMarkdown = (d) => writeNoteFile({ ...d, status: d.status === 'published' ? 'published' : 'draft' });

export function createDraft(seed = {}) {
  const d = {
    id: uid(), title: 'Untitled note', type: 'topic', category: '', parent: '', description: '', tags: [], body: '',
    universe: library.universeShown, status: 'draft', messages: [], history: [], created: Date.now(), updated: Date.now(), noteId: null, ...seed,
  };
  state.drafts.unshift(d);
  persist();
  return d;
}

/** Open an existing vault note for revision. Returns the draft id. */
export function draftFromNote(noteId) {
  state.drafts = readDrafts();
  const note = library.noteById.get(noteId);
  if (!note) return 'new';
  let d = state.drafts.find((x) => x.noteId === noteId);
  if (!d) {
    d = createDraft({ noteId, universe: note.universe, title: note.title, type: note.type, category: note.category, parent: note.parent, description: note.description, tags: note.tags.filter((t) => t !== 'placeholder'), body: note.body, status: 'draft' });
  }
  return d.id;
}

// ---------- Applying changes ----------

export function pickFields(data) {
  const out = {};
  for (const k of ['title', 'category', 'parent', 'description']) if (typeof data[k] === 'string' && data[k]) out[k] = data[k];
  if (['category', 'topic', 'subtopic', 'hub'].includes(data.type)) out.type = data.type;
  if (Array.isArray(data.tags)) out.tags = data.tags.map(String);
  return out;
}

export function snapshot(d) {
  d.history.push(Object.fromEntries(FIELDS.map((k) => [k, Array.isArray(d[k]) ? [...d[k]] : d[k]])));
  if (d.history.length > 25) d.history.shift();
}

/** Any content change sends an already-reviewed draft back to Draft: approval covers exact content. */
export function touch(d, quiet = false) {
  d.updated = Date.now();
  if (d.status !== 'draft') {
    const was = d.status;
    d.status = 'draft';
    if (!quiet) showAMessage(was === 'published' ? 'Editing a published note — it is a draft again until you re-approve it.' : 'The draft changed, so it needs review again.');
    return true;
  }
  return false;
}

export function applyFields(d, fields) {
  snapshot(d);
  Object.assign(d, fields);
  touch(d);
}

export function applyNote(d, raw) {
  const { data, body } = readNoteFile(raw);
  applyFields(d, { ...pickFields(data), body });
}

export function undo() {
  const d = current();
  const prev = d?.history.pop();
  if (!prev) return;
  Object.assign(d, prev);
  touch(d, true);
  persist();
  redraw.all();
  showAMessage('Reverted the last change');
}

/** The checks a draft must pass before it can be approved. */
export function checks(d) {
  const unresolved = [...new Set([...d.body.matchAll(NOTE_LINK_PATTERN)].map((m) => m[1].trim()).filter((t) => !findNoteByLink(t)))];
  const clash = !d.noteId && library.noteById.get(noteIdFor(d));
  return [
    { ok: Boolean(d.title && d.title !== 'Untitled note'), required: true, label: 'Has a title' },
    { ok: d.body.trim().length >= 40, required: true, label: 'Has written content' },
    { ok: Boolean(d.category) || d.type === 'category', label: 'Belongs to a category' },
    { ok: Boolean(d.description), label: 'Has a one-line description' },
    { ok: !d.parent || Boolean(findNoteByLink(d.parent)), label: d.parent && !findNoteByLink(d.parent) ? `Parent “${d.parent}” does not exist yet` : 'Parent note resolves' },
    { ok: !unresolved.length, label: unresolved.length ? `${unresolved.length} link${unresolved.length > 1 ? 's' : ''} to notes that don’t exist yet: ${unresolved.slice(0, 3).join(', ')}${unresolved.length > 3 ? '…' : ''}` : 'All links resolve' },
    { ok: !clash, label: clash ? `Publishing will replace the existing note “${clash.title}”` : 'Does not overwrite another note' },
  ];
}
