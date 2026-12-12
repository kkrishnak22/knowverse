// The library: every note, and the links between them.
//
// Notes come from the Markdown files listed in notes/index.json, and from notes approved in the
// Architect but saved only in this browser. A note's Telugish version (<name>.te.md) is attached
// to it as note.te; noteInChosenLanguage(note) in ../shared/language.js picks the words.
//
// The library shows one universe at a time (library.universeShown); library.notes holds that
// universe's notes, library.allNotes every note. Whenever the library changes it tells everyone
// who asked with whenTheLibraryChanges(doThis).

import { downloadData, downloadTextOrNothing, writeForAnAddress } from '../shared/browser-words.js';
import { readRememberedChoices, rememberChoices, readNotesSavedHere, writeNotesSavedHere } from '../shared/saved-in-this-browser.js';
import { noteFromFile, translationFromFile, addressNameFor } from './note-file.js';

export const CATEGORY_COLORS = ['#7c9cff', '#5eead4', '#f472b6', '#fbbf24', '#a78bfa', '#fb923c', '#4ade80', '#38bdf8', '#f87171', '#e879f9'];
const HUB_COLOR = '#eef2ff';
const PLAIN_GREY = '#8b93a7';
const FIRST_UNIVERSE = 'servicenow'; // shown when nothing else is known

export const library = {
  name: 'Knowverse',
  tagline: 'The Knowledge Multiverse',
  universes: [], // every universe in the multiverse (notes/multiverse.json)
  universeLinks: [], // lines drawn between universes on the home page
  universeShown: FIRST_UNIVERSE, // the universe the graph, docs and Architect are showing
  allNotes: [], // every note in every universe
  notes: [], // the notes of the universe shown
  noteById: new Map(),
  links: [], // { source, target, kind: 'tree' (parent and child) or 'ref' (a [[link]] in the text) }
  linksOut: new Map(), // note id → the ids this note points to
  linksIn: new Map(), // note id → the ids pointing to this note
  children: new Map(), // note id → its child notes
  parentOf: new Map(), // note id → its parent note
  categories: [], // [{ name, color, count }]
  loadingError: null,
};

// ---------- telling others when the library changes ----------

const everyoneListening = new Set();

/** Do something every time the library changes. Gives back a function that stops listening. */
export function whenTheLibraryChanges(doThis) {
  everyoneListening.add(doThis);
  return () => everyoneListening.delete(doThis);
}
const tellEveryoneTheLibraryChanged = () => everyoneListening.forEach((listener) => listener(library));

// ---------- finding notes by link ----------

const noteByTitle = new Map();
const comparable = (text) => String(text).trim().toLowerCase();

