// One look-closer moment playing on top of a waiting film (film-look-closer.js). The film's picture
// stays as it was at the waiting point; the moment's own cues carry on from there (usually the camera
// pushes into the thing that was tapped) while its own voice speaks. Coming back moves every piece
// the moment touched, the camera too, to exactly where it was, so the film can carry on unchanged.

import { frameLoop, MOVING, RESTING } from '../../shared/motion/frame-loop.js';

const OPENS_AFTER = 0.05;   // seconds after the waiting point that the moment's first cue may start
const COMING_BACK = 0.7;    // seconds the way back takes

/** What a piece's changes in the moment touched, written as the change that puts it back as it was. */
function theWayBack(piece, changes, wasLikeThis) {
  const back = {};
  for (const change of changes) {
    for (const name of Object.keys(change)) {
      if (['type', 'untype', 'count', 'text'].includes(name)) back.text = wasLikeThis.text ?? '';
      else if (name === 'fill') back.fill = wasLikeThis.fill;
      else back[name] = wasLikeThis[name] ?? 0;
    }
  }
  return back;
}

/**
 * Play moment `ready` ({ timeline, voice } from getAMomentReady) over a film that waits at `baseTime`
 * of `baseCues`; `baseStateOf(piece)` says where a piece was then. `whenItEnds()` is called once the
 * moment has said everything; `whenItMoves(t, length, playing)` each time its time or play state changes,
 * so the bar can show them. Gives back the moment's controls.
 */
export function playAMoment(stage, ready, { baseCues, baseTime, baseStateOf, whenItEnds, whenItMoves = () => {} }) {
  const { timeline, voice } = ready;
  const startsAt = baseTime + OPENS_AFTER;
  const ownCues = timeline.cues.map((cue) => ({ ...cue, start: cue.start + startsAt }));
  const cues = [...baseCues.filter((cue) => cue.start <= baseTime), ...ownCues].sort((a, b) => a.start - b.start);
  const length = timeline.total;
  let paint = stage.painterFor(cues, timeline.beats);
  let t = 0;
  let playing = false;
  let lastVoiceTime = -1;
  let ended = false;

  const clock = frameLoop.add((timePassed) => {
    if (!playing) return RESTING;
    const voiceIsMoving = voice.isPlaying() && voice.timeNow() > 0 && voice.timeNow() !== lastVoiceTime;
    lastVoiceTime = voice.timeNow();
    t = Math.min(length, voiceIsMoving ? voice.timeNow() : t + Math.min(0.1, timePassed / 1000));
    if (t >= length) playing = false;
    paint(startsAt + t, playing ? t : Infinity);   // at the end the last words leave the picture
    whenItMoves(t, length, playing);
    if (t >= length && !ended) {
      ended = true;
      whenItEnds();
    }
    return playing ? MOVING : RESTING;
  });

  function playOrPause() {
    if (t >= length) return;
    playing = !playing;
    if (playing) {
      if (voice.exists && (voice.length() === 0 || t < voice.length())) {   // 0: the browser has not read its length yet
        voice.jumpTo(t);
        voice.play();
      }
      clock.wake();
    } else voice.pause();
    whenItMoves(t, length, playing);
  }

  /** Move everything back to how it was at the waiting point, then call `done`. */
  function comeBack(done) {
    playing = false;
    voice.pause();
    const now = startsAt + t;
    const touched = new Map();
    for (const cue of ownCues) touched.set(cue.piece, [...(touched.get(cue.piece) || []), cue.change]);
    const wayBack = [...touched].map(([piece, changes]) => ({ start: now, length: COMING_BACK, ease: 'inout', piece, change: theWayBack(piece, changes, baseStateOf(piece)) }));
    const paintTheWayBack = stage.painterFor([...cues.filter((cue) => cue.start <= now), ...wayBack], timeline.beats);
    let back = 0;
    const backClock = frameLoop.add((timePassed) => {
      back = Math.min(COMING_BACK, back + Math.min(0.1, timePassed / 1000));
      paintTheWayBack(now + back, Infinity);
      if (back < COMING_BACK) return MOVING;
      backClock.remove();
      done();
      return RESTING;
    });
  }

  playOrPause();
  return {
    playOrPause,
    comeBack,
    isPlaying: () => playing,
    cuesSoFar: () => cues.filter((cue) => cue.start <= startsAt + t),
    timeNow: () => startsAt + t,
    stateOf: (piece) => paint.stateAt(startsAt + t, piece),
    /** Paint it again as it is now (after a deeper moment came back over it). */
    repaint() {
      paint = stage.painterFor(cues, timeline.beats);
      paint(startsAt + t, t >= length ? Infinity : t);
      whenItMoves(t, length, playing);
    },
    forget() {
      playing = false;
      clock.remove();
      voice.forget();
    },
  };
}
