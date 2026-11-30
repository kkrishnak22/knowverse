// A timeline for scripted, interruptible sequences (the how-to-play demos).
//
// Every wait in a script goes through one primitive, wait(ms), driven by the shared frame loop.
// That one place handles pause, slow mode, step mode and interruption, so a script is plain
// `await` code with no flags to check:
//
//   await tl.wait(800, (k) => moveCursor(k));   // a tween: onFrame gets 0 → 1
//   await tl.wait(2400, null, { hold: true });  // a reading pause (held open in step mode)
//
// Two kinds of pause: pause() is the viewer's choice (Space) and stays until they resume;
// hold(reason) is automatic (the pointer resting on a caption) and ends with release(reason).
// Any explicit input (resume, Next, Previous) wins over every hold.
//
// Interrupting (cancel, next beat, previous beat) settles every pending wait at once with an
// Interrupted error whose `reason` says why. play() runs a list of beats and turns those into
// "go to beat n", so callers never catch control-flow errors themselves. Real errors are not
// swallowed: play() rejects with them.
//
// DOM-free on purpose: tests/engine.test.js drives it with a hand-cranked clock.

import { ACTIVE, IDLE } from './loop.js';

export class Interrupted extends Error {
  constructor(reason) {
    super(`interrupted: ${reason}`);
    this.reason = reason; // 'cancel' | 'next' | 'prev'
  }
}

/** Slow mode stretches every wait by this much. */
export const SLOW = 1 / 0.6;

/**
 * @param {{ add(fn): { remove(), wake() } }} loop  A frame loop (engine/loop.js).
 * @param {{ onState?: (s: { paused: boolean, mode: string }) => void }} [opts]
 */
export function createTimeline(loop, { onState } = {}) {
  const pending = new Set(); // { settle(reason) }
  let alive = false;
  let userPaused = false;
  const holds = new Set(); // automatic pauses, by reason ('hover')
  const isPaused = () => userPaused || holds.size > 0;
  let mode = 'normal'; // 'normal' | 'slow' | 'step'
  let jump = null; // a next/prev asked for while no wait was pending: the beat's next wait obeys it

  const emit = () => onState?.({ paused: isPaused(), held: holds.size > 0 && !userPaused, mode });

  function interrupt(reason) {
    userPaused = false;
    holds.clear();
    for (const p of [...pending]) p.settle(reason);
    emit();
  }

  return {
    get running() {
      return alive;
    },
    get paused() {
      return isPaused();
    },
    get mode() {
      return mode;
    },
    setMode(next) {
      mode = next;
      emit();
    },
    /** The viewer pauses: stays paused until they resume. */
    pause() {
      if (alive && !userPaused) (userPaused = true), emit();
    },
    /** The viewer resumes: this also ends any automatic hold. */
    resume() {
      if (!alive || !isPaused()) return;
      userPaused = false;
      holds.clear();
      emit();
    },
    togglePause() {
      isPaused() ? this.resume() : this.pause();
    },
    /** Pause automatically for `reason` (e.g. 'hover') until release(reason). */
    hold(reason) {
      if (alive && !holds.has(reason)) holds.add(reason), emit();
    },
    release(reason) {
      if (holds.delete(reason)) emit();
    },

    /**
     * Wait `ms` (stretched in slow mode). `onFrame(k)` is called every frame with progress 0 → 1.
     * With `hold`, step mode keeps the wait open until next() is called.
     * Rejects with Interrupted if the timeline is stopped or jumps to another beat.
     */
    wait(ms, onFrame = null, { hold = false } = {}) {
      if (!alive) return Promise.reject(new Interrupted('cancel'));
      if (jump) return Promise.reject(new Interrupted(jump));
      const dur = Math.max(1, mode === 'slow' ? ms * SLOW : ms);
      return new Promise((resolve, reject) => {
        let elapsed = 0;
        const entry = {
          settle(reason) {
            pending.delete(entry);
            ticker.remove();
            reason ? reject(new Interrupted(reason)) : resolve();
          },
        };
        pending.add(entry);
        const ticker = loop.add((dt) => {
          if (isPaused() || (hold && mode === 'step')) {
            onFrame?.(Math.min(1, elapsed / dur), { held: true });
            return ACTIVE;
          }
          elapsed = Math.min(dur, elapsed + dt);
          onFrame?.(elapsed / dur, { held: false });
          if (elapsed < dur) return ACTIVE;
          entry.settle(null);
          return IDLE;
        });
      });
    },

    /**
     * Wait for the viewer to do something (a "try it" moment). `listen(done)` sets up whatever
     * the viewer interacts with and calls done() when they have finished; it may return a cleanup.
     * Pause and slow mode do not apply (the viewer is the clock). Next, Previous and cancel
     * interrupt it like any wait, and the cleanup always runs.
     */
    until(listen) {
      if (!alive) return Promise.reject(new Interrupted('cancel'));
      if (jump) return Promise.reject(new Interrupted(jump));
      return new Promise((resolve, reject) => {
        let cleanup = null;
        let settled = false;
        const entry = {
          settle(reason) {
            if (settled) return;
            settled = true;
            pending.delete(entry);
            cleanup?.();
            reason ? reject(new Interrupted(reason)) : resolve();
          },
        };
        pending.add(entry);
        cleanup = listen(() => entry.settle(null)) || null;
        if (settled) cleanup?.(); // done() was called synchronously
      });
    },

    /** Begin; anything still waiting from an earlier run is cancelled. */
    start() {
      interrupt('cancel');
      alive = true;
      jump = null;
      emit();
    },
    /** Stop: every pending wait rejects, later waits reject at once. Safe to call twice. */
    cancel() {
      alive = false;
      interrupt('cancel');
    },
    next() {
      if (alive) (jump = 'next'), interrupt('next');
    },
    prev() {
      if (alive) (jump = 'prev'), interrupt('prev');
    },

    /**
     * Run beats in order. `beats[i].run(step, total)` plays one; `beats[i].setup()` (optional)
     * applies its end state instantly, used when jumping. `onJump(index)` is called after a jump
     * so the caller can reset the screen; it then gets setup() of every beat before `index`.
     * Resolves when the last beat ends; rejects with Interrupted('cancel') or a real error.
     */
    async play(beats, { onBeat, onJump } = {}) {
      let i = 0;
      while (i < beats.length) {
        onBeat?.(i);
        jump = null;
        try {
          await beats[i].run(i + 1, beats.length);
          i++;
        } catch (err) {
          if (!(err instanceof Interrupted) || err.reason === 'cancel') throw err;
          i = err.reason === 'next' ? i + 1 : Math.max(0, i - 1);
          onJump?.(i);
          for (let k = 0; k < i; k++) beats[k].setup?.();
        }
      }
    },
  };
}
