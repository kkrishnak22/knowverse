// One frame loop for the whole app.
//
// A screen redraws about 60 times a second; each redraw is a "frame". Anything that moves on
// screen hands this loop a "drawer": a function the loop calls once a frame. Nothing asks the
// browser for frames itself. That way the loop can promise three things no single piece could:
//
//   1. Nothing runs while the tab is hidden.
//   2. Nothing runs when nothing is moving (a still screen costs nothing).
//   3. Motion that is only for show (a gently turning planet) is drawn at most
//      GENTLE_FRAMES_A_SECOND, so the full speed is kept for when the user is doing something.
//
// A drawer is (timePassed, now) => how it is doing, where timePassed is the real time in
// milliseconds since it was last called (never more than LONGEST_STEP, so a tab that froze for a
// moment never makes things jump) and how it is doing is one of:
//   MOVING          still moving: call me again next frame
//   MOVING_GENTLY   only motion for show is left: fewer frames are fine
//   RESTING         nothing to do until someone calls wake()
// true and false are read as MOVING and RESTING.
//
//   const drawing = frameLoop.add(drawTheMap)   →   drawing.wake(), drawing.remove()

import { beforeTheNextFrame, theTabIsHidden, whenTheTabIsShownOrHidden, theUserWantsLessMotion } from '../screen-words.js';

export const RESTING = 0;
export const MOVING_GENTLY = 1;
export const MOVING = 2;

const GENTLE_FRAMES_A_SECOND = 30;
const LONGEST_STEP = 50; // milliseconds
const ONE_FRAME = 16.7; // milliseconds, at 60 frames a second

/** How a drawer's answer reads: true and false mean MOVING and RESTING. */
const howItIsDoing = (answer) => (answer === true ? MOVING : answer || RESTING);

/**
 * A frame loop. The app uses the one below (frameLoop); tests make their own with a hand-turned
 * clock in place of the browser's: `beforeTheNextFrame(doThis) → cancel` and
 * `theTab: { isHidden(), whenShownOrHidden(doThis) }`.
 */
export function createFrameLoop({
  beforeTheNextFrame: askForAFrame = beforeTheNextFrame,
  theTab = { isHidden: theTabIsHidden, whenShownOrHidden: whenTheTabIsShownOrHidden },
} = {}) {
  const drawers = new Set(); // { draw, state, woken }
  let cancelTheFrameAskedFor = null;
  let busiest = RESTING; // the busiest state any drawer gave last frame
  let lastFrame = 0;
  let lastFrameDrawn = 0;

  const someoneIsWaiting = () => [...drawers].some((drawer) => drawer.state !== RESTING || drawer.woken);
  const tooSoonForAGentleFrame = (now) => busiest === MOVING_GENTLY && now - lastFrameDrawn < 1000 / GENTLE_FRAMES_A_SECOND - 1;

  function askForTheNextFrame() {
    if (!cancelTheFrameAskedFor && !theTab.isHidden()) cancelTheFrameAskedFor = askForAFrame(drawOneFrame);
  }

  function drawOneFrame(now) {
    cancelTheFrameAskedFor = null;
    if (theTab.isHidden()) return; // starts again when the tab is shown
    if (tooSoonForAGentleFrame(now)) return askForTheNextFrame();
    const timePassed = Math.min(LONGEST_STEP, lastFrame ? now - lastFrame : ONE_FRAME);
    lastFrame = lastFrameDrawn = now;
    busiest = RESTING;
    for (const drawer of drawers) {
      if (drawer.state === RESTING && !drawer.woken) continue;
      drawer.woken = false;
      drawer.state = howItIsDoing(drawer.draw(timePassed, now));
      if (drawer.state === MOVING_GENTLY && theUserWantsLessMotion()) drawer.state = RESTING;
      busiest = Math.max(busiest, drawer.state);
    }
    if (busiest !== RESTING) askForTheNextFrame();
    else lastFrame = 0; // the next wake starts counting time afresh
  }

  theTab.whenShownOrHidden(() => {
    lastFrame = 0;
    if (!theTab.isHidden() && someoneIsWaiting()) askForTheNextFrame();
  });

  function stopWhenNoOneIsLeft() {
    if (drawers.size || !cancelTheFrameAskedFor) return;
    cancelTheFrameAskedFor();
    cancelTheFrameAskedFor = null;
    busiest = RESTING;
    lastFrame = 0;
  }

  return {
    /** Start calling `draw` every frame. Gives back { wake, remove }. */
    add(draw) {
      const drawer = { draw, state: MOVING, woken: true };
      drawers.add(drawer);
      askForTheNextFrame();
      return {
        /** Something changed: call this drawer on the next frame, at full speed. */
        wake() {
          drawer.woken = true;
          busiest = MOVING;
          askForTheNextFrame();
        },
        /** Stop calling this drawer. */
        remove() {
          drawers.delete(drawer);
          stopWhenNoOneIsLeft();
        },
      };
    },
    /** How many drawers there are. */
    get size() {
      return drawers.size;
    },
    /** True while some drawer still wants frames (something is moving, or moving for show), even in a hidden tab. */
    get isMoving() {
      return someoneIsWaiting();
    },
  };
}

/** The frame loop the whole app shares. */
export const frameLoop = createFrameLoop();
