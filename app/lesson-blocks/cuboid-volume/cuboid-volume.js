// Interactive 3D Volume, Unit-Cube Packing & Scaling Lab (```kv-cuboid-volume).
// Mounts an instant isometric SVG facade so there is zero layout shift and zero upfront Three.js
// download, then upgrades to a lazy-loaded Three.js InstancedMesh stage on user interaction.
//
//   openTheCuboidVolume(where, blockText) -> close

import { make, showInside, whenTheUserReachesFor } from '../../shared/page-pieces.js';
import { switchLook, setText, setSetting, removeFromPage, theVisitorHasClickedOrTyped } from '../../shared/browser-words.js';
import { thisScreenCanDraw3D, theUserWantsLessMotion } from '../../shared/screen-words.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';
import { translator } from '../../shared/language.js';
import { VOLUME_WORDS } from './volume-words.js';
import { mountVolumeFallback2D } from './volume-fallback-2d.js';
import { buildPackPanel, buildScalePanel, buildCapacityPanel } from './volume-panels.js';

const FIRST_VIEW = { turn: -0.58, tilt: 0.42 };
const RESET_VIEW_MS = 480;

const MODES = [
  { id: 'pack', labelKey: 'modePack' },
  { id: 'scale', labelKey: 'modeScale' },
  { id: 'capacity', labelKey: 'modeCapacity' },
];

function initialModeFrom(blockText) {
  if (/mode:\s*scale/i.test(blockText)) return 'scale';
  if (/mode:\s*capacity/i.test(blockText)) return 'capacity';
  return 'pack';
}

function createInitialState(blockText) {
  return {
    mode: initialModeFrom(blockText),
    l: 4,
    b: 3,
    h: 3,
    packStage: 3,
    filledLayers: 3,
    exploded: false,
    highlightStep: 'formula',
    base: { l: 2, b: 2, h: 1 },
    scales: { kl: 2, kb: 2, kh: 2 },
    customScale: false,
    capacity: { l: 10, b: 5, h: 20, unit: 'cm', presetId: 'milk-carton' },
    view: { ...FIRST_VIEW },
  };
}

function renderModePanel(panelHost, state, t, update) {
  const panel = state.mode === 'scale'
    ? buildScalePanel(state, t, update)
    : state.mode === 'capacity'
      ? buildCapacityPanel(state, t, update)
      : buildPackPanel(state, t, update);
  showInside(panelHost, panel);
}

/** Open the cuboid volume lab inside `where`. Returns a `close()` cleanup function. */
export function openTheCuboidVolume(where, blockText = '') {
  const t = translator(VOLUME_WORDS);
  const state = createInitialState(blockText);
  let closed = false;
  let started3D = false;
  let scene3d = null;
  let stopWaitingForUser = () => {};
  let stopResettingView = () => {};

  const stage = make('div', { class: 'kvv-stage' });
  const badge = make('span', { class: 'kvv-mode-badge' }, t('badge2d'));
  const panelHost = make('div', { class: 'kvv-panel' });
  const tabButtons = MODES.map((mode) => make('button', {
    type: 'button',
    class: `kvv-tab ${state.mode === mode.id ? 'is-chosen' : ''}`,
    'aria-pressed': state.mode === mode.id ? 'true' : 'false',
    onclick: () => switchMode(mode.id),
  }, t(mode.labelKey)));

  const block = make('div', { class: 'kvv' },
    make('div', { class: 'kvv-tabs', role: 'group', 'aria-label': t('modePack') }, tabButtons),
    make('div', { class: 'kvv-body' },
      make('div', { class: 'kvv-stage-side' },
        stage,
        make('div', { class: 'kvv-stage-foot' },
          make('span', { class: 'kvv-hint' }, t('dragHint')),
          make('div', { class: 'kvv-foot-actions' },
            badge,
            make('button', { type: 'button', class: 'kvv-quiet', onclick: resetView }, t('resetView')),
          ),
        ),
      ),
      panelHost,
    ),
  );
  showInside(where, block);

  let fallback = mountVolumeFallback2D(stage, state, { label: t('stageLabel') });

  function drawStage() {
    if (scene3d) scene3d.render(state);
    else fallback?.render(state);
  }

  function switchMode(modeId) {
    state.mode = modeId;
    state.highlightStep = modeId === 'scale' ? 'factor' : modeId === 'capacity' ? 'capacity' : 'formula';
    tabButtons.forEach((btn, idx) => {
      const chosen = MODES[idx].id === modeId;
      switchLook(btn, 'is-chosen', chosen);
      setSetting(btn, 'aria-pressed', chosen ? 'true' : 'false');
    });
    update({});
  }

  function update(patch) {
    Object.assign(state, patch);
    if (!started3D && thisScreenCanDraw3D() && theVisitorHasClickedOrTyped()) upgradeTo3D();
    renderModePanel(panelHost, state, t, update);
    drawStage();
  }

  function resetView() {
    stopResettingView();
    const from = { ...state.view };
    const apply = (share) => {
      state.view.turn = from.turn + (FIRST_VIEW.turn - from.turn) * share;
      state.view.tilt = from.tilt + (FIRST_VIEW.tilt - from.tilt) * share;
      drawStage();
    };
    if (theUserWantsLessMotion()) return apply(1);
    stopResettingView = playOverTime(RESET_VIEW_MS, (share) => apply(slowInSlowOut(share)));
  }

  async function upgradeTo3D() {
    if (started3D || closed || !thisScreenCanDraw3D()) return;
    started3D = true;
    stopWaitingForUser();
    try {
      const { mountVolumeScene3D } = await import('./volume-scene-3d.js');
      if (closed) return;
      scene3d = mountVolumeScene3D(stage, state, { label: t('stageLabel') });
      fallback?.dispose();
      fallback = null;
      setText(badge, t('badge3d'));
      drawStage();
    } catch (problem) {
      console.warn('Could not start 3D volume scene; keeping 2D isometric view.', problem);
    }
  }

  renderModePanel(panelHost, state, t, update);
  if (thisScreenCanDraw3D()) {
    if (theVisitorHasClickedOrTyped()) upgradeTo3D();
    else stopWaitingForUser = whenTheUserReachesFor(stage, upgradeTo3D);
  }

  return () => {
    closed = true;
    stopWaitingForUser();
    stopResettingView();
    scene3d?.dispose();
    fallback?.dispose();
    removeFromPage(block);
  };
}
