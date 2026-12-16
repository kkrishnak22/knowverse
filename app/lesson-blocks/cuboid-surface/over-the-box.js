// What the lab says right over and under the box, where the student's eyes already are while they
// play: the line saying what the box waits for (or what was just found), the answers to pick (a
// guess, or the button to go on), "Turn it for me", and under the box a live count of what has
// been done ("3 faces counted", "4 / 6 faces painted") whose number pops as it goes up.
// The words come from each task: `waitingFor()`, `choicesOverTheBox()` and `tallyOverTheBox()`.

import { switchLook, afterWaiting, playTheLookAgain, setLookSetting } from '../../shared/browser-words.js';
import { make, showInside } from '../../shared/page-pieces.js';

const SAYING_TIME = 1600; // how long a short note (like the colour set's name) stays over the box

/** A short line over the box saying what it waits for ("Guess first…", "Tap the faces"), or none. */
export function sayOverTheBox(lab, words) {
  const isNew = Boolean(words) && lab.saidOverTheBox !== words;
  if (isNew) showInside(lab.stageMessage, lab.dottedWords.dottedOverTheBox(words)); // face, corner, edge dotted here too
  if (words) lab.saidOverTheBox = words;
  switchLook(lab.stageMessage, 'is-shown', Boolean(words)); // the words' pill fades in and out
  if (isNew) playTheLookAgain(lab.stageMessage, 'is-new'); // a new line pops so the eye catches it
}

/** What the box waits for, said over it: the task's own words, or words made from its next move. */
export function wordsOverTheBox(t, step, task) {
  const ownWords = task?.waitingFor?.();
  if (ownWords) return ownWords; // the task's own words, else words made from its next move
  const move = task?.nextMove?.();
  if (!move) return task?.saysWhenStill?.() || null; // nothing to tap or turn: what was just finished, if anything
  if (move.kind === 'drag') return t('stageTurnIt', t('dragWays')[move.way || 'right']);
  return t('stageTapNow')[step.name] || null;
}

/** A note said over the box for a moment, then back to what the box waits for. Gives back `sayForAMoment(words)` and `stop()`. */
export function makeAShortNote(say, whatTheBoxWaitsFor) {
  let stopWaiting = () => {};
  return {
    sayForAMoment(words) {
      stopWaiting();
      say(words);
      stopWaiting = afterWaiting(SAYING_TIME, () => say(whatTheBoxWaitsFor()));
    },
    stop: () => stopWaiting(),
  };
}

/** A task's answers to pick (a guess, or the button to go on), under the line over the box, or none. */
export function showTheChoicesOverTheBox(lab, task) {
  const choices = task?.choicesOverTheBox?.();
  if (lab.stageChoices.firstChild !== (choices || null)) showInside(lab.stageChoices, choices || []);
  switchLook(lab.stageChoices, 'is-shown', Boolean(choices));
}

/** "Turn it for me" by the line over the box, while the next move is a turn. */
export function showTheTurnButton(lab, move, turnTheBoxTo) {
  lab.turnToTheNextPart = move?.view ? () => turnTheBoxTo(move.view) : null;
  switchLook(lab.stageTurnButton, 'is-shown', Boolean(move?.view));
}

/** The live count under the box: `{ count, of?, what }` from the task, or none. The number pops when it goes up. */
export function showTheTally(lab, t, task) {
  const tally = task?.tallyOverTheBox?.();
  switchLook(lab.tally, 'is-shown', Boolean(tally));
  if (!tally) return;
  const shownBefore = lab.shownTally;
  lab.shownTally = tally;
  if (shownBefore && shownBefore.count === tally.count && shownBefore.of === tally.of && shownBefore.what === tally.what) return;
  const isDone = tally.of !== undefined && tally.count >= tally.of;
  const number = make('strong', { class: 'kvc-tally-number' }, tally.of === undefined ? String(tally.count) : `${tally.count} / ${tally.of}`);
  showInside(lab.tally, number, make('span', {}, lab.dottedWords.dottedOverTheBox(t('tallyWords')[tally.what])), tally.of !== undefined && make('span', { class: 'kvc-tally-bar', 'aria-hidden': 'true' }));
  setLookSetting(lab.tally, '--share', String(tally.of ? Math.min(1, tally.count / tally.of) : 0));
  switchLook(lab.tally, 'is-done', isDone);
  ['faces', 'corners', 'edges'].forEach((kind) => switchLook(lab.tally, `is-${kind}`, tally.what === kind)); // counted parts keep their kind's colour
  if (shownBefore?.what === tally.what && tally.count > shownBefore.count) playTheLookAgain(number, 'is-new');
}
