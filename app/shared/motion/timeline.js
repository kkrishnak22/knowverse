// A timeline plays a scripted show that the viewer can pause, slow down, step through or skip
// (the how-to-play demos, the map's films).
//
// Every wait in a show goes through one helper, wait(milliseconds), run by the shared frame loop.
// That one place handles pausing, slow mode, step mode and skipping, so a show is written as plain
// steps one after another, with nothing to check:
//
//   await timeline.wait(800, (progress) => moveThePointer(progress));   // progress goes 0 → 1
//   await timeline.wait(2400, null, { hold: true });                     // time to read
//
// Two kinds of pause: pause() is the viewer's choice (Space) and lasts until they resume;
// hold(reason) is automatic (the pointer resting on a caption) and ends with release(reason).
// Anything the viewer presses (resume, Next, Previous) wins over every hold.
//
// Skipping (cancel, Next, Previous) ends every wait at once with an Interrupted error whose
// `reason` says why. play() runs a list of beats (the show's parts) and turns those errors into
// "go to beat n", so the shows themselves never deal with them. Real errors are not hidden:
// play() fails with them.
//
// It never touches the page: tests/motion.test.js runs it on a hand-turned clock.

import { MOVING, RESTING } from './frame-loop.js';

/** The error every waiting step ends with when the show is skipped. reason: 'cancel', 'next' or 'prev'. */
export class Interrupted extends Error {
  constructor(reason) {
    super(`interrupted: ${reason}`);
    this.reason = reason;
  }
}

/** Slow mode makes every wait this many times longer. */
export const SLOW_MODE_STRETCH = 1 / 0.6;

/**
 * A timeline on a frame loop (./frame-loop.js). `onState({ paused, held, mode })` is told every
 * time it is paused, resumed or changes mode, so the controls can follow.
 */
