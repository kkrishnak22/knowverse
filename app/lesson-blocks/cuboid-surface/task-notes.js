// The words that frame each task of the cuboid lab: a banner over the step's words saying which
// task this is and its goal, and a short "Task done" note when a task is finished, with the one
// thing it showed and a button to the next task (or, after the last, to "What we found out").
// The note pops in with a small burst of coloured squares and, if sound is on, a soft chime.
// It is a calm "well done", not points: the lab is meant to be shared in class.

import { make, makeIcon, showInside } from '../../shared/page-pieces.js';
import { switchLook, afterWaiting } from '../../shared/browser-words.js';
import { playATone } from '../../shared/whole-screen-and-sound-words.js';

const BURST_PIECES = 12;
const BURST_TIME = 1100;
const CHIME = [523, 659, 784]; // C, E, G: a soft rising chord

/** Make the banner and the note. `settings` are the game's settings. */
export function makeTheTaskNotes({ t, settings, dotted = (words) => words }) {
  const banner = make('div', { class: 'kvc-task-banner', 'aria-live': 'polite' });
  const note = make('div', { class: 'kvc-task-done', role: 'status' });
  let stopTheBurst = () => {};

  function showTheTask(place, name, of) {
    showInside(banner,
      make('span', { class: 'kvc-task-of' }, t('taskOf', place + 1, of)),
      make('strong', {}, t('tasks')[name].name),
      make('span', { class: 'kvc-explain' }, dotted(t('tasks')[name].goal)));
  }

  /** Small squares flying out from the middle of the note, each its own way, once. */
  function burst() {
    const pieces = Array.from({ length: BURST_PIECES }, (_, place) => {
      const angle = (place / BURST_PIECES) * Math.PI * 2;
      return make('span', { class: `kvc-burst-piece is-${place % 4}`, style: `--x:${Math.cos(angle) * 90}px; --y:${Math.sin(angle) * 60 - 20}px; --turn:${place * 47}deg` });
    });
    const holder = make('span', { class: 'kvc-burst', 'aria-hidden': 'true' }, pieces);
    stopTheBurst();
    stopTheBurst = afterWaiting(BURST_TIME, () => showInside(holder));
    return holder;
  }

  /** Show that a task is done. `goOn()` opens the next task or the end card. */
  function celebrate({ name, isLast, nextTitle, goOn }) {
    showInside(note,
      settings.value('celebrations') && burst(),
      make('div', { class: 'kvc-task-done-head' }, makeIcon('check'), make('strong', {}, t('taskDone'))),
      make('p', {}, dotted(t('tasks')[name].found)),
      make('div', { class: 'kvc-choices' },
        make('button', { type: 'button', class: 'kvc-next', onclick: () => { hideTheNote(); goOn(); } }, isLast ? t('taskFinish') : t('taskNextIs', nextTitle)),
        make('button', { type: 'button', class: 'kvc-quiet', onclick: hideTheNote }, t('taskStay'))));
    switchLook(note, 'is-open', true);
    if (settings.value('sound')) CHIME.forEach((pitch, place) => playATone(pitch, 260, { after: place * 110 }));
  }

  function hideTheNote() {
    switchLook(note, 'is-open', false);
  }

  return { banner, note, showTheTask, celebrate, hideTheNote, stop: () => stopTheBurst() };
}
