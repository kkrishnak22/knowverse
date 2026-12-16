// Right-hand interactive control & derivation panels for kv-cuboid-volume.
// Keeps UI markup separate from 3D/2D rendering and pure math.

import { make } from '../../shared/page-pieces.js';
import { setText, valueOf } from '../../shared/browser-words.js';
import {
  UNIT_CUBE_LIMITS, SCALING_LIMITS, CAPACITY_PRESETS,
  packCuboidCounts, unitCubeDerivation, scalingComparison, scalingDerivation,
  capacityBreakdown, capacityDerivation,
} from './volume-math.js';

function makeSlider({ label, min, max, step, value, unit, onInput }) {
  const readout = make('span', { class: 'kvv-slider-val' }, `${value} ${unit}`);
  const input = make('input', {
    type: 'range',
    min,
    max,
    step,
    value,
    'aria-label': label,
    oninput: (event) => {
      const next = Number(valueOf(event.target));
      setText(readout, `${next} ${unit}`);
      onInput(next);
    },
  });
  return { row: make('label', { class: 'kvv-slider' }, make('span', { class: 'kvv-slider-name' }, label), input, readout), input, readout };
}

function buildDerivationStepper(steps, state, t, onPickStep) {
  return make('section', { class: 'kvv-deriv', 'aria-label': t('derivationHead') },
    make('h4', { class: 'kvv-deriv-head' }, t('derivationHead')),
    make('div', { class: 'kvv-deriv-list' },
      steps.map((step, index) => {
        const chosen = state.highlightStep === step.id;
        return make('button', {
          type: 'button',
          class: `kvv-deriv-step ${chosen ? 'is-chosen' : ''}`,
          'aria-pressed': chosen ? 'true' : 'false',
          onclick: () => onPickStep(step),
        },
          make('span', { class: 'kvv-deriv-tag' }, t('stepTag', index + 1)),
          make('span', { class: 'kvv-deriv-formula' }, step.formulaTemplate),
          make('span', { class: 'kvv-deriv-sub' }, step.substituted),
        );
      }),
    ),
  );
}

function buildLayerControls(state, counts, t, update) {
  return make('div', { class: 'kvv-layer-bar' },
    make('span', { class: 'kvv-layer-label' }, t('layerStatus', counts.visibleLayers, counts.h)),
    make('div', { class: 'kvv-layer-btns' },
      make('button', {
        type: 'button',
        class: 'kvv-mini-btn',
        disabled: state.packStage === 3 && counts.visibleLayers <= 1,
        onclick: () => update({ packStage: 3, filledLayers: Math.max(1, counts.visibleLayers - 1), highlightStep: 'stack' }),
      }, t('prevLayer')),
      make('button', {
        type: 'button',
        class: 'kvv-mini-btn',
        disabled: state.packStage === 3 && counts.visibleLayers >= counts.h,
        onclick: () => update({ packStage: 3, filledLayers: Math.min(counts.h, counts.visibleLayers + 1), highlightStep: 'stack' }),
      }, t('nextLayer')),
      make('button', {
        type: 'button',
        class: `kvv-mini-btn ${state.exploded ? 'is-chosen' : ''}`,
        'aria-pressed': state.exploded ? 'true' : 'false',
        onclick: () => update({ exploded: !state.exploded }),
      }, t('explodeLayers')),
    ),
  );
}