export function createTimeline(loop, { onState } = {}) {
  const waiting = new Set(); // { end(reason) }: every wait not yet over
  const holds = new Set(); // automatic pauses, by reason ('hover')
  let playing = false;
  let pausedByTheViewer = false;
  let mode = 'normal'; // 'normal' | 'slow' | 'step'
  let skipAskedFor = null; // a Next or Previous pressed between waits: the beat's next wait obeys it

  const isPaused = () => pausedByTheViewer || holds.size > 0;
  /** Tell the controls, and wake every wait (one that rested while paused looks again). */
  const tellTheControls = () => {
    for (const wait of waiting) wait.wake?.();
    onState?.({ paused: isPaused(), held: holds.size > 0 && !pausedByTheViewer, mode });
  };

  function endEveryWait(reason) {
    pausedByTheViewer = false;
    holds.clear();
    for (const wait of [...waiting]) wait.end(reason);
    tellTheControls();
  }

  /** A wait that should not even start: the show is over, or a skip is waiting to happen. */
  const refusedWait = () => (!playing ? new Interrupted('cancel') : skipAskedFor ? new Interrupted(skipAskedFor) : null);

  /**
   * Wait `milliseconds` (longer in slow mode). `everyFrame(progress, { held })` is called each
   * frame with progress going 0 → 1. With `hold`, step mode keeps the wait open until next().
   * Fails with Interrupted if the show is stopped or skips to another beat.
   */
  function wait(milliseconds, everyFrame = null, { hold = false } = {}) {
    const refused = refusedWait();
    if (refused) return Promise.reject(refused);
    const howLong = Math.max(1, mode === 'slow' ? milliseconds * SLOW_MODE_STRETCH : milliseconds);
    return new Promise((finished, skipped) => {
      let timeSpent = 0;
      const thisWait = {
        end(reason) {
          waiting.delete(thisWait);
          drawing.remove();
          reason ? skipped(new Interrupted(reason)) : finished();
        },
        wake: () => drawing.wake(),
      };
      waiting.add(thisWait);
      const drawing = loop.add((timePassed) => {
        // Paused (or held in step mode): show where it is once, then rest, so the screen goes idle.
        // Resuming wakes it again (tellTheControls).
        if (isPaused() || (hold && mode === 'step')) {
          everyFrame?.(Math.min(1, timeSpent / howLong), { held: true });
          return RESTING;
        }
        timeSpent = Math.min(howLong, timeSpent + timePassed);
        everyFrame?.(timeSpent / howLong, { held: false });
        if (timeSpent < howLong) return MOVING;
        thisWait.end(null);
        return RESTING;
      });
    });
  }

  /**
   * Wait for the viewer to do something (a "try it" moment). `getReady(done)` sets up whatever the
   * viewer uses and calls done() when they have finished; it may give back a function that tidies
   * up. Pause and slow mode do not apply (the viewer sets the pace). Next, Previous and cancel end
   * it like any wait, and the tidying up always runs.
   */
  function until(getReady) {
    const refused = refusedWait();
    if (refused) return Promise.reject(refused);
    return new Promise((finished, skipped) => {
      let tidyUp = null;
      let over = false;
      const thisWait = {
        end(reason) {
          if (over) return;
          over = true;
          waiting.delete(thisWait);
          tidyUp?.();
          reason ? skipped(new Interrupted(reason)) : finished();
        },
      };
      waiting.add(thisWait);
      tidyUp = getReady(() => thisWait.end(null)) || null;
      if (over) tidyUp?.(); // done() was called straight away
    });
  }

  /**
   * Play beats in order. `beats[i].run(number, total)` plays one; `beats[i].setup()` (if there is
   * one) puts its end on screen at once, for jumping past it. After a jump, `onJump(index)` lets the
   * show reset the screen, then every beat before `index` is set up. Finishes after the last beat;
   * fails with Interrupted('cancel') or a real error.
   */
  async function play(beats, { onBeat, onJump } = {}) {
    let beat = 0;
    while (beat < beats.length) {
      onBeat?.(beat);
      skipAskedFor = null;
      try {
        await beats[beat].run(beat + 1, beats.length);
        beat++;
      } catch (error) {
        if (!(error instanceof Interrupted) || error.reason === 'cancel') throw error;
        beat = error.reason === 'next' ? beat + 1 : Math.max(0, beat - 1);
        onJump?.(beat);
        for (let earlier = 0; earlier < beat; earlier++) beats[earlier].setup?.();
      }
    }
  }

  return {
    get running() {
      return playing;
    },
    get paused() {
      return isPaused();
    },
    get mode() {
      return mode;
    },
    setMode(newMode) {
      mode = newMode;
      tellTheControls();
    },
    /** The viewer pauses: it stays paused until they resume. */
    pause() {
      if (playing && !pausedByTheViewer) (pausedByTheViewer = true), tellTheControls();
    },
    /** The viewer resumes: this also ends any automatic hold. */
    resume() {
      if (!playing || !isPaused()) return;
      pausedByTheViewer = false;
      holds.clear();
      tellTheControls();
    },
    togglePause() {
      isPaused() ? this.resume() : this.pause();
    },
    /** Pause automatically for `reason` (such as 'hover') until release(reason). */
    hold(reason) {
      if (playing && !holds.has(reason)) holds.add(reason), tellTheControls();
    },
    release(reason) {
      if (holds.delete(reason)) tellTheControls();
    },
    wait,
    until,
    /** Begin; anything still waiting from an earlier showing is cancelled. */
    start() {
      endEveryWait('cancel');
      playing = true;
      skipAskedFor = null;
      tellTheControls();
    },
    /** Stop: every wait ends with Interrupted, and later waits fail at once. Safe to call twice. */
    cancel() {
      playing = false;
      endEveryWait('cancel');
    },
    next() {
      if (playing) (skipAskedFor = 'next'), endEveryWait('next');
    },
    prev() {
      if (playing) (skipAskedFor = 'prev'), endEveryWait('prev');
    },
    play,
  };
}
