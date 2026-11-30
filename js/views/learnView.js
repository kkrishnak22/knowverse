// Learn mode: interactive courses inside each universe.
//   #/learn            → the course as a journey map (js/kit/journey/journey.js)
//   #/learn/<note id>  → one lesson, played as a level (js/kit/journey/level.js)
//
// Courses are plain notes, so they follow the vault's hierarchy:
//   hub → category (a course, e.g. "Python") → topic (a module) → subtopic with `lesson: true` (a lesson)
// Lesson bodies are Markdown; ```kv-*``` blocks inside them become kit components (js/kit/).
// Text follows the language switch: the screen's words come from ./learnStrings.js and a lesson's
// Telugish version (<name>.te.md) is used when there is one. Glossary words in lessons are underlined.

import { vault, on, currentUniverse } from '../core/store.js';
import { courses, courseOf } from '../core/course.js';
import { mountMap3d } from '../kit/journey/map3d.js';
import { mountLevel } from '../kit/journey/level.js';
import { h, fill, icon } from '../core/ui.js';
import { translator, htmlLang } from '../core/i18n.js';
import { LEARN_STRINGS } from './learnStrings.js';

const t = translator(LEARN_STRINGS);

const SOON_ICONS = ['message', 'users', 'target', 'file', 'globe'];

let root = null;
let unhydrate = null;
let current = null;

export { courses };

// ---------- Mount ----------

export function mount(el, param) {
  root = el;
  el.className = 'learn-view';
  const off = on('vault', () => show(current));
  const relang = () => show(current, true);
  document.addEventListener('kv-lang-changed', relang);
  show(param);
  return () => {
    off();
    document.removeEventListener('kv-lang-changed', relang);
    unhydrate?.();
    unhydrate = null;
  };
}

export function update(param) {
  show(param);
}

function show(param, keepPlace = false) {
  const same = keepPlace && param === current;
  // A language change on the map relabels it in place (the 3D world is not rebuilt).
  if (same && root.classList.contains('journey-mode') && unhydrate?.relabel?.()) return void (root.lang = htmlLang());
  current = param || '';
  const top = root.scrollTop;
  unhydrate?.();
  unhydrate = null;
  root.lang = htmlLang();
  const note = param && vault.byId.get(param);
  root.classList.remove('journey-mode');
  if (note && note.lesson) renderLevel(note);
  else renderMap();
  root.scrollTop = same ? top : 0;
}

// ---------- Course map ----------

function renderMap() {
  const u = currentUniverse();
  document.title = `${u.name} Learn · ${vault.name}`;
  const list = courses();

  const soon = h('aside', { class: 'learn-soon' },
    h('h3', {}, t('comingSoon')),
    t('soon').map(([title, text], i) => h('div', { class: 'soon-card' }, h('span', { class: 'soon-ico' }, icon(SOON_ICONS[i])), h('div', {}, h('strong', {}, title), h('p', {}, text)), icon('lock', 'soon-lock'))),
  );

  if (!list.length) {
    fill(root, h('div', { class: 'learn-wrap' },
      h('section', { class: 'learn-empty', style: { '--u': u.accent } },
        h('div', { class: 'orbit' }),
        h('span', { class: 'kicker' }, t('universe', u.name)),
        h('h1', {}, t('emptyTitle')),
        h('p', {}, t('emptyText')),
        h('div', { class: 'row' },
          // A note id carries its universe, so this link switches to Programming and opens its course map.
          h('a', { class: 'btn primary', href: '#/learn/programming/python/python' }, icon('learn'), t('openPython')),
          h('a', { class: 'btn', href: '#/note' }, icon('book'), t('readDocs')),
        ),
      ),
      soon,
    ));
    return;
  }

  // The course as an adventure map (js/kit/journey/map3d.js, or the flat journey.js without 3D). One course per universe today;
  // a course id in the URL picks it when there are more.
  const picked = list.find((c) => c.course.id === current) || list[0];
  root.classList.add('journey-mode');
  unhydrate = mountMap3d(root, picked, { t });
}

// ---------- Level ----------

/** A lesson opens as a level of the journey (js/kit/journey/level.js). */
function renderLevel(note) {
  const course = courseOf(note) || { course: note, modules: [], lessons: [note] };
  unhydrate = mountLevel(root, note, { t, course });
}
