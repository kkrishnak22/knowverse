// Pulls a part out of the box for a moment, so the student sees that one part on its own: a face
// slides straight out from its side, an edge slides away from the middle, a corner grows. A note
// under the box (with the hint and the count, never on the box) says what the part is. After a while (or when the student turns away to something
// else) the part slides back into its place. A tapped part uses the same move, smaller and with
// no note, so the student sees which part was counted.

import { make, showInside } from '../../shared/page-pieces.js';
import { afterWaiting, setLookSetting, switchLook } from '../../shared/browser-words.js';
import { theUserWantsLessMotion } from '../../shared/screen-words.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';
import { PICTURE_WIDTH, PICTURE_HEIGHT } from './box-camera.js';
import { spotOfAPiece } from './hand-pointer.js';

const MOVE_TIME = 450; // milliseconds to slide out (and back)
const STAY_TIME = 3200; // how long a part stays out with its note

/** Make the pull-out. Gives back the note (to put over the picture), `pullOut`, `placeTheNote`, `putBack` and `stop`. */
export function makeThePullOut({ box, redraw }) {
  const title = make('strong', {});
  const says = make('span', {});
  const note = make('div', { class: 'kvc-part-note', role: 'status' }, title, says);
  let stopMoving = () => {};
  let stopWaiting = () => {};
  let notePiece = null;

  function slideTo(amount, whenDone = () => {}) {
    stopMoving();
    const from = box.pulledOut.amount;
    const setAmount = (share) => { box.pulledOut.amount = from + (amount - from) * share; redraw(); };
    if (theUserWantsLessMotion() || box.isCalm) return (setAmount(1), whenDone());
    stopMoving = playOverTime(MOVE_TIME, (share) => setAmount(slowInSlowOut(share)), { whenDone });
  }

  /** Pull these pieces ('face:top', 'edge:CD', 'corner:A') out; `words` { title, says } for the note, or none. */
  function pullOut(pieces, words, { howFar = 1, stay = STAY_TIME } = {}) {
    stopWaiting();
    const isTheSame = box.pulledOut && pieces.every((piece) => box.pulledOut.pieces.has(piece));
    box.pulledOut = { pieces: new Set(pieces), amount: isTheSame ? box.pulledOut.amount : 0 };
    notePiece = words ? (pieces.length === 1 ? pieces[0] : 'all') : null;
    if (words) {
      showInside(title, words.title);
      showInside(says, words.says);
    }
    switchLook(note, 'is-shown', Boolean(words));
    slideTo(howFar, () => { stopWaiting = afterWaiting(stay, putBack); });
  }

  function putBack() {
    stopWaiting();
    switchLook(note, 'is-shown', false);
    if (!box.pulledOut) return;
    slideTo(0, () => { box.pulledOut = null; notePiece = null; redraw(); });
  }

  /** Keep the note beside its part (called after every drawing). */
  function placeTheNote() {
    if (!notePiece) return;
    const spot = notePiece === 'all' ? { x: PICTURE_WIDTH / 2, y: 0 } : spotOfAPiece(box.drawn, notePiece);
    if (!spot) return;
    setLookSetting(note, '--across', `${(spot.x / PICTURE_WIDTH) * 100}%`);
    setLookSetting(note, '--down', `${(spot.y / PICTURE_HEIGHT) * 100}%`);
    switchLook(note, 'is-below', spot.y < PICTURE_HEIGHT * 0.35);
  }

  return {
    note,
    pullOut,
    placeTheNote,
    putBack,
    stop() {
      stopMoving();
      stopWaiting();
      box.pulledOut = null;
      notePiece = null;
      switchLook(note, 'is-shown', false);
    },
  };
}
