// AI Knowledge Architect (#/architect): a conversation on the left shapes the draft on the right.
// Every note moves through Draft → In review → Approved → Published, and nothing reaches the vault
// (or GitHub) without the owner approving it.
//
// The screen's parts, one file each: draft-list.js (left), chat-pane.js (middle), draft-pane.js
// (right), review-and-publish.js (the steps under the draft). note-writer-state.js holds the drafts
// and every change to them. Talking to Claude: ask-claude.js; GitHub: publish-to-github.js.

import { whenThisHappens, theWindow, changeTheAddress, changeTheAddressQuietly } from '../shared/browser-words.js';
import { readDrafts } from '../shared/saved-in-this-browser.js';
import { make, makeIcon } from '../shared/page-pieces.js';
import { library, showUniverse } from '../notes/all-notes.js';
import { state, redraw, current, mine, universeOf, persist, createDraft } from './note-writer-state.js';
import { renderList } from './draft-list.js';
import { renderChat, renderMessages } from './chat-pane.js';
import { renderDoc } from './draft-pane.js';
import { renderStatus } from './review-and-publish.js';

function renderAll() {
  renderList();
  renderChat();
  renderDoc();
}
Object.assign(redraw, { all: renderAll, list: renderList, doc: renderDoc, status: renderStatus, messages: renderMessages });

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

// ---------- Mount ----------

export function open(el, param) {
  state.root = el;
  el.className = 'architect-view';
  state.drafts = readDrafts();
  el.append(
    make('aside', { class: 'drafts-pane' },
      make('div', { class: 'pane-head' }, make('h2', {}, 'Drafts'), make('button', { class: 'btn primary small', type: 'button', onclick: () => changeTheAddress('#/architect/new') }, makeIcon('plus'), 'New')),
      make('div', { class: 'draft-list', id: 'draft-list' }),
      make('div', { class: 'drafts-foot', id: 'drafts-foot' }),
    ),
    make('section', { class: 'chat-pane', id: 'chat-pane' }),
    make('section', { class: 'doc-pane', id: 'doc-pane' }),
  );
  const stopListeningForSettings = whenThisHappens('snu:settings', renderAll, { on: theWindow });
  update(param);
  return () => {
    stopListeningForSettings();
    state.streaming?.controller.abort();
    persist();
  };
}

export function update(param) {
  if (param === 'new') {
    const d = createDraft();
    changeTheAddressQuietly(`#/architect/${d.id}`);
    state.currentId = d.id;
  } else if (param && state.drafts.some((d) => d.id === param)) {
    state.currentId = param;
  } else if (!current() || universeOf(current()) !== library.universeShown) {
    state.currentId = mine()[0]?.id || null;
  }
  if (current()) showUniverse(universeOf(current()));
  state.tab = 'preview';
  renderAll();
}
