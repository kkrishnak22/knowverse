// Interactive Linear Equations Balance Scale (```kv-balance):
// Real physical tilt: changing only one pan tips the heavier side down and lighter side up!

import { make, makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { setText, removeFromPage, switchLook } from '../../shared/browser-words.js';

const PRESETS = [
  { label: '2x + 3 = 11', lx: 2, lc: 3, rx: 0, rc: 11, trueX: 4 },
  { label: '3x - 2 = 10', lx: 3, lc: -2, rx: 0, rc: 10, trueX: 4 },
  { label: '4x + 1 = 2x + 9', lx: 4, lc: 1, rx: 2, rc: 9, trueX: 4 },
  { label: '5x - 3 = 3x + 7', lx: 5, lc: -3, rx: 3, rc: 7, trueX: 5 },
];

const TARGETS = [
  ['both', 'Both Sides (=)'],
  ['left', 'Left Pan Only'],
  ['right', 'Right Pan Only'],
];

const OPS = [
  { label: '- 1', type: 'addC', val: -1 },
  { label: '+ 1', type: 'addC', val: 1 },
  { label: '- 3', type: 'addC', val: -3 },
  { label: '+ 2', type: 'addC', val: 2 },
  { label: '- x', type: 'addX', val: -1 },
  { label: '- 2x', type: 'addX', val: -2 },
  { label: '÷ 2', type: 'div', val: 2 },
  { label: '÷ 3', type: 'div', val: 3 },
];

function formatSide(xCoef, constant) {
  const parts = [];
  if (xCoef !== 0) parts.push(xCoef === 1 ? 'x' : xCoef === -1 ? '-x' : `${xCoef}x`);
  if (constant !== 0 || parts.length === 0) {
    if (parts.length === 0) parts.push(`${constant}`);
    else parts.push(constant > 0 ? `+ ${constant}` : `- ${Math.abs(constant)}`);
  }
  return parts.join(' ');
}

function drawPanItems(group, xStart, yBase, xCoef, constant) {
  const items = [];
  for (let i = 0; i < Math.min(Math.abs(xCoef), 6); i += 1) items.push({ kind: xCoef > 0 ? 'x' : '-x', label: xCoef > 0 ? 'x' : '-x' });
  for (let i = 0; i < Math.min(Math.abs(constant), 12); i += 1) items.push({ kind: constant > 0 ? '1' : '-1', label: constant > 0 ? '1' : '-1' });
  items.forEach((item, idx) => {
    const x = xStart + ((idx % 4) - 1.5) * 25;
    const y = yBase - 24 - Math.floor(idx / 4) * 23;
    const fill = item.kind.includes('x') ? (item.kind === 'x' ? '#fbbf24' : '#fb7185') : (item.kind === '1' ? '#38bdf8' : '#f43f5e');
    group.append(
      makeDrawingPiece('rect', { x, y, width: 22, height: 20, rx: 6, fill, stroke: '#0f172a', 'stroke-width': 1.4 }),
      makeDrawingPiece('text', { x: x + 11, y: y + 14, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 11, 'font-weight': 700 }, item.label),
    );
  });
}

function makePanGroup(cls, cx, tiltDeg, xCoef, constant) {
  const pan = makeDrawingPiece('g', { class: cls, style: `transform: rotate(${-tiltDeg}deg)` });
  pan.append(
    makeDrawingPiece('line', { x1: cx, y1: 146, x2: cx - 44, y2: 174, stroke: '#64748b', 'stroke-width': 2 }),
    makeDrawingPiece('line', { x1: cx, y1: 146, x2: cx + 44, y2: 174, stroke: '#64748b', 'stroke-width': 2 }),
    makeDrawingPiece('rect', { x: cx - 60, y: 174, width: 120, height: 8, rx: 4, fill: '#38bdf8' }),
    makeDrawingPiece('text', { x: cx, y: 198, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 13, 'font-weight': 700 }, formatSide(xCoef, constant)),
  );
  drawPanItems(pan, cx, 174, xCoef, constant);
  return pan;
}

function drawScaleSvg(svg, state, tiltDeg) {
  svg.replaceChildren();
  const beam = makeDrawingPiece('g', { class: 'kvb-beam', style: `transform: rotate(${tiltDeg}deg)` });
  beam.append(
    makeDrawingPiece('line', { x1: 120, y1: 146, x2: 400, y2: 146, stroke: '#cbd5e1', 'stroke-width': 7, 'stroke-linecap': 'round' }),
    makeDrawingPiece('circle', { cx: 260, cy: 146, r: 7, fill: '#fbbf24' }),
    makePanGroup('kvb-pan-left', 120, tiltDeg, state.lx, state.lc),
    makePanGroup('kvb-pan-right', 400, tiltDeg, state.rx, state.rc),
  );
  svg.append(
    makeDrawingPiece('polygon', { points: '234,225 286,225 260,152', fill: '#475569' }),
    makeDrawingPiece('rect', { x: 215, y: 225, width: 90, height: 8, rx: 4, fill: '#334155' }),
    beam,
  );
}

function applyOneSide(state, side, op) {
  const xKey = side === 'left' ? 'lx' : 'rx';
  const cKey = side === 'left' ? 'lc' : 'rc';
  if (op.type === 'addC') state[cKey] += op.val;
  else if (op.type === 'addX') state[xKey] += op.val;
  else if (state[xKey] % op.val || state[cKey] % op.val) return false;
  else { state[xKey] /= op.val; state[cKey] /= op.val; }
  return true;
}

export function openTheBalanceScale(where, blockText = '') {
  let presetIdx = /4x\s*\+\s*1/.test(blockText) ? 2 : /3x\s*-\s*2/.test(blockText) ? 1 : 0;
  const state = { ...PRESETS[presetIdx], target: 'both', history: [], steps: [], note: 'Try changing Both Sides (=), or test Left/Right Pan Only to watch the scale tip!' };
  state.steps = [`${formatSide(state.lx, state.lc)} = ${formatSide(state.rx, state.rc)}`];

  const wrap = make('div', { class: 'kvb-wrap' });
  const eqText = make('div', { class: 'kvb-eq-text' });
  const statusPill = make('div', { class: 'kvb-status' });
  const svg = makeDrawingPiece('svg', { class: 'kvb-scale-svg', viewBox: '0 0 520 240', role: 'img', 'aria-label': 'Algebraic balance scale' });
  const presetsRow = make('div', { class: 'kvm-tabs' });
  const targetRow = make('div', { class: 'kvm-tabs' });
  const opsRow = make('div', { class: 'kvb-ops' });
  const traceRow = make('div', { class: 'kvb-trace' });

  const render = () => {
    const lw = state.lx * state.trueX + state.lc;
    const rw = state.rx * state.trueX + state.rc;
    const tiltDeg = lw > rw ? -13 : lw < rw ? 13 : 0;
    const sign = lw > rw ? '>' : lw < rw ? '<' : '=';
    const eq = `${formatSide(state.lx, state.lc)} ${sign} ${formatSide(state.rx, state.rc)}`;
    const solved = lw === rw && ((state.lx === 1 && state.lc === 0 && state.rx === 0) || (state.rx === 1 && state.rc === 0 && state.lx === 0));

    setText(eqText, eq);
    switchLook(statusPill, 'tilted', lw !== rw);
    switchLook(statusPill, 'solved', solved);
    setText(statusPill, solved ? `Solved! ${eq}` : lw > rw ? 'Unbalanced! Left pan is heavier' : lw < rw ? 'Unbalanced! Right pan is heavier' : 'Balanced (=)');
    drawScaleSvg(svg, state, tiltDeg);
    showInside(traceRow, make('span', {}, state.note), ...state.steps.map((s, i) => make('span', { class: 'kvb-trace-step' }, `${i ? '→ ' : ''}${s}`)));
  };

  const presetButtons = PRESETS.map((p, idx) => make('button', {
    type: 'button',
    class: `kvm-tab${idx === presetIdx ? ' active' : ''}`,
    onclick: () => {
      presetIdx = idx;
      Object.assign(state, PRESETS[idx], { history: [] });
      state.steps = [`${formatSide(state.lx, state.lc)} = ${formatSide(state.rx, state.rc)}`];
      state.note = 'Try changing Both Sides (=), or test Left/Right Pan Only to watch the scale tip!';
      presetButtons.forEach((b, i) => switchLook(b, 'active', i === idx));
      render();
    },
  }, p.label));
  showInside(presetsRow, ...presetButtons);

  const targetButtons = TARGETS.map(([id, label]) => make('button', {
    type: 'button',
    class: `kvm-tab${state.target === id ? ' active' : ''}`,
    onclick: () => {
      state.target = id;
      targetButtons.forEach((b, i) => switchLook(b, 'active', TARGETS[i][0] === id));
    },
  }, label));
  showInside(targetRow, make('span', { style: { fontSize: '0.84rem', color: '#94a3b8' } }, 'Apply to:'), ...targetButtons);

  const applyOp = (op) => {
    const snap = { lx: state.lx, lc: state.lc, rx: state.rx, rc: state.rc };
    const sides = state.target === 'both' ? ['left', 'right'] : [state.target];
    for (const s of sides) {
      if (!applyOneSide(state, s, op)) {
        Object.assign(state, snap);
        state.note = `Can't divide cleanly by ${op.val} yet — remove the constant first!`;
        return render();
      }
    }
    state.history.push(snap);
    const lw = state.lx * state.trueX + state.lc;
    const rw = state.rx * state.trueX + state.rc;
    const sign = lw > rw ? '>' : lw < rw ? '<' : '=';
    state.note = state.target === 'both' ? `Applied "${op.label}" to BOTH sides — stays balanced!` : `Applied "${op.label}" to ${state.target} pan only — watch it tip!`;
    state.steps.push(`${formatSide(state.lx, state.lc)} ${sign} ${formatSide(state.rx, state.rc)}`);
    render();
  };

  const undo = () => {
    const prev = state.history.pop();
    if (!prev) return;
    Object.assign(state, prev);
    state.steps.pop();
    state.note = 'Undid last step.';
    render();
  };

  showInside(opsRow,
    ...OPS.map((op) => make('button', { type: 'button', class: 'kvb-op-btn', onclick: () => applyOp(op) }, op.label)),
    make('button', { type: 'button', class: 'kvb-op-btn', onclick: undo }, 'Undo'),
    make('button', { type: 'button', class: 'kvb-op-btn', onclick: () => presetButtons[presetIdx].click() }, 'Reset'));

  showInside(wrap, presetsRow, make('div', { class: 'kvb-eq-banner' }, eqText, statusPill), svg, targetRow, opsRow, traceRow);
  showInside(where, wrap);
  render();
  return () => removeFromPage(wrap);
}
