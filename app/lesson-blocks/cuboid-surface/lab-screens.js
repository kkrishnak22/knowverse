// The two cards that lay over the cuboid lab, so it reads like a short game a class can play
// without points or levels:
//   - the tasks card: the goal, how to play, and the six tasks (done ones ticked, any one can be
//     opened). It opens from "Tasks" above; the lab itself shows straight away.
//   - the end card, "What we found out": one line for each task, the three formulas, and a
//     question to talk about in class. It opens when the last task is done.
// Both fade and grow in, and close with their button or Esc.

import { make, makeIcon, showInside } from '../../shared/page-pieces.js';
import { switchLook, setSetting } from '../../shared/browser-words.js';

/** A card laid over the lab. Gives back the card, `openIt(yes)` and `isOpen()`. */
function makeACardOverTheLab(look) {
  const inside = make('div', { class: 'kvc-card' });
  const overlay = make('div', { class: `kvc-overlay ${look}`, role: 'dialog', 'aria-modal': 'false' }, inside);
  let isOpen = false;
  function openIt(yes) {
    isOpen = yes;
    switchLook(overlay, 'is-open', isOpen);
    setSetting(overlay, 'aria-hidden', String(!isOpen));
  }
  openIt(false);
  return { overlay, inside, openIt, isOpen: () => isOpen };
}

/**
 * The start card. `tasks` is [{ name, done }]; `goToTask(name)` opens one.
 * Gives back the card and `showIt()`, which redraws it with the tasks as they are now.
 */
export function makeTheStartCard({ t, tasks, goToTask }) {
  const card = makeACardOverTheLab('is-start');
  const begin = (name) => { card.openIt(false); goToTask(name); };

  function showIt() {
    const list = tasks();
    const firstNotDone = list.find((task) => !task.done) || list[0];
    const anyDone = list.some((task) => task.done);
    showInside(card.inside,
      make('p', { class: 'kvc-goal' }, makeIcon('target'), make('span', {}, t('labGoal'))),
      make('ol', { class: 'kvc-task-list' }, list.map((task, place) => make('li', {},
        make('button', { type: 'button', class: `kvc-task ${task.done ? 'is-done' : ''}`, onclick: () => begin(task.name) },
          make('span', { class: 'kvc-task-number' }, task.done ? '✓' : String(place + 1)),
          make('span', { class: 'kvc-task-words' }, make('strong', {}, t('tasks')[task.name].name), make('span', { class: 'kvc-explain' }, t('tasks')[task.name].goal)))))),
      make('ul', { class: 'kvc-how-to' }, t('labHowTo').map((line) => make('li', {}, line))),
      make('div', { class: 'kvc-choices' },
        make('button', { type: 'button', class: 'kvc-next kvc-big', onclick: () => begin(firstNotDone.name) }, makeIcon('play'), anyDone ? t('labContinue') : t('labStart'))));
    card.openIt(true);
  }

  return { overlay: card.overlay, showIt, openIt: card.openIt, isOpen: card.isOpen };
}

/** The end card, "What we found out". `startAgain()` restarts the lab. */
export function makeTheEndCard({ t, startAgain }) {
  const card = makeACardOverTheLab('is-end');

  function showIt() {
    showInside(card.inside,
      make('p', { class: 'kvc-kicker' }, t('endKicker')),
      make('h3', { class: 'kvc-card-title' }, t('endTitle')),
      make('p', { class: 'kvc-card-lead' }, t('endLead')),
      make('ol', { class: 'kvc-found-list' }, t('endFindings').map((line) => make('li', {}, line))),
      make('div', { class: 'kvc-formula-summary' }, t('endFormulas').map(([name, formula]) => make('div', {}, make('span', {}, name), make('code', {}, formula)))),
      make('p', { class: 'kvc-talk' }, makeIcon('message'), make('span', {}, t('endTalk'))),
      make('div', { class: 'kvc-choices' },
        make('button', { type: 'button', class: 'kvc-next', onclick: () => card.openIt(false) }, t('endBack')),
        make('button', { type: 'button', class: 'kvc-quiet', onclick: () => { card.openIt(false); startAgain(); } }, makeIcon('undo'), t('endAgain'))));
    card.openIt(true);
  }

  return { overlay: card.overlay, showIt, openIt: card.openIt, isOpen: card.isOpen };
}
