// The world of the "Surface area of a cuboid" film: the textbook's box (l = 5, b = 3, h = 2) drawn
// slanted so its top, front and right side show; a coloured overlay for each twin pair with a tag
// saying what the pair adds; the box's net laid flat; and the formula. Each pair keeps one colour
// on the box and in the net, so the twins can be found again. Everything starts hidden. Our own drawing.

import { piece, HIDDEN, TINY, words } from '../../film-drawing-basics.js';

/** The middle of the picture, where the box stands and the net opens. */
export const MIDDLE = { x: 480, y: 270 };
/** Where the net moves to when the formula comes in beside it. */
export const NET_ON_THE_LEFT = { x: 290, y: 240 };

const PAIR = { top: '#38bdf8', front: '#fb923c', side: '#4ade80' };
const EDGE = 'stroke="#e8eaf6" stroke-width="2.5" stroke-linejoin="round"';

// The box: front face 200 × 80 (l × h), the depth (b) slanting up and right.
const FRONT = '-100,-10 100,-10 100,70 -100,70';
const TOP = '-100,-10 100,-10 170,-60 -30,-60';
const SIDE = '100,-10 170,-60 170,20 100,70';

const face = (points, fill, more = '') => `<polygon points="${points}" fill="${fill}" ${more}/>`;
const tag = (x, y, text, colour) => `<rect x="${x - 58}" y="${y - 16}" width="116" height="32" rx="16" fill="#0b1022" stroke="${colour}" stroke-width="2.5"/>
  ${words(x, y + 6, text, 16, colour)}`;

function theBox() {
  const outline = face(TOP, '#1e2a52', EDGE) + face(FRONT, '#18213f', EDGE) + face(SIDE, '#141b36', EDGE);
  const sizes = words(0, 96, 'l = 5 cm', 15, '#8a93b8') + words(-128, 34, 'h = 2', 15, '#8a93b8') + words(160, -70, 'b = 3', 15, '#8a93b8');
  const overlay = (id, points, colour) => piece(id, 0, 0, face(points, colour, 'opacity=".75"'), HIDDEN);
  return outline + sizes + overlay('pair-top', TOP, PAIR.top) + overlay('pair-front', FRONT, PAIR.front) + overlay('pair-side', SIDE, PAIR.side);
}

function theTags() {
  return piece('tag-top', MIDDLE.x - 200, MIDDLE.y - 130, tag(0, 0, '2 × lb', PAIR.top), TINY)
    + piece('tag-front', MIDDLE.x - 230, MIDDLE.y + 90, tag(0, 0, '2 × hl', PAIR.front), TINY)
    + piece('tag-side', MIDDLE.x + 250, MIDDLE.y + 20, tag(0, 0, '2 × bh', PAIR.side), TINY);
}

// The net, 36 px to a centimetre: a column of top, front, bottom, back (each l wide), with the left
// and right sides (b × h) on either side of the front.
function theNet() {
  const L = 180, B = 108, H = 72;
  const rect = (x, y, w, h, colour, name) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colour}" fill-opacity=".7" ${EDGE}/>${words(x + w / 2, y + h / 2 + 5, name, 13, '#0b1022')}`;
  const top = -(B + H + B + H) / 2;
  return rect(-L / 2, top, L, B, PAIR.top, 'top')
    + rect(-L / 2, top + B, L, H, PAIR.front, 'front')
    + rect(-L / 2 - B, top + B, B, H, PAIR.side, 'left')
    + rect(L / 2, top + B, B, H, PAIR.side, 'right')
    + rect(-L / 2, top + B + H, L, B, PAIR.top, 'bottom')
    + rect(-L / 2, top + B + H + B, L, H, PAIR.front, 'back');
}

function theFormula() {
  const line = (id, y, text, size, colour) => piece(id, 700, y, words(0, 0, text, size, colour), TINY);
  return line('formula', 180, 'TSA = 2(lb + bh + hl)', 30, '#e8eaf6')
    + line('formula-numbers', 240, '= 2(15 + 6 + 10)', 26, '#8a93b8')
    + line('formula-answer', 305, '= 62 cm²', 38, '#fde047');
}

/** The whole world, as drawing code for the film's moving layer. */
export function drawTheWorld() {
  return piece('box', MIDDLE.x - 35, MIDDLE.y + 5, theBox(), TINY)
    + theTags()
    + piece('net', MIDDLE.x, MIDDLE.y - 30, theNet(), TINY)
    + theFormula();
}

/** The far layer: a faint grid, like squared maths paper. */
export function drawTheFarLayer() {
  const lines = [];
  for (let x = 0; x <= 960; x += 40) lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="540"/>`);
  for (let y = 0; y <= 540; y += 40) lines.push(`<line x1="0" y1="${y}" x2="960" y2="${y}"/>`);
  return `<g stroke="#ffffff" stroke-opacity=".05">${lines.join('')}</g>`;
}
