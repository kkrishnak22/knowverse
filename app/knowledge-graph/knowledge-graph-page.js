// Home: the interactive knowledge graph with a preview drawer.

import { findOnPage } from '../shared/browser-words.js';
import { make, showInside, makeIcon, howMany } from '../shared/page-pieces.js';
import { library, whenTheLibraryChanges, colorOfNote, isSavedOnlyInThisBrowser, currentUniverse } from '../notes/all-notes.js';
import { notesLinkingHere, notesAbove } from '../notes/search-the-notes.js';
import { markdownToPage } from '../notes/markdown-to-page.js';
import { splitOffTheQuestions } from '../notes/questions-in-a-note.js';
import { NoteGraph, graphFromNotes } from '../shared/graph-drawer/graph.js';
import { draftFromNote } from '../ai-note-writer/ai-note-writer-page.js';

let graph = null;
let root = null;
let selectedId = null;
const hidden = new Set();

const TYPE_LABEL = { hub: 'Hub', category: 'Category', topic: 'Topic', subtopic: 'Subtopic' };

export function open(el, param) {
  root = el;
  el.className = 'graph-view';
  selectedId = null;

  const canvas = make('canvas', { 'aria-label': 'Knowledge graph' });
  const filter = make('input', { class: 'hud-filter', type: 'text', placeholder: 'Highlight nodes…', spellcheck: 'false', 'aria-label': 'Highlight nodes', oninput: applyFilter, onkeydown: (e) => {
    if (e.key === 'Enter' && graph.matches?.size) select([...graph.matches][0]);
    if (e.key === 'Escape') {
      e.target.value = '';
      applyFilter();
    }
  } });

  el.append(
    make('div', { class: 'graph-canvas' }, canvas),
    make('div', { class: 'hud hud-tl' },
      make('a', { class: 'hud-back', href: '#/' }, '← Multiverse'),
      make('h1', { id: 'graph-title' }, ''),
      make('p', { class: 'hud-stats', id: 'graph-stats' }),
      make('div', { class: 'hud-filter-wrap' }, makeIcon('search'), filter),
    ),
    make('div', { class: 'hud legend', id: 'graph-legend' }),
    make('div', { class: 'hud controls' },
      make('button', { class: 'icon-btn', title: 'Zoom in', 'aria-label': 'Zoom in', onclick: () => graph.zoomBy(1.4) }, makeIcon('plus')),
      make('button', { class: 'icon-btn', title: 'Zoom out', 'aria-label': 'Zoom out', onclick: () => graph.zoomBy(1 / 1.4) }, makeIcon('minus')),
      make('button', { class: 'icon-btn', title: 'Fit to screen', 'aria-label': 'Fit to screen', onclick: () => graph.fitOnScreen() }, makeIcon('fit')),
      make('button', { class: 'icon-btn active', id: 'label-toggle', title: 'Toggle labels', 'aria-label': 'Toggle labels', onclick: (e) => {
        graph.showNames(!graph.namesShown);
        e.currentTarget.classList.toggle('active', graph.namesShown);
      } }, makeIcon('tag')),
    ),
    make('div', { class: 'hud hint' }, 'Scroll to zoom · drag to pan · click a node to preview · double-click to open'),
    make('aside', { class: 'preview', id: 'graph-preview', 'aria-label': 'Note preview' }),
  );

  graph = new NoteGraph(canvas, {
    whenChosen: (n) => select(n?.id || null, false),
    whenOpened: (n) => (location.hash = `#/note/${n.id}`),
  });
  graph.hideCategories(hidden);
  load();
  graph.start();
  const off = whenTheLibraryChanges(load);
  if (param) select(param);

  return () => {
    off();
    graph.close();
    graph = null;
  };
}

export function update(param) {
  if (param) select(param);
  else if (selectedId && !library.noteById.has(selectedId)) select(null);
}

function load() {
  const { dots, links } = graphFromNotes(library.notes, library.links, colorOfNote);
  graph.show(dots, links);
  findOnPage('#graph-title', root).textContent = `${currentUniverse().name} Universe`;
  if (selectedId && !library.noteById.has(selectedId)) select(null);
  findOnPage('#graph-stats', root).textContent = library.notes.length
    ? `${howMany(library.notes.length, 'note')} · ${howMany(library.links.length, 'link')} · ${howMany(library.categories.length, 'category', 'categories')}`
    : 'No notes yet';
  renderLegend();
  root.querySelector('.graph-empty')?.remove();
  if (!library.notes.length) {
    root.append(make('div', { class: 'graph-empty' },
      make('div', { class: 'orbit' }),
      make('h2', {}, 'This universe is empty'),
      make('p', {}, library.loadingError ? `Notes could not be loaded (${library.loadingError}).` : `The ${currentUniverse().name} universe has no notes yet. Create the first one with the AI Knowledge Architect.`),
      make('a', { class: 'btn primary', href: '#/architect/new' }, makeIcon('sparkles'), 'Open the Architect'),
    ));
  }
}

