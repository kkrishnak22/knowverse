// App shell: boot, routing, navigation rail, top bar and command palette.

import { loadVault, vault, on, getSettings, githubReady, search, colorOf, getUi, setUniverse, universeOfId, currentUniverse } from './core/store.js';
import { $, h, fill, icon, hydrateIcons, toast, count } from './core/ui.js';
import * as multiverseView from './views/multiverseView.js';
import * as graphView from './views/graphView.js';
import * as docsView from './views/docsView.js';
import * as architectView from './views/architectView.js';
import * as learnView from './views/learnView.js';
import { openSettings } from './views/settings.js';
import { installPeek } from './overlays/peek.js';
import { installTooltips } from './overlays/tooltip.js';
import { installWordCards } from './overlays/words.js';
import { LANGS, getLang, setLang } from './core/i18n.js';

const ROUTES = {
  '': { view: multiverseView, name: 'Multiverse', nav: 'home' },
  u: { view: graphView, name: 'Graph', nav: 'graph' },
  graph: { view: graphView, name: 'Graph', nav: 'graph' },
  note: { view: docsView, name: 'Documentation', nav: 'note' },
  learn: { view: learnView, name: 'Learn', nav: 'learn' },
  architect: { view: architectView, name: 'Knowledge Architect', nav: 'architect' },
};

export const go = (hash) => {
  if (location.hash === hash) route();
  else location.hash = hash;
};

let mounted = null; // { view, cleanup }

function route() {
  const segs = location.hash.replace(/^#\/?/, '').split('/');
  const def = ROUTES[segs[0]] || ROUTES[''];
  let param = '';
  try {
    param = segs.slice(1).map(decodeURIComponent).join('/');
  } catch {
    param = segs.slice(1).join('/');
  }
  // A universe is entered with #/u/<id>; note and graph links carry their universe in the note id.
  if (segs[0] === 'u') {
    if (!setUniverse(param)) return go('#/');
    param = '';
  } else if ((segs[0] === 'graph' || segs[0] === 'note' || segs[0] === 'learn') && universeOfId(param)) {
    setUniverse(universeOfId(param));
  }
  const home = def.view === multiverseView;
  const el = $('#view');
  if (mounted?.view === def.view && def.view.update) {
    def.view.update(param);
  } else {
    mounted?.cleanup?.();
    fill(el, );
    el.className = '';
    mounted = { view: def.view, cleanup: def.view.mount(el, param) };
  }
  if (def.view !== docsView && def.view !== learnView) document.title = `${home ? def.name : `${currentUniverse().name} ${def.name}`} · ${vault.name}`;
  $('#topbar-view').textContent = home ? def.name : `${currentUniverse().name} Universe  /  ${def.name}`;
  renderStatus();
  for (const b of document.querySelectorAll('.rail-btn[data-nav]')) b.classList.toggle('active', b.dataset.nav === def.nav);
}

// ---------- Rail + top bar ----------

function buildChrome() {
  const btn = (name, label, attrs) => h('button', { class: 'rail-btn', type: 'button', title: label, 'aria-label': label, 'data-tip-side': 'right', ...attrs }, icon(name));
  $('#rail-nav').append(
    btn('orbit', 'Multiverse', { 'data-nav': 'home', onclick: () => go('#/') }),
    btn('graph', 'Knowledge graph', { 'data-nav': 'graph', onclick: () => go('#/graph') }),
    btn('book', 'Documentation', { 'data-nav': 'note', onclick: () => go('#/note') }),
    btn('learn', 'Learn', { 'data-nav': 'learn', onclick: () => go('#/learn') }),
    btn('sparkles', 'AI Knowledge Architect', { 'data-nav': 'architect', onclick: () => go('#/architect') }),
    btn('search', 'Search (Ctrl K)', { onclick: openPalette }),
  );
  $('#rail-foot').append(btn('settings', 'Settings', { onclick: () => openSettings() }));
  $('#search-trigger').addEventListener('click', openPalette);
  hydrateIcons();
  renderStatus();
}

const onHome = () => !location.hash.replace(/^#\/?/, '');

function renderStatus() {
  const s = getSettings();
  const gh = githubReady(s);
  fill($('#topbar-status'), 
    h('span', { class: 'stat' }, onHome() ? count(vault.universes.length, 'universe') : count(vault.notes.length, 'note')),
    h('span', { class: 'stat' }, onHome() ? count(vault.all.length, 'note') : count(vault.links.length, 'link')),
    h('button', { class: `pill ${gh ? 'ok' : ''}`, type: 'button', title: gh ? 'Approved notes are committed to this repository' : 'GitHub is not connected — notes publish to this browser only', onclick: () => openSettings('github') },
      icon('github'), h('span', {}, gh ? `${s.ghOwner}/${s.ghRepo}` : 'Local vault')),
  );
}

// ---------- Command palette ----------

let paletteOpen = false;

export function openPalette() {
  if (paletteOpen) return;
  paletteOpen = true;
  let items = [];
  let index = 0;

  const input = h('input', { class: 'palette-input', type: 'text', placeholder: 'Search notes, or type a command…', spellcheck: 'false', 'aria-label': 'Search' });
  const list = h('div', { class: 'palette-list', role: 'listbox' });
  const box = h('div', { class: 'palette', role: 'dialog', 'aria-label': 'Search' },
    h('div', { class: 'palette-head' }, icon('search'), input, h('kbd', {}, 'Esc')),
    list,
    h('div', { class: 'palette-foot' }, h('span', {}, h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' navigate'), h('span', {}, h('kbd', {}, '↵'), ' open'), h('span', {}, h('kbd', {}, 'Shift'), h('kbd', {}, '↵'), ' show in graph')),
  );
  const backdrop = h('div', { class: 'backdrop top', onmousedown: (e) => e.target === backdrop && close() }, box);

  const close = () => {
    paletteOpen = false;
    backdrop.classList.remove('in');
    setTimeout(() => backdrop.remove(), 160);
  };

  const commands = [
    { label: 'Open multiverse', hint: 'Go to', ico: 'orbit', run: () => go('#/') },
    { label: 'Open knowledge graph', hint: 'Go to', ico: 'graph', run: () => go('#/graph') },
    { label: 'Open documentation', hint: 'Go to', ico: 'book', run: () => go('#/note') },
    { label: 'Open Learn', hint: 'Go to', ico: 'learn', run: () => go('#/learn') },
    { label: 'Open AI Knowledge Architect', hint: 'Go to', ico: 'sparkles', run: () => go('#/architect') },
    { label: 'New draft note', hint: 'Create', ico: 'plus', run: () => go('#/architect/new') },
    { label: 'Settings', hint: 'Configure', ico: 'settings', run: () => openSettings() },
    ...vault.universes.map((u) => ({ label: `${u.name} Universe`, hint: 'Enter universe', ico: u.icon, run: () => go(`#/u/${u.id}`) })),
  ];

  const noteItem = (note, snippet) => ({
    label: note.title,
    sub: snippet || note.description,
    hint: note.category || note.type,
    color: colorOf(note),
    run: () => go(`#/note/${note.id}`),
    alt: () => go(`#/graph/${note.id}`),
  });

  function refresh() {
    const q = input.value.trim();
    if (q) {
      items = search(q, 20).map((r) => noteItem(r.note, r.snippet));
      items.push(...commands.filter((c) => c.label.toLowerCase().includes(q.toLowerCase())));
    } else {
      const recent = (getUi().recent || []).map((id) => vault.byId.get(id)).filter(Boolean).slice(0, 5);
      items = [...recent.map((n) => noteItem(n)), ...commands];
    }
    index = 0;
    draw();
  }

  function draw() {
    fill(list, 
      ...(items.length
        ? items.map((it, i) =>
            h('button', { class: `palette-item ${i === index ? 'active' : ''}`, type: 'button', role: 'option', onmousemove: () => i !== index && ((index = i), draw()), onclick: (e) => choose(it, e.shiftKey) },
              it.color ? h('span', { class: 'dot', style: { background: it.color } }) : icon(it.ico || 'file'),
              h('span', { class: 'palette-text' }, h('span', { class: 'palette-label' }, it.label), it.sub && h('span', { class: 'palette-sub' }, it.sub)),
              h('span', { class: 'palette-hint' }, it.hint)))
        : [h('div', { class: 'palette-empty' }, 'No matching notes')]),
    );
    list.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  }

  function choose(it, alt) {
    close();
    (alt && it.alt ? it.alt : it.run)();
  }

  input.addEventListener('input', refresh);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      index = (index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(1, items.length);
      draw();
    } else if (e.key === 'Enter' && items[index]) {
      e.preventDefault();
      choose(items[index], e.shiftKey);
    }
  });

  $('#overlays').append(backdrop);
  requestAnimationFrame(() => backdrop.classList.add('in'));
  refresh();
  input.focus();
}

