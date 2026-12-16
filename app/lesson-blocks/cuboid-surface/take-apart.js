// Taking the box apart: every face slides straight out from its side, so the six faces float
// apart and the student can see each one on its own, then drag the space to turn the whole
// taken-apart box round (even look between the faces from below). The slider sets how far apart
// they are; the button takes it apart (or puts it back together) in one smooth move.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { setText, setTheValue, valueOf, switchLook } from '../../shared/browser-words.js';
import { theUserWantsLessMotion } from '../../shared/screen-words.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';

const MOVE_TIME = 700; // milliseconds to come apart (or back together)

/** Make the take-apart controls. Gives back what goes in their panel, `keepUpToDate()` and `stop()`. */
export function makeTheTakeApart({ t, box, redraw }) {
  let stopMoving = () => {};
  const buttonWords = make('span', {});
  const button = make('button', { type: 'button', class: 'kvc-next kvc-apart-button', onclick: () => moveTo(box.takenApart > 0.5 ? 0 : 1) }, makeIcon('unfold'), buttonWords);
  const slider = make('input', {
    type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': t('apartSlider'),
    oninput: (change) => { stopMoving(); setApart(Number(valueOf(change.target)) / 100); },
  });

  function setApart(amount) {
    box.takenApart = amount;
    redraw();
  }

  function moveTo(amount) {
    stopMoving();
    const from = box.takenApart || 0;
    if (theUserWantsLessMotion() || box.isCalm) return setApart(amount);
    stopMoving = playOverTime(MOVE_TIME, (share) => setApart(from + (amount - from) * slowInSlowOut(share)));
  }

  function keepUpToDate() {
    const amount = box.takenApart || 0;
    setTheValue(slider, Math.round(amount * 100));
    setText(buttonWords, amount > 0.5 ? t('putTogether') : t('takeApart'));
    switchLook(button, 'is-apart', amount > 0.5);
  }

  keepUpToDate();
  return {
    inside: [button, make('label', { class: 'kvc-apart-slider' }, make('span', {}, t('apartSlider')), slider)],
    keepUpToDate,
    stop: () => stopMoving(),
  };
}
