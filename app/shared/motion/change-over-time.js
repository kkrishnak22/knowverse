// Something that changes over a set time, on the shared frame loop: a scroll gliding to a stop,
// a rover driving along a road, a bar filling up. Each frame it is told how far through it is
// (0 at the start, 1 at the end), and it stops by itself, so the screen goes idle afterwards.
//
//   const stop = playOverTime(900, (share) => scrollDownTo(map, from + (to - from) * slowInSlowOut(share)));
//
// The easings say how the share turns into movement:
//   slowInSlowOut   starts and ends gently (camera moves)
//   fastThenGentle  starts fast and lands gently (things arriving)

import { frameLoop, MOVING, RESTING } from './frame-loop.js';

export const slowInSlowOut = (share) => (share < 0.5 ? 4 * share ** 3 : 1 - (-2 * share + 2) ** 3 / 2);
export const fastThenGentle = (share) => 1 - (1 - share) ** 3;

/**
 * Call eachFrame(share, timeSoFar) every frame for `duration` milliseconds, then whenDone().
 * Gives back a function that stops it early (whenDone does not run then).
 */
export function playOverTime(duration, eachFrame, { whenDone, loop = frameLoop } = {}) {
  let timeSoFar = 0;
  const drawing = loop.add((timePassed) => {
    timeSoFar += timePassed;
    const share = Math.min(1, timeSoFar / duration);
    eachFrame(share, timeSoFar);
    if (share < 1) return MOVING;
    drawing.remove();
    whenDone?.();
    return RESTING;
  });
  return () => drawing.remove();
}
