// How the lesson's voice uses the lab's own tools: it finds the real button (a view under the box,
// a tool on the left, a switch in the Look drawer, zoom, the hint), rings it softly so the student
// sees where it lives, then presses it, exactly as a click would. So whatever the voice does, the
// student can do the same way afterwards: watching and playing are one lab with one set of buttons.

import { findOnPage, addLook, removeLook, pressIt, hasLook, afterWaiting } from '../../shared/browser-words.js';
import { sizeOf } from '../../shared/screen-words.js';

const RING_BEFORE_THE_PRESS = 650; // milliseconds the ring shows before the press, so the eye gets there first
const RING_STAYS = 1800; // milliseconds the ring stays in all

/** Every button the voice can name, as 'kind:name': 'view:below', 'tool:apart', 'switch:letters', 'apart', 'zoom:bigger', 'hint', 'turnForMe'. */
const BUTTONS = {
  view: (lab, name) => [findOnPage(`[data-view="${name}"]`, lab.block)],
  tool: (lab, name) => [lab.rail.buttons[name]],
  switch: (lab, name) => [findOnPage(`[data-switch="${name}"]`, lab.block)],
  apart: (lab) => [lab.takeApart.inside[0]],
  zoom: (lab, way) => [...lab.stage.zoomButtons[way]].reverse(), // the box's own corner first: it shows only on a phone, where the bar is far below
  hint: (lab) => [lab.hint.button],
  turnForMe: (lab) => [lab.stageTurnButton],
};

/** The button named, the one the student can see now (zoom has one under the box and one in its corner on a phone). */
function findTheButton(lab, named) {
  const [kind, name] = named.split(':');
  const choices = (BUTTONS[kind]?.(lab, name) || []).filter(Boolean);
  return choices.find((button) => sizeOf(button).width > 0) || choices[0];
}

/** Make the voice's hands. Gives back `press(named, { onlyShow, wantOn })` (it gives back the button) and `stop()`. */
export function makeTheLessonsHands(lab) {
  const waiting = new Set();
  const ringed = new Set();
  const later = (milliseconds, doThis) => {
    const stop = afterWaiting(milliseconds, () => { waiting.delete(stop); doThis(); });
    waiting.add(stop);
  };

  /**
   * Ring the named button, then press it. `onlyShow` rings it without pressing (to say where a tool
   * is); `wantOn` presses a switch only if it is not already that way.
   */
  function press(named, { onlyShow = false, wantOn } = {}) {
    const button = findTheButton(lab, named);
    if (!button) return null;
    const isOnNow = hasLook(button, 'is-on') || hasLook(button, 'is-chosen');
    const pressToo = !onlyShow && (wantOn === undefined || wantOn !== isOnNow);
    addLook(button, 'is-shown-by-the-lesson');
    ringed.add(button);
    if (pressToo) later(RING_BEFORE_THE_PRESS, () => { addLook(button, 'is-pressed-by-the-lesson'); pressIt(button); });
    later(RING_STAYS, () => takeTheRingOff(button));
    return button;
  }

  function takeTheRingOff(button) {
    removeLook(button, 'is-shown-by-the-lesson');
    removeLook(button, 'is-pressed-by-the-lesson');
    ringed.delete(button);
  }

  return {
    press,
    stop() {
      waiting.forEach((stop) => stop());
      waiting.clear();
      ringed.forEach(takeTheRingOff);
    },
  };
}
