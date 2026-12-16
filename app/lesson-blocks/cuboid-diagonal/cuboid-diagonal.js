// Space Diagonal Explorer (```kv-cuboid-diagonal): rotatable translucent / x-ray SVG cuboid
// walking through the 2-stage Pythagoras proof (base triangle ABF -> vertical triangle AFG ->
// space diagonal D = √(l² + b² + h²)), face diagonals comparison, and an interactive rod-fit tester.

import { make, makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { findOnPage, removeFromPage, setText, switchLook, valueOf, whenThisHappens } from '../../shared/browser-words.js';
import { theUserWantsLessMotion, whenPointed } from '../../shared/screen-words.js';
import { keepBetween } from '../../shared/motion/map-camera.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';
import { translator } from '../../shared/language.js';
import { diagonalDerivations, faceDiagonals, formatNumber, spaceDiagonal, testRodFit } from './diagonal-math.js';
import { drawDiagonalScene, PICTURE_HEIGHT, PICTURE_WIDTH } from './diagonal-drawing.js';
import { DIAGONAL_WORDS } from './diagonal-words.js';

const DEFAULT_SIZE = { l: 4, b: 3, h: 12 };
const FIRST_VIEW = { turn: -0.46, tilt: 0.34 };
const TURN_PER_PIXEL = 0.01;
const TURNING_BACK_TIME = 550;

function parseInitialSize(blockText) {
  const text = String(blockText || '');
  const pick = (key, fallback) => {
    const m = text.match(new RegExp(`\\b${key}\\s*=\\s*(\\d+(?:\\.\\d+)?)`));
    return m ? keepBetween(Math.round(Number(m[1])), 1, 12) : fallback;
  };
  return { l: pick('l', DEFAULT_SIZE.l), b: pick('b', DEFAULT_SIZE.b), h: pick('h', DEFAULT_SIZE.h) };
}

function makeRangeRow(labelText, min, max, step, initial, unit, onChange) {
  const readout = make('span', { class: 'kvd-readout' }, `${formatNumber(initial)} ${unit}`);
  const input = make('input', {
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(initial),
    'aria-label': labelText,
    oninput: () => {
      const val = Number(valueOf(input));
      setText(readout, `${formatNumber(val)} ${unit}`);
      onChange(val);
    },
  });
  const row = make('label', { class: 'kvd-slider' }, make('span', { class: 'kvd-slider-name' }, labelText), input, readout);
  return { row, input, readout };
}

function buildStepPanel({ steps, introText, takeawayText, nextAction, state, t, onStepChange }) {
  const stepPills = t('stepLabels').map((label, idx) => make('button', {
    type: 'button',
    class: `kvd-pill ${state.stepIndex === idx ? 'is-chosen' : ''}`,
    onclick: () => onStepChange(idx),
  }, label));
  const active = steps[state.stepIndex];
  const card = make('div', { class: 'kvd-formula-card' },
    make('div', { class: 'kvd-formula-template' }, active.formulaTemplate),
    make('div', { class: 'kvd-formula-sub' }, active.substituted),
  );
  const nav = make('div', { class: 'kvd-step-nav' },
    make('button', {
      type: 'button',
      class: 'kvd-quiet',
      disabled: state.stepIndex === 0,
      onclick: () => onStepChange(Math.max(0, state.stepIndex - 1)),
    }, t('prevStep')),
    make('button', {
      type: 'button',
      class: 'kvd-quiet',
      disabled: state.stepIndex === steps.length - 1,
      onclick: () => onStepChange(Math.min(steps.length - 1, state.stepIndex + 1)),
    }, t('nextStep')),
  );
  return [
    make('p', { class: 'kvd-intro' }, introText),
    make('div', { class: 'kvd-pills' }, stepPills),
    card,
    nav,
    make('p', { class: 'kvd-say is-good' }, takeawayText),
    nextAction && make('button', { type: 'button', class: 'kvd-next', onclick: nextAction.go }, nextAction.label),
  ];
}

function buildExplorePanel({ state, t, onUpdate }) {
  const faces = faceDiagonals(state.size);
  const space = spaceDiagonal(state.size);
  const fit = testRodFit({ ...state.size, rodLength: state.rodLength });
  const faceRows = faces.map((item) => {
    const checked = state.showFaces[item.id];
    const box = make('input', {
      type: 'checkbox',
      checked,
      'aria-label': t('faceNames')[item.id],
      onchange: () => { state.showFaces[item.id] = box.checked; onUpdate(); },
    });
    return make('label', { class: `kvd-diag-row is-${item.id}` },
      box,
      make('span', { class: 'kvd-diag-name' }, t('faceNames')[item.id]),
      make('span', { class: 'kvd-diag-val' }, `${item.formula} = ${formatNumber(item.value)} cm`),
    );
  });
  const spaceRow = make('div', { class: 'kvd-diag-row is-space' },
    make('span', { class: 'kvd-diag-name' }, t('spaceLabel')),
    make('span', { class: 'kvd-diag-val' }, `√(l² + b² + h²) = ${formatNumber(space.dSpace)} cm`),
  );
  const rodSlider = makeRangeRow(t('rodLabel'), 1, 24, 0.2, state.rodLength, 'cm', (val) => {
    state.rodLength = val;
    onUpdate(true);
  });
  const verdict = make('p', { class: `kvd-say ${fit.fits ? 'is-good' : 'is-bad'}` },
    fit.fits
      ? t('rodFits', formatNumber(fit.rodLength), formatNumber(fit.maxLength))
      : t('rodPokes', formatNumber(fit.rodLength), formatNumber(fit.maxLength), formatNumber(fit.excess)),
  );
  return [
    make('p', { class: 'kvd-intro' }, t('exploreIntro')),
    make('h4', { class: 'kvd-subhead' }, t('toggleFacesTitle')),
    make('div', { class: 'kvd-diag-list' }, faceRows, spaceRow),
    make('div', { class: 'kvd-rod-box' },
      make('h4', { class: 'kvd-subhead' }, t('rodTitle')),
      rodSlider.row,
      verdict,
    ),
  ];
}

/** Open the Space Diagonal Explorer inside `where`. Returns a close function. */
export function openTheCuboidDiagonal(where, blockText) {
  let t = translator(DIAGONAL_WORDS);
  const state = {
    size: parseInitialSize(blockText),
    view: { ...FIRST_VIEW },
    stage: 'base',
    stepIndex: 0,
    xray: true,
    showFaces: { base: true, front: false, side: false },
    showSpace: true,
    rodLength: 10,
  };
  let stopTurningBack = () => {};

  const picture = makeDrawingPiece('svg', { class: 'kvd-picture', viewBox: `0 0 ${PICTURE_WIDTH} ${PICTURE_HEIGHT}`, role: 'img', 'aria-label': t('pictureLabel') });
  const stageBar = make('div', { class: 'kvd-stages' });
  const xrayBtn = make('button', { type: 'button', class: 'kvd-quiet', onclick: () => { state.xray = !state.xray; render(); } });
  const resetBtn = make('button', { type: 'button', class: 'kvd-quiet', onclick: resetView });
  const dragHint = make('span', { class: 'kvd-explain' });
  const slidersBox = make('div', { class: 'kvd-sliders' });
  const panelBox = make('div', { class: 'kvd-panel' });

  const block = make('div', { class: 'kvd' },
    stageBar,
    make('div', { class: 'kvd-body' },
      make('div', { class: 'kvd-picture-side' },
        picture,
        make('div', { class: 'kvd-picture-foot' }, dragHint, make('div', { class: 'kvd-foot-btns' }, xrayBtn, resetBtn)),
      ),
      make('div', { class: 'kvd-words' }, slidersBox, panelBox),
    ),
  );
  showInside(where, block);

  function resetView() {
    stopTurningBack();
    const from = { ...state.view };
    const moveTo = (share) => {
      state.view = { turn: from.turn + (FIRST_VIEW.turn - from.turn) * share, tilt: from.tilt + (FIRST_VIEW.tilt - from.tilt) * share };
      drawDiagonalScene(picture, state);
    };
    if (theUserWantsLessMotion()) return moveTo(1);
    stopTurningBack = playOverTime(TURNING_BACK_TIME, (share) => moveTo(slowInSlowOut(share)));
  }

  function renderSliders() {
    const rows = [
      ['l', t('length')],
      ['b', t('breadth')],
      ['h', t('height')],
    ].map(([key, label]) => makeRangeRow(label, 1, 12, 1, state.size[key], 'cm', (val) => {
      state.size[key] = val;
      drawDiagonalScene(picture, state);
      renderPanel();
    }).row);
    showInside(slidersBox, rows);
  }

  function renderPanel() {
    const { baseSteps, spaceSteps } = diagonalDerivations(state.size);
    const space = spaceDiagonal(state.size);
    if (state.stage === 'base') {
      showInside(panelBox, buildStepPanel({
        steps: baseSteps,
        introText: t('baseIntro'),
        takeawayText: t('baseTakeaway', formatNumber(space.dBase), formatNumber(space.dBaseSquared)),
        nextAction: { label: t('toStageSpace'), go: () => { state.stage = 'space'; state.stepIndex = 0; render(); } },
        state,
        t,
        onStepChange: (idx) => { state.stepIndex = idx; renderPanel(); },
      }));
    } else if (state.stage === 'space') {
      showInside(panelBox, buildStepPanel({
        steps: spaceSteps,
        introText: t('spaceIntro'),
        takeawayText: t('spaceTakeaway', formatNumber(space.dSpace), formatNumber(space.dSpaceSquared)),
        nextAction: { label: t('toStageExplore'), go: () => { state.stage = 'explore'; render(); } },
        state,
        t,
        onStepChange: (idx) => { state.stepIndex = idx; renderPanel(); },
      }));
    } else {
      showInside(panelBox, buildExplorePanel({
        state,
        t,
        onUpdate: (keepFocus = false) => {
          drawDiagonalScene(picture, state);
          if (keepFocus) {
            const fit = testRodFit({ ...state.size, rodLength: state.rodLength });
            const verdict = findOnPage('.kvd-rod-box .kvd-say', panelBox);
            if (verdict) {
              switchLook(verdict, 'is-good', fit.fits);
              switchLook(verdict, 'is-bad', !fit.fits);
              setText(verdict, fit.fits
                ? t('rodFits', formatNumber(fit.rodLength), formatNumber(fit.maxLength))
                : t('rodPokes', formatNumber(fit.rodLength), formatNumber(fit.maxLength), formatNumber(fit.excess)));
            }
          } else renderPanel();
        },
      }));
    }
  }

  function renderStages() {
    const stages = [
      ['base', t('stageBase')],
      ['space', t('stageSpace')],
      ['explore', t('stageExplore')],
    ];
    showInside(stageBar, stages.map(([id, label]) => make('button', {
      type: 'button',
      class: `kvd-stage ${state.stage === id ? 'is-chosen' : ''}`,
      onclick: () => { state.stage = id; state.stepIndex = 0; render(); },
    }, label)));
  }

  function render() {
    t = translator(DIAGONAL_WORDS);
    setText(dragHint, t('dragHint'));
    setText(xrayBtn, state.xray ? t('xrayOn') : t('xrayOff'));
    switchLook(xrayBtn, 'is-chosen', state.xray);
    setText(resetBtn, t('turnBack'));
    renderStages();
    renderSliders();
    renderPanel();
    drawDiagonalScene(picture, state);
  }

  let last = null;
  const stopPointing = whenPointed(picture, {
    press: (pt) => { last = pt; },
    move: (pt) => {
      if (!last) return;
      stopTurningBack();
      state.view = {
        turn: state.view.turn + (pt.x - last.x) * TURN_PER_PIXEL,
        tilt: keepBetween(state.view.tilt + (pt.y - last.y) * TURN_PER_PIXEL, -1.4, 1.4),
      };
      last = pt;
      drawDiagonalScene(picture, state);
    },
    lift: () => { last = null; },
  });
  const stopLang = whenThisHappens('kv-lang-changed', () => render());

  render();
  return () => {
    stopTurningBack();
    stopPointing();
    stopLang();
    removeFromPage(block);
  };
}
