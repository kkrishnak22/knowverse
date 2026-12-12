// Pictures for notes and lessons, drawn in code (sharp at any size, in the site's colours, no image
// files). The words come from the block, so a Telugish note translates them:
//
//   ```kv-figure
//   name: computer
//   input: You, at the keyboard
//   memory: Memory · the program waits here
//   processor: Processor · one instruction at a time
//   output: Wheels · the action
//   caption: A computer keeps the program in memory and does it one line at a time.
//   ```
//
// Pictures: computer, rover (the radio link to Mars), order (same steps, different order).
// Still on purpose: nothing moves on its own (docs/writing-notes-and-lessons.md, nothing autoplays).
// The drawings are SVG, the browser's language for drawings: <rect> a box, <text> words, <line> a line.

import { makeSafeForThePage } from '../../shared/page-pieces.js';
import { setText, addLook, showPageCodeInside } from '../../shared/browser-words.js';

/** The `name: words` lines of a block, as { name: words }. */
export function readTheFigureBlock(blockText) {
  const settings = {};
  for (const line of String(blockText).split('\n')) {
    const setting = line.match(/^\s*([\w-]+)\s*:\s*(.+?)\s*$/);
    if (setting) settings[setting[1]] = setting[2];
  }
  return settings;
}

const words = (text) => makeSafeForThePage(text);

/** A rounded box with a title and, under it, smaller words. */
const box = (x, y, width, height, look, title, smaller = '') => `
  <g class="fig-box ${look}">
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12"/>
    <text class="fig-title" x="${x + width / 2}" y="${y + (smaller ? height / 2 - 6 : height / 2 + 5)}" text-anchor="middle">${words(title)}</text>
    ${smaller ? `<text class="fig-sub" x="${x + width / 2}" y="${y + height / 2 + 14}" text-anchor="middle">${words(smaller)}</text>` : ''}
  </g>`;

