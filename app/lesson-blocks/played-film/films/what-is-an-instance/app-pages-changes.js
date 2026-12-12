// The change manager's screen in the office of part 1 (168 × 98, top-left at (0, 0)): ServiceNow's Change
// Schedule, days across the top and every planned change as a coloured bar. For the look-closer moment
// (moments-scenes-changes.js) one more bar, the laptop updates on Thursday night, can pop in, a "Shared
// with everyone" tag can appear, and a small card can open on the bar, saying what will happen and when.
// The other changes are made-up examples of the usual kind. Our own drawing of a real ServiceNow page.

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';
import { frame, label } from './app-pages.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const CHANGES = [[42, 46, 30, '#5b8def', 'Server patch'], [64, 55, 44, '#f5b544', 'Network upgrade'], [52, 64, 26, '#9b7bd8', 'Backup'],
  [96, 73, 40, '#5ad18a', 'Email update'], [78, 82, 30, '#e46a6a', 'Printer swap']];
const FACES = ['#f2a65a', '#4fb3a5', '#9b7bd8'];

const bar = ([x, y, width, colour, name]) => `<rect x="${x}" y="${y}" width="${width}" height="6.5" rx="3" fill="${colour}"/>${label(x + 2.5, y + 4.5, name, 3, '#fff', 'font-weight="700"')}`;

/** What the moment adds: the laptop updates, who sees the calendar, and the heads-up card. */
function theLaptopUpdates(id) {
  return `${piece(`${id}-laptop-bar`, 0, 0, bar([118, 82, 42, C.ink, 'Laptop updates']), HIDDEN)}
    ${piece(`${id}-shared`, 0, 0, `<rect x="112" y="20" width="50" height="9" rx="4.5" fill="#fff" stroke="#cbd5e1" stroke-width=".5"/>
      ${FACES.map((colour, i) => `<circle cx="${117 + i * 3.6}" cy="24.5" r="2.4" fill="${colour}" stroke="#fff" stroke-width=".6"/>`).join('')}
      ${label(127.5, 25.8, 'Shared with everyone', 3.2, C.ink, 'font-weight="700"')}`, HIDDEN)}
    ${piece(`${id}-heads-up`, 0, 0, `<rect x="90" y="60" width="72" height="19" rx="3" fill="#fff" stroke="${C.ink}" stroke-width=".6"/>
      ${label(94, 67, 'Thu, 10 pm to 2 am', 3.8, C.ink, 'font-weight="800"')}${label(94, 74, 'Laptops restart. Save your work.', 3.3, '#475569')}`, HIDDEN)}`;
}

/** The Change Schedule. */
export function changeSchedule(id) {
  const grid = DAYS.map((day, i) => `<rect x="${38 + i * 25}" y="33" width=".5" height="59" fill="#d6dde5"/>${label(41 + i * 25, 38, day, 3.8, '#64748b')}`).join('');
  return frame('Change Schedule', `<rect x="38" y="32" width="124" height="61" rx="3" fill="#fff"/>${grid}${CHANGES.map(bar).join('')}
    ${piece(`${id}-bar-glow`, 0, 0, '<rect x="94" y="71" width="44" height="10.5" rx="5" fill="none" stroke="#16a34a" stroke-width="1.6"/>', 'data-o="0"')}
    ${theLaptopUpdates(id)}`);
}