/** Build Mode A (Unit-Cube Packing) right-hand panel. */
export function buildPackPanel(state, t, update) {
  const counts = packCuboidCounts(state, { stage: state.packStage, filledLayers: state.filledLayers });
  const stageButtons = [[1, 'stepRow'], [2, 'stepLayer'], [3, 'stepStack']].map(([num, key]) => make('button', {
    type: 'button',
    class: `kvv-pill-btn ${state.packStage === num ? 'is-chosen' : ''}`,
    'aria-pressed': state.packStage === num ? 'true' : 'false',
    onclick: () => update({
      packStage: num,
      highlightStep: num === 1 ? 'row' : num === 2 ? 'layer' : 'stack',
      filledLayers: num === 3 ? state.filledLayers : state.h,
    }),
  }, t(key)));

  const sliders = [['l', 'length'], ['b', 'breadth'], ['h', 'height']].map(([axis, key]) => makeSlider({
    label: t(key),
    min: UNIT_CUBE_LIMITS.min,
    max: UNIT_CUBE_LIMITS.max,
    step: 1,
    value: state[axis],
    unit: t('cmUnit'),
    onInput: (val) => update(axis === 'h' ? { h: val, filledLayers: Math.min(state.filledLayers, val) } : { [axis]: val }),
  }).row);

  const steps = unitCubeDerivation(state, { stage: state.packStage, filledLayers: state.filledLayers });
  const stepper = buildDerivationStepper(steps, state, t, (step) => {
    const patch = { packStage: step.id === 'row' ? 1 : step.id === 'layer' ? 2 : 3, highlightStep: step.id };
    if (step.id === 'formula') patch.filledLayers = state.h;
    update(patch);
  });

  return make('div', { class: 'kvv-panel-inner' },
    make('p', { class: 'kvv-intro' }, t('packIntro')),
    make('div', { class: 'kvv-btn-group' }, stageButtons),
    buildLayerControls(state, counts, t, update),
    make('div', { class: 'kvv-sliders' }, sliders),
    make('div', { class: 'kvv-summary-pill' }, t('cubesShown', counts.shownCubes, counts.totalVolume)),
    stepper,
  );
}

function makeScaleSelectorRow(label, current, onPick) {
  return make('div', { class: 'kvv-scale-row' },
    make('span', { class: 'kvv-scale-name' }, label),
    make('div', { class: 'kvv-scale-btns' },
      [1, 2, 3].map((k) => make('button', {
        type: 'button',
        class: `kvv-mini-btn ${current === k ? 'is-chosen' : ''}`,
        'aria-pressed': current === k ? 'true' : 'false',
        onclick: () => onPick(k),
      }, `×${k}`)),
    ),
  );
}

function buildScaleCards(info, t) {
  return make('div', { class: 'kvv-compare-grid' },
    make('div', { class: 'kvv-card is-base' },
      make('div', { class: 'kvv-card-title' }, `${t('baseLabel')} (${info.base.l}×${info.base.b}×${info.base.h})`),
      make('div', { class: 'kvv-card-stat' }, `${t('surfaceAreaLabel')}: ${info.baseArea} cm²`),
      make('div', { class: 'kvv-card-stat' }, `${t('volumeLabel')}: ${info.baseVolume} cm³`),
    ),
    make('div', { class: 'kvv-card is-scaled' },
      make('div', { class: 'kvv-card-title' }, `${t('scaledLabel')} (${info.scaled.l}×${info.scaled.b}×${info.scaled.h})`),
      make('div', { class: 'kvv-card-stat' }, `${t('surfaceAreaLabel')}: ${info.scaledArea} cm²`, make('span', { class: 'kvv-badge' }, t('growthArea', info.areaRatio))),
      make('div', { class: 'kvv-card-stat' }, `${t('volumeLabel')}: ${info.scaledVolume} cm³`, make('span', { class: 'kvv-badge is-vol' }, t('growthVolume', info.volumeRatio))),
    ),
  );
}

/** Build Mode B (Scaling Effects Lab) right-hand panel. */
export function buildScalePanel(state, t, update) {
  const info = scalingComparison(state.base, state.scales);
  const sliders = [['l', 'length'], ['b', 'breadth'], ['h', 'height']].map(([axis, key]) => makeSlider({
    label: t(key),
    min: SCALING_LIMITS.minBase,
    max: SCALING_LIMITS.maxBase,
    step: 1,
    value: state.base[axis],
    unit: t('cmUnit'),
    onInput: (val) => update({ base: { ...state.base, [axis]: val } }),
  }).row);

  const scaleControls = state.customScale
    ? [
        makeScaleSelectorRow(t('scaleL'), state.scales.kl, (kl) => update({ scales: { ...state.scales, kl } })),
        makeScaleSelectorRow(t('scaleB'), state.scales.kb, (kb) => update({ scales: { ...state.scales, kb } })),
        makeScaleSelectorRow(t('scaleH'), state.scales.kh, (kh) => update({ scales: { ...state.scales, kh } })),
      ]
    : [makeScaleSelectorRow(t('scaleFactorLabel'), state.scales.kl, (k) => update({ scales: { kl: k, kb: k, kh: k } }))];

  const modeToggle = make('div', { class: 'kvv-btn-group' },
    make('button', {
      type: 'button',
      class: `kvv-pill-btn ${!state.customScale ? 'is-chosen' : ''}`,
      'aria-pressed': !state.customScale ? 'true' : 'false',
      onclick: () => update({ customScale: false, scales: { kl: state.scales.kl, kb: state.scales.kl, kh: state.scales.kl } }),
    }, t('uniformLabel')),
    make('button', {
      type: 'button',
      class: `kvv-pill-btn ${state.customScale ? 'is-chosen' : ''}`,
      'aria-pressed': state.customScale ? 'true' : 'false',
      onclick: () => update({ customScale: true }),
    }, t('perAxisLabel')),
  );

  const lawNote = info.isUniform ? t('scaleLawUniform', info.uniformK) : t('scaleLawCustom', info.volumeRatio);
  const stepper = buildDerivationStepper(scalingDerivation(state.base, state.scales), state, t, (step) => update({ highlightStep: step.id }));

  return make('div', { class: 'kvv-panel-inner' },
    make('p', { class: 'kvv-intro' }, t('scaleIntro')),
    modeToggle,
    make('div', { class: 'kvv-scale-box' }, scaleControls),
    make('div', { class: 'kvv-sliders' }, sliders),
    buildScaleCards(info, t),
    make('div', { class: 'kvv-say' }, lawNote),
    stepper,
  );
}

