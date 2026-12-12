// Interactive Algebraic Identities Tile Lab (```kv-tiles):
// Visual geometric proofs for (a + b)^2, (a - b)^2, and (a + b)(a - b) = a^2 - b^2.
// Pointing at a tile lights it and its line in the list; nothing is drawn again for that.

import { make, makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { setText, removeFromPage, switchLook, findAllOnPage, detailOf, whenThisHappens } from '../../shared/browser-words.js';

const IDENTITIES = [
  { id: 'plus', label: '(a + b)²' },
  { id: 'minus', label: '(a - b)²' },
  { id: 'diff', label: 'a² - b²' },
];

export function openTheAlgebraTiles(where) {
  const state = { mode: 'plus', a: 5, b: 2 };

  const wrap = make('div', { class: 'kvt-lab-wrap' });
  const tabs = make('div', { class: 'kvm-tabs' });
  const svg = makeDrawingPiece('svg', { class: 'kvt-square-svg', viewBox: '0 0 280 280', role: 'img', 'aria-label': 'Algebraic identity area model' });
  const eqSummary = make('div', { class: 'kvm-card-result' });
  const legendBox = make('div', { class: 'kvt-legend' });
  const slidersBox = make('div', { class: 'kvm-controls' });

  const lightUp = (part) => findAllOnPage('[data-part]', wrap).forEach((thing) => switchLook(thing, 'lit', detailOf(thing, 'part') === part));

  const drawPiece = (x, y, w, h, fill, label, sub, part) => {
    const g = makeDrawingPiece('g', { class: 'kvt-piece', 'data-part': part });
    whenThisHappens('pointerenter', () => lightUp(part), { on: g });
    whenThisHappens('pointerleave', () => lightUp(''), { on: g });
    g.append(
      makeDrawingPiece('rect', { x, y, width: w, height: h, fill, stroke: '#0f172a', 'stroke-width': 2.2, rx: 5 }),
      makeDrawingPiece('text', { x: x + w / 2, y: y + h / 2 - 4, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 700 }, label),
      makeDrawingPiece('text', { x: x + w / 2, y: y + h / 2 + 12, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 11, 'font-weight': 600 }, sub),
    );
    svg.append(g);
  };

  const chip = (color, label, value, part) =>
    make('div', { class: 'kvt-term-chip', 'data-part': part, style: { borderLeftColor: color } },
      make('span', {}, label),
      make('strong', {}, value),
    );

  function render() {
    svg.replaceChildren();
    const { a, b, mode } = state;
    const pad = 20;
    const size = 240;

    if (mode === 'plus') {
      const total = a + b;
      const wa = (a / total) * size;
      const wb = (b / total) * size;
      drawPiece(pad, pad, wa, wa, '#38bdf8', 'a²', `${a * a}`, 't1');
      drawPiece(pad + wa, pad, wb, wa, '#2dd4bf', 'ab', `${a * b}`, 't2');
      drawPiece(pad, pad + wa, wa, wb, '#2dd4bf', 'ab', `${a * b}`, 't2');
      drawPiece(pad + wa, pad + wa, wb, wb, '#fbbf24', 'b²', `${b * b}`, 't3');
      setText(eqSummary, `(${a} + ${b})² = ${total * total} = ${a * a} + 2(${a * b}) + ${b * b}`);
      showInside(legendBox,
        chip('#38bdf8', 'a² (blue square)', `${a} × ${a} = ${a * a}`, 't1'),
        chip('#2dd4bf', '2 × ab (two teal rectangles)', `2 × (${a} × ${b}) = ${2 * a * b}`, 't2'),
        chip('#fbbf24', 'b² (sunny corner)', `${b} × ${b} = ${b * b}`, 't3'),
      );
    } else if (mode === 'minus') {
      const safeB = Math.min(b, a - 1);
      const wa = ((a - safeB) / a) * size;
      const wb = (safeB / a) * size;
      drawPiece(pad, pad, wa, wa, '#38bdf8', '(a-b)²', `${(a - safeB) ** 2}`, 't1');
      drawPiece(pad + wa, pad, wb, wa, '#fb7185', 'b(a-b)', `${safeB * (a - safeB)}`, 't2');
      drawPiece(pad, pad + wa, wa, wb, '#fb7185', 'b(a-b)', `${safeB * (a - safeB)}`, 't2');
      drawPiece(pad + wa, pad + wa, wb, wb, '#fbbf24', 'b²', `${safeB * safeB}`, 't3');
      setText(eqSummary, `(${a} - ${safeB})² = ${(a - safeB) ** 2} = ${a * a} - 2(${a * safeB}) + ${safeB * safeB}`);
      showInside(legendBox,
        chip('#38bdf8', '(a - b)² remaining square', `${a - safeB} × ${a - safeB} = ${(a - safeB) ** 2}`, 't1'),
        chip('#fb7185', 'Subtract two a×b strips', `-2 × ${a} × ${safeB} = -${2 * a * safeB}`, 't2'),
        chip('#fbbf24', 'Add back b² (removed twice!)', `+ ${safeB}² = +${safeB * safeB}`, 't3'),
      );
    } else {
      const safeB = Math.min(b, a - 1);
      const total = a + safeB;
      const wa = (a / total) * size;
      const wb = (safeB / total) * size;
      const hMinus = ((a - safeB) / total) * size;
      drawPiece(pad, pad, wa, hMinus, '#38bdf8', 'a(a-b)', `${a * (a - safeB)}`, 't1');
      drawPiece(pad + wa, pad, wb, hMinus, '#2dd4bf', 'b(a-b)', `${safeB * (a - safeB)}`, 't2');
      drawPiece(pad, pad + hMinus + 8, wa, wb, '#a78bfa', 'b(a) moved', `${a * safeB}`, 't3');
      setText(eqSummary, `(${a} + ${safeB})(${a} - ${safeB}) = ${(a + safeB) * (a - safeB)} = ${a * a} - ${safeB * safeB}`);
      showInside(legendBox,
        chip('#38bdf8', 'Main area a(a - b)', `${a} × ${a - safeB} = ${a * (a - safeB)}`, 't1'),
        chip('#2dd4bf', 'Side strip b(a - b)', `${safeB} × ${a - safeB} = ${safeB * (a - safeB)}`, 't2'),
        chip('#a78bfa', 'Total equals a² - b²', `${a * a} - ${safeB * safeB} = ${a * a - safeB * safeB}`, 't3'),
      );
    }
  }

  const tabBtns = IDENTITIES.map((item) =>
    make('button', {
      type: 'button',
      class: `kvm-tab${item.id === state.mode ? ' active' : ''}`,
      onclick: () => {
        state.mode = item.id;
        tabBtns.forEach((btn, i) => switchLook(btn, 'active', IDENTITIES[i].id === item.id));
        render();
      },
    }, item.label),
  );
  showInside(tabs, ...tabBtns);

  const makeSlider = (label, key, min, max) => {
    const valSpan = make('span', { class: 'kvm-val' }, `${state[key]}`);
    const input = make('input', {
      type: 'range',
      min,
      max,
      step: 1,
      value: state[key],
      oninput: (e) => {
        state[key] = Number(e.target.value);
        if (state.mode !== 'plus' && state.b >= state.a) state.b = Math.max(1, state.a - 1);
        setText(valSpan, `${state[key]}`);
        render();
      },
    });
    return make('label', { class: 'kvm-slider-row' }, make('span', {}, label), input, valSpan);
  };
  showInside(slidersBox, makeSlider('Value of a', 'a', 3, 9), makeSlider('Value of b', 'b', 1, 5));

  showInside(wrap,
    make('div', { class: 'kvt-grid-box' }, tabs, svg),
    make('div', { class: 'kvm-controls' },
      make('div', { class: 'kvm-card' }, make('div', { class: 'kvm-card-label' }, 'Identity Check'), eqSummary),
      slidersBox,
      legendBox),
  );
  showInside(where, wrap);
  render();
  return () => removeFromPage(wrap);
}