function renderLegend() {
  const el = findOnPage('#graph-legend', root);
  showInside(el, 
    ...library.categories.map((c) =>
      make('button', { class: `legend-chip ${hidden.has(c.name) ? 'off' : ''}`, type: 'button', title: hidden.has(c.name) ? 'Show this cluster' : 'Hide this cluster', onclick: () => {
        hidden.has(c.name) ? hidden.delete(c.name) : hidden.add(c.name);
        renderLegend();
      } }, make('span', { class: 'dot', style: { background: c.color } }), c.name, make('span', { class: 'count' }, c.count))),
    hidden.size > 0 && make('button', { class: 'legend-chip reset', type: 'button', onclick: () => {
      hidden.clear();
      renderLegend();
    } }, 'Show all'),
  );
}

function applyFilter() {
  const q = findOnPage('.hud-filter', root).value.trim().toLowerCase();
  graph.markMatches(q ? new Set(library.notes.filter((n) => n.title.toLowerCase().includes(q) || n.tags.some((t) => t.includes(q))).map((n) => n.id)) : null);
}

function select(id, focus = true) {
  const note = id && library.noteById.get(id);
  selectedId = note ? note.id : null;
  graph.choose(selectedId);
  const drawer = findOnPage('#graph-preview', root);
  if (!note) {
    drawer.classList.remove('open');
    graph.leaveRoomOnTheRight(0);
    return;
  }
  renderPreview(drawer, note);
  drawer.classList.add('open');
  graph.leaveRoomOnTheRight(window.innerWidth > 900 ? 420 : 0);
  if (focus || window.innerWidth > 900) graph.flyTo(note.id, focus ? 1.35 : graph.camera.zoom);
}

function renderPreview(drawer, note) {
  const color = colorOfNote(note);
  const back = notesLinkingHere(note);
  const out = [...(library.linksOut.get(note.id) || [])].map((id) => library.noteById.get(id));
  const trail = notesAbove(note);
  const content = make('div', { class: 'prose compact', html: markdownToPage(splitOffTheQuestions(note.body).body).html });
  content.addEventListener('click', (e) => {
    const a = e.target.closest('a.wikilink[data-note]');
    if (a) {
      e.preventDefault();
      select(a.dataset.note);
    }
  });

  showInside(drawer, 
    make('header', { class: 'preview-head' },
      make('span', { class: 'badge', style: { '--c': color } }, make('span', { class: 'dot', style: { background: color } }), TYPE_LABEL[note.type]),
      isSavedOnlyInThisBrowser(note.id) && make('span', { class: 'badge subtle', title: 'Saved in this browser only' }, 'Local'),
      make('span', { class: 'spacer' }),
      make('button', { class: 'icon-btn', title: 'Close preview', 'aria-label': 'Close preview', onclick: () => select(null) }, makeIcon('x')),
    ),
    make('div', { class: 'preview-scroll' },
      trail.length > 0 && make('div', { class: 'crumbs' }, trail.map((a, i) => [i > 0 && make('span', { class: 'sep' }, '/'), make('button', { type: 'button', onclick: () => select(a.id) }, a.title)])),
      make('h2', {}, note.title),
      note.description && make('p', { class: 'lead' }, note.description),
      make('div', { class: 'preview-meta' },
        make('span', {}, makeIcon('link'), `${out.length} outgoing`),
        make('span', {}, makeIcon('arrowRight'), `${back.length} backlinks`),
      ),
      make('div', { class: 'preview-actions' },
        make('a', { class: 'btn primary', href: `#/note/${note.id}` }, 'Open note', makeIcon('arrowRight')),
        make('button', { class: 'btn', type: 'button', onclick: () => (location.hash = `#/architect/${draftFromNote(note.id)}`) }, makeIcon('sparkles'), 'Refine'),
      ),
      content,
      (out.length > 0 || back.length > 0) && make('div', { class: 'preview-links' },
        make('h3', {}, 'Connected notes'),
        make('div', { class: 'chips' }, [...new Set([...out, ...back.map((b) => b.note)])].map((n) =>
          make('button', { class: 'chip', type: 'button', onclick: () => select(n.id) }, make('span', { class: 'dot', style: { background: colorOfNote(n) } }), n.title))),
      ),
    ),
  );
  findOnPage('.preview-scroll', drawer).scrollTop = 0;
}
