// Interactive Linear Equations Balance Scale (```kv-balance):
// Students isolate x by applying the same operation to both sides of a physical pan balance.

import { make, makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { setText, removeFromPage, switchLook } from '../../shared/browser-words.js';

const PRESETS = [
  { label: '2x + 3 = 11', lx: 2, lc: 3, rx: 0, rc: 11 },
  { label: '3x - 2 = 10', lx: 3, lc: -2, rx: 0, rc: 10 },
  { label: '4x + 1 = 2x + 9', lx: 4, lc: 1, rx: 2, rc: 9 },
  { label: '5x - 3 = 3x + 7', lx: 5, lc: -3, rx: 3, rc: 7 },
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
    const x = xStart + ((idx % 4) - 1.5) * 26;
    const y = yBase - 24 - Math.floor(idx / 4) * 24;
    const fill = item.kind.includes('x') ? (item.kind === 'x' ? '#fbbf24' : '#fb7185') : (item.kind === '1' ? '#38bdf8' : '#f43f5e');
    group.append(
      makeDrawingPiece('rect', { x, y, width: 22, height: 20, rx: 5, fill, stroke: '#0f172a', 'stroke-width': 1.2 }),
      makeDrawingPiece('text', { x: x + 11, y: y + 14, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 11, 'font-weight': 700 }, item.label),
    );
  });
}

function drawScaleSvg(svg, state) {
  svg.replaceChildren();
  const itemsGroup = makeDrawingPiece('g');
  drawPanItems(itemsGroup, 125, 144, state.lx, state.lc);
  drawPanItems(itemsGroup, 395, 144, state.rx, state.rc);
  svg.append(
    makeDrawingPiece('polygon', { points: '235,205 285,205 260,150', fill: '#475569' }),
    makeDrawingPiece('line', { x1: 80, y1: 150, x2: 440, y2: 150, stroke: '#94a3b8', 'stroke-width': 6, 'stroke-linecap': 'round' }),
    makeDrawingPiece('line', { x1: 60, y1: 146, x2: 190, y2: 146, stroke: '#38bdf8', 'stroke-width': 5, 'stroke-linecap': 'round' }),
    makeDrawingPiece('line', { x1: 330, y1: 146, x2: 460, y2: 146, stroke: '#38bdf8', 'stroke-width': 5, 'stroke-linecap': 'round' }),
    makeDrawingPiece('text', { x: 125, y: 175, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 13, 'font-weight': 600 }, formatSide(state.lx, state.lc)),
    makeDrawingPiece('text', { x: 395, y: 175, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 13, 'font-weight': 600 }, formatSide(state.rx, state.rc)),
    itemsGroup,
  );
}

export function openTheBalanceScale(where, blockText = '') {
  let presetIdx = /4x\s*\+\s*1/.test(blockText) ? 2 : /3x\s*-\s*2/.test(blockText) ? 1 : 0;
  const state = { ...PRESETS[presetIdx], steps: [], note: 'Goal: isolate 1x on one pan by doing the same operation to both sides.' };
  state.steps = [`${formatSide(state.lx, state.lc)} = ${formatSide(state.rx, state.rc)}`];

  const wrap = make('div', { class: 'kvb-wrap' });
  const eqText = make('div', { class: 'kvb-eq-text' });
  const statusPill = make('div', { class: 'kvb-status' });
  const svg = makeDrawingPiece('svg', { class: 'kvb-scale-svg', viewBox: '0 0 520 220', role: 'img', 'aria-label': 'Algebraic balance scale' });
  const opsRow = make('div', { class: 'kvb-ops' });
  const traceRow = make('div', { class: 'kvb-trace' });
  const presetsRow = make('div', { class: 'kvm-tabs' });

  const render = () => {
    const eq = `${formatSide(state.lx, state.lc)} = ${formatSide(state.rx, state.rc)}`;
    const solved = (state.lx === 1 && state.lc === 0 && state.rx === 0) || (state.rx === 1 && state.rc === 0 && state.lx === 0);
    setText(eqText, eq);
    switchLook(statusPill, 'solved', solved);
    setText(statusPill, solved ? `Solved! ${eq}` : 'Balanced (=)');
    drawScaleSvg(svg, state);
    showInside(traceRow, make('span', {}, state.note), ...state.steps.map((s, i) => make('span', { class: 'kvb-trace-step' }, `${i ? '→ ' : ''}${s}`)));
  };

  const presetButtons = PRESETS.map((p, idx) => make('button', {
    type: 'button',
    class: `kvm-tab${idx === presetIdx ? ' active' : ''}`,
    onclick: () => {
      presetIdx = idx;
      Object.assign(state, PRESETS[idx]);
      state.steps = [`${formatSide(state.lx, state.lc)} = ${formatSide(state.rx, state.rc)}`];
      state.note = 'Goal: isolate 1x on one pan by doing the same operation to both sides.';
      presetButtons.forEach((b, i) => switchLook(b, 'active', i === idx));
      render();
    },
  }, p.label));
  showInside(presetsRow, ...presetButtons);

  const applyOp = (op) => {
    if (op.type === 'addC') { state.lc += op.val; state.rc += op.val; }
    else if (op.type === 'addX') { state.lx += op.val; state.rx += op.val; }
    else if (state.lx % op.val || state.lc % op.val || state.rx % op.val || state.rc % op.val) {
      state.note = `Wait — not every term divides cleanly by ${op.val}. Remove the constant first!`;
      return render();
    } else { state.lx /= op.val; state.lc /= op.val; state.rx /= op.val; state.rc /= op.val; }
    state.note = `Applied "${op.label}" to BOTH sides — scale stays balanced!`;
    state.steps.push(`${formatSide(state.lx, state.lc)} = ${formatSide(state.rx, state.rc)}`);
    render();
  };

  showInside(opsRow, make('span', { style: { fontSize: '0.84rem', color: '#94a3b8' } }, 'Do to BOTH sides:'),
    ...OPS.map((op) => make('button', { type: 'button', class: 'kvb-op-btn', onclick: () => applyOp(op) }, op.label)),
    make('button', { type: 'button', class: 'kvb-op-btn', onclick: () => presetButtons[presetIdx].click() }, 'Reset'));

  showInside(wrap, presetsRow, make('div', { class: 'kvb-eq-banner' }, eqText, statusPill), svg, opsRow, traceRow);
  showInside(where, wrap);
  render();
  return () => removeFromPage(wrap);
}
