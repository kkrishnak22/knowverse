// Look closer: a part of a film can stop at a waiting point (a 'wait' cue in its scene, film-timeline.js)
// where some things in the picture glow; the glow is drawn and cued by the film itself. Tapping a
// glowing thing keeps the film where it is, pushes the camera in and plays a short voiced moment
// (film-moment.js); Back brings the camera to exactly where it was. A moment can have glowing things of
// its own, one level deeper. The words and buttons for all this sit in a row under the picture, never
// on it; the tap targets on the picture are see-through, with a ring only when the keyboard is on one.
//
// A film says what can be opened in `lookCloser` (group name → [{ piece, moment, label: { en, te } }])
// and the moments themselves in `moments` (id → { scene, en, te }). A waiting point may bring its own bar
// words (`['word', 'wait', { spots, hint: { en, te } }]`) when the glowing things are not screens.

import { make, showInside } from '../../shared/page-pieces.js';
import { putInside, findOnPage, removeFromPage, switchLook, setText, putTheCursorIn } from '../../shared/browser-words.js';
import { whereOnScreen, placeAndSize } from '../../shared/screen-words.js';
import { getAMomentReady } from './film-loading.js';
import { playAMoment } from './film-moment.js';

const STAGE_WIDTH = 960;

/** `whenCarriedOn()` is called when the learner chooses to go on with the film. */
export function makeTheLookCloser({ film, stage, timeline, language, words, whenCarriedOn, whenAMomentMoves }) {
  const passed = new Set();
  const opened = [];          // the moments open now, the deepest last
  let waitingAt = null;
  const spots = make('div', { class: 'film-spots' });
  putInside(stage.stage, spots);
  const hint = make('span', { class: 'film-closer-hint' });
  const back = make('button', { class: 'film-button film-closer-back', onclick: () => goBack() }, words.back);
  const carryOn = make('button', { class: 'film-button film-closer-go', onclick: () => leave(true) }, words.carryOn);
  const row = make('div', { class: 'film-closer-row', role: 'status' }, hint, back, carryOn);

  const labelOf = (spot) => spot.label?.[language] || spot.label?.en || '';
  const deepest = () => opened[opened.length - 1];

  /** See-through buttons over the things that glow, placed from where those things are drawn now. */
  function showTheSpots(group) {
    const picture = whereOnScreen(stage.stage);
    const scale = picture.width / STAGE_WIDTH;
    showInside(spots, ...(film.lookCloser?.[group] || []).map((spot) => {
      const drawn = findOnPage(`#${spot.piece}`, stage.stage);
      const button = make('button', { class: 'film-spot', 'aria-label': labelOf(spot), title: labelOf(spot), onclick: () => open(spot) });
      if (!drawn) return button;
      const box = whereOnScreen(drawn);
      placeAndSize(button, { left: (box.left - picture.left) / scale, top: (box.top - picture.top) / scale, width: box.width / scale, height: box.height / scale });
      return button;
    }));
    putTheCursorIn(spots.firstChild);
  }
  const hideTheSpots = () => showInside(spots);

  function showTheRow(saying) {
    const moment = deepest();
    switchLook(row, 'on', Boolean(waitingAt));
    switchLook(stage.stage, 'looking-closer', opened.length > 0);   // Esc then means Back (film-theatre.js)
    switchLook(back, 'gone', !moment);
    switchLook(carryOn, 'gone', Boolean(moment));
    switchLook(back, 'ready', Boolean(saying));   // the moment is over: Back is the next step
    setText(hint, saying || (moment ? opened.map((m) => m.label).join(' › ') : waitingAt?.hint?.[language] || words.lookCloserHint));
  }

  function arrive(wait) {
    waitingAt = wait;
    showTheSpots(wait.spots);
    showTheRow();
  }

  async function open(spot) {
    hideTheSpots();
    const ready = await getAMomentReady(film, spot.moment, language);
    if (!waitingAt) return ready.voice.forget();
    const parent = deepest();
    const ends = { whenItEnds: () => whenAMomentEnds(ready), whenItMoves: whenAMomentMoves };
    const moment = playAMoment(stage, ready, parent
      ? { ...ends, baseCues: parent.cuesSoFar(), baseTime: parent.timeNow(), baseStateOf: parent.stateOf }
      : { ...ends, baseCues: timeline.cues, baseTime: waitingAt.start, baseStateOf: (piece) => stage.filmStateAt(waitingAt.start, piece) });
    opened.push(Object.assign(moment, { label: labelOf(spot), ready }));
    showTheRow();
    putTheCursorIn(back);
  }
  /** Say what comes next: a deeper thing to open, or Back. */
  function whenAMomentEnds(ready) {
    const deeper = ready.timeline.waits[0];
    const deeperSpots = deeper ? film.lookCloser?.[deeper.spots] || [] : [];
    if (deeperSpots.length) showTheSpots(deeper.spots);
    const saying = deeperSpots.length > 1 ? words.lookDeeperAtAny : deeperSpots.length ? words.lookDeeper(labelOf(deeperSpots[0])) : words.momentOver;
    showTheRow(saying);
    if (!deeperSpots.length) putTheCursorIn(back);
  }

  function goBack() {
    const moment = deepest();
    if (!moment) return;
    hideTheSpots();
    moment.comeBack(() => {
      moment.forget();
      opened.pop();
      const parent = deepest();
      if (parent) {
        parent.repaint();
        whenAMomentEnds(parent.ready);
      } else {
        whenCarriedOn(false);   // the film paints itself again, still waiting
        showTheSpots(waitingAt.spots);
        showTheRow();
      }
    });
  }

  /** Close everything; with `goOn` the film carries on past this waiting point. */
  function leave(goOn) {
    if (!waitingAt) return;
    if (goOn) passed.add(waitingAt);
    opened.splice(0).forEach((moment) => moment.forget());
    waitingAt = null;
    hideTheSpots();
    showTheRow();
    if (goOn) whenCarriedOn(true);
  }

  return {
    row,
    arrive,
    leave,
    goBack,
    isWaiting: () => Boolean(waitingAt),
    isOpen: () => opened.length > 0,
    playOrPause: () => deepest()?.playOrPause(),
    /** The waiting point the film reaches going from `before` to `after` seconds, if any. */
    waitBetween: (before, after) => timeline.waits.find((wait) => wait.start > before && wait.start <= after && !passed.has(wait)),
    /** After a jump to T: the waiting points ahead count again. */
    jumpedTo(T) {
      leave(false);
      passed.forEach((wait) => wait.start > T && passed.delete(wait));
    },
    stop() {
      leave(false);
      removeFromPage(spots);
    },
  };
}
