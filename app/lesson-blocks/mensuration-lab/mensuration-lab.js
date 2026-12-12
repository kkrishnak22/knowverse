// Interactive 3D Mensuration Chalkboard (```kv-mensuration):
// Students explore Cube, Cuboid, and Cylinder in 3D, unfold them into 2D nets,
// drag dimension sliders, toggle Classroom Chalkboard mode, and test predictions.

import { make, showInside } from '../../shared/page-pieces.js';
import { switchLook, setText, removeFromPage } from '../../shared/browser-words.js';
import { statsFor, mountThreeStage } from './solids-3d.js';

const SHAPES = [
  ['cube', 'Cube'],
  ['cuboid', 'Cuboid'],
  ['cylinder', 'Cylinder'],
];

function makeSlider(state, label, key, min, max, step, unit, onChange) {
  const shown = key === 'unfold' ? Math.round(state[key] * 100) : state[key];
  const valSpan = make('span', { class: 'kvm-val' }, `${shown}${unit}`);
  const input = make('input', {
    type: 'range',
    min,
    max,
    step,
    value: state[key],
    oninput: (e) => {
      state[key] = Number(e.target.value);
      setText(valSpan, `${key === 'unfold' ? Math.round(state[key] * 100) : state[key]}${unit}`);
      onChange();
    },
  });
  return make('label', { class: 'kvm-slider-row' }, make('span', {}, label), input, valSpan);
}

function renderCards(cardsBox, state) {
  const s = statsFor(state);
  const hide = state.challenge;
  showInside(cardsBox,
    make('div', { class: 'kvm-card' },
      make('div', { class: 'kvm-card-label' }, s.lsaLabel),
      make('div', { class: 'kvm-card-formula' }, s.lsaFormula),
      make('div', { class: 'kvm-card-result' }, hide ? '??? cm²' : s.lsaVal)),
    make('div', { class: 'kvm-card' },
      make('div', { class: 'kvm-card-label' }, 'Total Surface Area (TSA)'),
      make('div', { class: 'kvm-card-formula' }, s.tsaFormula),
      make('div', { class: 'kvm-card-result' }, hide ? '??? cm²' : s.tsaVal)),
    make('div', { class: 'kvm-card' },
      make('div', { class: 'kvm-card-label' }, 'Volume'),
      make('div', { class: 'kvm-card-formula' }, s.volFormula),
      make('div', { class: 'kvm-card-result' }, hide ? '??? cm³' : s.volVal)),
  );
}

function renderChallengeBox(challengeBox, state) {
  if (!state.challenge) {
    showInside(challengeBox);
    challengeBox.style.display = 'none';
    return;
  }
  challengeBox.style.display = 'flex';
  const guessInput = make('input', { type: 'number', step: 'any', class: 'kvm-input', placeholder: 'TSA cm²' });
  const feedback = make('div', { class: 'kvm-feedback' });
  const checkBtn = make('button', {
    type: 'button',
    class: 'kvm-tab active',
    onclick: () => {
      const s = statsFor(state);
      const val = Number(guessInput.value);
      if (!Number.isFinite(val)) return;
      const ok = Math.abs(val - s.tsaNum) <= Math.max(0.5, s.tsaNum * 0.02);
      feedback.className = `kvm-feedback ${ok ? 'ok' : 'bad'}`;
      setText(feedback, ok ? `Spot on! TSA = ${s.tsaVal} (${s.tsaFormula}).` : `Not quite — TSA is ${s.tsaVal}. Check ${s.tsaFormula}.`);
    },
  }, 'Check TSA');
  showInside(challengeBox, make('span', {}, 'Predict TSA before revealing:'), guessInput, checkBtn, feedback);
}

export function openTheMensurationLab(where, blockText = '') {
  const initialShape = /cylinder/i.test(blockText) ? 'cylinder' : /cuboid/i.test(blockText) ? 'cuboid' : 'cube';
  const state = { shape: initialShape, l: 4, b: 3, h: 5, r: 2.5, unfold: 0, chalkboard: false, challenge: false, yaw: 0.65, pitch: 0.45 };

  const wrap = make('div', { class: 'kvm-wrap' });
  const canvasBox = make('div', { class: 'kvm-canvas-box' }, make('div', { class: 'kvm-hint' }, 'Drag to rotate 3D solid'));
  const tabsBox = make('div', { class: 'kvm-tabs' });
  const modeRow = make('div', { class: 'kvm-tabs' });
  const slidersBox = make('div', { class: 'kvm-controls' });
  const cardsBox = make('div', { class: 'kvm-cards' });
  const challengeBox = make('div', { class: 'kvm-challenge' });

  showInside(wrap,
    make('div', { class: 'kvm-stage-col' }, make('div', { class: 'kvm-topbar' }, tabsBox, modeRow), canvasBox, slidersBox),
    make('div', { class: 'kvm-controls' }, cardsBox, challengeBox),
  );
  showInside(where, wrap);

  const stage = mountThreeStage(canvasBox, state);
  const refresh = () => { stage.rebuild(); renderCards(cardsBox, state); };

  const renderControls = () => {
    const rows = [makeSlider(state, 'Unfold Net', 'unfold', 0, 1, 0.02, '%', refresh)];
    if (state.shape === 'cube') rows.push(makeSlider(state, 'Side (a)', 'l', 1, 7, 0.5, ' cm', refresh));
    else if (state.shape === 'cuboid') {
      rows.push(
        makeSlider(state, 'Length (l)', 'l', 1, 7, 0.5, ' cm', refresh),
        makeSlider(state, 'Breadth (b)', 'b', 1, 7, 0.5, ' cm', refresh),
        makeSlider(state, 'Height (h)', 'h', 1, 7, 0.5, ' cm', refresh),
      );
    } else {
      rows.push(
        makeSlider(state, 'Radius (r)', 'r', 1, 4.5, 0.5, ' cm', refresh),
        makeSlider(state, 'Height (h)', 'h', 2, 8, 0.5, ' cm', refresh),
      );
    }
    showInside(slidersBox, ...rows);
  };

  const shapeButtons = SHAPES.map(([id, label]) =>
    make('button', {
      type: 'button',
      class: `kvm-tab${state.shape === id ? ' active' : ''}`,
      onclick: () => {
        state.shape = id;
        shapeButtons.forEach((btn, i) => switchLook(btn, 'active', SHAPES[i][0] === id));
        renderControls();
        refresh();
      },
    }, label),
  );
  showInside(tabsBox, ...shapeButtons);

  const chalkBtn = make('button', {
    type: 'button',
    class: 'kvm-tab',
    onclick: () => {
      state.chalkboard = !state.chalkboard;
      switchLook(wrap, 'chalkboard', state.chalkboard);
      switchLook(chalkBtn, 'active', state.chalkboard);
    },
  }, 'Chalkboard');
  const challengeBtn = make('button', {
    type: 'button',
    class: 'kvm-tab',
    onclick: () => {
      state.challenge = !state.challenge;
      switchLook(challengeBtn, 'active', state.challenge);
      renderCards(cardsBox, state);
      renderChallengeBox(challengeBox, state);
    },
  }, 'Predict Mode');
  showInside(modeRow, chalkBtn, challengeBtn);

  renderControls();
  refresh();
  renderChallengeBox(challengeBox, state);

  return () => {
    stage.dispose();
    removeFromPage(wrap);
  };
}