/** An arrow from (x1, y1) to (x2, y2), with words above its middle. */
const arrow = (x1, y1, x2, y2, label = '', dashed = false) => `
  <g class="fig-arrow${dashed ? ' dashed' : ''}">
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#fig-head)"/>
    ${label ? `<text class="fig-sub" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 9}" text-anchor="middle">${words(label)}</text>` : ''}
  </g>`;

/** "Title · smaller words" → [title, smaller words]. */
const titleAndSmaller = (text = '') => {
  const [title, ...rest] = text.split('·');
  return [title.trim(), rest.join('·').trim()];
};

/** The computer: you type, the program waits in memory, the processor reads it, the wheels move. */
function drawTheComputer(settings) {
  const program = (settings.program || 'forward() · forward() · right() · forward()').split('·').map((line) => line.trim());
  const programLines = program.map((line, place) => `<text class="fig-code${place === 0 ? ' on' : ''}" x="262" y="${150 + place * 22}">${place === 0 ? '▶ ' : '  '}${words(line)}</text>`).join('');
  const [memory, memorySmaller] = titleAndSmaller(settings.memory || 'Memory · the program waits here');
  return {
    width: 760, height: 300,
    drawing: `
      ${box(20, 110, 160, 80, 'soft', ...titleAndSmaller(settings.input || 'You · at the keyboard'))}
      ${arrow(184, 150, 236, 150)}
      <g class="fig-box"><rect x="240" y="70" width="220" height="${110 + program.length * 22}" rx="12"/>
        <text class="fig-title" x="350" y="98" text-anchor="middle">${words(memory)}</text>
        <text class="fig-sub" x="350" y="118" text-anchor="middle">${words(memorySmaller)}</text>
        ${programLines}
      </g>
      ${arrow(464, 150, 516, 150, settings.reads || 'reads')}
      ${box(520, 70, 220, 80, 'accent', ...titleAndSmaller(settings.processor || 'Processor · one instruction at a time'))}
      ${arrow(630, 154, 630, 196)}
      ${box(540, 200, 180, 70, 'soft', ...titleAndSmaller(settings.output || 'Output · the action'))}`,
  };
}

/** The rover: the program travels from Earth to Mars as one radio message. */
function drawTheRover(settings) {
  return {
    width: 760, height: 260,
    drawing: `
      ${box(20, 80, 190, 90, 'soft', ...titleAndSmaller(settings.earth || 'Earth · you'))}
      ${arrow(214, 125, 486, 125, settings.signal || 'radio signal · about 20 minutes', true)}
      <text class="fig-sub" x="350" y="152" text-anchor="middle">${words(settings.signalNote || 'no live steering: the program travels as one message')}</text>
      <g class="fig-box accent"><rect x="490" y="40" width="250" height="180" rx="14"/>
        <text class="fig-title" x="615" y="68" text-anchor="middle">${words(settings.rover || 'The rover')}</text>
      </g>
      ${box(510, 84, 210, 52, 'inner', ...titleAndSmaller(settings.computer || "Rover's computer · runs your program"))}
      ${arrow(615, 138, 615, 158)}
      ${box(510, 160, 210, 44, 'inner', ...titleAndSmaller(settings.wheels || 'Wheels · forward, left, right'))}`,
  };
}

const SQUARE = 44; // pixels, with the gap

/** A small 3 × 3 grid with the path the rover takes on it, and words under it. */
function gridWithAPath(left, top, path, title, smaller) {
  const middleOf = ([across, down]) => [left + across * SQUARE + 20, top + down * SQUARE + 20];
  const squares = [];
  for (let down = 0; down < 3; down++) for (let across = 0; across < 3; across++) squares.push(`<rect class="fig-cell" x="${left + across * SQUARE}" y="${top + down * SQUARE}" width="40" height="40" rx="6"/>`);
  const [startX, startY] = middleOf(path[0]);
  const [endX, endY] = middleOf(path.at(-1));
  return `${squares.join('')}
    <polyline class="fig-path" points="${path.map((square) => middleOf(square).join(',')).join(' ')}"/>
    <circle class="fig-start" cx="${startX}" cy="${startY}" r="7"/>
    <circle class="fig-end" cx="${endX}" cy="${endY}" r="9"/>
    <text class="fig-title" x="${left + 64}" y="${top + 160}" text-anchor="middle">${words(title)}</text>
    <text class="fig-sub" x="${left + 64}" y="${top + 180}" text-anchor="middle">${words(smaller)}</text>`;
}

/** The same two commands in two orders: the rover ends up in different places. */
function drawTheOrder(settings) {
  return {
    width: 760, height: 240,
    drawing: `
      ${gridWithAPath(90, 20, [[0, 2], [0, 1], [1, 1]], settings.first || 'forward() then right()', settings.firstSub || 'ends up here')}
      <text class="fig-title vs" x="380" y="95" text-anchor="middle">${words(settings.vs || 'vs')}</text>
      ${gridWithAPath(540, 20, [[0, 2], [1, 2], [1, 1]], settings.second || 'right() then forward()', settings.secondSub || 'ends up somewhere else')}`,
  };
}

const PICTURES = { computer: drawTheComputer, rover: drawTheRover, order: drawTheOrder };

export function openTheFigure(where, blockText) {
  const settings = readTheFigureBlock(blockText);
  const draw = PICTURES[settings.name];
  if (!draw) {
    setText(where, `Unknown figure “${settings.name || ''}”.`);
    return () => {};
  }
  const { width, height, drawing } = draw(settings);
  addLook(where, 'kv-figure');
  // Every word from the note above was made safe; the rest is numbers worked out here.
  showPageCodeInside(where, `
    <figure>
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${words(settings.caption || settings.name)}">
        <defs><marker id="fig-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>
        ${drawing}
      </svg>
      ${settings.caption ? `<figcaption>${words(settings.caption)}</figcaption>` : ''}
    </figure>`);
  return () => showPageCodeInside(where, '');
}
