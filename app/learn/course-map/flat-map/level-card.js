// The level card on the flat journey map (app/learn/course-map/flat-map/flat-map.js): opens when a stop is
// clicked and shows the level's title, stars, how long it takes, a note when earlier levels were
// skipped, and the Play button.

import { make, showInside, makeIcon } from '../../../shared/page-pieces.js';
import { findOnPage, setLookSetting, putTheCursorIn, hideIt } from '../../../shared/browser-words.js';
import { noteInChosenLanguage } from '../../../shared/language.js';
import { stateOfLevel, levelsSkippedBefore, starsFor } from '../../learner-progress.js';
import { minutesForTheLevel } from '../map-layout.js';
import { lookOfWorld } from './scenery.js';

/** Earlier levels the student really skipped (not just ones ahead of them). */
const skippedBefore = (progress, levels, level) =>
  levelsSkippedBefore(progress, levels, level).filter((earlier) => stateOfLevel(progress, levels, earlier) === 'skipped');

/** The note that earlier levels were skipped, with a link to the first of them. */
function skippedNote(skipped, allLevels, words) {
  const first = allLevels.find((level) => level.id === skipped[0]);
  return make('div', { class: 'jr-card-skip' },
    make('p', {}, words(skipped.length === 1 ? 'skippedOne' : 'skippedMany', skipped.length)),
    make('a', { class: 'btn small', href: `#/learn/${first.id}` }, words('playFirst', noteInChosenLanguage(first).title)));
}

/**
 * Fill the card for one stop and show it.
 *   about   { stop, note, chapterNote, progress, levels, allLevels }
 */
export function fillTheLevelCard(card, about, { words, whenClosed }) {
  const { stop, note, chapterNote, progress, levels, allLevels } = about;
  const level = noteInChosenLanguage(note);
  const stars = starsFor(progress.levels[stop.id]);
  const state = stateOfLevel(progress, levels, stop.id);
  const skipped = skippedBefore(progress, levels, stop.id);
  const chapterName = noteInChosenLanguage(chapterNote).title.replace(/^Chapter (\d+) · .*/, (whole, number) => words('chapterN', number));
  setLookSetting(card, '--accent', lookOfWorld(stop.chapter).accent);
  showInside(card,
    make('button', { class: 'icon-btn jr-card-close', type: 'button', 'aria-label': words('close'), onclick: whenClosed }, makeIcon('x')),
    make('span', { class: 'jr-card-kicker' }, words('levelN', stop.index + 1), ' · ', chapterName),
    make('h2', { class: 'jr-card-title' }, level.title),
    level.description && make('p', { class: 'jr-card-text' }, level.description),
    make('div', { class: 'jr-card-meta' },
      make('span', { class: 'jr-card-stars', 'aria-label': words('starsOf', stars) }, [0, 1, 2].map((place) => makeIcon('star', place < stars ? 'on' : 'off'))),
      make('span', {}, makeIcon('clock'), words('minutes', minutesForTheLevel(note))),
      note.level === 'rover' && make('span', {}, makeIcon('target'), words('onMars'))),
    skipped.length > 0 && state !== 'done' && skippedNote(skipped, allLevels, words),
    make('div', { class: 'jr-card-actions' },
      make('a', { class: 'btn primary jr-play', href: `#/learn/${stop.id}` }, makeIcon('play'), state === 'done' ? words('playAgain') : words('play'))));
  hideIt(card, false);
  putTheCursorIn(findOnPage('.jr-play', card));
}
