// Real-World Cuboid & Net Variety Studio (```kv-cuboid-apps):
// Tabbed interactive studio covering 4 scenarios with step-by-step derivations:
//   1. Painting a Room (4 walls + ceiling - cutouts + Rs/m² cost)
//   2. Open Tank / Pool (5 faces + partial fill Litres)
//   3. Brick / Box Packing (axis-aligned orientation fits vs naive volume ratio)
//   4. Net Variety Explorer (4 distinct valid 7-cut nets of the same cuboid)

import { make, makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { removeFromPage, setText, setTheValue, whenThisHappens } from '../../shared/browser-words.js';
import { theUserWantsLessMotion, whenPointed } from '../../shared/screen-words.js';
import { keepBetween } from '../../shared/motion/map-camera.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';
import { translator } from '../../shared/language.js';
import { brickPackingMath, formatNum } from './apps-math.js';
import { drawBrickPacking, drawNetScene, drawOpenTank, drawPaintRoom } from './apps-drawing.js';
import { PICTURE_HEIGHT, PICTURE_WIDTH } from './apps-projection.js';
import { buildNetsPanel, buildPackPanel, buildPaintPanel, buildTankPanel } from './apps-scenario-panels.js';
import { APPS_WORDS } from './apps-words.js';

const FIRST_VIEW = { turn: -0.46, tilt: 0.36 };
const TURN_PER_PIXEL = 0.01;
const ANIM_MS = 550;
const TABS = [
  ['paint', 'tabPaint'],
  ['tank', 'tabTank'],
  ['pack', 'tabPack'],
  ['nets', 'tabNets'],
];

function parseInitialTab(blockText) {
  const raw = String(blockText || '').trim().toLowerCase();
  return TABS.find(([id]) => raw.includes(id))?.[0] || 'paint';
}

/** Open the Real-World Cuboid & Net Variety Studio inside `where`. Returns a close function. */
export function openTheCuboidApps(where, blockText) {
  let t = translator(APPS_WORDS);
  const state = {
    tab: parseInitialTab(blockText),
    stepIndex: 0,
    view: { ...FIRST_VIEW },
    paint: { l: 5, b: 4, h: 3, includeCeiling: true, cutoutsArea: 4, ratePerSqm: 25 },
    tank: { l: 6, b: 4, h: 3, fillHeight: 2 },
    pack: { crate: { L: 12, B: 8, H: 6 }, brick: { l: 4, b: 3, h: 2 }, orientationIndex: 0 },
    nets: { size: { l: 5, b: 3, h: 2 }, netId: 'cross', opened: 1 },
  };
  let stopViewAnim = () => {};
  let stopFoldAnim = () => {};

  const picture = makeDrawingPiece('svg', { class: 'kva-picture', viewBox: `0 0 ${PICTURE_WIDTH} ${PICTURE_HEIGHT}`, role: 'img', 'aria-label': t('pictureLabel') });
  const tabBar = make('div', { class: 'kva-tabs' });
  const dragHint = make('span', { class: 'kva-explain' });
  const resetBtn = make('button', { type: 'button', class: 'kva-quiet', onclick: resetView });
  const wordsSide = make('div', { class: 'kva-words' });

  const block = make('div', { class: 'kva' },
    tabBar,
    make('div', { class: 'kva-body' },
      make('div', { class: 'kva-picture-side' },
        picture,
        make('div', { class: 'kva-picture-foot' }, dragHint, resetBtn),
      ),
      wordsSide,
    ),
  );
  showInside(where, block);

  function redraw() {
    if (state.tab === 'paint') drawPaintRoom(picture, state.paint, state.view);
    else if (state.tab === 'tank') drawOpenTank(picture, state.tank, state.view);
    else if (state.tab === 'pack') {
      const math = brickPackingMath(state.pack);
      drawBrickPacking(picture, { crate: state.pack.crate, chosen: math.chosen }, state.view);
    } else drawNetScene(picture, state.nets, state.view);
  }

  function resetView() {
    stopViewAnim();
    const from = { ...state.view };
    const moveTo = (share) => {
      state.view = { turn: from.turn + (FIRST_VIEW.turn - from.turn) * share, tilt: from.tilt + (FIRST_VIEW.tilt - from.tilt) * share };
      redraw();
    };
    if (theUserWantsLessMotion()) return moveTo(1);
    stopViewAnim = playOverTime(ANIM_MS, (share) => moveTo(slowInSlowOut(share)));
  }

  function animateFold(target, sliderInput, sliderReadout, onDone) {
    stopFoldAnim();
    const from = state.nets.opened;
    const apply = (share) => {
      const next = from + (target - from) * share;
      state.nets.opened = next;
      setTheValue(sliderInput, String(next));
      setText(sliderReadout, formatNum(next));
      redraw();
    };
    if (theUserWantsLessMotion()) return (apply(1), onDone());
    stopFoldAnim = playOverTime(ANIM_MS, (share) => apply(slowInSlowOut(share)), { whenDone: onDone });
  }

  function renderPanel() {
    if (state.tab === 'paint') showInside(wordsSide, buildPaintPanel({ state, t, onRedraw: redraw }));
    else if (state.tab === 'tank') showInside(wordsSide, buildTankPanel({ state, t, onRedraw: redraw }));
    else if (state.tab === 'pack') showInside(wordsSide, buildPackPanel({ state, t, onRedraw: redraw }));
    else showInside(wordsSide, buildNetsPanel({ state, t, onRedraw: redraw, onAnimateFold: animateFold, onRenderPanel: renderPanel }));
  }

  function render() {
    t = translator(APPS_WORDS);
    setText(dragHint, t('dragHint'));
    setText(resetBtn, t('turnBack'));
    showInside(tabBar, TABS.map(([id, key]) => make('button', {
      type: 'button',
      class: `kva-tab ${state.tab === id ? 'is-chosen' : ''}`,
      onclick: () => { stopFoldAnim(); state.tab = id; state.stepIndex = 0; render(); },
    }, t(key))));
    renderPanel();
    redraw();
  }

  let last = null;
  const stopPointing = whenPointed(picture, {
    press: (pt) => { last = pt; },
    move: (pt) => {
      if (!last) return;
      stopViewAnim();
      state.view = {
        turn: state.view.turn + (pt.x - last.x) * TURN_PER_PIXEL,
        tilt: keepBetween(state.view.tilt + (pt.y - last.y) * TURN_PER_PIXEL, -1.4, 1.4),
      };
      last = pt;
      redraw();
    },
    lift: () => { last = null; },
  });
  const stopLang = whenThisHappens('kv-lang-changed', () => render());

  render();
  return () => {
    stopViewAnim();
    stopFoldAnim();
    stopPointing();
    stopLang();
    removeFromPage(block);
  };
}
