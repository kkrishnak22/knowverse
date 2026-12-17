// The lesson's remote control for Box Lab: everything the voice can make the real lab do on a
// spoken word (press the lab's own buttons, light parts up, point, show a drag), the moves a
// "Show me" makes for the student, and what the lesson needs to hear back: what the student has
// done so far, and every time they act on the box. The lab stays the same lab; the lesson only
// presses its buttons, the way a teacher would at the front of the class.

import { READY_VIEWS } from './box-toolbar.js';
import { makeTheLessonsHands } from './lesson-presses-buttons.js';

const LIGHT_LIFT = 0.35; // how far a lit part lifts out of the box, as a share of a full pull
const LIGHT_STAYS = 60000; // milliseconds: a lit part stays lit until the next move changes it

/**
 * Make the remote. `lab` is the lab's parts, `taskNow()` the task showing now; `act` holds the lab's
 * own moves: goToStep(name), turnTheBoxTo(view), tapThe(pieceKind, name), viewNow(), pointAt(move) for the hand,
 * and showWhatIsLit({ pieces } | { button } | null) so the caption can sit beside it.
 */
export function makeTheLessonRemote({ lab, settings, taskNow, act }) {
  const whenActed = new Set();
  const whenChanged = new Set();
  const hands = makeTheLessonsHands(lab);

  const moves = {
    start: (task) => act.goToStep(task),
    turn: (view) => act.turnTheBoxTo(READY_VIEWS[view]), // quietly, to get the box ready for a line
    press: (button, wantOn) => act.showWhatIsLit({ button: hands.press(button, { wantOn }) }), // a real button: 'view:below', 'tool:apart', 'switch:letters' …
    show: (button) => act.showWhatIsLit({ button: hands.press(button, { onlyShow: true }) }), // ring a button without pressing it: "it lives here"
    light: (pieces) => { lab.pullOut.pullOut(pieces, null, { howFar: LIGHT_LIFT, stay: LIGHT_STAYS }); act.showWhatIsLit({ pieces }); },
    clear: () => { lab.pullOut.putBack(); act.pointAt(null); act.showWhatIsLit(null); },
    point: (piece) => { act.pointAt({ kind: 'point', piece }); act.showWhatIsLit({ pieces: [piece] }); },
    drag: (way) => act.pointAt({ kind: 'drag', way }), // the hand shows a drag, as it does when the student plays
    set: (name, value) => settings.set(name, value), // quietly, before the lesson starts
  };

  return {
    /** Make one move by its name, as a chapter writes it: make('turn', ['book']). */
    make: (move, details = []) => moves[move]?.(...details),
    state: () => taskNow()?.stateNow?.() || null,
    countThe: (kind, choices) => taskNow()?.getReady?.(kind, choices),
    guessFor: (kind, number) => taskNow()?.guess?.(kind, number),
    tapFor: (pieceKind, name) => act.tapThe(pieceKind, name),
    turnToTheHiddenOnes: () => hands.press('turnForMe'), // the same "Turn it for me" button the student has
    viewNow: act.viewNow,
    turnBackTo: (view) => act.turnTheBoxTo(view),
    stop: () => hands.stop(),

    /** Called by the lab: the student dragged, tapped or picked something. */
    studentActed: (what) => whenActed.forEach((listener) => listener(what)),
    /** Called by the lab after every drawing. */
    labChanged: () => whenChanged.forEach((listener) => listener()),
    whenTheStudentActs: (listener) => { whenActed.add(listener); return () => whenActed.delete(listener); },
    whenTheLabChanges: (listener) => { whenChanged.add(listener); return () => whenChanged.delete(listener); },
  };
}
