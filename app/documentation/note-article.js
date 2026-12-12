// The article in the middle of the Documentation page (documentation-page.js): the bar of buttons
// over it, the note's heading, its words with their lesson blocks brought to life, the notes inside
// it, and links to the notes before and after it.

import { findOnPage, findAllOnPage, switchLook, setLookSetting, detailOf, changeTheAddress, currentAddressInFull } from '../shared/browser-words.js';
import { make, showInside, makeIcon, showAMessage } from '../shared/page-pieces.js';
import { rememberChoices } from '../shared/saved-in-this-browser.js';
import { library, colorOfNote, isSavedOnlyInThisBrowser, removeNoteFromThisBrowser, loadTheLibrary } from '../notes/all-notes.js';
import { notesAbove } from '../notes/search-the-notes.js';
import { noteInChosenLanguage, languageTagFor } from '../shared/language.js';
import { markdownToPage } from '../notes/markdown-to-page.js';
import { splitOffTheQuestions } from '../notes/questions-in-a-note.js';
import { termifyProse } from '../notes/underlined-words.js';
import { draftFromNote } from '../ai-note-writer/ai-note-writer-page.js';
import { bringTheBlocksToLife, closeTheBlock, BLOCKS_THAT_TRANSLATE_THEMSELVES } from '../lesson-blocks/lesson-blocks-list.js';
import { page, TYPE_LABEL, stopTheArticle, togglePane } from './what-the-page-shows.js';
import { inReadingOrder } from '../notes/reading-order.js';
import { makeTheQuestionsPane, questionsOfNote } from './questions-panel.js';
import { rememberThePagesQuestions } from '../notes/questions-that-come-back.js';
import { theQuestionsButton } from './find-the-questions.js';

/** No note to show: say so, with a way back and a way to write one. */
export function renderMissing(id) {
  stopTheArticle();
  showInside(findOnPage('#doc-context', page.root));
  showInside(findOnPage('#doc-article', page.root),
    make('div', { class: 'empty-state' },
      make('div', { class: 'orbit' }),
      make('h2', {}, id ? 'Note not found' : 'No notes yet'),
      make('p', {}, id ? `Nothing in the vault matches “${id}”.` : 'Create the first note with the AI Knowledge Architect.'),
      make('div', { class: 'row' }, make('a', { class: 'btn', href: '#/' }, 'Back to graph'), make('a', { class: 'btn primary', href: '#/architect/new' }, makeIcon('sparkles'), 'New note')),
    ),
  );
}

/**
 * Show a note. `keepLive`: the language changed, so games that translate themselves keep running
 * (no restart, progress kept) and every other block is rebuilt in the new language.
 */
export function renderArticle(note, keepLive = false) {
  const view = noteInChosenLanguage(note); // the words in the current language
  const { html, headings } = markdownToPage(splitOffTheQuestions(view.body).body); // the questions go to the side panel
  note._headings = headings;
  const article = findOnPage('#doc-article', page.root);
  const mounted = findAllOnPage('.kv-block[data-mounted]', article);
  const kept = keepLive ? mounted.filter((block) => BLOCKS_THAT_TRANSLATE_THEMSELVES.has(detailOf(block, 'kv'))) : [];
  if (kept.length) {
    for (const block of mounted) if (!kept.includes(block)) closeTheBlock(block);
  } else {
    page.unhydrate?.();
  }
  setLookSetting(article, '--note-color', colorOfNote(note));
  const howManyQuestions = note.placeholder ? 0 : questionsOfNote(note).questions.length;
  showInside(article,
    theArticleBar(note, view),
    theArticleHeading(note, view),
    make('div', { class: 'prose', html: html || '<p class="muted">This note has no content yet.</p>' }),
    theQuestionsButton(howManyQuestions),
    theQuestionsForSmallScreens(note),
    theNotesInside(note),
    thePager(note),
  );
  article.lang = languageTagFor(view.lang || 'en');
  if (!note.placeholder) rememberThePagesQuestions(note.id, howManyQuestions); // they come back on Learn
  const prose = findOnPage('.prose', article);
  if (prose && !note.placeholder) termifyProse(prose);
  bringTheBlocksBack(article, kept);
}

/** Put the blocks that kept running into the new article, and bring the others to life. */
function bringTheBlocksBack(article, kept) {
  for (const block of kept) {
    const slot = findOnPage(`.kv-block[data-kv="${detailOf(block, 'kv')}"]:not([data-mounted])`, article);
    if (slot) slot.replaceWith(block);
    else closeTheBlock(block); // the new version has no such block
  }
  const fresh = bringTheBlocksToLife(article);
  page.unhydrate = () => {
    fresh();
    kept.forEach((block) => block.isConnected && closeTheBlock(block));
  };
}

