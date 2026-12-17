// "Watch the lesson" in Box Lab: a button in the lab's top bar that turns the lab into the lesson's
// screen. Only the button is here; the lesson itself (lesson-running.js, with its voice, captions and
// bar) downloads when the button is pressed, so a visitor who only plays pays nothing for it.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { putInside } from '../../shared/browser-words.js';
import { translator } from '../../shared/language.js';
import { LESSON_WORDS } from './lesson-words.js';

/**
 * Add the lesson's button to the lab. `act` holds the lab's own moves (goToStep, turnTheBoxTo, tapThe,
 * viewNow, redraw). Gives back what the lab tells the lesson: studentActed(what), labChanged(), whenTheTaskChanges(name),
 * pointingAt() (the part the voice points at, for the hand), isOn() and stop().
 */
export function makeTheLessonInTheLab({ lab, box, settings, taskNow, act }) {
  const t = translator(LESSON_WORDS);
  let pointingAt = null;
  let running = null; // the lesson, once started (lesson-running.js)
  let isStarting = false;

  async function start() {
    if (running || isStarting) return;
    isStarting = true;
    const { runTheLesson } = await import('./lesson-running.js');
    isStarting = false;
    running = runTheLesson({ lab, box, settings, taskNow, act, t,
      pointAt: (move) => { pointingAt = move; act.redraw(); },
      whenLeft: () => { running = null; pointingAt = null; } });
  }

  putInside(lab.topBar.buttons, make('button', { type: 'button', class: 'kvc-bar-button kvc-lesson-start', title: t('watchHint'), onclick: start },
    makeIcon('play'), make('span', {}, t('watch'))));

  return {
    studentActed: (what) => running?.remote.studentActed(what),
    labChanged: () => running?.remote.labChanged(),
    whenTheTaskChanges: (name) => running?.whenTheTaskChanges(name),
    pointingAt: () => pointingAt,
    isOn: () => Boolean(running),
    stop: () => running?.leave(),
  };
}
