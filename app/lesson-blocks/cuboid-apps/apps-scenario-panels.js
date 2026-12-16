// Scenario UI panel builders for Scenarios 1-4 in kv-cuboid-apps.
// Sliders stay mounted while an output container updates in place so pointer/keyboard drag never loses focus.

import { make, showInside } from '../../shared/page-pieces.js';
import { setSetting, setText, setTheValue, valueOf } from '../../shared/browser-words.js';
import { brickPackingMath, formatNum, openTankMath, paintRoomMath } from './apps-math.js';
import { NET_TYPES, netEdges, netTotalArea } from './apps-nets.js';

function makeRangeRow(labelText, min, max, step, initial, unit, onChange) {
  const readout = make('span', { class: 'kva-readout' }, `${formatNum(initial)} ${unit}`.trim());
  const input = make('input', {
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(initial),
    'aria-label': labelText,
    oninput: () => {
      const val = Number(valueOf(input));
      setText(readout, `${formatNum(val)} ${unit}`.trim());
      onChange(val);
    },
  });
  const row = make('label', { class: 'kva-slider' }, make('span', { class: 'kva-slider-name' }, labelText), input, readout);
  return { row, input, readout };
}

function buildDerivationCard(steps, stepIndex, t, onStepChange) {
  const active = steps[stepIndex] || steps[0];
  const pills = t('stepLabels').map((label, idx) => make('button', {
    type: 'button',
    class: `kva-pill ${stepIndex === idx ? 'is-chosen' : ''}`,
    onclick: () => onStepChange(idx),
  }, label));
  return make('div', { class: 'kva-deriv' },
    make('div', { class: 'kva-pills' }, pills),
    make('div', { class: 'kva-formula-card' },
      make('div', { class: 'kva-formula-template' }, active.formulaTemplate),
      make('div', { class: 'kva-formula-sub' }, active.substituted),
    ),
    make('div', { class: 'kva-step-nav' },
      make('button', { type: 'button', class: 'kva-quiet', disabled: stepIndex === 0, onclick: () => onStepChange(stepIndex - 1) }, t('prevStep')),
      make('button', { type: 'button', class: 'kva-quiet', disabled: stepIndex === steps.length - 1, onclick: () => onStepChange(stepIndex + 1) }, t('nextStep')),
    ),
  );
}

/** Scenario 1 panel: Painting a Room. */
export function buildPaintPanel({ state, t, onRedraw }) {
  const p = state.paint;
  const outputBox = make('div', { class: 'kva-output' });
  const refresh = () => {
    const math = paintRoomMath(p);
    onRedraw();
    showInside(outputBox,
      buildDerivationCard(math.steps, state.stepIndex, t, (idx) => { state.stepIndex = idx; refresh(); }),
      make('p', { class: 'kva-say is-good' }, t('paintSummary', formatNum(math.netArea), formatNum(math.totalCost))),
    );
  };
  const ceilingBox = make('input', {
    type: 'checkbox',
    checked: p.includeCeiling,
    'aria-label': t('includeCeiling'),
    onchange: () => { p.includeCeiling = ceilingBox.checked; refresh(); },
  });
  const sliders = [
    makeRangeRow(t('lengthM'), 2, 12, 0.5, p.l, 'm', (v) => { p.l = v; refresh(); }).row,
    makeRangeRow(t('breadthM'), 2, 10, 0.5, p.b, 'm', (v) => { p.b = v; refresh(); }).row,
    makeRangeRow(t('heightM'), 2, 6, 0.5, p.h, 'm', (v) => { p.h = v; refresh(); }).row,
    makeRangeRow(t('cutoutsLabel'), 0, 20, 0.5, p.cutoutsArea, 'm²', (v) => { p.cutoutsArea = v; refresh(); }).row,
    makeRangeRow(t('rateLabel'), 10, 100, 5, p.ratePerSqm, '₹', (v) => { p.ratePerSqm = v; refresh(); }).row,
  ];
  refresh();
  return [
    make('p', { class: 'kva-intro' }, t('paintIntro')),
    make('div', { class: 'kva-sliders' }, sliders),
    make('label', { class: 'kva-check' }, ceilingBox, make('span', {}, t('includeCeiling'))),
    outputBox,
  ];
}

/** Scenario 2 panel: Open Tank / Pool. */
export function buildTankPanel({ state, t, onRedraw }) {
  const tk = state.tank;
  const outputBox = make('div', { class: 'kva-output' });
  const fillControl = makeRangeRow(t('fillLabel'), 0, tk.h, 0.25, tk.fillHeight, 'm', (v) => { tk.fillHeight = v; refresh(); });
  const refresh = () => {
    if (tk.fillHeight > tk.h) {
      tk.fillHeight = tk.h;
      setTheValue(fillControl.input, String(tk.fillHeight));
      setText(fillControl.readout, `${formatNum(tk.fillHeight)} m`);
    }
    setSetting(fillControl.input, 'max', String(tk.h));
    const math = openTankMath(tk);
    onRedraw();
    showInside(outputBox,
      buildDerivationCard(math.steps, state.stepIndex, t, (idx) => { state.stepIndex = idx; refresh(); }),
      make('p', { class: 'kva-say is-good' }, t('tankSummary', formatNum(math.surfaceArea), formatNum(math.fillLitres), formatNum(math.fullLitres), Math.round(math.fillPercent))),
    );
  };
  const sliders = [
    makeRangeRow(t('lengthM'), 2, 12, 0.5, tk.l, 'm', (v) => { tk.l = v; refresh(); }).row,
    makeRangeRow(t('breadthM'), 2, 10, 0.5, tk.b, 'm', (v) => { tk.b = v; refresh(); }).row,
    makeRangeRow(t('heightM'), 1, 6, 0.5, tk.h, 'm', (v) => { tk.h = v; refresh(); }).row,
    fillControl.row,
  ];
  refresh();
  return [make('p', { class: 'kva-intro' }, t('tankIntro')), make('div', { class: 'kva-sliders' }, sliders), outputBox];
}

