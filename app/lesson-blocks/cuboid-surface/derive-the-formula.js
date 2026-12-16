// Step 4 of the cuboid surface-area block: build the TSA, LSA (4 walls), and Open-Top Box
// formulas step-by-step (Picture -> Number -> Symbol -> Factor), link each formula term to its
// faces on the box, unroll the 4 walls into one 2(l + b) × h strip, adjust l/b/h (1..8 cm),
// and predict & check the total surface area.

import { make, showInside } from '../../shared/page-pieces.js';
import { setText, setTheValue, valueOf } from '../../shared/browser-words.js';
import { FACES, areaOfFace, derivationFor, includedFacesFor, predictChoicesFor } from './box-shape.js';
import { makeAFoldingSection } from './folding-section.js';
import { buildModeBar, buildStageBar, buildDerivationCard, buildPredictCard } from './formula-panel.js';

const SIZES = ['l', 'b', 'h'];
const SIZE_WORDS = { l: 'length', b: 'breadth', h: 'height' };
const SAMPLE_BOXES = [
  { l: 5, b: 3, h: 2 },
  { l: 6, b: 4, h: 3 },
  { l: 7, b: 2, h: 4 },
  { l: 8, b: 5, h: 3 },
  { l: 4, b: 3, h: 6 },
];

/** Step 4: interactive formula builder for TSA, LSA, and Open-Top Box. */
/** The box a prediction asks about: this sample, or the next one when the sample is the box already drawn. */
export function boxToPredict(sampleIndex, drawnSize) {
  const isTheDrawnOne = (size) => size.l === drawnSize.l && size.b === drawnSize.b && size.h === drawnSize.h;
  const sample = SAMPLE_BOXES[sampleIndex % SAMPLE_BOXES.length];
  return isTheDrawnOne(sample) ? SAMPLE_BOXES[(sampleIndex + 1) % SAMPLE_BOXES.length] : sample;
}

