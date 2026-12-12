// The left column of the AI Knowledge Architect: the drafts in this universe, and two cards
// saying whether Claude and GitHub are connected.

import { findOnPage } from '../shared/browser-words.js';
import { make, showInside, howLongAgo } from '../shared/page-pieces.js';
import { readSettings, isGitHubConnected } from '../shared/saved-in-this-browser.js';
import { currentUniverse } from '../notes/all-notes.js';
import { modelLabel } from './ask-claude.js';
import { openSettings } from './settings-window.js';
import { state, mine, STAGES } from './note-writer-state.js';

export function renderList() {
  const s = readSettings();
  showInside(findOnPage('#draft-list', state.root), 
    ...(mine().length
      ? mine().map((d) =>
          make('a', { class: `draft-item ${d.id === state.currentId ? 'active' : ''}`, href: `#/architect/${d.id}` },
            make('span', { class: 'draft-title' }, d.title || 'Untitled note'),
            make('span', { class: 'draft-meta' }, make('span', { class: `status s-${d.status}` }, STAGES.find((x) => x.id === d.status).label), make('span', {}, howLongAgo(d.updated)))))
      : [make('p', { class: 'pane-empty' }, `No drafts in the ${currentUniverse().name} universe yet. Start one and build it up through conversation.`)]),
  );
  showInside(findOnPage('#drafts-foot', state.root), 
    make('button', { class: 'mode-card', type: 'button', onclick: () => openSettings('ai') },
      make('span', { class: `mode-dot ${s.aiKey ? 'on' : ''}` }),
      make('span', { class: 'mode-text' }, make('strong', {}, s.aiKey ? modelLabel(s.aiModel) : 'Offline demo mode'), make('span', {}, s.aiKey ? 'AI connected' : 'Add an API key to enable AI'))),
    make('button', { class: 'mode-card', type: 'button', onclick: () => openSettings('github') },
      make('span', { class: `mode-dot ${isGitHubConnected(s) ? 'on' : ''}` }),
      make('span', { class: 'mode-text' }, make('strong', {}, isGitHubConnected(s) ? `${s.ghOwner}/${s.ghRepo}` : 'GitHub not connected'), make('span', {}, isGitHubConnected(s) ? 'Publishes as commits' : 'Publishing stays in this browser'))),
  );
}
