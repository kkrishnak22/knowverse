// Plays a chapter of the Box Lab lesson: the voice reads a line while the lab makes that line's moves
// on their spoken words, then the next line, and so on; at a stop the voice asks, and the lesson waits
// while the student plays the real lab, answering when they are done and giving a tip when they are
// stuck. The student can take over at any time: touching the box while the voice speaks pauses it,
// and "Continue" turns the box back to where the lesson was and goes on (the Scrimba idea: the
// lesson is the real thing, not a video of it).
//
// One clock: while a line's voice plays, its time is the voice's; with no recording it runs on the
// shared frame loop. Nothing runs while paused or waiting. The speed (0.75×, 1.5× …) changes both.

import { frameLoop, MOVING, RESTING } from '../../shared/motion/frame-loop.js';
import { afterWaiting } from '../../shared/browser-words.js';
import { laceTheFilmTogether } from '../played-film/film-timeline.js';

const IDLE_TICK = 1000; // milliseconds between "is the student stuck?" checks while waiting

/**
 * Every line's words and when each of its moves happens (seconds into the line), from the voice's word
 * timings. The moves are written on English words; in Telugu, `englishWords` (the English timings) and
 * each line's `same` pairs carry them over to the Telugu voice.
 */
export function timeTheLines(beats, voiceWords, movesById, englishWords = voiceWords) {
  const scenes = beats.map((beat) => ({ cues: (movesById[beat.id] || []).map(([when, move, ...details]) => [when, 'move', { move, details }]), extra: 0.45 }));
  const laced = laceTheFilmTogether({ beats, scenes, voiceWords, englishWords });
  const movesOf = laced.beats.map((beat, b) => laced.cues.filter((cue) => cue.beat === b).map((cue) => ({ at: cue.start - beat.start, move: cue.change.move, details: cue.change.details })));
  return { beats: laced.beats, movesOf, placeOf: (id) => laced.beats.findIndex((beat) => beat.id === id), missing: laced.cueWordsMissing };
}

/** Every line's moves by its id: the chapter's lines and the moves made while an answer is said. */
export const movesOfTheChapter = (chapter) => ({
  ...Object.fromEntries(chapter.items.filter((item) => item.say).map((item) => [item.say, item.moves])),
  ...chapter.answerMoves,
});

/**
 * Play `chapter`. `lines` comes from timeTheLines, `voices[b]` is line b's voice (it may be silent);
 * `show` draws it: captions(b, seconds) or captions(null), state({ ... }) for the bar, and
 * progress(place, seconds) for the bar's line of time. Gives back { playOrPause, showMe, carryOn,
 * jumpTo(place, seconds), setSpeed(times), stop }.
 */