export function startFormulaBuilder({ box, t, redraw, dotted = (words) => words }) {
  const state = { mode: 'tsa', stageIndex: 0, selectedTermId: null, hoveredTermId: null, unrollWalls: false, predictedValue: null, sampleIndex: 0, furthestStage: 0, rightAnswers: 0 };
  let sayOverride = '';

  const panel = make('div', { class: 'kvc-step-words' });
  const dynamicArea = make('div', { class: 'kvc-formula-dynamic' });
  const predictArea = make('div', { class: 'kvc-formula-predict' });
  const sayLine = make('p', { class: 'kvc-say', 'aria-live': 'polite' });

  const sliders = SIZES.map((letter) => {
    const tally = make('span', { class: 'kvc-tally' }, `${box.size[letter]} cm`);
    const input = make('input', {
      type: 'range', min: 1, max: 8, step: 1, value: box.size[letter],
      'aria-label': t(SIZE_WORDS[letter]),
      oninput: (change) => {
        box.size[letter] = Number(valueOf(change.target));
        setText(tally, `${box.size[letter]} cm`);
        state.predictedValue = null;
        sayOverride = '';
        redraw();
        updateFormulaAndPredict();
      },
    });
    const row = make('label', { class: 'kvc-slider' }, make('span', {}, t(SIZE_WORDS[letter])), input, tally);
    return { letter, input, tally, row };
  });

  const activeTermId = () => state.hoveredTermId || state.selectedTermId;

  function syncSliders() {
    for (const { letter, input, tally } of sliders) {
      setTheValue(input, box.size[letter]);
      setText(tally, `${box.size[letter]} cm`);
    }
  }

  function faceLook(face) {
    const included = includedFacesFor(state.mode).includes(face.id);
    if (!included) return { look: 'is-dimmed', label: '', tappable: !face.isBehind };
    const derivation = derivationFor(state.mode, box.size);
    const active = derivation.terms.find((term) => term.id === activeTermId());
    const highlighted = active ? active.faces.includes(face.id) : false;
    const area = areaOfFace(face, box.size);
    const label = state.stageIndex === 0 ? `${area}` : (face.name || '');
    return { look: `is-coloured ${highlighted ? 'is-highlighted' : ''}`, label, tappable: !face.isBehind };
  }

  function edgeLook(edge) {
    const included = includedFacesFor(state.mode);
    const touchesIncluded = edge.faces.some((id) => included.includes(id));
    return { look: touchesIncluded ? '' : 'is-dimmed' };
  }

  const looks = { face: faceLook, edge: edgeLook };

  let saidNow = ''; // the same line is said over the box, where the student is looking
  function updateSayLine(derivation) {
    const active = derivation.terms.find((term) => term.id === activeTermId());
    saidNow = sayOverride || (active ? t('termSelectedSay', active.label, active.total) : t('tapTermHint'));
    showInside(sayLine, dotted(saidNow));
  }

  function updateFormulaAndPredict() {
    const derivation = derivationFor(state.mode, box.size);
    updateSayLine(derivation);
    const handlers = {
      size: box.size,
      onHoverTerm: (termId) => { state.hoveredTermId = termId; updateSayLine(derivation); redraw(); },
      onSelectTerm: (termId) => {
        state.selectedTermId = state.selectedTermId === termId ? null : termId;
        sayOverride = '';
        redraw();
        updateFormulaAndPredict();
      },
      onSelectStage: (index) => {
        state.stageIndex = Math.max(0, Math.min(3, index));
        state.furthestStage = Math.max(state.furthestStage, state.stageIndex);
        sayOverride = '';
        redraw();
        updateFormulaAndPredict();
      },
      onToggleUnroll: () => {
        state.unrollWalls = !state.unrollWalls;
        box.unrollWalls = state.mode === 'lsa' && state.unrollWalls;
        sayOverride = '';
        redraw();
        updateFormulaAndPredict();
      },
    };

    showInside(dynamicArea,
      buildModeBar(t, state.mode, (mode) => {
        state.mode = mode;
        state.selectedTermId = null;
        state.hoveredTermId = null;
        state.predictedValue = null;
        if (mode !== 'lsa') state.unrollWalls = false;
        box.unrollWalls = mode === 'lsa' && state.unrollWalls;
        sayOverride = '';
        redraw();
        updateFormulaAndPredict();
      }),
      buildStageBar(t, state.stageIndex, handlers.onSelectStage),
      buildDerivationCard(t, { ...state, activeTermId: activeTermId() }, derivation, handlers),
    );

    // the question is about a different box than the one drawn (whose answer is shown above), so it has to be worked out
    const question = boxToPredict(state.sampleIndex, box.size);
    showInside(predictArea, buildPredictCard(t, state.mode, question, state.predictedValue, {
      onPredict: (value) => {
        state.predictedValue = value;
        if (value === predictChoicesFor(state.mode, question).answer) state.rightAnswers += 1;
        updateFormulaAndPredict();
        redraw();
      },
      onNewBox: () => {
        state.sampleIndex = (state.sampleIndex + 1) % SAMPLE_BOXES.length;
        state.predictedValue = null;
        updateFormulaAndPredict();
      },
    }));
  }

  function whenTapped(pieceKind, id) {
    if (pieceKind !== 'face') return;
    const face = FACES.find((one) => one.id === id);
    if (!face) return;
    if (!includedFacesFor(state.mode).includes(id)) {
      sayOverride = t('excludedFaceSay', state.mode, face.name);
      state.selectedTermId = null;
      updateFormulaAndPredict();
      redraw();
      return;
    }
    const derivation = derivationFor(state.mode, box.size);
    const term = derivation.terms.find((one) => one.faces.includes(id));
    state.selectedTermId = term ? (state.selectedTermId === term.id ? null : term.id) : null;
    sayOverride = '';
    updateFormulaAndPredict();
    redraw();
  }

  function whenShown() {
    box.opened = 0;
    box.unrollWalls = state.mode === 'lsa' && state.unrollWalls;
    syncSliders();
    updateFormulaAndPredict();
  }

  showInside(panel,
    make('p', {}, dotted(t('formulaIntro'))),
    dynamicArea,
    sayLine,
    makeAFoldingSection({ heading: t('tryDimensions'), inside: sliders.map((slider) => slider.row), rememberAs: 'formulaSizes', startsOpen: false }).section,
    makeAFoldingSection({ heading: t('predictHeading'), inside: predictArea, rememberAs: 'formulaPredict' }).section,
  );
  updateFormulaAndPredict();

  return {
    panel,
    looks,
    whenTapped,
    whenShown,
    whenSizeChanged: () => { state.predictedValue = null; sayOverride = ''; syncSliders(); updateFormulaAndPredict(); },
    hints: () => t('formulaHints')[state.mode],
    waitingFor: () => saidNow,
    progress: () => Math.min(1, ((state.furthestStage + 1) / 4) * 0.6 + (state.rightAnswers > 0 ? 0.4 : 0)),
  };
}
