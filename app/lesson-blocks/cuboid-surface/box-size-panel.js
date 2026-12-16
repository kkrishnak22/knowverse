// The box's size and the paper it takes, always beside the box: three sliders for its length,
// breadth and height (1 to 8 cm) and a paper meter that shows, while a slider moves, how much
// paper covers the whole box (TSA), only its four walls (LSA) and the box without its lid (open
// top). Each bar is that paper's share of the whole box, so the student sees the four walls are
// part of the whole. It sits in a floating panel that folds away (lab-layout.js).

import { make } from '../../shared/page-pieces.js';
import { setText, setLookSetting, setTheValue, valueOf } from '../../shared/browser-words.js';

const SIZES = ['l', 'b', 'h'];
const SIZE_WORDS = { l: 'length', b: 'breadth', h: 'height' };

/** The paper each way of wrapping takes, for a box of this size, in cm². */
export function paperFor({ l, b, h }) {
  const walls = 2 * (l + b) * h;
  return { tsa: 2 * (l * b + b * h + h * l), lsa: walls, open: l * b + walls };
}

/** Make the card. `sizeChanged()` is called after a slider moves. Gives back the card and `keepUpToDate()`. */
export function makeTheBoxSizePanel({ t, box, sizeChanged }) {
  const sliders = SIZES.map((letter) => {
    const tally = make('span', { class: 'kvc-tally' });
    const input = make('input', {
      type: 'range', min: 1, max: 8, step: 1, value: box.size[letter], 'aria-label': t(SIZE_WORDS[letter]),
      oninput: (change) => { box.size[letter] = Number(valueOf(change.target)); sizeChanged(); },
    });
    return { letter, input, tally, row: make('label', { class: 'kvc-size-row' }, make('span', {}, letter), input, tally) };
  });
  const meters = ['tsa', 'lsa', 'open'].map((kind) => {
    const amount = make('strong', {});
    const fill = make('span', { class: 'kvc-paper-fill' });
    return { kind, amount, fill, row: make('div', { class: `kvc-paper-row is-${kind}` },
      make('span', { class: 'kvc-paper-name' }, t('paperRows')[kind]), amount,
      make('span', { class: 'kvc-paper-bar', 'aria-hidden': 'true' }, fill)) };
  });
  const formula = make('p', { class: 'kvc-paper-sum' });
  const card = make('div', { class: 'kvc-size-card' },
    sliders.map((slider) => slider.row), make('p', { class: 'kvc-paper-title' }, t('paperTitle')), meters.map((meter) => meter.row), formula);

  function keepUpToDate() {
    for (const { letter, input, tally } of sliders) {
      setTheValue(input, box.size[letter]);
      setText(tally, `${box.size[letter]} cm`);
    }
    const paper = paperFor(box.size);
    for (const { kind, amount, fill } of meters) {
      setText(amount, `${paper[kind]} cm²`);
      setLookSetting(fill, '--share', String(paper[kind] / paper.tsa));
    }
    const { l, b, h } = box.size;
    setText(formula, `TSA = 2(${l}×${b} + ${b}×${h} + ${h}×${l}) = ${paper.tsa} cm²`);
  }

  keepUpToDate();
  return { card, keepUpToDate };
}
