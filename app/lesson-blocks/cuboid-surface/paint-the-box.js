// Step 4 of the cuboid block: paint the box. The student picks a colour and taps faces to paint
// them; every face takes as much paint as its area, and a paint meter adds it up. Three faces
// hide at the back, so a student who stops when the box "looks done" from the front sees the
// meter stuck at half and learns the most common surface-area mistake for themselves. Once all
// six are painted, the paint used is shown to be 2(lb + bh + hl), the total surface area.

import { make, showInside } from '../../shared/page-pieces.js';
import { setLookSetting, setText, switchLook } from '../../shared/browser-words.js';
import { FACES, areaOfFace } from './box-shape.js';
import { shortestTurnToSee } from './which-way-to-turn.js';

export const PAINTS = ['coral', 'sun', 'leaf', 'sky', 'grape', 'rose'];

/** The paint used so far and the paint the whole box needs, in cm². */
export function paintUsed(painted, size) {
  const used = FACES.filter((face) => painted[face.id]).reduce((sum, face) => sum + areaOfFace(face, size), 0);
  const needed = FACES.reduce((sum, face) => sum + areaOfFace(face, size), 0);
  return { used, needed };
}

/** Step 4: paint every face. Gives back what the block needs to show it. */
export function startPainting({ box, t, redraw, goToStep, dotted = (words) => words }) {
  const painted = {};
  let brush = PAINTS[0];
  const panel = make('div', { class: 'kvc-step-words' });

  const looks = {
    face: (face) => ({
      look: painted[face.id] ? `is-painted paint-${painted[face.id]}` : '',
      label: painted[face.id] && !face.isBehind ? `${areaOfFace(face, box.size)}` : '',
      tappable: !face.isBehind,
    }),
  };

  const paintedCount = () => FACES.filter((face) => painted[face.id]).length;
  const allPainted = () => paintedCount() === FACES.length;
  const facesNotPaintedThatShow = () => (box.drawn?.faces || []).filter((face) => !face.isBehind && !painted[face.id]);

  function whatToSayNow() {
    const { l, b, h } = box.size;
    if (allPainted()) return t('paintDone', paintUsed(painted, box.size).used, l * b, b * h, h * l);
    if (paintedCount() && facesNotPaintedThatShow().length === 0) return t('paintHidden', FACES.length - paintedCount());
    return paintedCount() ? t('paintSoFar', paintedCount()) : t('paintStart');
  }

  const swatch = (paint) => make('button', {
    type: 'button', class: `kvc-swatch paint-${paint} ${paint === brush ? 'is-chosen' : ''}`,
    'aria-label': t('paintNames')[paint], 'aria-pressed': String(paint === brush), title: t('paintNames')[paint],
    onclick: () => { brush = paint; showTheWords(); redraw(); },
  });

  // The meter, the sentence and the lists stay on the page and change in place, so the meter's
  // fill can slide up rather than jump.
  const meterFill = make('span', { class: 'kvc-meter-fill' });
  const meterTally = make('span', { class: 'kvc-tally' });
  const meterSum = make('p', { class: 'kvc-explain kvc-meter-sum' });
  const meter = make('div', { class: 'kvc-meter' },
    make('div', { class: 'kvc-meter-head' }, make('strong', {}, t('paintMeter')), meterTally),
    make('div', { class: 'kvc-meter-track' }, meterFill),
    meterSum);
  const sayLine = make('p', { class: 'kvc-say', 'aria-live': 'polite' });
  const swatchesOverTheBox = {}; // the colours over the box, made once for each chosen colour
  const swatches = make('div', { class: 'kvc-swatches', role: 'group', 'aria-label': t('paintPick') });
  const chips = make('div', { class: 'kvc-face-chips' });
  const buttons = make('div', { class: 'kvc-choices' });
  showInside(panel, make('p', {}, dotted(t('paintIntro'))), swatches, sayLine, meter, chips, buttons);

  function showTheMeter() {
    const { used, needed } = paintUsed(painted, box.size);
    const sum = FACES.filter((face) => painted[face.id]).map((face) => areaOfFace(face, box.size)).join(' + ');
    setLookSetting(meterFill, '--share', String(used / needed));
    switchLook(meter, 'is-full', allPainted());
    setText(meterTally, `${used} / ${needed} cm²`);
    setText(meterSum, sum ? `${sum} = ${used} cm²` : t('paintNoneYet'));
  }

  const faceChip = (face) => make('span', { class: `kvc-chip kvc-face-chip ${painted[face.id] ? `is-painted paint-${painted[face.id]}` : ''}` },
    t('faceNames')[face.id]);

  function showTheWords() {
    showInside(swatches, PAINTS.map(swatch));
    showInside(sayLine, dotted(whatToSayNow()));
    switchLook(sayLine, 'is-good', allPainted());
    showTheMeter();
    showInside(chips, FACES.map(faceChip));
    showInside(buttons,
      make('button', { type: 'button', class: 'kvc-quiet', onclick: washItOff }, t('paintWash')),
      allPainted() && make('button', { type: 'button', class: 'kvc-next', onclick: () => goToStep('formula') }, t('nextFormula')));
  }

  function washItOff() {
    FACES.forEach((face) => delete painted[face.id]);
    redraw();
    showTheWords();
  }

  function whenTapped(pieceKind, id) {
    if (pieceKind !== 'face') return;
    painted[id] = brush;
    redraw();
    showTheWords();
  }

  function nextMove() {
    if (allPainted() || !box.drawn?.faces) return null;
    const [face] = facesNotPaintedThatShow();
    if (face) return { kind: 'tap', piece: `face:${face.id}` };
    const unpainted = FACES.filter((one) => !painted[one.id]).map((one) => one.id);
    const turn = shortestTurnToSee(box, 'faces', unpainted);
    return { kind: 'drag', way: turn?.way, view: turn?.view };
  }

  showTheWords();
  return {
    panel,
    looks,
    whenTapped,
    whenShown: () => { box.opened = 0; showTheWords(); },
    whenTurned: showTheWords,
    nextMove,
    hints: () => (allPainted() ? t('paintHints').done : t('paintHints').painting),
    progress: () => paintedCount() / FACES.length,
    choicesOverTheBox: () => (allPainted() ? null : (swatchesOverTheBox[brush] ||= make('div', { class: 'kvc-choices kvc-swatches', role: 'group', 'aria-label': t('paintPick') }, PAINTS.map(swatch)))),
    tallyOverTheBox: () => ({ count: paintedCount(), of: FACES.length, what: 'paint' }),
  };
}