/** A [[link]] in a note's text: [[target]], [[target|shown words]] or [[target#heading]]. */
export const NOTE_LINK_PATTERN = /\[\[([^\]|#\n]+)(?:#[^\]|\n]*)?(?:\|[^\]\n]*)?\]\]/g;

/** The note a link points to (by title, id or file name), or null. */
export function findNoteByLink(target) {
  const wanted = comparable(target);
  return noteByTitle.get(wanted) || library.noteById.get(wanted) || noteByTitle.get(wanted.replace(/-/g, ' ')) || null;
}

/** The colour a note is drawn in: its category's colour. */
export function colorOfNote(note) {
  if (!note) return PLAIN_GREY;
  if (note.type === 'hub') return HUB_COLOR;
  return library.categories.find((category) => category.name === note.category)?.color || PLAIN_GREY;
}

// ---------- connecting the notes ----------

const inTitleOrder = (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true });

/** Work out everything the library knows from its notes: the universe's notes, categories and links. */
function connectTheNotes() {
  library.allNotes.sort(inTitleOrder);
  library.notes = library.allNotes.filter((note) => note.universe === library.universeShown);
  library.noteById = new Map(library.notes.map((note) => [note.id, note]));
  noteByTitle.clear();
  for (const note of library.notes) {
    noteByTitle.set(comparable(note.title), note);
    noteByTitle.set(comparable(note.id.split('/').pop()), note);
  }
  sortIntoCategories();
  linkTheNotes();
  tellEveryoneTheLibraryChanged();
}

/** Categories, always in the same order, each with its own colour. */
function sortIntoCategories() {
  const names = [...new Set(library.notes.map((note) => note.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  library.categories = names.map((name, place) => ({
    name,
    color: CATEGORY_COLORS[place % CATEGORY_COLORS.length],
    count: library.notes.filter((note) => note.category === name).length,
  }));
}

/** Parent-and-child lines, and a line for every [[link]] in a note's text. */
function linkTheNotes() {
  library.links = [];
  library.linksOut = new Map(library.notes.map((note) => [note.id, new Set()]));
  library.linksIn = new Map(library.notes.map((note) => [note.id, new Set()]));
  library.children = new Map(library.notes.map((note) => [note.id, []]));
  library.parentOf = new Map();
  const alreadyLinked = new Set();
  const drawALine = (fromId, toId, kind) => {
    const pair = fromId < toId ? `${fromId}|${toId}` : `${toId}|${fromId}`;
    if (alreadyLinked.has(pair)) return;
    alreadyLinked.add(pair);
    library.links.push({ source: fromId, target: toId, kind });
  };
  const pointFromTo = (from, to) => {
    library.linksOut.get(from.id).add(to.id);
    library.linksIn.get(to.id).add(from.id);
  };

  for (const note of library.notes) {
    const parent = note.parent && findNoteByLink(note.parent);
    if (!parent || parent === note) continue;
    library.parentOf.set(note.id, parent);
    library.children.get(parent.id).push(note);
    drawALine(parent.id, note.id, 'tree');
    pointFromTo(note, parent);
  }
  for (const note of library.notes) {
    for (const link of note.body.matchAll(NOTE_LINK_PATTERN)) {
      const target = findNoteByLink(link[1]);
      if (!target || target === note) continue;
      pointFromTo(note, target);
      drawALine(note.id, target.id, 'ref');
    }
  }
}

// ---------- loading ----------

/** The universe a note belongs to: the first part of its id, if that is a universe. */
function universeOfNewNote(id) {
  const firstPart = id.split('/')[0];
  return id.includes('/') && library.universes.some((universe) => universe.id === firstPart) ? firstPart : FIRST_UNIVERSE;
}
const makeNote = (id, text, cameFrom) => noteFromFile(id, text, cameFrom, { universeOf: universeOfNewNote });

/**
 * Every note's text as { path: text }. One download of notes/bundle.json holds them all; if it is
 * missing (a plain file server), each note is downloaded on its own instead.
 */
async function downloadEveryNoteText() {
  try {
    return (await downloadData('notes/bundle.json')).notes;
  } catch {
    /* no bundle: download the notes one by one below */
  }
  const paths = (await downloadData('notes/index.json')).notes || [];
  const texts = await Promise.all(paths.map((path) => downloadTextOrNothing(`notes/${path.split('/').map(writeForAnAddress).join('/')}`)));
  return Object.fromEntries(paths.map((path, place) => [path, texts[place]]).filter(([, text]) => text != null));
}

/** The universes, from notes/multiverse.json (or one universe if that file cannot be read). */
async function loadTheUniverses() {
  try {
    const multiverse = await downloadData('notes/multiverse.json');
    library.name = multiverse.name || library.name;
    library.tagline = multiverse.tagline || library.tagline;
    library.universes = multiverse.universes || [];
    library.universeLinks = multiverse.edges || [];
  } catch {
    library.universes = [{ id: FIRST_UNIVERSE, name: 'ServiceNow', icon: 'layers', accent: '#3b82f6', secondary: '#60a5fa', core: '#eff6ff', x: 0, y: 0, z: 0, scale: 1.4, tilt: [0.75, 0.35, -0.15], speed: 0.4, description: '' }];
  }
  const universeChosenLastTime = readRememberedChoices().universe;
  const stillExists = library.universes.some((universe) => universe.id === universeChosenLastTime);
  library.universeShown = stillExists ? universeChosenLastTime : library.universes[0]?.id || FIRST_UNIVERSE;
}

/**
 * The notes from the downloaded texts. Next to a note there can be its Telugish version
 * (<note>.te.md) and its recorded voice (<note>.voice.json, <note>.te.voice.json, made by
 * tools/record-voices.mjs); those are attached to the note.
 */
function notesFromTexts(textsByPath) {
  const notes = [];
  const translations = {};
  const voices = {};
  for (const [path, text] of Object.entries(textsByPath)) {
    if (path.endsWith('.voice.json')) {
      try {
        voices[path.slice(0, -'.voice.json'.length)] = { ...JSON.parse(text), dir: path.split('/').slice(0, -1).join('/') };
      } catch {
        /* a damaged voice file only means no voice for that lesson */
      }
      continue;
    }
    const id = path.replace(/\.md$/i, '');
    if (id.endsWith('.te')) translations[id.slice(0, -3)] = text;
    else notes.push(makeNote(id, text, 'repo'));
  }
  for (const note of notes) {
    if (translations[note.id]) note.te = translationFromFile(translations[note.id]);
    if (voices[note.id]) note.voice = voices[note.id];
    if (voices[`${note.id}.te`]) note.voiceTe = voices[`${note.id}.te`];
  }
  return notes;
}

/**
 * Add the notes saved only in this browser. A note that is now in the project files too (it was
 * published to GitHub) wins, and the browser's copy is thrown away.
 */
function addTheNotesSavedHere(notes) {
  const savedHere = readNotesSavedHere();
  const idsInTheProject = new Set(notes.map((note) => note.id));
  let threwAnyAway = false;
  for (const [id, saved] of Object.entries(savedHere)) {
    if (idsInTheProject.has(id) && saved.pushed) {
      delete savedHere[id];
      threwAnyAway = true;
      continue;
    }
    const place = notes.findIndex((note) => note.id === id);
    const note = makeNote(id, saved.raw, 'local');
    if (place >= 0) notes[place] = note;
    else notes.push(note);
  }
  if (threwAnyAway) writeNotesSavedHere(savedHere);
}

/** Download every note and build the library. */
export async function loadTheLibrary() {
  library.loadingError = null;
  const everyNoteText = downloadEveryNoteText(); // starts now, alongside the universes
  everyNoteText.catch(() => {}); // a failure is handled below
  await loadTheUniverses();
  let notes = [];
  try {
    notes = notesFromTexts(await everyNoteText);
  } catch (problem) {
    library.loadingError = problem.message;
  }
  addTheNotesSavedHere(notes);
  library.allNotes = notes;
  connectTheNotes();
  return library;
}

// ---------- notes saved only in this browser ----------

/** Add or replace a note in this browser. `pushed` means it was also saved to GitHub. */
export function saveNoteInThisBrowser(id, text, pushed = false) {
  writeNotesSavedHere({ ...readNotesSavedHere(), [id]: { raw: text, pushed, saved: Date.now() } });
  const note = makeNote(id, text, 'local');
  const place = library.allNotes.findIndex((existing) => existing.id === id);
  if (place >= 0) library.allNotes[place] = note;
  else library.allNotes.push(note);
  connectTheNotes();
  return note;
}

/** Forget a note saved in this browser. Says whether there was one. */
export function removeNoteFromThisBrowser(id) {
  const savedHere = readNotesSavedHere();
  if (!(id in savedHere)) return false;
  delete savedHere[id];
  writeNotesSavedHere(savedHere);
  return true;
}

/** Is this note only in this browser (not on GitHub yet)? */
export function isSavedOnlyInThisBrowser(id) {
  const saved = readNotesSavedHere()[id];
  return Boolean(saved && !saved.pushed);
}

/** Where a note with these fields lives (its id): universe/category/title. */
export const noteIdFor = (fields) =>
  [fields.universe || library.universeShown, fields.type !== 'hub' && fields.category && addressNameFor(fields.category), addressNameFor(fields.title)].filter(Boolean).join('/');

// ---------- universes ----------

export const findUniverse = (id) => library.universes.find((universe) => universe.id === id) || null;

export const currentUniverse = () => findUniverse(library.universeShown) || library.universes[0] || { id: FIRST_UNIVERSE, name: 'ServiceNow', accent: '#3b82f6' };

/** Show another universe in the graph, docs and Architect. Says false if there is no such universe. */
export function showUniverse(id) {
  if (!findUniverse(id)) return false;
  if (id !== library.universeShown) {
    library.universeShown = id;
    rememberChoices({ universe: id, lastNote: null });
    connectTheNotes();
  }
  return true;
}

/** The universe a note id belongs to (the first part of the id), or null. */
export function universeOfNoteId(noteId) {
  const firstPart = String(noteId || '').split('/')[0];
  return findUniverse(firstPart) ? firstPart : null;
}
