// The Settings dialog: the Anthropic key for the Architect and the GitHub connection for publishing.
// Saving announces 'snu:settings' on window; the top bar and the Architect refresh themselves.

import { getSettings, saveSettings } from '../core/store.js';
import { $, h, icon, toast, openModal } from '../core/ui.js';
import { MODELS } from '../services/ai.js';
import { testConnection } from '../services/github.js';

export function openSettings(focus) {
  const s = getSettings();
  const field = (label, control, help) => h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), control, help && h('span', { class: 'field-help' }, help));
  const text = (key, attrs = {}) => h('input', { class: 'input', type: 'text', value: s[key], spellcheck: 'false', autocomplete: 'off', oninput: (e) => (s[key] = e.target.value.trim()), ...attrs });
  const select = (key, options) => h('select', { class: 'input', onchange: (e) => (s[key] = e.target.value) }, options.map(([v, l]) => h('option', { value: v, selected: s[key] === v }, l)));

  const testOut = h('span', { class: 'field-help' });
  const testBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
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

  const body = h('div', { class: 'settings' },
    h('section', { id: 'settings-ai' },
      h('h3', {}, icon('sparkles'), 'AI Knowledge Architect'),
      h('p', { class: 'muted' }, 'The Architect talks to Claude directly from this browser using your own Anthropic API key. Without a key it runs in an offline demo mode that only files your text into a skeleton.'),
      field('Anthropic API key', text('aiKey', { type: 'password', placeholder: 'sk-ant-…' })),
      h('div', { class: 'field-row' },
        field('Model', select('aiModel', MODELS.map((m) => [m.id, `${m.label} — ${m.note}`]))),
        field('Effort', select('aiEffort', [['low', 'Low — quickest'], ['medium', 'Medium'], ['high', 'High — most thorough']])),
      ),
    ),
    h('section', { id: 'settings-github' },
      h('h3', {}, icon('github'), 'GitHub publishing'),
      h('p', { class: 'muted' }, 'When connected, approving and publishing a note commits it as a Markdown file to your repository. Until then, published notes are kept in this browser only.'),
      h('div', { class: 'field-row' }, field('Owner', text('ghOwner', { placeholder: 'your-username' })), field('Repository', text('ghRepo', { placeholder: 'sn-universe' }))),
      h('div', { class: 'field-row' }, field('Branch', text('ghBranch', { placeholder: 'main' })), field('Content folder', text('ghDir', { placeholder: 'content' }))),
      field('Personal access token', text('ghToken', { type: 'password', placeholder: 'github_pat_…' }), 'A fine-grained token limited to this one repository with “Contents: Read and write”.'),
      h('div', { class: 'field-inline' }, testBtn, testOut),
    ),
    h('p', { class: 'muted small' }, icon('info'), 'Both keys are stored only in this browser (localStorage) and are sent only to api.anthropic.com and api.github.com. Don’t save them on a shared computer.'),
  );

  const modal = openModal({
    title: 'Settings',
    body,
    footer: [
      h('button', { class: 'btn', type: 'button', onclick: () => modal.close() }, 'Cancel'),
      h('button', { class: 'btn primary', type: 'button', onclick: () => {
        saveSettings({ ...s, ghBranch: s.ghBranch || 'main', ghDir: (s.ghDir || 'content').replace(/^\/+|\/+$/g, '') });
        modal.close();
        toast('Settings saved', 'success');
        window.dispatchEvent(new Event('snu:settings'));
      } }, 'Save settings'),
    ],
  });
  if (focus) $(`#settings-${focus}`, modal.el)?.scrollIntoView({ block: 'start' });
}