export function playTheLesson({ chapter, lines, voices, remote, show, whenFinished, speed: startingSpeed = 1 }) {
  const items = chapter.items;
  let place = 0; // which item of the chapter
  let queue = []; // lines to say before going on
  let saying = null; // { b, seconds, made: count of moves made }
  let waiting = null; // { item, asked, idle, saidOnce: Set }
  let paused = false;
  let speed = startingSpeed;
  let takenOver = null; // the box's view when the student took over
  let stopTicking = () => {};
  const drawing = frameLoop.add(moveOn);
  voices.forEach((voice) => voice?.setSpeed?.(speed));

  function tellTheBar() {
    show.state({ place, of: items.length, paused, takenOver: Boolean(takenOver), waitingFor: waiting?.asked ? waiting.item : null });
  }

  /** Say a line; `isThePartsOwn` for the part's own line (not an answer or a tip), which moves the bar's line of time. */
  function say(id, { isThePartsOwn = false } = {}) {
    const b = lines.placeOf(id);
    if (b < 0) return finishSaying();
    saying = { b, seconds: 0, made: 0, isThePartsOwn };
    voices[b]?.jumpTo(0);
    if (!paused) voices[b]?.play();
    drawing.wake();
  }

  function moveOn(timePassed) {
    if (!saying || paused) return RESTING;
    const voice = voices[saying.b];
    saying.seconds = voice?.exists && voice.isPlaying() ? voice.timeNow() : saying.seconds + (timePassed / 1000) * speed;
    if (saying.isThePartsOwn) show.progress(place, saying.seconds);
    const moves = lines.movesOf[saying.b];
    while (saying.made < moves.length && moves[saying.made].at <= saying.seconds) {
      const { move, details } = moves[saying.made++];
      remote.make(move, details);
    }
    show.captions(saying.b, saying.seconds);
    if (saying.seconds < lines.beats[saying.b].length) return MOVING;
    finishSaying();
    return RESTING;
  }

  function finishSaying() {
    saying = null;
    show.captions(null);
    if (queue.length) return say(queue.shift());
    if (waiting) {
      waiting.asked = true;
      tellTheBar();
      return checkTheStop();
    }
    goOn();
  }

  function goOn() {
    place += 1;
    startTheItem();
  }

  function startTheItem() {
    stopTicking();
    waiting = null;
    tellTheBar();
    const item = items[place];
    if (!item) return whenFinished?.();
    show.progress(place, 0);
    if (item.say) return say(item.say, { isThePartsOwn: true });
    remote.make('clear'); // at a stop the lab's own guidance shows, not the voice's lights
    item.setUp?.(remote);
    waiting = { item, asked: false, idle: 0, saidOnce: new Set() };
    say(item.ask, { isThePartsOwn: true });
    keepCountingTheIdleTime();
  }

  function keepCountingTheIdleTime() {
    stopTicking = afterWaiting(IDLE_TICK, () => {
      if (!waiting) return;
      if (waiting.asked && !saying && !paused) waiting.idle += IDLE_TICK / 1000;
      checkTheStop();
      keepCountingTheIdleTime();
    });
  }

  /** At a stop: go on when the student has done it, or give a tip when they are stuck. */
  function checkTheStop() {
    if (!waiting?.asked || saying) return;
    const state = remote.state();
    if (!state) return;
    const { item } = waiting;
    if (item.isDone(state)) {
      waiting = null;
      stopTicking();
      queue = [...item.answer(state)];
      tellTheBar();
      return say(queue.shift());
    }
    const tip = (item.tips || []).find((one) => one.when(state, waiting.idle) && !(one.once && waiting.saidOnce.has(one.say)));
    if (!tip) return;
    waiting.saidOnce.add(tip.say);
    waiting.idle = 0;
    say(tip.say);
  }

  function pauseFor(reason) {
    paused = true;
    if (reason === 'takenOver') takenOver = remote.viewNow();
    if (saying) voices[saying.b]?.pause();
    tellTheBar();
  }

  function play() {
    paused = false;
    if (takenOver) remote.turnBackTo(takenOver);
    takenOver = null;
    if (saying) voices[saying.b]?.play();
    drawing.wake();
    tellTheBar();
  }

  const stopListening = [
    remote.whenTheLabChanges(() => { if (waiting) waiting.idle = 0; checkTheStop(); }),
    remote.whenTheStudentActs(() => { if (saying && !waiting && !paused) pauseFor('takenOver'); }), // at a stop, acting is the point
  ];

  startTheItem();
  return {
    playOrPause: () => (paused ? play() : pauseFor('pressed')),
    pause: () => (paused ? tellTheBar() : pauseFor('pressed')),
    carryOn: play,
    showMe() {
      if (!waiting?.asked) return;
      const { item } = waiting;
      if (item.showMeSays) say(item.showMeSays);
      item.showMe?.(remote);
    },
    /** Go to part `newPlace`, `seconds` into its line (a click on the bar's line of time). */
    jumpTo(newPlace, seconds = 0) {
      if (saying) voices[saying.b]?.pause();
      saying = null;
      queue = [];
      paused = false;
      takenOver = null;
      place = Math.max(0, Math.min(items.length - 1, newPlace));
      startTheItem();
      if (!saying || seconds <= 0) return;
      saying.seconds = seconds;
      voices[saying.b]?.jumpTo(seconds);
    },
    setSpeed(times) {
      speed = times;
      voices.forEach((voice) => voice?.setSpeed?.(times));
    },
    stop() {
      if (saying) voices[saying.b]?.pause();
      stopTicking();
      stopListening.forEach((stop) => stop());
      drawing.remove();
      show.captions(null);
    },
  };
}
