// The pieces around the 3D map (app/learn/course-map/course-map.js) that show words: the level panel (on
// the right on wide screens, a sheet at the bottom on phones), the progress pill, the legend of
// colours, and the plain list of levels for screen readers.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { noteInChosenLanguage } from '../../shared/language.js';
import { stateOfLevel, levelsSkippedBefore, starsFor, chapterSummary } from '../learner-progress.js';
import { minutesForTheLevel } from './map-layout.js';
import { storyForTheLesson } from '../story-films/film-scripts.js';
import { levelTitle, chapterTitle } from './map-labels.js';

const twoDigits = (number) => String(number).padStart(2, '0');

/** A short look at the level's code: the first lines of its first code block ('' if it has none). */
function aLookAtTheCode(note) {
  const found = String(noteInChosenLanguage(note).body || '').match(/```(?:python|kv-lab|kv-predict|kv-editor)[^\n]*\n([\s\S]*?)```/);
  if (!found) return '';
  return found[1].split('\n').filter((line) => line.trim() && !line.startsWith('#!')).slice(0, 3).join('\n');
}

/** The note that earlier levels were skipped, with a link to the first one. */
function skippedNote(skipped, noteOf, words) {
  const first = noteOf.get(skipped[0]);
  return make('p', { class: 'jm-skip' },
    words(skipped.length === 1 ? 'skippedOne' : 'skippedMany', skipped.length), ' · ',
    make('a', { href: `#/learn/${first.id}` }, words('playFirst', levelTitle(first))));
}

/**
 * The level panel's pieces for one level.
 *   course    { chapters, levels, noteOf, chapterOf }
 *   actions   { step(by), watchTheStory(level) }
 */
export function theLevelPanel(level, progress, course, words, actions) {
  const { chapters, levels, noteOf, chapterOf } = course;
  const note = noteOf.get(level);
  const place = levels.indexOf(level);
  const state = stateOfLevel(progress, levels, level);
  const stars = starsFor(progress.levels[level]);
  // Only real gaps (levels passed over), not every level that is simply still ahead.
  const skipped = levelsSkippedBefore(progress, levels, level).filter((earlier) => stateOfLevel(progress, levels, earlier) === 'skipped');
  const code = aLookAtTheCode(note);
  const chapter = chapterOf.get(level);
  const description = noteInChosenLanguage(note).description;
  return [
    make('div', { class: 'jm-panel-head' },
      make('span', { class: 'jm-kicker' }, `${words('chapterN', chapter + 1)} · ${chapterTitle(chapters[chapter].note).toUpperCase()}`),
      make('span', { class: 'jm-step' },
        make('button', { class: 'icon-btn', type: 'button', 'aria-label': words('prevLevel'), disabled: place <= 0, onclick: () => actions.step(-1) }, makeIcon('chevronLeft')),
        make('button', { class: 'icon-btn', type: 'button', 'aria-label': words('nextLevelShort'), disabled: place >= levels.length - 1, onclick: () => actions.step(1) }, makeIcon('chevron')))),
    make('h2', { class: 'jm-title' }, make('span', {}, `${twoDigits(place + 1)}.`), ' ', levelTitle(note)),
    description && make('p', { class: 'jm-text' }, description),
    code && make('pre', { class: 'jm-code' }, make('code', {}, code)),
    make('div', { class: 'jm-meta' },
      make('span', { class: 'jm-stars', 'aria-label': words('starsOf', stars) }, [0, 1, 2].map((star) => makeIcon('star', star < stars ? 'on' : 'off'))),
      make('span', {}, makeIcon('clock'), words('minutes', minutesForTheLevel(note)))),
    skipped.length > 0 && state !== 'done' && skippedNote(skipped, noteOf, words),
    storyForTheLesson(level) && make('button', { class: 'btn jm-watch', type: 'button', onclick: () => actions.watchTheStory(level) }, makeIcon('play'), words('storyWatch')),
    make('a', { class: 'btn primary jm-start', href: `#/learn/${level}` }, state === 'done' ? words('playAgain') : words('startLesson'), makeIcon('arrowRight')),
  ];
}

/** The progress pill: one small segment per level, and how many are done. */
export function theProgressPill(progress, levels, chapterOfTheNext, words) {
  const sofar = chapterSummary(progress, levels);
  return [
    make('span', { class: 'jm-seg', 'aria-hidden': 'true' }, levels.map((level) => make('i', { class: stateOfLevel(progress, levels, level) }))),
    make('span', { class: 'jm-pill-text' }, words('progressPill', sofar.done, sofar.total, chapterOfTheNext + 1)),
  ];
}

/** What each colour means (skipped only when some level was skipped). */
export function theLegend(progress, levels, words) {
  const anySkipped = levels.some((level) => stateOfLevel(progress, levels, level) === 'skipped');
  const colours = [['done', 'legendDone'], ['next', 'legendNext'], ['ahead', 'legendAhead'], anySkipped && ['skipped', 'legendSkipped']];
  return colours.filter(Boolean).map(([look, name]) => make('li', {}, make('i', { class: look }), words(name)));
}

/** Every level as a link, with its state and stars, for screen readers. */
export function theListForScreenReaders(allLevels, progress, levels, words) {
  return make('ol', {}, allLevels.map((note, place) => make('li', {},
    make('a', { href: `#/learn/${note.id}` }, words('stopLabel', place + 1, noteInChosenLanguage(note).title, words(`state_${stateOfLevel(progress, levels, note.id)}`), starsFor(progress.levels[note.id]))))));
}