function theArticleBar(note, view) {
  const button = (look, words, icon, whenClicked, label = true) => make('button', { class: look, type: 'button', title: words, 'aria-label': words, onclick: whenClicked }, makeIcon(icon), label && make('span', {}, words));
  return make('div', { class: 'article-bar' },
    button('icon-btn tree-toggle', 'Browse notes', 'menu', () => switchLook(page.root, 'tree-open'), false),
    button('icon-btn pane-toggle', 'Show or hide the notes list', 'panelLeft', () => togglePane('tree-collapsed', 'treeCollapsed'), false),
    make('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' },
      notesAbove(note).map((a) => [make('a', { href: `#/note/${a.id}` }, a.title), make('span', { class: 'sep' }, '/')]),
      make('span', { class: 'here' }, view.title),
    ),
    make('span', { class: 'spacer' }),
    note.lesson && make('a', { class: 'btn ghost', href: `#/learn/${note.id}`, title: 'Open as an interactive lesson' }, makeIcon('learn'), make('span', {}, 'Lesson')),
    make('a', { class: 'btn ghost', href: `#/graph/${note.id}`, title: 'Show in graph' }, makeIcon('graph'), make('span', {}, 'Graph')),
    button('btn ghost', 'Copy link', 'link', () => navigator.clipboard?.writeText(currentAddressInFull()).then(() => showAMessage('Link copied', 'success'))),
    isSavedOnlyInThisBrowser(note.id) && button('icon-btn danger', 'Remove this local note from the vault', 'trash', () => removeTheLocalNote(note), false),
    button('btn', 'Refine in Architect', 'sparkles', () => changeTheAddress(`#/architect/${draftFromNote(note.id)}`)),
    button('icon-btn pane-toggle', 'Show or hide the side panel', 'panel', () => togglePane('ctx-collapsed', 'ctxCollapsed'), false),
  );
}

async function removeTheLocalNote(note) {
  if (!confirm(`Remove “${note.title}” from the vault in this browser? Its draft in the Architect is kept.`)) return;
  removeNoteFromThisBrowser(note.id);
  rememberChoices({ lastNote: null });
  await loadTheLibrary();
  changeTheAddress('#/note');
  showAMessage('Local note removed');
}

function theArticleHeading(note, view) {
  const color = colorOfNote(note);
  return make('header', { class: 'article-head' },
    make('div', { class: 'meta-row' },
      make('span', { class: 'badge', style: { '--c': color } }, make('span', { class: 'dot', style: { background: color } }), TYPE_LABEL[note.type]),
      note.placeholder && make('span', { class: 'badge subtle' }, 'Placeholder'),
      isSavedOnlyInThisBrowser(note.id) && make('span', { class: 'badge subtle', title: 'Saved in this browser only — not yet in GitHub' }, 'Local only'),
      note.updated && make('span', { class: 'meta' }, makeIcon('clock'), `Updated ${note.updated}`),
    ),
    make('h1', {}, view.title),
    view.description && make('p', { class: 'lead' }, view.description),
    note.tags.length > 0 && make('div', { class: 'tags' }, note.tags.map((tag) => make('span', { class: 'tag' }, `#${tag}`))),
  );
}

/** On screens too narrow for the side panel, its Q&A sits at the end of the page instead. */
function theQuestionsForSmallScreens(note) {
  const questions = makeTheQuestionsPane(note);
  return questions && make('section', { class: 'qa-under-article', 'aria-label': 'Q&A' }, questions);
}

/** Cards for the notes inside this one (a course's front door shows its own map instead). */
function theNotesInside(note) {
  const kids = [...library.children.get(note.id)].sort(inReadingOrder);
  if (!kids.length || /```kv-journey/.test(note.body)) return null;
  return make('section', { class: 'child-grid' },
    make('h2', {}, 'Inside'),
    make('div', { class: 'cards' }, kids.map((k) => make('a', { class: 'card', href: `#/note/${k.id}`, style: { '--c': colorOfNote(k) } },
      make('span', { class: 'card-title' }, make('span', { class: 'dot', style: { background: colorOfNote(k) } }), k.title),
      make('span', { class: 'card-desc' }, k.description || 'No description yet'),
      library.children.get(k.id).length > 0 && make('span', { class: 'card-meta' }, `${library.children.get(k.id).length} inside`)))),
  );
}

/** Links to the notes before and after this one under the same parent. */
function thePager(note) {
  const parent = library.parentOf.get(note.id);
  const siblings = parent ? [...library.children.get(parent.id)].sort(inReadingOrder) : [];
  const at = siblings.indexOf(note);
  const prev = at > 0 ? siblings[at - 1] : null;
  const next = at >= 0 && at < siblings.length - 1 ? siblings[at + 1] : null;
  if (!prev && !next) return null;
  return make('nav', { class: 'pager' },
    prev ? make('a', { class: 'pager-link', href: `#/note/${prev.id}` }, make('span', { class: 'pager-dir' }, '← Previous'), make('span', {}, prev.title)) : make('span', {}),
    next ? make('a', { class: 'pager-link next', href: `#/note/${next.id}` }, make('span', { class: 'pager-dir' }, 'Next →'), make('span', {}, next.title)) : make('span', {}),
  );
}