function buildCapacityCards(cap, t) {
  return make('div', { class: 'kvv-cap-cards' },
    make('div', { class: 'kvv-card' },
      make('div', { class: 'kvv-card-title' }, t('volumeCardLabel')),
      make('div', { class: 'kvv-card-big' }, `${cap.rawVolume} ${cap.unit}³`),
    ),
    make('div', { class: 'kvv-card' },
      make('div', { class: 'kvv-card-title' }, t('mlCardLabel')),
      make('div', { class: 'kvv-card-big' }, `${cap.ml.toLocaleString('en-US')} mL`),
    ),
    make('div', { class: 'kvv-card is-scaled' },
      make('div', { class: 'kvv-card-title' }, t('litresCardLabel')),
      make('div', { class: 'kvv-card-big' }, `${cap.litres.toLocaleString('en-US')} L`),
    ),
  );
}

/** Build Mode C (Capacity & Unit Conversions) right-hand panel. */
export function buildCapacityPanel(state, t, update) {
  const cap = capacityBreakdown(state.capacity);
  const isMetres = cap.unit === 'm';

  const presetBtns = make('div', { class: 'kvv-btn-group' },
    CAPACITY_PRESETS.map((preset) => make('button', {
      type: 'button',
      class: `kvv-pill-btn ${state.capacity.presetId === preset.id ? 'is-chosen' : ''}`,
      'aria-pressed': state.capacity.presetId === preset.id ? 'true' : 'false',
      onclick: () => update({ capacity: { l: preset.l, b: preset.b, h: preset.h, unit: preset.unit, presetId: preset.id } }),
    }, t('presets')[preset.id])),
  );

  const unitToggle = make('div', { class: 'kvv-btn-group' },
    ['cm', 'm'].map((unit) => make('button', {
      type: 'button',
      class: `kvv-pill-btn ${cap.unit === unit ? 'is-chosen' : ''}`,
      'aria-pressed': cap.unit === unit ? 'true' : 'false',
      onclick: () => {
        const nextDims = unit === 'm' ? { l: 2, b: 1.5, h: 1 } : { l: 20, b: 10, h: 15 };
        update({ capacity: { ...nextDims, unit, presetId: '' } });
      },
    }, t(unit === 'cm' ? 'unitCm' : 'unitM'))),
  );

  const sliders = [['l', 'length'], ['b', 'breadth'], ['h', 'height']].map(([axis, key]) => makeSlider({
    label: t(key),
    min: isMetres ? 0.5 : 2,
    max: isMetres ? 5 : 60,
    step: isMetres ? 0.5 : 1,
    value: cap[axis],
    unit: t(isMetres ? 'mUnit' : 'cmUnit'),
    onInput: (val) => update({ capacity: { ...state.capacity, [axis]: val, presetId: '' } }),
  }).row);

  const stepper = buildDerivationStepper(capacityDerivation(state.capacity), state, t, (step) => update({ highlightStep: step.id }));

  return make('div', { class: 'kvv-panel-inner' },
    make('p', { class: 'kvv-intro' }, t('capacityIntro')),
    presetBtns,
    unitToggle,
    make('div', { class: 'kvv-sliders' }, sliders),
    buildCapacityCards(cap, t),
    make('div', { class: 'kvv-say' }, t('keyFacts')),
    stepper,
  );
}
