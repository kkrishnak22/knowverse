// A film's stage: the 960 × 540 picture (the world the camera flies through, what is drawn over
// it, the screen pieces), the captions and the part badge. It keeps its 16:9 shape and fills the
// room it is given. paintTheMoment(T) shows the film as it is at T seconds; nothing moves by itself.

import { make } from '../../shared/page-pieces.js';
import { setText, switchLook } from '../../shared/browser-words.js';
import { moveAndResize, sizeOf, whenTheSizeChanges } from '../../shared/screen-words.js';
import { makeThePainter } from './film-painter.js';
import { makeTheCaptions } from './film-captions.js';

const WIDTH = 960;
const HEIGHT = 540;
let stagesMade = 0;

function theDrawing(film, number) {
  return `<svg class="film-drawing" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">
    <defs>
      <linearGradient id="film-sky-${number}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a18"/><stop offset="1" stop-color="#121a3c"/></linearGradient>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="glow-small" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
      <filter id="film-motion-blur-${number}" data-film="blur-filter" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur data-film="blur" stdDeviation="0 0"/></filter>
    </defs>
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#film-sky-${number})"/>
    <g data-film="far">${film.drawTheFarLayer()}</g>
    <g data-film="world">${film.drawTheWorld()}</g>
    <g>${film.drawnOverTheWorld}</g>
  </svg>`;
}

/**
 * The stage for a film whose timeline is laced (film-timeline.js). Gives back
 * { room, stage, paintTheMoment(T), painterFor(cues, beats), filmStateAt(T, piece), showTheCaptions(yes), stop() }:
 * put `room` on the page.
 */
export function makeTheStage(film, timeline) {
  const number = ++stagesMade;
  const captions = make('div', { class: 'film-captions', 'aria-hidden': 'true' });
  const badge = make('div', { class: 'film-badge' });
  const stage = make('div', { class: 'film-stage', html: theDrawing(film, number) + film.screenPieces }, captions, badge);
  const room = make('div', { class: 'film-room' }, stage);
  let paintThePieces = makeThePainter(stage, timeline.cues);
  let paintedSomethingElse = false;
  let showTheWords = makeTheCaptions(captions, timeline.beats);
  let shownBeat = -1;

  function fitTheRoom() {
    const { width, height } = sizeOf(room);
    if (!width || !height) return;
    const size = Math.min(width / WIDTH, height / HEIGHT);
    moveAndResize(stage, (width - WIDTH * size) / 2, (height - HEIGHT * size) / 2, size);
  }
  const stopFitting = whenTheSizeChanges(room, fitTheRoom);

  function paintTheMoment(T) {
    const b = timeline.beatAt(T);
    const beat = timeline.beats[b];
    if (paintedSomethingElse) {  // fresh ones forget what was last painted
      paintThePieces = makeThePainter(stage, timeline.cues);
      showTheWords = makeTheCaptions(captions, timeline.beats);
      paintedSomethingElse = false;
    }
    paintThePieces(T);
    showTheWords(b, T - beat.start);
    if (b !== shownBeat) {
      shownBeat = b;
      setText(badge, `${b + 1} / ${timeline.beats.length} · ${beat.title.toUpperCase()}`);
    }
    return b;
  }

  /**
   * A painter for other cues on the same picture, with its own spoken words (a look-closer moment):
   * paint(T, t) shows those cues at T and the words t seconds in. The film repaints in full afterwards.
   */
  function painterFor(cues, beats) {
    const paintThese = makeThePainter(stage, cues);
    const showThoseWords = makeTheCaptions(captions, beats);
    const paint = (T, t) => {
      paintedSomethingElse = true;
      paintThese(T);
      showThoseWords(0, t);
    };
    paint.stateAt = paintThese.stateAt;
    return paint;
  }

  return {
    room,
    stage,
    paintTheMoment,
    painterFor,
    filmStateAt: (T, name) => paintThePieces.stateAt(T, name),
    showTheCaptions: (yes) => switchLook(captions, 'off', !yes),
    stop: stopFitting,
  };
}
