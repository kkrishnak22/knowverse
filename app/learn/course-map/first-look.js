// What a journey map shows first when it opens (the flat map and the 3D map both ask):
//   'tour'     the first visit: the view glides along the whole road, from what is coming to level 1
//   'driveOn'  back from a finished level: the rover drives on from it to the next level
//   'stay'     any other time: the view waits where the student is
// and what to remember for next time.

import { readRememberedChoices, rememberChoices } from '../../shared/saved-in-this-browser.js';
import { theUserWantsLessMotion } from '../../shared/screen-words.js';

/**
 * What to show first, with the student at `here`.
 * Gives back { kind, finished, doneBefore }: `finished` is the level just finished (for
 * 'driveOn'), `doneBefore` the levels that were done the last time the map was seen.
 */
export function whatToShowFirst(progress, here) {
  const remembered = readRememberedChoices();
  const lastSeen = remembered.journeySeen || {};
  const justFinished = lastSeen.last && lastSeen.last !== here && progress.levels[lastSeen.last]?.done && !lastSeen.done?.includes(lastSeen.last);
  if (!remembered.journeyIntro && !theUserWantsLessMotion()) {
    rememberChoices({ journeyIntro: true });
    return { kind: 'tour' };
  }
  if (justFinished) return { kind: 'driveOn', finished: lastSeen.last, doneBefore: lastSeen.done || [] };
  return { kind: 'stay' };
}

/** Remember where the student was and which levels were done, for the next time a map opens. */
export const rememberWhatWasSeen = (progress, levels, here) =>
  rememberChoices({ journeySeen: { last: here, done: levels.filter((level) => progress.levels[level]?.done) } });
