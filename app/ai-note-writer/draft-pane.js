// The right column of the AI Knowledge Architect: the note being drafted, as a preview, as
// Markdown to edit by hand, or as its properties (title, type, category, parent, tags).

import { findOnPage, findAllOnPage, setSetting, afterWaiting } from '../shared/browser-words.js';
import { make, showInside, makeIcon, saveAsAFile } from '../shared/page-pieces.js';
import { readSettings } from '../shared/saved-in-this-browser.js';
import { library, noteIdFor, findNoteByLink, colorOfNote } from '../notes/all-notes.js';
import { markdownToPage } from '../notes/markdown-to-page.js';
import { state, redraw, current, persist, persistSoon, draftMarkdown, snapshot, touch, undo } from './note-writer-state.js';
import { confirmDelete } from './review-and-publish.js';

export function renderDoc() {
  const pane = findOnPage('#doc-pane', state.root);
  const d = current();
  if (!d) {
    showInside(pane, make('div', { class: 'doc-placeholder' }, makeIcon('file'), make('p', {}, 'The note you are drafting appears here.')));
    return;
  }
  const tabBtn = (id, label, ico) => make('button', { class: `tab ${state.tab === id ? 'active' : ''}`, type: 'button', role: 'tab', 'aria-selected': state.tab === id, onclick: () => {
    state.tab = id;
    renderDoc();
  } }, makeIcon(ico), label);

  showInside(pane, 
    make('div', { class: 'stepper', id: 'doc-stepper' }),
    make('div', { class: 'tabs', role: 'tablist' },
      tabBtn('preview', 'Preview', 'eye'), tabBtn('markdown', 'Markdown', 'code'), tabBtn('properties', 'Properties', 'sliders'),
      make('span', { class: 'spacer' }),
      make('button', { class: 'icon-btn', type: 'button', title: 'Undo last change', 'aria-label': 'Undo last change', disabled: !d.history.length, onclick: undo }, makeIcon('undo')),
      make('button', { class: 'icon-btn', type: 'button', title: 'Download .md', 'aria-label': 'Download Markdown', onclick: () => saveAsAFile(`${noteIdFor(d).split('/').pop()}.md`, draftMarkdown(d)) }, makeIcon('download')),
      make('button', { class: 'icon-btn danger', type: 'button', title: 'Delete draft', 'aria-label': 'Delete draft', onclick: () => confirmDelete(d) }, makeIcon('trash')),
    ),
    make('div', { class: 'doc-body', id: 'doc-body' }),
    make('div', { class: 'doc-actions', id: 'doc-actions' }),
  );
  redraw.status();
  const body = findOnPage('#doc-body', pane);
  if (state.tab === 'preview') renderPreviewInto(body, d);
  else if (state.tab === 'markdown') renderEditor(body, d);
  else renderProperties(body, d);
}

export function renderPreviewInto(body, d, live = false) {
  if (!body) return;
  const color = colorOfNote({ type: d.type, category: d.category });
  const stick = live && body.scrollHeight - body.scrollTop - body.clientHeight < 120;
  body.className = `doc-body preview-tab ${live ? 'live' : ''}`;
  showInside(body, 
    make('div', { class: 'meta-row' },
      make('span', { class: 'badge', style: { '--c': color } }, make('span', { class: 'dot', style: { background: color } }), d.type),
      d.category && make('span', { class: 'badge subtle' }, d.category),
      d.parent && make('span', { class: `badge subtle ${findNoteByLink(d.parent) ? '' : 'warn'}`, title: findNoteByLink(d.parent) ? 'Parent note' : 'This parent note does not exist yet' }, `↑ ${d.parent}`),
    ),
    make('h1', { class: 'doc-title' }, d.title || 'Untitled note'),
    d.description && make('p', { class: 'lead' }, d.description),
    d.tags?.length > 0 && make('div', { class: 'tags' }, d.tags.map((t) => make('span', { class: 'tag' }, `#${t}`))),
    d.body.trim()
      ? make('div', { class: 'prose', html: markdownToPage(d.body).html })
      : make('div', { class: 'doc-blank' }, makeIcon('sparkles'), make('p', {}, 'The note takes shape here as you talk with the Architect. You can also write it by hand in the Markdown tab.')),
  );
  if (stick) body.scrollTop = body.scrollHeight;
  for (const link of findAllOnPage('a.wikilink', body)) setSetting(link, 'target', '_blank');
}

function renderEditor(body, d) {
  body.className = 'doc-body editor-tab';
  showInside(body, 
    make('textarea', { class: 'md-editor', spellcheck: 'true', placeholder: '## Section\n\nWrite Markdown here. Link notes with [[Note Title]].', 'aria-label': 'Markdown source', value: d.body,
      oninput: (e) => {
        if (!d._typing) {
          snapshot(d);
          d._typing = true;
          afterWaiting(4000, () => delete d._typing);
        }
        d.body = e.target.value;
        if (touch(d)) redraw.list();
        redraw.status();
        persistSoon();
      } }),
  );
  body.firstChild.value = d.body;
}

function renderProperties(body, d) {
  body.className = 'doc-body props-tab';
  const set = (key, value) => {
    snapshot(d);
    d[key] = value;
    touch(d);
    persist();
    redraw.list();
    redraw.status();
  };
  const field = (label, control, help) => make('label', { class: 'field' }, make('span', { class: 'field-label' }, label), control, help && make('span', { class: 'field-help' }, help));
  const text = (key, attrs = {}) => make('input', { class: 'input', type: 'text', value: d[key] || '', onchange: (e) => set(key, e.target.value.trim()), ...attrs });
  const cats = library.categories.map((c) => c.name);
  const parents = library.notes.filter((n) => (d.type === 'subtopic' ? n.type === 'topic' : d.type === 'topic' ? n.type === 'category' : n.type === 'hub')).map((n) => n.title);

  showInside(body, 
    field('Title', text('title'), 'Other notes link to this one by its title.'),
    make('div', { class: 'field-row' },
      field('Type', make('select', { class: 'input', onchange: (e) => {
        set('type', e.target.value);
        renderDoc();
      } }, ['category', 'topic', 'subtopic'].map((t) => make('option', { value: t, selected: d.type === t }, t[0].toUpperCase() + t.slice(1))))),
      field('Category', [text('category', { list: 'cat-options', placeholder: 'Choose or type a new one' }), make('datalist', { id: 'cat-options' }, cats.map((c) => make('option', { value: c })))]),
    ),
    field('Parent note', [text('parent', { list: 'parent-options', placeholder: 'The note directly above this one' }), make('datalist', { id: 'parent-options' }, parents.map((p) => make('option', { value: p })))], 'Sets where the note sits in the hierarchy and draws its link in the graph.'),
    field('Description', make('textarea', { class: 'input', rows: 2, onchange: (e) => set('description', e.target.value.trim()) }, d.description || ''), 'One sentence. Shown under the title, in search and in previews.'),
    field('Tags', make('input', { class: 'input', type: 'text', value: (d.tags || []).join(', '), placeholder: 'comma, separated', onchange: (e) => set('tags', e.target.value.split(',').map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean)) })),
    make('div', { class: 'path-preview' }, makeIcon('file'), make('code', {}, `${readSettings().ghDir || 'notes'}/${d.noteId || noteIdFor(d)}.md`)),
  );
}
