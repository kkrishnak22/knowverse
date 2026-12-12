// The notes tree on the left of the Documentation page (documentation-page.js): every note in its
// place under its parent, folding branches, and a filter box.

import { findOnPage, scrollIntoSight } from '../shared/browser-words.js';
import { make, showInside, makeIcon } from '../shared/page-pieces.js';
import { rememberChoices } from '../shared/saved-in-this-browser.js';
import { library, colorOfNote } from '../notes/all-notes.js';
import { page } from './what-the-page-shows.js';
import { inReadingOrder } from '../notes/reading-order.js';

/** Draw the tree again: filtered when the filter box has words, else as branches. */
export function renderTree() {
  const tree = findOnPage('#doc-tree', page.root);
  if (!library.notes.length) {
    showInside(tree, make('p', { class: 'tree-empty' }, 'No notes yet.'));
    return;
  }
  if (page.treeFilter) {
    const hits = library.notes.filter((n) => n.title.toLowerCase().includes(page.treeFilter));
    showInside(tree, ...(hits.length ? hits.map((n) => row(n, 0, false)) : [make('p', { class: 'tree-empty' }, 'No notes match.')]));
    return;
  }
  const roots = library.notes.filter((n) => !library.parentOf.has(n.id)).sort((a, b) => (b.type === 'hub') - (a.type === 'hub') || inReadingOrder(a, b));
  const rows = [];
  const walk = (n, depth) => {
    const kids = [...library.children.get(n.id)].sort(inReadingOrder);
    // The hub is always expanded so the categories are visible at a glance.
    const expanded = n.type === 'hub' || page.branchesOpen.has(n.id);
    rows.push(row(n, depth, kids.length > 0, expanded, kids.length));
    if (expanded) for (const k of kids) walk(k, depth + 1);
  };
  roots.forEach((r) => walk(r, 0));
  showInside(tree, ...rows);
  scrollIntoSight(findOnPage('.tree-row.active', tree));
}

function row(n, depth, hasKids, expanded, count) {
  const toggle = (click) => {
    click.preventDefault();
    click.stopPropagation();
    if (page.branchesOpen.has(n.id)) page.branchesOpen.delete(n.id);
    else page.branchesOpen.add(n.id);
    rememberChoices({ treeOpen: [...page.branchesOpen] });
    renderTree();
  };
  return make('a', { class: `tree-row ${n.id === page.currentId ? 'active' : ''} t-${n.type}`, href: `#/note/${n.id}`, style: { paddingLeft: `${10 + depth * 14}px` } },
    hasKids && n.type !== 'hub'
      ? make('button', { class: `twisty ${expanded ? 'open' : ''}`, type: 'button', 'aria-label': expanded ? 'Collapse' : 'Expand', onclick: toggle }, makeIcon('chevron'))
      : make('span', { class: 'twisty-gap' }),
    make('span', { class: 'dot', style: { background: colorOfNote(n) } }),
    make('span', { class: 'tree-title' }, n.title),
    count > 0 && make('span', { class: 'count' }, count),
  );
}

/** Expand or collapse every branch of the tree. */
export function setAll(expand) {
  page.branchesOpen = new Set(expand ? library.notes.filter((n) => (library.children.get(n.id) || []).length).map((n) => n.id) : []);
  rememberChoices({ treeOpen: [...page.branchesOpen] });
  renderTree();
}

/** Only the notes whose title has these words (empty: the whole tree). */
export function filterTheTree(words) {
  page.treeFilter = words.trim().toLowerCase();
  renderTree();
}
