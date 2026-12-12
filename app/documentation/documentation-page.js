// Documentation viewer (#/note/<id>): the notes tree on the left, the article in the middle, and a
// side panel on the right (small graph, outline, backlinks, related topics).
//
// The page's parts, one file each: notes-tree.js, note-article.js, note-side-panel.js, and
// what-the-page-shows.js (what is on show, shared by them, and the panel handles). Both side
// panels can be dragged wider or narrower by the line on their inner edge (app/shared/panel-divider.js).

import { findOnPage, switchLook, removeLook, whenThisHappens, setTheTabTitle, valueOf, goThereInstead } from '../shared/browser-words.js';
import { make, makeIcon } from '../shared/page-pieces.js';
import { sizeOf } from '../shared/screen-words.js';
import { makeAPanelDivider } from '../shared/panel-divider.js';
import { readRememberedChoices, rememberChoices } from '../shared/saved-in-this-browser.js';
import { library, whenTheLibraryChanges } from '../notes/all-notes.js';
import { notesAbove } from '../notes/search-the-notes.js';
import { mapAddressFor } from '../notes/read-the-course.js';
import { page, stopTheArticle, labelHandles, togglePane } from './what-the-page-shows.js';
import { renderTree, setAll, filterTheTree } from './notes-tree.js';
import { renderMissing, renderArticle } from './note-article.js';
import { renderContext } from './note-side-panel.js';

export function open(el, param) {
  page.root = el;
  el.className = 'docs-view';
  const remembered = readRememberedChoices();
  page.branchesOpen = new Set(remembered.treeOpen || []);
  switchLook(el, 'tree-collapsed', Boolean(remembered.treeCollapsed));
  switchLook(el, 'ctx-collapsed', Boolean(remembered.ctxCollapsed));
  const pieces = thePagePieces();
  const lines = theLinesBetweenThePanels(el, pieces);
  el.append(...pieces, ...lines.map((line) => line.piece));
  labelHandles();
  const stopWatchingTheLibrary = whenTheLibraryChanges(() => show(page.currentId));
  // A note with a Telugish version (<name>.te.md) switches with the top bar's language switch.
  const stopWatchingTheLanguage = whenThisHappens('kv-lang-changed', () => show(page.currentId, true));
  show(param);
  return () => {
    stopWatchingTheLibrary();
    stopWatchingTheLanguage();
    stopTheArticle();
    lines.forEach((line) => line.stop());
  };
}

export function update(param) {
  show(param);
}

function thePagePieces() {
  const iconButton = (words, icon, whenClicked) => make('button', { class: 'icon-btn', type: 'button', title: words, 'aria-label': words, onclick: whenClicked }, makeIcon(icon));
  return [
    make('aside', { class: 'tree-pane', 'aria-label': 'Notes' },
      make('div', { class: 'pane-head' },
        make('div', { class: 'tree-filter' }, makeIcon('search'), make('input', { type: 'text', placeholder: 'Filter notes…', spellcheck: 'false', 'aria-label': 'Filter notes', oninput: (typing) => filterTheTree(valueOf(typing.target)) })),
        iconButton('Expand all', 'unfold', () => setAll(true)),
        iconButton('Collapse all', 'fold', () => setAll(false)),
      ),
      make('nav', { class: 'tree', id: 'doc-tree' }),
    ),
    make('div', { class: 'tree-scrim', onclick: () => removeLook(page.root, 'tree-open') }),
    make('section', { class: 'article-pane', id: 'doc-scroll' }, make('div', { class: 'article', id: 'doc-article' })),
    make('aside', { class: 'context-pane', id: 'doc-context', 'aria-label': 'Note context' }),
    // Handles on the panel edges: click to collapse or expand the left and right bars.
    make('button', { class: 'pane-handle left', type: 'button', onclick: () => togglePane('tree-collapsed', 'treeCollapsed') }, makeIcon('chevronLeft')),
    make('button', { class: 'pane-handle right', type: 'button', onclick: () => togglePane('ctx-collapsed', 'ctxCollapsed') }, makeIcon('chevron')),
  ];
}

const NARROWEST_NOTE = 480; // pixels: the note in the middle always keeps a comfortable reading width

/** The two lines to drag: on the right edge of the notes tree and on the left edge of the side panel. */
function theLinesBetweenThePanels(el, pieces) {
  const [tree, , , sidePanel] = pieces;
  const roomLeftFor = (otherPanel) => () => sizeOf(el).width - sizeOf(otherPanel).width - NARROWEST_NOTE;
  return [
    makeAPanelDivider({ page: el, panel: tree, side: 'left', lookSetting: '--tree-chosen', narrowest: 200, widest: () => Math.min(480, roomLeftFor(sidePanel)()),
      rememberAs: 'treeWidth', label: 'Drag to make the notes list wider or narrower (← →, double-click to reset)', look: 'tree-line' }),
    makeAPanelDivider({ page: el, panel: sidePanel, side: 'right', lookSetting: '--ctx-chosen', narrowest: 260, widest: () => Math.min(560, roomLeftFor(tree)()),
      rememberAs: 'sidePanelWidth', label: 'Drag to make the side panel wider or narrower (← →, double-click to reset)', look: 'side-panel-line' }),
  ];
}

function defaultNote() {
  const last = library.noteById.get(readRememberedChoices().lastNote);
  return last || library.notes.find((n) => n.type === 'hub') || library.notes[0] || null;
}

/** Show a note. `relang`: the language changed, so keep the reader's place and any live game. */
function show(id, relang = false) {
  const note = (id && library.noteById.get(id)) || (!id && defaultNote());
  // A course (or one of its chapters) is played on its journey map, not read as a page.
  const map = mapAddressFor(note);
  if (map) return void goThereInstead(map);
  removeLook(page.root, 'tree-open');
  if (!note) {
    page.currentId = null;
    renderTree();
    renderMissing(id);
    return;
  }
  const sameNote = note.id === page.currentId;
  page.currentId = note.id;
  for (const above of notesAbove(note)) page.branchesOpen.add(above.id);
  const recent = [note.id, ...(readRememberedChoices().recent || []).filter((r) => r !== note.id)].slice(0, 8);
  rememberChoices({ lastNote: note.id, recent, treeOpen: [...page.branchesOpen] });
  setTheTabTitle(`${note.title} · ${library.name}`);
  renderTree();
  const scroller = findOnPage('#doc-scroll', page.root);
  const top = scroller.scrollTop;
  renderArticle(note, relang && sameNote);
  renderContext(note);
  scroller.scrollTop = relang ? top : 0;
}
