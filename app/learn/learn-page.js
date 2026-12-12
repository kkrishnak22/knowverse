// Learn mode: interactive courses inside each universe.
//   #/learn            → the course as a journey map (app/learn/course-map/course-map.js)
//   #/learn/<note id>  → one lesson, played as a level (app/learn/lesson-player/lesson-player.js)
//
// Courses are plain notes, so they follow the vault's hierarchy:
//   hub → category (a course, e.g. "Python") → topic (a module) → subtopic with `lesson: true` (a lesson)
// Lesson bodies are Markdown; ```kv-*``` blocks inside them become lesson blocks (app/lesson-blocks/).
// Text follows the language switch: the screen's words come from ./learn-page-words.js and a lesson's
// Telugish version (<name>.te.md) is used when there is one. Glossary words in lessons are underlined.

import { make, showInside, makeIcon } from '../shared/page-pieces.js';
import { findOnPage } from '../shared/browser-words.js';
import { library, whenTheLibraryChanges, currentUniverse } from '../notes/all-notes.js';
import { translator, languageTagFor } from '../shared/language.js';
import { allCourses, courseOfLesson } from '../notes/read-the-course.js';
import { openTheMap } from './course-map/course-map.js';
import { openTheLevel } from './lesson-player/lesson-player.js';
import { LEARN_STRINGS } from './learn-page-words.js';
import { openTodaysQuestions } from './questions-today/questions-today.js';

const t = translator(LEARN_STRINGS);

const SOON_ICONS = ['message', 'users', 'target', 'file', 'globe'];

let root = null;
let unhydrate = null;
let current = null;

export { allCourses };

// ---------- Mount ----------

export function open(el, param) {
  root = el;
  el.className = 'learn-view';
  const off = whenTheLibraryChanges(() => show(current));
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
  if (same && root.classList.contains('journey-mode') && unhydrate?.changeTheWords?.()) return void (root.lang = languageTagFor());
  current = param || '';
  const top = root.scrollTop;
  unhydrate?.();
  unhydrate = null;
  root.lang = languageTagFor();
  const note = param && library.noteById.get(param);
  root.classList.remove('journey-mode');
  if (note && note.lesson) renderLevel(note);
  else renderMap();
  root.scrollTop = same ? top : 0;
}

// ---------- Course map ----------

function renderMap() {
  const u = currentUniverse();
  document.title = `${u.name} Learn · ${library.name}`;
  const list = allCourses();

  const soon = make('aside', { class: 'learn-soon' },
    make('h3', {}, t('comingSoon')),
    t('soon').map(([title, text], i) => make('div', { class: 'soon-card' }, make('span', { class: 'soon-ico' }, makeIcon(SOON_ICONS[i])), make('div', {}, make('strong', {}, title), make('p', {}, text)), makeIcon('lock', 'soon-lock'))),
  );

  if (!list.length) {
    showInside(root, make('div', { class: 'learn-wrap' },
      make('section', { class: 'learn-empty', style: { '--u': u.accent } },
        make('div', { class: 'orbit' }),
        make('span', { class: 'kicker' }, t('universe', u.name)),
        make('h1', {}, t('emptyTitle')),
        make('p', {}, t('emptyText')),
        make('div', { class: 'row' },
          // A note id carries its universe, so this link switches to Programming and opens its course map.
          make('a', { class: 'btn primary', href: '#/learn/programming/python/python' }, makeIcon('learn'), t('openPython')),
          make('a', { class: 'btn', href: '#/note' }, makeIcon('book'), t('readDocs')),
        ),
      ),
      soon,
    ));
    unhydrate = openTodaysQuestions(findOnPage('.learn-empty', root));
    return;
  }

  // The course as an adventure map (app/learn/course-map/course-map.js, or the flat ./course-map/flat-map/flat-map.js without 3D). One course per universe today;
  // a course id in the URL picks it when there are more.
  const picked = list.find((c) => c.course.id === current) || list[0];
  root.classList.add('journey-mode');
  const closeTheMap = openTheMap(root, picked, { words: t });
  let closeTheQuestions = openTodaysQuestions(root);
  unhydrate = () => {
    closeTheQuestions();
    closeTheMap();
  };
  // A language change relabels the map in place; the questions card is simply made again.
  unhydrate.changeTheWords = () => {
    closeTheQuestions();
    closeTheQuestions = openTodaysQuestions(root);
    return closeTheMap.changeTheWords?.();
  };
}

// ---------- Level ----------

/** A lesson opens as a level of the journey (app/learn/lesson-player/lesson-player.js). */
function renderLevel(note) {
  const course = courseOfLesson(note) || { course: note, modules: [], lessons: [note] };
  unhydrate = openTheLevel(root, note, { words: t, course });
}
