// Pure view builders for Step 4 of the cuboid surface-area block: mode tabs, the 4-stage
// Picture -> Number -> Symbol -> Factor stepper, interactive term-to-face chips, and the
// Predict & Check mini-challenge. Kept separate from derive-the-formula.js so each file stays short.

import { make } from '../../shared/page-pieces.js';
import { FORMULA_MODES, FORMULA_STAGES, predictChoicesFor } from './box-shape.js';

/** Mode buttons: TSA (6 faces), LSA (4 walls), or Open-Top Box (5 faces). */
export function buildModeBar(t, currentMode, onSelectMode) {
  const labels = t('formulaModes');
  return make('div', { class: 'kvc-modes', role: 'group', 'aria-label': t('formulaModeLabel') },
    FORMULA_MODES.map((mode) => make('button', {
      type: 'button',
      class: `kvc-mode-btn ${mode === currentMode ? 'is-chosen' : ''}`,
      'aria-pressed': String(mode === currentMode),
      onclick: () => onSelectMode(mode),
    }, labels[mode])),
  );
}

/** Picture -> Number -> Symbol -> Factor stepper tabs. */
export function buildStageBar(t, stageIndex, onSelectStage) {
  const labels = t('formulaStages');
  return make('div', { class: 'kvc-stepper', role: 'group', 'aria-label': t('formulaStepLabel') },
    FORMULA_STAGES.map((stage, index) => make('button', {
      type: 'button',
      class: `kvc-stepper-btn ${index === stageIndex ? 'is-chosen' : ''}`,
      'aria-pressed': String(index === stageIndex),
      onclick: () => onSelectStage(index),
    }, labels[stage])),
  );
}

/** Interactive term chips that light up matching faces on hover, focus, or tap. */
function buildTermChips(t, terms, activeTermId, { onHoverTerm, onSelectTerm }) {
  return make('div', { class: 'kvc-terms' }, terms.map((term) => {
    const isActive = term.id === activeTermId;
    return make('button', {
      type: 'button',
      class: `kvc-term kvc-${term.pair} ${isActive ? 'is-active' : ''}`,
      'aria-pressed': String(isActive),
      onpointerenter: () => onHoverTerm(term.id),
      onpointerleave: () => onHoverTerm(null),
      onfocus: () => onHoverTerm(term.id),
      onblur: () => onHoverTerm(null),
      onclick: () => onSelectTerm(term.id),
    },
    make('span', { class: 'kvc-term-dot', 'aria-hidden': 'true' }),
    make('span', { class: 'kvc-term-label' }, term.label),
    make('span', { class: 'kvc-term-tally' }, t('termArea', term.unitArea, term.count, term.total)));
  }));
}

/** Derivation card showing the current stage explanation, interactive terms, and formula math. */
export function buildDerivationCard(t, { mode, stageIndex, activeTermId, unrollWalls }, derivation, handlers) {
  const stage = FORMULA_STAGES[stageIndex];
  const stepData = derivation.steps[stageIndex];
  const explain = unrollWalls && mode === 'lsa'
    ? t('unrollExplain', handlers.size.h, handlers.size.l, handlers.size.b, 2 * (handlers.size.l + handlers.size.b), derivation.totalValue)
    : t('stageExplain')[mode][stage];

  return make('div', { class: 'kvc-formula-card' },
    make('p', { class: 'kvc-explain' }, explain),
    mode === 'lsa' && make('button', {
      type: 'button',
      class: `kvc-quiet kvc-unroll-btn ${unrollWalls ? 'is-chosen' : ''}`,
      'aria-pressed': String(unrollWalls),
      onclick: handlers.onToggleUnroll,
    }, unrollWalls ? t('show3DBox') : t('unrollWalls')),
    buildTermChips(t, derivation.terms, activeTermId, handlers),
    make('div', { class: 'kvc-formula-math' },
      make('div', { class: 'kvc-formula-template' }, stepData.formulaTemplate),
      make('div', { class: 'kvc-formula-sub' }, stepData.substituted)),
    make('div', { class: 'kvc-stage-nav' },
      make('button', { type: 'button', class: 'kvc-quiet', disabled: stageIndex === 0, onclick: () => handlers.onSelectStage(stageIndex - 1) }, t('prevStage')),
      make('button', { type: 'button', class: 'kvc-next', disabled: stageIndex === FORMULA_STAGES.length - 1, onclick: () => handlers.onSelectStage(stageIndex + 1) }, t('nextStage'))),
  );
}

/** Predict & check mini-challenge using current mode and dimensions. */
export function buildPredictCard(t, mode, size, chosenValue, { onPredict, onNewBox }) {
  const { choices } = predictChoicesFor(mode, size);
  const picked = choices.find((one) => one.value === chosenValue);
  const isRight = picked?.reasonKey === 'correct';
  const feedback = picked
    ? (isRight ? t('predictReasons').correct(picked.value) : t('predictReasons')[picked.reasonKey])
    : '';

  return make('div', { class: 'kvc-predict' },
    make('div', { class: 'kvc-predict-head' },
      make('p', { class: 'kvc-explain' }, t('predictPrompt', t('formulaModes')[mode], size.l, size.b, size.h)),
      make('button', { type: 'button', class: 'kvc-quiet', onclick: onNewBox }, t('predictNewBox'))),
    make('div', { class: 'kvc-choices' }, choices.map((choice) => make('button', {
      type: 'button',
      class: `kvc-choice ${chosenValue === choice.value ? 'is-chosen' : ''} ${chosenValue === choice.value && choice.reasonKey === 'correct' ? 'is-done' : ''}`,
      onclick: () => onPredict(choice.value),
    }, `${choice.value} cm²`))),
    feedback && make('p', { class: `kvc-say ${isRight ? 'is-good' : ''}`, 'aria-live': 'polite' }, feedback),
  );
}
