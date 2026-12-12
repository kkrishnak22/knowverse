// What the Documentation page (documentation-page.js) is showing, shared by its parts: the notes
// tree (notes-tree.js), the article (note-article.js) and the side panel (note-side-panel.js).
// Also the panel handles on the page's edges, which the article's buttons use too.

import { findOnPage, switchLook, hasLook, setHoverText, setSetting, forgetSetting } from '../shared/browser-words.js';
import { beforeTheNextFrame, tellEveryoneTheSizeChanged } from '../shared/screen-words.js';
import { rememberChoices } from '../shared/saved-in-this-browser.js';

export const page = {
  root: null,
  currentId: null,
  mini: null, // the small graph in the side panel
  showTheQuestionsTab: null, // brings the side panel's Q&A tab forward, when the note has questions
  treeFilter: '',
  branchesOpen: new Set(),
  unhydrate: null, // tears down the interactive blocks in the current article
};

export const TYPE_LABEL = { hub: 'Hub', category: 'Category', topic: 'Topic', subtopic: 'Subtopic' };
export const byTitle = (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true });

/** Stop the current article's blocks and its small graph, before the article is replaced. */
export function stopTheArticle() {
  page.unhydrate?.();
  page.unhydrate = null;
  page.mini?.close();
  page.mini = null;
}

/** Give the two edge handles words saying what a click does (show or hide which panel). */
export function labelHandles() {
  const label = (selector, collapsed, name) => {
    const handle = findOnPage(selector, page.root);
    const text = `${collapsed ? 'Show' : 'Hide'} the ${name}`;
    forgetSetting(handle, 'data-tip');
    setHoverText(handle, text);
    setSetting(handle, 'aria-label', text);
    setSetting(handle, 'aria-expanded', String(!collapsed));
  };
  label('.pane-handle.left', hasLook(page.root, 'tree-collapsed'), 'notes list');
  label('.pane-handle.right', hasLook(page.root, 'ctx-collapsed'), 'side panel');
}

/** Show or hide a side panel, and remember the choice. */
export function togglePane(look, key) {
  const now = switchLook(page.root, look);
  rememberChoices({ [key]: now });
  labelHandles();
  beforeTheNextFrame(tellEveryoneTheSizeChanged);
}
