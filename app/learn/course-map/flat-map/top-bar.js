// The bar along the top of the flat journey map: the course, its stars and a "continue" button.

import { make, makeIcon } from '../../../shared/page-pieces.js';
import { noteInChosenLanguage } from '../../../shared/language.js';
import { nextLevelToPlay, chapterSummary } from '../../learner-progress.js';

/** The top bar's pieces. `goTo(level)` runs when the student clicks "continue". */
export function theTopBar(courseNote, allLevels, progress, levels, words, goTo) {
  const sofar = chapterSummary(progress, levels);
  const next = nextLevelToPlay(progress, levels);
  const nextNote = next && allLevels.find((level) => level.id === next);
  return [
    make('div', { class: 'jr-hud-title' },
      make('span', { class: 'jr-hud-kicker' }, words('journey')),
      make('strong', {}, noteInChosenLanguage(courseNote).title)),
    make('div', { class: 'jr-hud-stats', title: words('starsTitle') },
      make('span', { class: 'jr-hud-stars' }, makeIcon('star'), `${sofar.stars}/${sofar.maxStars}`),
      make('span', { class: 'jr-hud-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': sofar.total, 'aria-valuenow': sofar.done, 'aria-label': words('levelsDone', sofar.done, sofar.total) },
        make('i', { style: { width: `${(sofar.done / Math.max(1, sofar.total)) * 100}%` } })),
      make('span', { class: 'jr-hud-count' }, words('levelsDone', sofar.done, sofar.total))),
    make('button', { class: 'btn primary jr-continue', type: 'button', onclick: () => next && goTo(next) },
      makeIcon('play'), next ? words(sofar.done ? 'continueTo' : 'startAt', noteInChosenLanguage(nextNote).title) : words('allDone')),
  ];
}
