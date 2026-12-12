// The side panel on the right of the Documentation page (documentation-page.js): a small graph of
// the note and its neighbours, the note's outline, the notes that link here, and related notes.
// A note with questions gets two tabs: "This page" (all of that) and "Q&A" (questions-panel.js).

import { findOnPage, findAllOnPage, changeTheAddress, setSetting, forgetSetting } from '../shared/browser-words.js';
import { make, showInside } from '../shared/page-pieces.js';
import { readRememberedChoices, rememberChoices } from '../shared/saved-in-this-browser.js';
import { translator } from '../shared/language.js';
import { makeTheQuestionsPane } from './questions-panel.js';
import { library, colorOfNote } from '../notes/all-notes.js';
import { notesLinkingHere, relatedNotes } from '../notes/search-the-notes.js';
import { NoteGraph } from '../shared/graph-drawer/graph.js';
import { page, byTitle } from './what-the-page-shows.js';

const linkToANote = (n, sub) => make('a', { class: 'ctx-link', href: `#/note/${n.id}` },
  make('span', { class: 'dot', style: { background: colorOfNote(n) } }),
  make('span', { class: 'ctx-text' }, make('span', { class: 'ctx-title' }, n.title), sub && make('span', { class: 'ctx-sub' }, sub)));

// The small graph colours notes by level (a course is all one colour by category, so its parts would look alike).
const LEVEL_COLORS = { hub: '#eef2ff', category: '#7c9cff', topic: '#a78bfa', subtopic: '#fbbf24' };
const colorOfLevel = (note) => LEVEL_COLORS[note.type] || colorOfNote(note);

/** A backlink's surrounding words as plain words: [[links]] become their words, and **bold**, *italic* and `code` marks go. */
const plainSnippet = (snippet) => snippet
  .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, title, shown) => shown || title)
  .replace(/\{\.(go|wait|stop)\}/g, '')
  .replace(/\*\*|__|[*`]/g, '');

const TAB_WORDS = { en: { thisPage: 'This page', qa: 'Q&A' }, te: { thisPage: 'Ee page', qa: 'Q&A' } };

export function renderContext(note) {
  const questions = makeTheQuestionsPane(note);
  const about = theAboutThisPagePart(note);
  const panel = findOnPage('#doc-context', page.root);
  page.showTheQuestionsTab = null;
  if (!questions) {
    showInside(panel, about.sections);
    about.drawTheGraph();
    return;
  }
  const say = translator(TAB_WORDS);
  const aboutPane = make('div', { class: 'ctx-tab-pane' }, about.sections);
  const count = findAllOnPage('.qa-item', questions).length;
  const tabs = [
    { name: 'about', words: say('thisPage'), pane: aboutPane },
    { name: 'qa', words: `${say('qa')} · ${count}`, pane: make('div', { class: 'ctx-tab-pane' }, questions) },
  ];
  const buttons = tabs.map((tab) => make('button', { type: 'button', role: 'tab', class: 'ctx-tab', onclick: () => chooseTheTab(tab.name) }, tab.words));
  const chooseTheTab = (name) => {
    rememberChoices({ sidePanelTab: name }); // only a reader's own choice is remembered
    showTheTab(name);
  };
  function showTheTab(name) {
    tabs.forEach((tab, i) => {
      const chosen = tab.name === name;
      setSetting(buttons[i], 'aria-selected', String(chosen));
      if (chosen) forgetSetting(tab.pane, 'hidden');
      else setSetting(tab.pane, 'hidden', '');
    });
    if (name === 'about') about.drawTheGraph();
    else stopTheSmallGraph();
  }
  showInside(panel, make('div', { class: 'ctx-tabs', role: 'tablist' }, buttons), tabs.map((tab) => tab.pane));
  // The questions show first, so readers see them without looking; "This page" only if they chose it.
  showTheTab(readRememberedChoices().sidePanelTab === 'about' ? 'about' : 'qa');
  page.showTheQuestionsTab = () => showTheTab('qa');
}

/** The "This page" part: the small graph, the outline, backlinks and related topics. */
function theAboutThisPagePart(note) {
  const back = notesLinkingHere(note).sort((a, b) => byTitle(a.note, b.note));
  const related = relatedNotes(note);
  const headings = (note._headings || []).filter((x) => x.level <= 3);
  const canvas = make('canvas', { 'aria-label': 'Local graph' });
  const sections = [
    make('section', { class: 'ctx-block' },
      make('h3', {}, 'Local graph', make('a', { class: 'ctx-action', href: `#/graph/${note.id}` }, 'Expand')),
      make('div', { class: 'mini-graph' }, canvas),
    ),
    headings.length > 1 && make('section', { class: 'ctx-block' },
      make('h3', {}, 'On this page'),
      make('nav', { class: 'outline' }, headings.map((heading) => make('button', { type: 'button', class: `l${heading.level}`, onclick: () => findOnPage(`#${CSS.escape(heading.id)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, heading.text))),
    ),
    make('section', { class: 'ctx-block' },
      make('h3', {}, 'Backlinks', make('span', { class: 'count' }, back.length)),
      back.length ? back.map((b) => linkToANote(b.note, plainSnippet(b.snippet))) : make('p', { class: 'ctx-empty' }, 'No other notes link here yet.'),
    ),
    make('section', { class: 'ctx-block' },
      make('h3', {}, 'Related topics'),
      related.length ? related.map((n) => linkToANote(n, n.category)) : make('p', { class: 'ctx-empty' }, 'Related notes appear as the vault grows.'),
    ),
  ];
  return { sections, drawTheGraph: () => drawTheSmallGraph(canvas, note) };
}

function stopTheSmallGraph() {
  page.mini?.close();
  page.mini = null;
}

/** This note and everything one link away, as a small graph. */
function drawTheSmallGraph(canvas, note) {
  stopTheSmallGraph();
  const ids = new Set([note.id, ...(library.linksOut.get(note.id) || []), ...(library.linksIn.get(note.id) || [])]);
  const nodes = [...ids].map((id) => library.noteById.get(id)).map((n) => ({ id: n.id, title: n.title, type: n.type, category: n.category, color: colorOfLevel(n) })); // by level, so the course and its parts differ
  page.mini = new NoteGraph(canvas, {
    small: true,
    settleBeforeShowing: true,
    whenChosen: (n) => n && n.id !== note.id && changeTheAddress(`#/note/${n.id}`),
    whenOpened: (n) => changeTheAddress(`#/note/${n.id}`),
  });
  page.mini.show(nodes, library.links.filter((l) => ids.has(l.source) && ids.has(l.target)));
  page.mini.choose(note.id);
  page.mini.start();
}
