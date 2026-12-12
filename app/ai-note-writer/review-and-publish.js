// The review steps of the AI Knowledge Architect, under the draft: Draft → In review → Approved →
// Published. Nothing reaches the vault or GitHub until the owner approves it. Also: deleting a draft.

import { make, showInside, makeIcon, showAMessage, openAWindowOnTop } from '../shared/page-pieces.js';
import { findOnPage, changeTheAddress } from '../shared/browser-words.js';
import { readSettings, isGitHubConnected } from '../shared/saved-in-this-browser.js';
import { library, noteIdFor, saveNoteInThisBrowser } from '../notes/all-notes.js';
import { writeNoteFile } from '../notes/note-file.js';
import { publishFile } from './publish-to-github.js';
import { openSettings } from './settings-window.js';
import { state, redraw, current, mine, persist, checks, STAGES } from './note-writer-state.js';

function setStatus(d, status) {
  d.status = status;
  d.updated = Date.now();
  persist();
  redraw.list();
  redraw.status();
}

export function renderStatus() {
  const d = current();
  const stepper = findOnPage('#doc-stepper', state.root);
  const actions = findOnPage('#doc-actions', state.root);
  if (!d || !stepper) return;
  const at = STAGES.findIndex((s) => s.id === d.status);
  showInside(stepper, ...STAGES.map((s, i) => make('div', { class: `step ${i < at ? 'done' : i === at ? 'current' : ''}` }, make('span', { class: 'step-dot' }, i < at ? makeIcon('check') : String(i + 1)), make('span', { class: 'step-label' }, s.label))));

  const s = readSettings();
  const gh = isGitHubConnected(s);
  const btn = (label, cls, onclick, ico, disabled) => make('button', { class: `btn ${cls}`, type: 'button', onclick, disabled }, ico && makeIcon(ico), label);
  let content;

  if (d.status === 'draft') {
    content = [
      make('p', { class: 'action-note' }, 'Work on the draft with the Architect or by hand. When it reads right, send it for review.'),
      make('div', { class: 'row' }, btn('Send for review', 'primary', () => setStatus(d, 'review'), 'arrowRight', !d.body.trim())),
    ];
  } else if (d.status === 'review') {
    const list = checks(d);
    const blocked = list.some((c) => c.required && !c.ok);
    content = [
      make('ul', { class: 'checklist' }, list.map((c) => make('li', { class: c.ok ? 'ok' : c.required ? 'fail' : 'warn' }, makeIcon(c.ok ? 'check' : 'info'), c.label))),
      make('div', { class: 'row' },
        btn('Back to draft', '', () => setStatus(d, 'draft')),
        btn('Approve', 'primary', () => {
          setStatus(d, 'approved');
          showAMessage('Approved — ready to publish', 'success');
        }, 'check', blocked)),
    ];
  } else if (d.status === 'approved') {
    content = [
      make('p', { class: 'action-note' }, gh
        ? ['Approved. Publishing commits ', make('code', {}, `${s.ghDir}/${d.noteId || noteIdFor(d)}.md`), ` to ${s.ghOwner}/${s.ghRepo}.`]
        : ['Approved. GitHub is not connected, so publishing adds the note to the vault in this browser only. ', make('button', { class: 'link', type: 'button', onclick: () => openSettings('github') }, 'Connect GitHub')]),
      make('div', { class: 'row' },
        btn('Back to draft', '', () => setStatus(d, 'draft')),
        btn(gh ? 'Publish to GitHub' : 'Publish to local vault', 'primary', (e) => publish(d, e.currentTarget), gh ? 'github' : 'upload')),
    ];
  } else {
    content = [
      make('p', { class: 'action-note ok' }, makeIcon('check'), d.publishedTo === 'github' ? 'Published to GitHub and live in the vault.' : 'Published to the vault in this browser.'),
      make('div', { class: 'row' },
        btn('Revise', '', () => setStatus(d, 'draft'), 'edit'),
        make('a', { class: 'btn', href: `#/graph/${d.noteId}` }, makeIcon('graph'), 'Show in graph'),
        make('a', { class: 'btn primary', href: `#/note/${d.noteId}` }, 'Open note', makeIcon('arrowRight'))),
    ];
  }
  showInside(actions, ...content);
}

async function publish(d, button) {
  const s = readSettings();
  const id = d.noteId || noteIdFor(d);
  const raw = writeNoteFile({ ...d, status: 'published', updated: new Date().toISOString().slice(0, 10) });
  button.disabled = true;
  try {
    if (isGitHubConnected(s)) {
      button.lastChild.textContent = 'Publishing…';
      const existed = library.noteById.has(id);
      await publishFile(s, `${id}.md`, raw, `${existed ? 'Update' : 'Add'} note: ${d.title}`);
      saveNoteInThisBrowser(id, raw, true);
      d.publishedTo = 'github';
    } else {
      saveNoteInThisBrowser(id, raw, false);
      d.publishedTo = 'local';
    }
    d.noteId = id;
    d.status = 'published';
    d.updated = Date.now();
    persist();
    redraw.all();
    showAMessage(d.publishedTo === 'github' ? 'Committed to GitHub — the site updates after the next deploy' : 'Published to your local vault', 'success', 5000);
  } catch (err) {
    button.disabled = false;
    button.lastChild.textContent = 'Publish to GitHub';
    showAMessage(err.message, 'error', 8000);
  }
}

export function confirmDelete(d) {
  const modal = openAWindowOnTop({
    title: 'Delete this draft?',
    body: make('p', {}, `“${d.title}” and its conversation will be removed from this browser.`, d.status === 'published' ? ' The published note itself stays in the vault.' : ''),
    footer: [
      make('button', { class: 'btn', type: 'button', onclick: () => modal.close() }, 'Cancel'),
      make('button', { class: 'btn danger', type: 'button', onclick: () => {
        state.drafts = state.drafts.filter((x) => x.id !== d.id);
        persist();
        modal.close();
        state.currentId = null;
        changeTheAddress(mine()[0] ? `#/architect/${mine()[0].id}` : '#/architect');
        if (!mine()[0]) redraw.all();
      } }, 'Delete draft'),
    ],
  });
}
