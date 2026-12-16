// Step 2 of the cuboid block, the book's question "which pair of faces are equal in size?".
// Tapping a face lights it up with the face opposite it in the same colour. Each pair found is
// drawn to scale beside the box, two rectangles side by side, so the student sees they are the
// same. Once all three pairs are found, sliders change the box and the twins stay twins.

import { make, makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { setText, setTheValue, valueOf } from '../../shared/browser-words.js';
import { FACES, twinOf, sidesOf } from './box-shape.js';
import { shortestTurnToSee } from './which-way-to-turn.js';

const PAIRS = ['top-bottom', 'front-back', 'left-right'];
const SIZES = ['l', 'b', 'h'];
const SIZE_WORDS = { l: 'length', b: 'breadth', h: 'height' };
const SMALL_PICTURE_SCALE = 9; // pixels for each cm in the side-by-side rectangles

/** Two rectangles of the same size side by side: a pair of twins drawn to scale. */
function drawTheTwinsSideBySide(pair, size) {
  const face = FACES.find((one) => one.twins === pair);
  const [wide, tall] = sidesOf(face, size).numbers.map((cm) => cm * SMALL_PICTURE_SCALE);
  const gap = 10;
  return makeDrawingPiece('svg', { class: 'kvc-twin-picture', viewBox: `0 0 ${wide * 2 + gap + 2} ${tall + 2}`, width: wide * 2 + gap + 2, height: tall + 2, 'aria-hidden': 'true' },
    makeDrawingPiece('rect', { x: 1, y: 1, width: wide, height: tall, class: `kvc-face kvc-${pair} is-twin` }),
    makeDrawingPiece('rect', { x: wide + gap + 1, y: 1, width: wide, height: tall, class: `kvc-face kvc-${pair} is-twin` }));
}

/** Step 2: find the three pairs of twin faces. Gives back what the block needs to show it. */
export function startFindingTwins({ box, t, redraw, goToStep, dotted = (words) => words }) {
  const found = [];
  let lastFound = null;
  const panel = make('div', { class: 'kvc-step-words' });
  const pairsList = make('ul', { class: 'kvc-pairs' });
  const sayLine = make('p', { class: 'kvc-say', 'aria-live': 'polite' });

  const looks = {
    face: (face) => {
      const isFound = found.includes(face.twins);
      return { look: isFound ? 'is-twin' : '', label: isFound ? face.name : '', tappable: !face.isBehind };
    },
  };

  function pairRow(pair) {
    if (!found.includes(pair)) return make('li', { class: 'kvc-pair is-waiting' }, make('span', {}, t('pairNames')[pair]), make('span', { class: 'kvc-explain' }, t('notFoundYet')));
    const face = FACES.find((one) => one.twins === pair);
    const { letters, numbers } = sidesOf(face, box.size);
    return make('li', { class: 'kvc-pair' },
      make('span', {}, t('pairNames')[pair], ': ', make('strong', {}, `${face.name}, ${twinOf(face).name}`), ` · ${letters} = ${numbers[0]} × ${numbers[1]}`),
      drawTheTwinsSideBySide(pair, box.size));
  }

  /** A slider for one size of the box. Moving it redraws the box and the twins, not the slider itself. */
  function makeSlider(letter) {
    const tally = make('span', { class: 'kvc-tally' }, `${box.size[letter]} cm`);
    const input = make('input', {
      type: 'range', min: 1, max: 8, step: 1, value: box.size[letter],
      oninput: (change) => {
        box.size[letter] = Number(valueOf(change.target));
        setText(tally, `${box.size[letter]} cm`);
        redraw();
        showThePairs();
      },
    });
    const row = make('label', { class: 'kvc-slider' }, make('span', {}, t(SIZE_WORDS[letter])), input, tally);
    return { letter, input, tally, row };
  }
  const sliders = SIZES.map(makeSlider);

  function syncSliders() {
    for (const { letter, input, tally } of sliders) {
      setTheValue(input, box.size[letter]);
      setText(tally, `${box.size[letter]} cm`);
    }
  }

  function showThePairs() {
    showInside(pairsList, PAIRS.map(pairRow));
    showInside(sayLine, dotted(whatToSayNow()));
  }

  function whatToSayNow() {
    if (!lastFound) return t('twinsIntro');
    const face = FACES.find((one) => one.twins === lastFound);
    const { letters, numbers } = sidesOf(face, box.size);
    return t('twinsPair', face.name, twinOf(face).name, letters, numbers[0], numbers[1]);
  }

  function showTheWords() {
    syncSliders();
    showThePairs();
    const allFound = found.length === PAIRS.length;
    showInside(panel,
      lastFound && make('p', {}, dotted(t('twinsIntro'))),
      sayLine,
      pairsList,
      allFound && make('div', { class: 'kvc-done' },
        make('p', {}, make('strong', {}, t('twinsAll'))),
        make('p', {}, dotted(t('twinsPlay'))),
        sliders.map((slider) => slider.row),
        make('button', { type: 'button', class: 'kvc-next', onclick: () => goToStep('cut') }, t('nextCut'))),
    );
  }

  function whenTapped(pieceKind, id) {
    if (pieceKind !== 'face') return;
    const face = FACES.find((one) => one.id === id);
    lastFound = face.twins;
    if (!found.includes(face.twins)) found.push(face.twins);
    box.twinsKnown = found.length === PAIRS.length;
    box.justTapped = new Set([`face:${face.id}`, `face:${twinOf(face).id}`]);
    redraw();
    showTheWords();
  }

  /** The next face to tap: one facing the student whose twins are not found yet, or a drag to find one. */
  function nextMove() {
    if (found.length === PAIRS.length || !box.drawn?.faces) return null;
    const face = box.drawn.faces.find((one) => !one.isBehind && !found.includes(one.twins));
    if (face) return { kind: 'tap', piece: `face:${face.id}` };
    const unfound = FACES.filter((one) => !found.includes(one.twins)).map((one) => one.id);
    const turn = shortestTurnToSee(box, 'faces', unfound);
    return { kind: 'drag', way: turn?.way, view: turn?.view };
  }

  showTheWords();
  return {
    panel,
    looks,
    whenTapped,
    whenShown: () => { box.opened = 0; box.unrollWalls = false; showTheWords(); },
    nextMove,
    hints: () => (found.length === PAIRS.length ? t('twinsHints').done : t('twinsHints').find),
    progress: () => found.length / PAIRS.length,
    tallyOverTheBox: () => ({ count: found.length, of: PAIRS.length, what: 'twins' }),
  };
}
