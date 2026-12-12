// The Settings dialog: the Anthropic key for the Architect and the GitHub connection for publishing.
// Saving announces 'snu:settings' on window; the top bar and the Architect refresh themselves.

import { findOnPage } from '../shared/browser-words.js';
import { make, makeIcon, showAMessage, openAWindowOnTop } from '../shared/page-pieces.js';
import { readSettings, saveSettings } from '../shared/saved-in-this-browser.js';
import { MODELS } from './ask-claude.js';
import { testConnection } from './publish-to-github.js';

export function openSettings(focus) {
  const s = readSettings();
  const field = (label, control, help) => make('label', { class: 'field' }, make('span', { class: 'field-label' }, label), control, help && make('span', { class: 'field-help' }, help));
  const text = (key, attrs = {}) => make('input', { class: 'input', type: 'text', value: s[key], spellcheck: 'false', autocomplete: 'off', oninput: (e) => (s[key] = e.target.value.trim()), ...attrs });
  const select = (key, options) => make('select', { class: 'input', onchange: (e) => (s[key] = e.target.value) }, options.map(([v, l]) => make('option', { value: v, selected: s[key] === v }, l)));

  const testOut = make('span', { class: 'field-help' });
  const testBtn = make('button', { class: 'btn', type: 'button', onclick: async () => {
    if (!s.ghOwner || !s.ghRepo || !s.ghToken) {
      testOut.textContent = 'Fill in owner, repository and token first.';
      testOut.className = 'field-help warn';
      return;
    }
    testBtn.disabled = true;
    testOut.className = 'field-help';
    testOut.textContent = 'Testing…';
    try {
      const r = await testConnection(s);
      testOut.textContent = r.canPush ? `Connected to ${r.name} (${r.private ? 'private' : 'public'}) with write access.` : `Connected to ${r.name}, but this token cannot write to it.`;
      testOut.className = `field-help ${r.canPush ? 'ok' : 'warn'}`;
    } catch (err) {
      testOut.textContent = err.message;
      testOut.className = 'field-help warn';
    }
    testBtn.disabled = false;
  } }, 'Test connection');

  const body = make('div', { class: 'settings' },
    make('section', { id: 'settings-ai' },
      make('h3', {}, makeIcon('sparkles'), 'AI Knowledge Architect'),
      make('p', { class: 'muted' }, 'The Architect talks to Claude directly from this browser using your own Anthropic API key. Without a key it runs in an offline demo mode that only files your text into a skeleton.'),
      field('Anthropic API key', text('aiKey', { type: 'password', placeholder: 'sk-ant-…' })),
      make('div', { class: 'field-row' },
        field('Model', select('aiModel', MODELS.map((m) => [m.id, `${m.label} — ${m.note}`]))),
        field('Effort', select('aiEffort', [['low', 'Low — quickest'], ['medium', 'Medium'], ['high', 'High — most thorough']])),
      ),
    ),
    make('section', { id: 'settings-github' },
      make('h3', {}, makeIcon('github'), 'GitHub publishing'),
      make('p', { class: 'muted' }, 'When connected, approving and publishing a note commits it as a Markdown file to your repository. Until then, published notes are kept in this browser only.'),
      make('div', { class: 'field-row' }, field('Owner', text('ghOwner', { placeholder: 'your-username' })), field('Repository', text('ghRepo', { placeholder: 'sn-universe' }))),
      make('div', { class: 'field-row' }, field('Branch', text('ghBranch', { placeholder: 'main' })), field('Notes folder', text('ghDir', { placeholder: 'notes' }))),
      field('Personal access token', text('ghToken', { type: 'password', placeholder: 'github_pat_…' }), 'A fine-grained token limited to this one repository with “Contents: Read and write”.'),
      make('div', { class: 'field-inline' }, testBtn, testOut),
    ),
    make('p', { class: 'muted small' }, makeIcon('info'), 'Both keys are stored only in this browser (localStorage) and are sent only to api.anthropic.com and api.github.com. Don’t save them on a shared computer.'),
  );

  const modal = openAWindowOnTop({
    title: 'Settings',
    body,
    footer: [
      make('button', { class: 'btn', type: 'button', onclick: () => modal.close() }, 'Cancel'),
      make('button', { class: 'btn primary', type: 'button', onclick: () => {
        saveSettings({ ...s, ghBranch: s.ghBranch || 'main', ghDir: (s.ghDir || 'notes').replace(/^\/+|\/+$/g, '') });
        modal.close();
        showAMessage('Settings saved', 'success');
        window.dispatchEvent(new Event('snu:settings'));
      } }, 'Save settings'),
    ],
  });
  if (focus) findOnPage(`#settings-${focus}`, modal.el)?.scrollIntoView({ block: 'start' });
}
