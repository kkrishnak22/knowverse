// The journey's front door, a block any page can show (the Programming Universe page does):
// the course, its stars and progress, one big button to the next level, and a way to the map.
// One click takes the student from the page into the right level. Nothing heavy downloads here
// (no map, no game).
//
//   ```kv-journey
//   ```

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { whenThisHappens } from '../../shared/browser-words.js';
import { noteInChosenLanguage, translator } from '../../shared/language.js';
import { readProgress, nextLevelToPlay, chapterSummary } from '../../learn/learner-progress.js';
import { allCourses, levelIdsOf } from '../../notes/read-the-course.js';

const words = translator({
  en: {
    kicker: 'Your journey',
    stats: (done, total, stars, max) => `${done} of ${total} levels · ★ ${stars} of ${max}`,
    start: (title) => `Start: ${title}`,
    continue: (title) => `Continue: ${title}`,
    done: 'Every level done!',
    map: 'Open the map',
    none: 'The journey for this universe is on its way.',
  },
  te: {
    kicker: 'Nee journey',
    stats: (done, total, stars, max) => `${total} lo ${done} levels · ★ ${max} lo ${stars}`,
    start: (title) => `Start: ${title}`,
    continue: (title) => `Continue: ${title}`,
    done: 'Anni levels aipoyayi!',
    map: 'Map open cheyyi',
    none: 'Ee universe journey twaralo vastundi.',
  },
});

/** The bar and words that say how far the student has come. */
function howFarTheyHaveCome(sofar) {
  return make('div', { class: 'kv-journey-stats' },
    make('span', { class: 'kv-journey-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': sofar.total, 'aria-valuenow': sofar.done },
      make('i', { style: { width: `${(sofar.done / Math.max(1, sofar.total)) * 100}%` } })),
    make('span', {}, words('stats', sofar.done, sofar.total, sofar.stars, sofar.maxStars)));
}

/** The big button's words: start, continue, or every level done. */
function wordsForTheBigButton(course, nextLevel, sofar) {
  if (!nextLevel) return words('done');
  const nextNote = course.lessons.find((lesson) => lesson.id === nextLevel);
  return words(sofar.done ? 'continue' : 'start', noteInChosenLanguage(nextNote).title);
}

function drawTheDoor(where) {
  const course = allCourses()[0];
  if (!course) return showInside(where, make('p', { class: 'kv-journey-none' }, words('none')));
  const levels = levelIdsOf(course);
  const progress = readProgress();
  const sofar = chapterSummary(progress, levels);
  const nextLevel = nextLevelToPlay(progress, levels);
  const courseNote = noteInChosenLanguage(course.course);
  const mapAddress = `#/learn/${course.course.id}`;
  showInside(where, make('section', { class: 'kv-journey' },
    make('div', { class: 'kv-journey-art', 'aria-hidden': 'true' }, make('i', { class: 'planet mars' }), make('i', { class: 'planet earth' }), make('i', { class: 'trail' })),
    make('div', { class: 'kv-journey-body' },
      make('span', { class: 'kv-journey-kicker' }, words('kicker')),
      make('h2', {}, courseNote.title),
      courseNote.description && make('p', {}, courseNote.description),
      howFarTheyHaveCome(sofar),
      make('div', { class: 'kv-journey-actions' },
        make('a', { class: 'btn primary', href: nextLevel ? `#/learn/${nextLevel}` : mapAddress }, makeIcon('play'), wordsForTheBigButton(course, nextLevel, sofar)),
        make('a', { class: 'btn', href: mapAddress }, makeIcon('graph'), words('map'))))));
}

export function openTheJourneyDoor(where) {
  drawTheDoor(where);
  return whenThisHappens('kv-progress-changed', () => drawTheDoor(where));
}
