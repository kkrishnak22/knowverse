// The clock a film or demo runs on. It moves along with the real frame loop, and it can also
// fast-forward: jump ahead to any moment, with everything already in place, as if the film had
// played up to there. The story director (?director) uses that to stop a film on any shot.
//
//   const clock = createFilmClock(frameLoop);
//   const timeline = createTimeline(clock);             // every wait now runs on this clock
//   await clock.fastForwardUntil(() => shot >= 7);     // play ahead, quickly, until shot 7
//   clock.now                                           // film time, in milliseconds
//   clock.fastForwarding                                // true while jumping: skip drawing and sound
//   clock.dispose()                                     // stop
//
// To whoever uses it, it looks like a frame loop (add(draw) → { wake, remove }), and the real loop
// drives it, so the loop's promises still hold: nothing runs while nothing moves, and a hidden tab
// stops it. When fast-forwarding it moves the film on itself, `step` milliseconds at a time, and
// lets every waiting step run in between, so a film's `await`s go on exactly as in real time.
//
// It never touches the page: tests/motion.test.js runs it by hand.

import { MOVING, RESTING } from './frame-loop.js';
import { afterTheWaitingStepsRun } from '../browser-words.js';

export function createFilmClock(loop) {
  const drawers = new Set(); // { draw, resting }: what runs on this clock
  let now = 0; // film time, milliseconds
  let fastForwarding = false;
  let onTheRealLoop = null; // this clock's own drawer on the real frame loop

  /** Move film time on and call every drawer that is awake. Says whether any is still moving. */
  function moveTheFilmOn(timePassed) {
    now += timePassed;
    let someoneIsMoving = false;
    for (const drawer of [...drawers]) {
      if (drawer.resting) continue;
      const answer = drawer.draw(timePassed, now);
      drawer.resting = !(answer === true || answer >= 1); // MOVING and MOVING_GENTLY keep it awake
      someoneIsMoving ||= !drawer.resting;
    }
    return someoneIsMoving;
  }

  /** Make sure the real frame loop is moving this clock on. */
  function followTheRealLoop() {
    if (onTheRealLoop) return onTheRealLoop.wake();
    onTheRealLoop = loop.add((timePassed) => {
      if (fastForwarding) return RESTING; // fastForwardUntil() is moving the film on itself
      return moveTheFilmOn(timePassed) ? MOVING : RESTING;
    });
  }

  return {
    add(draw) {
      const drawer = { draw, resting: false };
      drawers.add(drawer);
      followTheRealLoop();
      return {
        wake() {
          drawer.resting = false;
          followTheRealLoop();
        },
        remove() {
          drawers.delete(drawer);
        },
      };
    },
    get size() {
      return drawers.size;
    },
    /** Film time in milliseconds since this clock was made (it only moves while something moves). */
    get now() {
      return now;
    },
    get fastForwarding() {
      return fastForwarding;
    },
    /**
     * Run ahead until `reached()` is true (asked between steps), or `max` milliseconds of film
     * time pass. Gives back whether it was reached. The clock itself draws nothing.
     */
    async fastForwardUntil(reached, { step = 50, max = 180000 } = {}) {
      fastForwarding = true;
      const start = now;
      try {
        await afterTheWaitingStepsRun();
        while (!reached() && now - start < max) {
          const nothingMoved = !moveTheFilmOn(step);
          if (nothingMoved) await afterTheWaitingStepsRun(); // let waiting steps start new waits
          await afterTheWaitingStepsRun();
        }
        return reached();
      } finally {
        fastForwarding = false;
        followTheRealLoop();
      }
    },
    /** Stop following the real loop. */
    dispose() {
      drawers.clear();
      onTheRealLoop?.remove();
      onTheRealLoop = null;
    },
  };
}
