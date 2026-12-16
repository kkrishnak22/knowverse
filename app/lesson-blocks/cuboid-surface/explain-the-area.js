// Why is the top of the box 15 cm²? Once the box lies flat as its net (step 3, cut-and-open.js), the
// student taps a face and it fills with 1 cm squares: first one square ("1 cm on each side, 1 cm²"),
// then one row along the first side, then that row repeated down the other side, with a running
// total. It ends with "5 in a row × 3 rows = 15 squares = 15 cm²", which is why area = l × b.
// An explained face keeps its squares; after all six, the line adds them up to the whole net.
// Nothing moves until a face is tapped, and tapping a face again plays it once more.

import { theUserWantsLessMotion } from '../../shared/screen-words.js';
import { playOverTime } from '../../shared/motion/change-over-time.js';
import { FACES, areaOfFace } from './box-shape.js';

const FIRST_SQUARE_TIME = 900; // the single square stays alone this long, so its size sinks in
const SQUARE_TIME = 220; // then each square of the first row, one after another
const ROW_TIME = 650; // then each whole row
const RESTING_TIME = 400; // a short rest on the full face before the result is read
const GROWING_TIME = 260; // each square grows from small to full size this fast

const BOOK_ORDER = ['l', 'b', 'h']; // the book writes l × b, l × h and b × h: the row runs along the first of these
const PAIRS_ORDER = ['top', 'bottom', 'front', 'back', 'left', 'right']; // the sum adds the twins side by side

/**
 * How many squares fit along each side: `along` in a row (the side the book names first), `rows` of
 * them. `rowRunsAlongTheFirstSide` says which side of the drawn face the row runs along.
 */
export function squaresOfAFace(face, size) {
  const [first, second] = face.sides;
  const rowRunsAlongTheFirstSide = BOOK_ORDER.indexOf(first) < BOOK_ORDER.indexOf(second);
  const [alongLetter, rowsLetter] = rowRunsAlongTheFirstSide ? [first, second] : [second, first];
  return { along: size[alongLetter], alongLetter, rows: size[rowsLetter], rowsLetter, rowRunsAlongTheFirstSide };
}

/** When each square appears, in milliseconds: the first alone, the rest of its row one by one, then row by row. */
export function whenEachSquareAppears({ along, rows }) {
  const times = [];
  const rowDone = FIRST_SQUARE_TIME + (along - 1) * SQUARE_TIME;
  for (let row = 0; row < rows; row += 1) {
    for (let place = 0; place < along; place += 1) {
      if (row === 0) times.push(place === 0 ? 0 : FIRST_SQUARE_TIME + (place - 1) * SQUARE_TIME);
      else times.push(rowDone + (row - 1) * ROW_TIME);
    }
  }
  return times;
}

/** The explainer for the net. Gives back looks for faces, what to say, the next face to tap, and progress. */
export function makeTheAreaExplainer({ t, box, redraw }) {
  const shownOn = {}; // face id → squares shown on it
  const timeOn = {}; // face id → milliseconds since its squares started (for how grown each one is)
  let explaining = null; // the face whose squares are being laid now
  let stopLaying = () => {};

  const totalOn = (face) => areaOfFace(face, box.size);
  const isExplained = (face) => shownOn[face.id] >= totalOn(face);
  const explainedCount = () => FACES.filter(isExplained).length;

  function whenAFaceIsTapped(id) {
    stopLaying();
    if (explaining) [shownOn[explaining.id], timeOn[explaining.id]] = [totalOn(explaining), Infinity]; // a face cut short is finished at once
    explaining = FACES.find((face) => face.id === id);
    const times = whenEachSquareAppears(squaresOfAFace(explaining, box.size));
    const lastTime = times[times.length - 1] + RESTING_TIME;
    const layUntil = (ms) => { timeOn[id] = ms; shownOn[id] = times.filter((time) => time <= ms).length; redraw(); };
    if (theUserWantsLessMotion()) return layUntil(lastTime);
    shownOn[id] = 0;
    timeOn[id] = 0;
    stopLaying = playOverTime(lastTime, (share) => layUntil(share * lastTime), { whenDone: () => { layUntil(lastTime); } });
  }

  /** The line over the box for where the squares are now. */
  function words() {
    if (!explaining) return explainedCount() === FACES.length ? sumWords() : t('areaAsk', areaOfFace(FACES[1], box.size));
    const shown = shownOn[explaining.id];
    const { along, alongLetter, rows, rowsLetter } = squaresOfAFace(explaining, box.size);
    const name = t('faceNames')[explaining.id];
    if (shown <= 1) return t('areaOneSquare');
    if (shown < along) return t('areaRowSoFar', shown);
    if (shown === along && rows > 1) return t('areaOneRow', along, alongLetter, along);
    if (shown < along * rows) return t('areaRows', shown / along, rowsLetter, rows, shown);
    const result = t('areaResult', name, along, rows, along * rows, alongLetter, rowsLetter);
    return explainedCount() === FACES.length ? `${result} ${sumWords()}` : result;
  }

  const inPairs = () => PAIRS_ORDER.map((id) => FACES.find((face) => face.id === id));
  const sumWords = () => t('areaAllSum', inPairs().map((face) => totalOn(face)).join(' + '), FACES.reduce((sum, face) => sum + totalOn(face), 0));

  return {
    /** How grown each square on this face is, 0 to 1, or nothing if it has none yet. */
    tilesOn: (face) => (timeOn[face.id] === undefined ? null : whenEachSquareAppears(squaresOfAFace(face, box.size)).map((time) => Math.max(0, Math.min(1, (timeOn[face.id] - time) / GROWING_TIME)))),
    whenAFaceIsTapped,
    words,
    nextFace: () => FACES.find((face) => !isExplained(face) && face !== explaining),
    isBusy: () => Boolean(explaining) && !isExplained(explaining),
    explainedCount,
    stop: () => stopLaying(),
  };
}
