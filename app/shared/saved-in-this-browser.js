// What the app remembers in this browser: settings, the user's choices (which universe, which
// lesson they were on…), drafts in the Architect, and notes saved only here.
//
//   readSaved(name, ifNothing)    what was saved under this name, or `ifNothing`
//   writeSaved(name, value)       save a value under this name
//   readSettings() / saveSettings(settings)
//   readRememberedChoices() / rememberChoices({ … })
//   readDrafts() / saveDrafts(drafts)
//   readNotesSavedHere() / writeNotesSavedHere(notes)
//
// Values are saved as text (JSON) through ./browser-words.js, so a reload brings them back.

import { readFromThisBrowser, writeToThisBrowser } from './browser-words.js';

// The name each kind of thing is saved under.
const SAVED_AS = {
  notesSavedHere: 'snu.localNotes',
  drafts: 'snu.drafts',
  settings: 'snu.settings',
  choices: 'snu.ui',
};

/** What was saved under this name, or `ifNothing` when nothing (or nothing readable) is there. */
export function readSaved(name, ifNothing) {
  const text = readFromThisBrowser(name);
  if (text == null) return ifNothing;
  try {
    return JSON.parse(text);
  } catch {
    return ifNothing; // the saved text was damaged
  }
}

/** Save a value under this name. */
export const writeSaved = (name, value) => writeToThisBrowser(name, JSON.stringify(value));

// ---------- settings ----------

export const DEFAULT_SETTINGS = {
  aiKey: '',
  aiModel: 'claude-opus-5-5',
  aiEffort: 'medium',
  ghOwner: '',
  ghRepo: '',
  ghBranch: 'main',
  ghToken: '',
  ghDir: 'notes',
};
export const readSettings = () => ({ ...DEFAULT_SETTINGS, ...readSaved(SAVED_AS.settings, {}) });
export const saveSettings = (settings) => writeSaved(SAVED_AS.settings, settings);

/** Is publishing to GitHub set up (an owner, a repository and a key)? */
export const isGitHubConnected = (settings = readSettings()) => Boolean(settings.ghOwner && settings.ghRepo && settings.ghToken);

// ---------- the user's choices ----------

/** Choices the app remembers between visits: { universe, recent, storySeen, … }. */
export const readRememberedChoices = () => readSaved(SAVED_AS.choices, {});

/** Remember some choices, keeping the others: rememberChoices({ universe: 'programming' }). */
export const rememberChoices = (someChoices) => writeSaved(SAVED_AS.choices, { ...readRememberedChoices(), ...someChoices });

// ---------- drafts (the Architect's workspace) ----------

export const readDrafts = () => readSaved(SAVED_AS.drafts, []);
export const saveDrafts = (drafts) => writeSaved(SAVED_AS.drafts, drafts);

// ---------- notes saved only in this browser ----------

/** { noteId: { raw, pushed, saved } }: `raw` is the note's file, `pushed` is true once it is on GitHub too. */
export const readNotesSavedHere = () => readSaved(SAVED_AS.notesSavedHere, {});
export const writeNotesSavedHere = (notes) => writeSaved(SAVED_AS.notesSavedHere, notes);