/** EN / Telugish switch in the top bar. Translated screens (Mission Control so far) follow it. */
function renderLangSwitch() {
  fill($('#lang-switch'), LANGS.map((l) => h('button', {
    type: 'button', class: l.id === getLang() ? 'on' : '', 'aria-pressed': String(l.id === getLang()),
    title: l.id === 'te' ? 'Telugish: Telugu written in English letters. Mission Control is translated; more pages coming.' : 'English',
    onclick: () => setLang(l.id),
  }, l.label)));
}

// ---------- Boot ----------

async function boot() {
  // Developer tools (frame meter, audit, scenario sweep): ?dev, ?perf, ?audit or ?sweep before the #.
  // Loaded only when asked for; see js/devtools/panel.js.
  const params = new URLSearchParams(location.search);
  if (['dev', 'perf', 'audit', 'sweep', 'sweep-child'].some((f) => params.has(f))) import('./devtools/panel.js').then((m) => m.installDevtools(params));
  installTooltips();
  buildChrome();
  renderLangSwitch();
  document.addEventListener('kv-lang-changed', renderLangSwitch);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openPalette();
    }
  });
  on('vault', renderStatus);
  window.addEventListener('snu:settings', renderStatus);
  $('#view').append(h('div', { class: 'loading' }, h('div', { class: 'orbit' }), h('p', {}, 'Mapping the universe…')));
  await loadVault();
  document.querySelector('.topbar-name').textContent = vault.name;
  if (vault.error && !vault.notes.length) toast(`Could not load notes: ${vault.error}`, 'error', 7000);
  // Voice dashboard (?voice): which explanation clips are recorded and playable; see js/devtools/voice.js.
  if (params.has('voice')) import('./devtools/voice.js').then((m) => m.installVoiceBoard());
  installPeek();
  installWordCards();
  window.addEventListener('hashchange', route);
  route();
}

boot();