/** Scenario 3 panel: Brick / Box Packing. */
export function buildPackPanel({ state, t, onRedraw }) {
  const pk = state.pack;
  const outputBox = make('div', { class: 'kva-output' });
  const refresh = () => {
    const math = brickPackingMath(pk);
    onRedraw();
    const choices = math.orientations.map((ori, idx) => make('button', {
      type: 'button',
      class: `kva-pill ${pk.orientationIndex === idx ? 'is-chosen' : ''}`,
      onclick: () => { pk.orientationIndex = idx; refresh(); },
    }, `${ori.dims.join('×')} → ${ori.packedCount}`));
    showInside(outputBox,
      make('div', { class: 'kva-subhead' }, t('orientationLabel')),
      make('div', { class: 'kva-pills' }, choices),
      buildDerivationCard(math.steps, state.stepIndex, t, (idx) => { state.stepIndex = idx; refresh(); }),
      make('p', { class: 'kva-say is-good' }, t('packSummary', math.chosen.packedCount, math.naiveVolumeRatio, math.bestOrientation.packedCount)),
    );
  };
  const sliders = [
    makeRangeRow(t('crateL'), 4, 24, 1, pk.crate.L, 'cm', (v) => { pk.crate.L = v; refresh(); }).row,
    makeRangeRow(t('crateB'), 4, 24, 1, pk.crate.B, 'cm', (v) => { pk.crate.B = v; refresh(); }).row,
    makeRangeRow(t('crateH'), 4, 24, 1, pk.crate.H, 'cm', (v) => { pk.crate.H = v; refresh(); }).row,
    makeRangeRow(t('brickL'), 1, 8, 1, pk.brick.l, 'cm', (v) => { pk.brick.l = v; refresh(); }).row,
    makeRangeRow(t('brickB'), 1, 8, 1, pk.brick.b, 'cm', (v) => { pk.brick.b = v; refresh(); }).row,
    makeRangeRow(t('brickH'), 1, 8, 1, pk.brick.h, 'cm', (v) => { pk.brick.h = v; refresh(); }).row,
  ];
  refresh();
  return [make('p', { class: 'kva-intro' }, t('packIntro')), make('div', { class: 'kva-sliders' }, sliders), outputBox];
}

/** Scenario 4 panel: Net Variety Explorer. */
export function buildNetsPanel({ state, t, onRedraw, onAnimateFold, onRenderPanel }) {
  const nt = state.nets;
  const outputBox = make('div', { class: 'kva-output' });
  const openSlider = makeRangeRow(t('howOpen'), 0, 1, 0.02, nt.opened, '', (v) => { nt.opened = v; refresh(); });
  const refresh = () => {
    const { l, b, h } = nt.size;
    const tsa = netTotalArea(nt.size, nt.netId);
    const { cuts, folds } = netEdges(nt.netId);
    onRedraw();
    showInside(outputBox,
      make('div', { class: 'kva-step-nav' },
        make('button', { type: 'button', class: 'kva-next', onclick: () => onAnimateFold(nt.opened > 0.5 ? 0 : 1, openSlider.input, openSlider.readout, refresh) },
          nt.opened > 0.5 ? t('foldIt') : t('openIt')),
      ),
      make('p', { class: 'kva-formula-card' }, t('cutsAndFolds', cuts.join(', '), folds.join(', '))),
      make('p', { class: 'kva-say is-good' }, t('netsAreaFormula', l, b, h, formatNum(tsa))),
    );
  };
  const netBtns = NET_TYPES.map((item) => make('button', {
    type: 'button',
    class: `kva-pill ${nt.netId === item.id ? 'is-chosen' : ''}`,
    onclick: () => { nt.netId = item.id; onRenderPanel(); },
  }, t('netNames')[item.id]));
  const sliders = [
    makeRangeRow(t('lengthM'), 1, 8, 1, nt.size.l, 'cm', (v) => { nt.size.l = v; refresh(); }).row,
    makeRangeRow(t('breadthM'), 1, 8, 1, nt.size.b, 'cm', (v) => { nt.size.b = v; refresh(); }).row,
    makeRangeRow(t('heightM'), 1, 8, 1, nt.size.h, 'cm', (v) => { nt.size.h = v; refresh(); }).row,
    openSlider.row,
  ];
  refresh();
  return [
    make('p', { class: 'kva-intro' }, t('netsIntro')),
    make('div', { class: 'kva-pills' }, netBtns),
    make('div', { class: 'kva-sliders' }, sliders),
    outputBox,
  ];
}
